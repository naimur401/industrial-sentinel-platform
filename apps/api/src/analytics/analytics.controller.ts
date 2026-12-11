import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('analytics')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('asset-health')
  async getAssetHealthTrend(@Req() req: AuthenticatedRequest) {
    return this.analyticsService.getAssetHealthTrend(req.user.orgId);
  }

  @Get('incident-stats')
  async getIncidentStats(@Req() req: AuthenticatedRequest) {
    return this.analyticsService.getIncidentStats(req.user.orgId);
  }

  @Get('threat-trend')
  async getThreatTrend(@Req() req: AuthenticatedRequest) {
    return this.analyticsService.getThreatTrend(req.user.orgId);
  }

  @Get('maintenance-costs')
  async getMaintenanceCosts(@Req() req: AuthenticatedRequest) {
    return this.analyticsService.getMaintenanceCosts(req.user.orgId);
  }
}
