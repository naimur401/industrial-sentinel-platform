import { Test, TestingModule } from '@nestjs/testing';
import { AuditService } from './audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { GENESIS, computeEntryHash } from './audit-chain';

describe('AuditService', () => {
  let service: AuditService;
  const tx = {
    $executeRaw: jest.fn(),
    auditLog: {
      findFirst: jest.fn(),
      create: jest.fn(async ({ data }: any) => ({ id: 'new', ...data })),
    },
  };
  const prisma = {
    $transaction: jest.fn(async (cb: any) => cb(tx)),
    user: { findUnique: jest.fn() },
    auditLog: { findMany: jest.fn() },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuditService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<AuditService>(AuditService);
  });

  it('starts a chain at GENESIS and takes the advisory lock', async () => {
    tx.auditLog.findFirst.mockResolvedValue(null);
    const log: any = await service.createLog('user-1', 'login', 'auth', 'ok', 'org-1');
    expect(log.previousHash).toBe(GENESIS);
    expect(log.entryHash).toBe(
      computeEntryHash(
        { organizationId: 'org-1', userId: 'user-1', action: 'login', resource: 'auth', details: 'ok', createdAt: log.createdAt },
        GENESIS,
      ),
    );
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1);
  });

  it('links a new entry to the previous hash and keeps timestamps increasing', async () => {
    const future = new Date(Date.now() + 60_000);
    tx.auditLog.findFirst.mockResolvedValue({ entryHash: 'abc123', createdAt: future });
    const log: any = await service.createLog('user-1', 'logout', 'auth', undefined, 'org-1');
    expect(log.previousHash).toBe('abc123');
    expect(log.createdAt.getTime()).toBeGreaterThan(future.getTime());
  });

  it('chains per organization', async () => {
    tx.auditLog.findFirst.mockResolvedValue(null);
    await service.createLog('user-1', 'a', 'b', undefined, 'org-A');
    expect(tx.auditLog.findFirst.mock.calls[0][0].where.organizationId).toBe('org-A');
  });

  it('derives the organization from the user when none is given', async () => {
    prisma.user.findUnique.mockResolvedValue({ organizationId: 'org-from-user' });
    tx.auditLog.findFirst.mockResolvedValue(null);
    const log: any = await service.createLog('user-1', 'a', 'b');
    expect(log.organizationId).toBe('org-from-user');
  });

  it('reads and verifies only the caller organization', async () => {
    prisma.auditLog.findMany.mockResolvedValue([]);
    await service.getAllLogs('org-A');
    await service.verifyIntegrity('org-A');
    expect(prisma.auditLog.findMany.mock.calls[0][0].where).toEqual({ organizationId: 'org-A' });
    expect(prisma.auditLog.findMany.mock.calls[1][0].where).toEqual({ organizationId: 'org-A' });
  });

  it('reports tampering found in stored rows', async () => {
    const base = { organizationId: 'org-A', userId: 'u', action: 'a', resource: 'r', details: 'd', createdAt: new Date(1000) };
    const h1 = computeEntryHash(base, GENESIS);
    prisma.auditLog.findMany.mockResolvedValue([
      { id: 'row-1', ...base, details: 'changed later', previousHash: GENESIS, entryHash: h1 },
    ]);
    const result = await service.verifyIntegrity('org-A');
    expect(result.valid).toBe(false);
    expect(result.tamperedIds).toEqual(['row-1']);
  });
});