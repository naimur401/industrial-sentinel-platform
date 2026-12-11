import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FacilitiesService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string) {
    return this.prisma.facility.findMany({
      where: { organizationId },
      include: {
        _count: {
          select: {
            assets: true,
            incidents: true,
          },
        },
        organization: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(data: any, organizationId: string) {
    return this.prisma.facility.create({
      data: {
        organizationId,
        name: data.name,
        location: data.location,
        status: 'ACTIVE',
      },
    });
  }
}
