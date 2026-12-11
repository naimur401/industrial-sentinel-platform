import { Controller, Get, Post, Body, Param, Req, UseGuards } from '@nestjs/common';
import { SensorsService } from './sensors.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('sensors')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SensorsController {
  constructor(private readonly sensorsService: SensorsService) {}

  @Get()
  async findAll(@Req() req: AuthenticatedRequest) {
    return this.sensorsService.findAll(req.user.orgId);
  }

  @Get('anomalies')
  async getAnomalies(@Req() req: AuthenticatedRequest) {
    return this.sensorsService.getAnomalies(req.user.orgId);
  }

  @Post('detect')
  async detectAnomaly(
    @Body() body: { sensorId: string; value: number },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.sensorsService.detectAndSaveAnomaly(
      body.sensorId,
      body.value,
      req.user.orgId,
    );
  }

  @Get(':id/readings')
  async getReadings(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.sensorsService.getReadings(id, req.user.orgId);
  }
}
