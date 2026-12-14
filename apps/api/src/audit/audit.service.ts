import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GENESIS, LEGACY_HASH, computeEntryHash, verifyChain } from './audit-chain';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async createLog(
    userId: string | null,
    action: string,
    resource: string,
    details?: string,
    organizationId?: string | null,
  ) {
    let orgId = organizationId ?? null;
    if (!orgId && userId) {
      const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { organizationId: true } });
      orgId = user?.organizationId ?? null;
    }
    const lockKey = 'audit:' + (orgId ?? 'none');

    // One writer per chain at a time, otherwise two parallel writes could share a previous hash.
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const last = await tx.auditLog.findFirst({
        where: { organizationId: orgId, entryHash: { not: LEGACY_HASH } },
        orderBy: { createdAt: 'desc' },
      });
      const previousHash = last ? last.entryHash : GENESIS;

      let createdAt = new Date();
      if (last && createdAt <= last.createdAt) createdAt = new Date(last.createdAt.getTime() + 1);

      const entryHash = computeEntryHash(
        { organizationId: orgId, userId, action, resource, details: details ?? null, createdAt },
        previousHash,
      );
      return tx.auditLog.create({
        data: { organizationId: orgId, userId, action, resource, details, createdAt, previousHash, entryHash },
      });
    });
  }

  async getAllLogs(organizationId: string) {
    return this.prisma.auditLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async verifyIntegrity(organizationId: string) {
    const entries = await this.prisma.auditLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'asc' },
    });
    return verifyChain(entries);
  }
}