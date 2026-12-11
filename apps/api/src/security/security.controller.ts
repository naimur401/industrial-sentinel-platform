import { Controller, Get, Param, Patch, Body, Req, UseGuards } from '@nestjs/common';
import { SecurityService } from './security.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('security')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SecurityController {
  constructor(private readonly securityService: SecurityService) {}

  @Get('threats')
  async getAllThreats(@Req() req: AuthenticatedRequest) {
    return this.securityService.getAllThreats(req.user.orgId);
  }

  @Get('stats')
  async getStats(@Req() req: AuthenticatedRequest) {
    return this.securityService.getStats(req.user.orgId);
  }

  @Get('threats/:id')
  async findOne(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.securityService.findOne(id, req.user.orgId);
  }

  @Patch('threats/:id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.securityService.updateStatus(id, status, req.user.orgId);
  }

  @Patch('threats/:id/notes')
  async updateNotes(
    @Param('id') id: string,
    @Body('notes') notes: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.securityService.updateNotes(id, notes, req.user.orgId);
  }

  @Get('network-monitoring')
  async getNetworkMonitoring() {
    return this.securityService.getNetworkMonitoring();
  }
}
