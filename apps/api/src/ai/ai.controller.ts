import { Controller, Post, Param, Get, Req, UseGuards } from '@nestjs/common';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('ai')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('predict/:assetId')
  async predict(@Param('assetId') assetId: string, @Req() req: AuthenticatedRequest) {
    return this.aiService.predictRUL(assetId, req.user.orgId);
  }

  @Get('predictions')
  async getPredictions(@Req() req: AuthenticatedRequest) {
    return this.aiService.getLatestPredictions(req.user.orgId);
  }
}
