import { Injectable, NotFoundException } from '@nestjs/common';

function sanitize(input: any): string {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>/g, '').trim();
}
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AssetsService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string) {
    return this.prisma.asset.findMany({
      where: { facility: { is: { organizationId } } },
      include: { facility: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getStats(organizationId: string) {
    const totalAssets = await this.prisma.asset.count({
      where: { facility: { is: { organizationId } } },
    });
    const totalFacilities = await this.prisma.facility.count({ where: { organizationId } });
    return { totalAssets, totalFacilities };
  }

  async findOne(id: string, organizationId: string) {
    const asset = await this.prisma.asset.findFirst({
      where: { id, facility: { is: { organizationId } } },
      include: { facility: true },
    });
    if (!asset) throw new NotFoundException('Asset not found');
    return asset;
  }

  async create(data: any, organizationId: string) {
    const facility = await this.prisma.facility.findFirst({
      where: {
        organizationId,
        ...(typeof data.facilityId === 'string' ? { id: data.facilityId } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });
    if (!facility) throw new NotFoundException('No facility found. Run seed first.');

    return this.prisma.asset.create({
      data: {
        name: sanitize(data.name),
        type: data.type,
        criticality: data.criticality || 'MEDIUM',
        status: 'OPERATIONAL',
        location: sanitize(data.location),
        facilityId: facility.id,
      },
    });
  }

  async getCriticalityDistribution(organizationId: string) {
    const assets = await this.prisma.asset.groupBy({
      by: ['criticality'],
      _count: true,
      where: { facility: { is: { organizationId } } },
    });
    return assets;
  }

  async getRecentActivity(organizationId: string) {
    const recentIncidents = await this.prisma.incident.findMany({
      where: { facility: { is: { organizationId } } },
      take: 3,
      orderBy: { createdAt: 'desc' },
    });
    const recentThreats = await this.prisma.threatEvent.findMany({
      where: { organizationId },
      take: 3,
      orderBy: { createdAt: 'desc' },
    });
    const recentMaintenance = await this.prisma.maintenanceOrder.findMany({
      where: { asset: { is: { facility: { is: { organizationId } } } } },
      take: 3,
      orderBy: { createdAt: 'desc' },
    });

    return {
      incidents: recentIncidents,
      threats: recentThreats,
      maintenance: recentMaintenance,
    };
  }

  async getAIRiskSummary(organizationId: string) {
    const predictions = await this.prisma.prediction.findMany({
      where: { asset: { is: { facility: { is: { organizationId } } } } },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { asset: true },
    });

    if (predictions.length === 0) {
      return { avgRUL: 0, highRiskCount: 0, totalPredictions: 0 };
    }

    const avgRUL = predictions.reduce((sum, p) => sum + p.remainingUsefulLife, 0) / predictions.length;
    const highRiskCount = predictions.filter(p => (p.failureProbability ?? 0) > 0.6).length;

    return {
      avgRUL: Math.round(avgRUL),
      highRiskCount,
      totalPredictions: predictions.length,
    };
  }

  async update(id: string, data: any, organizationId: string) {
    const asset = await this.prisma.asset.findFirst({
      where: { id, facility: { is: { organizationId } } },
      select: { id: true },
    });
    if (!asset) throw new NotFoundException('Asset not found');

    return this.prisma.asset.update({
      where: { id },
      data: {
        name: sanitize(data.name),
        type: data.type,
        criticality: data.criticality,
        status: data.status,
        location: sanitize(data.location),
        installationDate: data.installationDate ? new Date(data.installationDate) : null,
      },
    });
  }
}
