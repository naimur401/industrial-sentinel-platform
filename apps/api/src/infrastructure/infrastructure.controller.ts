import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { InfrastructureService } from './infrastructure.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('infrastructure')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class InfrastructureController {
  constructor(private readonly infrastructureService: InfrastructureService) {}

  @Get('servers')
  async getAllServers() {
    return this.infrastructureService.getAllServers();
  }

  @Get('servers/stats')
  async getServerStats() {
    return this.infrastructureService.getServerStats();
  }

  @Get('servers/:id')
  async getServerDetails(@Param('id') id: string) {
    return this.infrastructureService.getServerDetails(id);
  }

  @Post('servers')
  async createServer(@Body() body: any) {
    return this.infrastructureService.createServer(body);
  }

  @Get('network-health')
  async getNetworkHealth() {
    return this.infrastructureService.getNetworkHealth();
  }

  @Get('system-logs')
  async getSystemLogs() {
    return this.infrastructureService.getSystemLogs();
  }
}
