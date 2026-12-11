import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { AuthenticatedRequest } from '../auth/auth.types';

@Controller('reports')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  async getSummary(@Req() req: AuthenticatedRequest) {
    return this.reportsService.getSummary(req.user.orgId);
  }

  @Get('assets')
  async getAssetReport(@Req() req: AuthenticatedRequest) {
    return this.reportsService.getAssetReport(req.user.orgId);
  }

  @Get('incidents')
  async getIncidentReport(@Req() req: AuthenticatedRequest) {
    return this.reportsService.getIncidentReport(req.user.orgId);
  }

  @Get('security')
  async getSecurityReport(@Req() req: AuthenticatedRequest) {
    return this.reportsService.getSecurityReport(req.user.orgId);
  }

  @Get('infrastructure')
  async getInfrastructureReport(@Req() req: AuthenticatedRequest) {
    return this.reportsService.getInfrastructureReport(req.user.orgId);
  }
}
