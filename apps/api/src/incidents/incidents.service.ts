import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class IncidentsService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string) {
    return this.prisma.incident.findMany({
      where: { facility: { is: { organizationId } } },
      include: { facility: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, organizationId: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { id, facility: { is: { organizationId } } },
      include: { facility: true },
    });

    if (!incident) throw new NotFoundException('Incident not found');

    const events = await this.prisma.incidentEvent.findMany({
      where: { incidentId: id },
      orderBy: { createdAt: 'desc' },
    });

    return { ...incident, events };
  }

  async create(data: any, organizationId: string) {
    const facility = await this.prisma.facility.findFirst({
      where: {
        organizationId,
        ...(typeof data.facilityId === 'string' ? { id: data.facilityId } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });
    if (!facility) throw new NotFoundException('No facility found in this organization');

    const incident = await this.prisma.incident.create({
      data: {
        facilityId: facility.id,
        title: data.title,
        description: data.description,
        severity: data.severity,
        category: data.category,
        status: 'DETECTED',
      },
    });

    await this.prisma.incidentEvent.create({
      data: {
        incidentId: incident.id,
        eventType: 'CREATED',
        description: 'Incident created',
      },
    });

    return incident;
  }

  async addComment(
    id: string,
    comment: string,
    authorId: string,
    organizationId: string,
  ) {
    const incident = await this.prisma.incident.findFirst({
      where: { id, facility: { is: { organizationId } } },
      select: { id: true },
    });
    if (!incident) throw new NotFoundException('Incident not found');

    const author = await this.prisma.user.findFirst({
      where: { id: authorId, organizationId },
      select: { name: true },
    });
    if (!author) throw new NotFoundException('User not found');

    return this.prisma.incidentEvent.create({
      data: {
        incidentId: incident.id,
        eventType: 'COMMENT',
        description: `${author.name}: ${comment}`,
      },
    });
  }

  async updateStatus(id: string, status: string, organizationId: string) {
    const existing = await this.prisma.incident.findFirst({
      where: { id, facility: { is: { organizationId } } },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Incident not found');

    const incident = await this.prisma.incident.update({
      where: { id: existing.id },
      data: { status: status as any },
    });

    await this.prisma.incidentEvent.create({
      data: {
        incidentId: id,
        eventType: 'STATUS_CHANGE',
        description: 'Status changed to ' + status,
      },
    });

    return incident;
  }
}
