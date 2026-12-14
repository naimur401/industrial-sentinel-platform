import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DeviceTrustLevel, computeRisk, decisionFor } from './risk';

const TRUST_LEVELS: DeviceTrustLevel[] = ['TRUSTED', 'UNKNOWN', 'UNTRUSTED', 'BLOCKED'];
const SEVERITY_ORDER: Record<string, number> = { TRUSTED: 0, UNKNOWN: 1, UNTRUSTED: 2, BLOCKED: 3 };
const DAY_MS = 86_400_000;

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

@Injectable()
export class ZeroTrustService {
  constructor(private prisma: PrismaService) {}

  private async requireUser(organizationId: string, userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, organizationId }, select: { id: true } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async getAllPolicies(organizationId: string) {
    return this.prisma.accessPolicy.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' } });
  }

  async createPolicy(organizationId: string, data: any) {
    if (!isText(data?.name) || !isText(data?.resource) || !isText(data?.action)) {
      throw new BadRequestException('name, resource and action are required');
    }
    return this.prisma.accessPolicy.create({
      data: {
        organizationId,
        name: data.name,
        description: data.description,
        resource: data.resource,
        action: data.action,
        conditions: data.conditions || {},
        enabled: true,
      },
    });
  }

  async togglePolicy(organizationId: string, id: string) {
    const policy = await this.prisma.accessPolicy.findFirst({ where: { id, organizationId } });
    if (!policy) throw new NotFoundException('Policy not found');
    return this.prisma.accessPolicy.update({ where: { id }, data: { enabled: !policy.enabled } });
  }

  // The risk score is computed here. A score sent by the client is ignored.
  async evaluateAccess(organizationId: string, callerId: string, body: { userId?: string; resource: string; action: string }) {
    if (!isText(body?.resource) || !isText(body?.action)) {
      throw new BadRequestException('resource and action are required');
    }
    const targetId = body.userId ?? callerId;
    await this.requireUser(organizationId, targetId);

    const devices = await this.prisma.device.findMany({ where: { userId: targetId, organizationId } });
    let deviceTrust: DeviceTrustLevel | null = null;
    for (const d of devices) {
      const level = d.trustStatus as DeviceTrustLevel;
      if (deviceTrust === null || SEVERITY_ORDER[level] > SEVERITY_ORDER[deviceTrust]) deviceTrust = level;
    }

    const recentSevereThreats = await this.prisma.threatEvent.count({
      where: {
        organizationId,
        severity: { in: ['HIGH', 'CRITICAL'] },
        createdAt: { gte: new Date(Date.now() - DAY_MS) },
      },
    });

    const { score, factors } = computeRisk({
      deviceTrust,
      hourUtc: new Date().getUTCHours(),
      action: body.action,
      recentSevereThreats,
    });

    return this.prisma.accessDecision.create({
      data: {
        organizationId,
        userId: targetId,
        resource: body.resource,
        action: body.action,
        riskScore: score,
        decision: decisionFor(score),
        reason: 'Risk factors: ' + (factors.length ? factors.join(', ') : 'none'),
      },
    });
  }

  async getDecisions(organizationId: string) {
    return this.prisma.accessDecision.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  async getDecisionStats(organizationId: string) {
    const groups = await this.prisma.accessDecision.groupBy({
      by: ['decision'],
      where: { organizationId },
      _count: true,
    });
    const count = (name: string) => groups.find((g) => g.decision === name)?._count ?? 0;
    return {
      total: groups.reduce((sum, g) => sum + g._count, 0),
      allow: count('ALLOW'),
      deny: count('DENY'),
      requireMfa: count('REQUIRE_MFA'),
      requireVerification: count('REQUIRE_VERIFICATION'),
    };
  }

  async getAllDevices(organizationId: string) {
    return this.prisma.device.findMany({ where: { organizationId }, orderBy: { lastActivity: 'desc' } });
  }

  async createDevice(organizationId: string, callerId: string, data: any) {
    if (!isText(data?.deviceFingerprint) || !isText(data?.name)) {
      throw new BadRequestException('deviceFingerprint and name are required');
    }
    const userId = data.userId ?? callerId;
    await this.requireUser(organizationId, userId);
    const trust = data.trustStatus ?? 'UNKNOWN';
    if (!TRUST_LEVELS.includes(trust)) throw new BadRequestException('Invalid trustStatus');

    return this.prisma.device.create({
      data: {
        organizationId,
        userId,
        deviceFingerprint: data.deviceFingerprint,
        name: data.name,
        os: data.os,
        browser: data.browser,
        trustStatus: trust,
      },
    });
  }

  async updateDeviceTrust(organizationId: string, id: string, trustStatus: string) {
    if (!TRUST_LEVELS.includes(trustStatus as DeviceTrustLevel)) throw new BadRequestException('Invalid trustStatus');
    const device = await this.prisma.device.findFirst({ where: { id, organizationId }, select: { id: true } });
    if (!device) throw new NotFoundException('Device not found');
    return this.prisma.device.update({
      where: { id },
      data: { trustStatus: trustStatus as any, lastActivity: new Date() },
    });
  }
}