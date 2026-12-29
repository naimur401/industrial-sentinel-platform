import { Controller, Get, Patch, Body, Req, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';

@Controller()
@UseGuards(JwtAuthGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('organizations/current')
  async getOrganization(@Req() req: AuthenticatedRequest) {
    return this.settingsService.getOrganization(req.user.orgId);
  }

  @Patch('organizations/current')
  async updateOrganization(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.settingsService.updateOrganization(req.user.orgId, body);
  }

  @Get('settings/system')
  async getSystemSettings(@Req() req: AuthenticatedRequest) {
    return this.settingsService.getSystemSettings(req.user.orgId);
  }

  @Patch('settings/system')
  async updateSystemSettings(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.settingsService.updateSystemSettings(req.user.orgId, body);
  }
}