import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getAssetHealthTrend(organizationId: string) {
    const assets = await this.prisma.asset.findMany({
      where: { facility: { is: { organizationId } } },
      include: {
        predictions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const probabilities = assets.map((asset) => asset.predictions[0]?.failureProbability);
    const assessedProbabilities = probabilities.filter(
      (probability): probability is number => typeof probability === 'number',
    );
    const healthy = assessedProbabilities.filter((probability) => probability < 0.3).length;
    const atRisk = assessedProbabilities.filter(
      (probability) => probability >= 0.3 && probability < 0.6,
    ).length;
    const critical = assessedProbabilities.filter((probability) => probability >= 0.6).length;
    const unassessed = probabilities.length - assessedProbabilities.length;

    return { healthy, atRisk, critical, unassessed, total: assets.length };
  }

  async getIncidentStats(organizationId: string) {
    const byCategory = await this.prisma.incident.groupBy({
      by: ['category'],
      _count: true,
      where: { facility: { is: { organizationId } } },
    });
    const bySeverity = await this.prisma.incident.groupBy({
      by: ['severity'],
      _count: true,
      where: { facility: { is: { organizationId } } },
    });
    const byStatus = await this.prisma.incident.groupBy({
      by: ['status'],
      _count: true,
      where: { facility: { is: { organizationId } } },
    });

    return { byCategory, bySeverity, byStatus };
  }

  async getThreatTrend(organizationId: string) {
    const threats = await this.prisma.threatEvent.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'asc' },
    });

    // Group by day for last 7 days
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const trend = last7Days.map(day => ({
      date: day,
      count: threats.filter(t => t.createdAt.toISOString().split('T')[0] === day).length,
    }));

    return trend;
  }

  async getMaintenanceCosts(organizationId: string) {
    // Simulated maintenance costs based on work orders
    const orders = await this.prisma.maintenanceOrder.findMany({
      where: { asset: { is: { facility: { is: { organizationId } } } } },
    });
    const totalOrders = orders.length;
    const completed = orders.filter(o => o.status === 'COMPLETED').length;
    const totalCost = totalOrders * 1250; //  per work order (simulated)

    return {
      totalOrders,
      completed,
      totalCost,
      avgCost: totalOrders > 0 ? Math.round(totalCost / totalOrders) : 0,
    };
  }
}
