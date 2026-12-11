import { Controller, Get, Post, Patch, Param, Body, Req, UseGuards } from '@nestjs/common';
import { MaintenanceService } from './maintenance.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { AuthenticatedRequest } from '../auth/auth.types';

@Controller('maintenance')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Get()
  async findAll(@Req() req: AuthenticatedRequest) {
    return this.maintenanceService.findAll(req.user.orgId);
  }

  @Get('stats')
  async getStats(@Req() req: AuthenticatedRequest) {
    return this.maintenanceService.getStats(req.user.orgId);
  }

  @Post()
  async create(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.maintenanceService.create(body, req.user.orgId);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.maintenanceService.updateStatus(id, status, req.user.orgId);
  }
}
