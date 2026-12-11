import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MaintenanceService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string) {
    const orders = await this.prisma.maintenanceOrder.findMany({
      where: { asset: { is: { facility: { is: { organizationId } } } } },
      include: { asset: true },
      orderBy: { createdAt: 'desc' },
    });
    return orders;
  }

  async getStats(organizationId: string) {
    const where = { asset: { is: { facility: { is: { organizationId } } } } };
    const total = await this.prisma.maintenanceOrder.count({ where });
    const open = await this.prisma.maintenanceOrder.count({ where: { ...where, status: 'OPEN' } });
    const inProgress = await this.prisma.maintenanceOrder.count({
      where: { ...where, status: 'IN_PROGRESS' },
    });
    const completed = await this.prisma.maintenanceOrder.count({
      where: { ...where, status: 'COMPLETED' },
    });
    return { total, open, inProgress, completed };
  }

  async create(data: any, organizationId: string) {
    const asset = await this.prisma.asset.findFirst({
      where: { id: data.assetId, facility: { is: { organizationId } } },
      select: { id: true },
    });
    if (!asset) throw new NotFoundException('Asset not found');

    return this.prisma.maintenanceOrder.create({
      data: {
        assetId: data.assetId,
        title: data.title,
        description: data.description,
        status: 'OPEN',
        priority: data.priority || 'MEDIUM',
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        assignedTo: data.assignedTo,
      },
    });
  }

  async updateStatus(id: string, status: string, organizationId: string) {
    const updateData: any = { status };
    if (status === 'COMPLETED') {
      updateData.completedAt = new Date();
    }
    const order = await this.prisma.maintenanceOrder.findFirst({
      where: { id, asset: { is: { facility: { is: { organizationId } } } } },
      select: { id: true },
    });
    if (!order) throw new NotFoundException('Maintenance order not found');

    return this.prisma.maintenanceOrder.update({
      where: { id: order.id },
      data: updateData,
    });
  }
}
