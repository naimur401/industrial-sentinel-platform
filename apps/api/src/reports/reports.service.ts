import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getAssetReport(organizationId: string) {
    const assets = await this.prisma.asset.findMany({
      where: { facility: { is: { organizationId } } },
      include: {
        facility: true,
        predictions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { name: 'asc' },
    });

    return assets;
  }

  async getIncidentReport(organizationId: string) {
    const incidents = await this.prisma.incident.findMany({
      where: { facility: { is: { organizationId } } },
      include: { facility: true },
      orderBy: { createdAt: 'desc' },
    });
    return incidents;
  }

  async getSecurityReport(organizationId: string) {
    const threats = await this.prisma.threatEvent.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
    return threats;
  }

  async getInfrastructureReport(_organizationId: string) {
    // Placeholder: Will be connected to real server metrics later
    return [];
  }

  async getSummary(organizationId: string) {
    const totalAssets = await this.prisma.asset.count({
      where: { facility: { is: { organizationId } } },
    });
    const totalIncidents = await this.prisma.incident.count({
      where: { facility: { is: { organizationId } } },
    });
    const totalThreats = await this.prisma.threatEvent.count({ where: { organizationId } });
    const totalFacilities = await this.prisma.facility.count({ where: { organizationId } });

    return {
      totalAssets,
      totalIncidents,
      totalThreats,
      totalFacilities,
      generatedAt: new Date().toISOString(),
    };
  }
}
