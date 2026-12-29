import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async getOrganization(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    return {
      id: org?.id,
      name: org?.name || '',
      timezone: (org as any)?.timezone || 'UTC',
      language: (org as any)?.language || 'en',
      dateFormat: (org as any)?.dateFormat || 'YYYY-MM-DD',
    };
  }

  async updateOrganization(organizationId: string, data: any) {
    return this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        name: data.name,
        timezone: data.timezone,
        language: data.language,
        dateFormat: data.dateFormat,
      },
    });
  }

  async getSystemSettings(organizationId: string) {
    const existing = await this.prisma.systemSetting.findUnique({ where: { organizationId } });
    if (existing) return existing;
    return this.prisma.systemSetting.create({
      data: {
        organizationId,
        mfaRequired: false,
        sessionTimeoutMinutes: 60,
        loginRateLimitPerMinute: 10,
        emailNotifications: true,
        incidentNotifications: true,
        threatNotifications: true,
        dataRetentionDays: 90,
        logRetentionDays: 180,
        temperatureThreshold: 85,
        vibrationThreshold: 12,
        pressureThreshold: 150,
        cpuThreshold: 85,
        memoryThreshold: 90,
        diskThreshold: 85,
      },
    });
  }

  async updateSystemSettings(organizationId: string, data: any) {
    return this.prisma.systemSetting.upsert({
      where: { organizationId },
      update: {
        mfaRequired: data.mfaRequired,
        sessionTimeoutMinutes: data.sessionTimeoutMinutes,
        loginRateLimitPerMinute: data.loginRateLimitPerMinute,
        emailNotifications: data.emailNotifications,
        incidentNotifications: data.incidentNotifications,
        threatNotifications: data.threatNotifications,
        dataRetentionDays: data.dataRetentionDays,
        logRetentionDays: data.logRetentionDays,
        temperatureThreshold: data.temperatureThreshold,
        vibrationThreshold: data.vibrationThreshold,
        pressureThreshold: data.pressureThreshold,
        cpuThreshold: data.cpuThreshold,
        memoryThreshold: data.memoryThreshold,
        diskThreshold: data.diskThreshold,
      },
      create: {
        organizationId,
        mfaRequired: data.mfaRequired,
        sessionTimeoutMinutes: data.sessionTimeoutMinutes,
        loginRateLimitPerMinute: data.loginRateLimitPerMinute,
        emailNotifications: data.emailNotifications,
        incidentNotifications: data.incidentNotifications,
        threatNotifications: data.threatNotifications,
        dataRetentionDays: data.dataRetentionDays,
        logRetentionDays: data.logRetentionDays,
        temperatureThreshold: data.temperatureThreshold,
        vibrationThreshold: data.vibrationThreshold,
        pressureThreshold: data.pressureThreshold,
        cpuThreshold: data.cpuThreshold,
        memoryThreshold: data.memoryThreshold,
        diskThreshold: data.diskThreshold,
      },
    });
  }
}