import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ZeroTrustService } from './zero-trust.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ZeroTrustService organization isolation', () => {
  let service: ZeroTrustService;
  const prisma = {
    user: { findFirst: jest.fn() },
    accessPolicy: { findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(async ({ data }: any) => data), update: jest.fn() },
    accessDecision: { findMany: jest.fn(), groupBy: jest.fn(), create: jest.fn(async ({ data }: any) => data) },
    device: { findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(async ({ data }: any) => data), update: jest.fn() },
    threatEvent: { count: jest.fn() },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [ZeroTrustService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<ZeroTrustService>(ZeroTrustService);
  });

  it('lists only the caller organization', async () => {
    prisma.accessPolicy.findMany.mockResolvedValue([]);
    prisma.accessDecision.findMany.mockResolvedValue([]);
    prisma.device.findMany.mockResolvedValue([]);
    await service.getAllPolicies('org-A');
    await service.getDecisions('org-A');
    await service.getAllDevices('org-A');
    expect(prisma.accessPolicy.findMany.mock.calls[0][0].where).toEqual({ organizationId: 'org-A' });
    expect(prisma.accessDecision.findMany.mock.calls[0][0].where).toEqual({ organizationId: 'org-A' });
    expect(prisma.device.findMany.mock.calls[0][0].where).toEqual({ organizationId: 'org-A' });
  });

  it('cannot toggle another organization policy', async () => {
    prisma.accessPolicy.findFirst.mockResolvedValue(null);
    await expect(service.togglePolicy('org-A', 'policy-of-org-B')).rejects.toThrow(NotFoundException);
    expect(prisma.accessPolicy.findFirst.mock.calls[0][0].where).toEqual({ id: 'policy-of-org-B', organizationId: 'org-A' });
    expect(prisma.accessPolicy.update).not.toHaveBeenCalled();
  });

  it('cannot change trust of another organization device', async () => {
    prisma.device.findFirst.mockResolvedValue(null);
    await expect(service.updateDeviceTrust('org-A', 'device-of-org-B', 'TRUSTED')).rejects.toThrow(NotFoundException);
    expect(prisma.device.update).not.toHaveBeenCalled();
  });

  it('rejects an invalid trust status before touching the database', async () => {
    await expect(service.updateDeviceTrust('org-A', 'd', 'SUPER_TRUSTED')).rejects.toThrow(BadRequestException);
    expect(prisma.device.findFirst).not.toHaveBeenCalled();
  });

  it('cannot register a device for a user in another organization', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(
      service.createDevice('org-A', 'me', { userId: 'user-of-org-B', deviceFingerprint: 'fp', name: 'laptop' }),
    ).rejects.toThrow(NotFoundException);
    expect(prisma.device.create).not.toHaveBeenCalled();
  });

  it('stores the caller organization on new policies', async () => {
    const policy: any = await service.createPolicy('org-A', { name: 'n', resource: 'asset', action: 'read' });
    expect(policy.organizationId).toBe('org-A');
  });

  it('cannot evaluate a user from another organization', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(
      service.evaluateAccess('org-A', 'me', { userId: 'user-of-org-B', resource: 'asset', action: 'read' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('ignores a client supplied risk score', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'me' });
    prisma.device.findMany.mockResolvedValue([{ trustStatus: 'TRUSTED' }, { trustStatus: 'BLOCKED' }]);
    prisma.threatEvent.count.mockResolvedValue(0);
    const body: any = { resource: 'asset', action: 'read', riskScore: 0 };
    const decision: any = await service.evaluateAccess('org-A', 'me', body);
    expect(decision.decision).toBe('DENY');
    expect(decision.riskScore).toBeGreaterThanOrEqual(80);
    expect(decision.organizationId).toBe('org-A');
  });

  it('sums stats from grouped counts', async () => {
    prisma.accessDecision.groupBy.mockResolvedValue([
      { decision: 'ALLOW', _count: 5 },
      { decision: 'DENY', _count: 2 },
    ]);
    const stats = await service.getDecisionStats('org-A');
    expect(stats).toEqual({ total: 7, allow: 5, deny: 2, requireMfa: 0, requireVerification: 0 });
  });
});