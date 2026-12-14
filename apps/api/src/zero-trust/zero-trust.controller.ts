import { Controller, Get, Post, Patch, Param, Body, Req, UseGuards } from '@nestjs/common';
import { ZeroTrustService } from './zero-trust.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { AuthenticatedRequest } from '../auth/auth.types';

@Controller('zero-trust')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ZeroTrustController {
  constructor(private readonly zeroTrustService: ZeroTrustService) {}

  @Get('policies')
  async getAllPolicies(@Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.getAllPolicies(req.user.orgId);
  }

  @Post('policies')
  async createPolicy(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.createPolicy(req.user.orgId, body);
  }

  @Patch('policies/:id/toggle')
  async togglePolicy(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.togglePolicy(req.user.orgId, id);
  }

  @Post('evaluate')
  async evaluateAccess(@Body() body: { userId?: string; resource: string; action: string }, @Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.evaluateAccess(req.user.orgId, req.user.sub, body);
  }

  @Get('decisions')
  async getDecisions(@Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.getDecisions(req.user.orgId);
  }

  @Get('decisions/stats')
  async getDecisionStats(@Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.getDecisionStats(req.user.orgId);
  }

  @Get('devices')
  async getAllDevices(@Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.getAllDevices(req.user.orgId);
  }

  @Post('devices')
  async createDevice(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.createDevice(req.user.orgId, req.user.sub, body);
  }

  @Patch('devices/:id/trust')
  async updateDeviceTrust(@Param('id') id: string, @Body('trustStatus') trustStatus: string, @Req() req: AuthenticatedRequest) {
    return this.zeroTrustService.updateDeviceTrust(req.user.orgId, id, trustStatus);
  }
}