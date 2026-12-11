import { Controller, Get, Post, Patch, Body, Param, Req, UseGuards } from '@nestjs/common';
import { AssetsService } from './assets.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('assets')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  async findAll(@Req() req: AuthenticatedRequest) {
    return this.assetsService.findAll(req.user.orgId);
  }

  @Get('stats')
  async getStats(@Req() req: AuthenticatedRequest) {
    return this.assetsService.getStats(req.user.orgId);
  }

  @Get('criticality-distribution')
  async getCriticalityDistribution(@Req() req: AuthenticatedRequest) {
    return this.assetsService.getCriticalityDistribution(req.user.orgId);
  }

  @Get('recent-activity')
  async getRecentActivity(@Req() req: AuthenticatedRequest) {
    return this.assetsService.getRecentActivity(req.user.orgId);
  }

  @Get('ai-risk-summary')
  async getAIRiskSummary(@Req() req: AuthenticatedRequest) {
    return this.assetsService.getAIRiskSummary(req.user.orgId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.assetsService.findOne(id, req.user.orgId);
  }

  @Post()
  async create(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.assetsService.create(body, req.user.orgId);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.assetsService.update(id, body, req.user.orgId);
  }
}
