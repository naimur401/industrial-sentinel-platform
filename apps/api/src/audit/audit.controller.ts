import { Controller, Get, Post, Body, Req, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { AuthenticatedRequest } from '../auth/auth.types';

@Controller('audit')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('logs')
  async getAllLogs(@Req() req: AuthenticatedRequest) {
    return this.auditService.getAllLogs(req.user.orgId);
  }

  @Get('verify')
  async verifyIntegrity(@Req() req: AuthenticatedRequest) {
    return this.auditService.verifyIntegrity(req.user.orgId);
  }

  // The actor and organization always come from the token, never from the request body.
  @Post('logs')
  async createLog(@Body() body: { action: string; resource: string; details?: string }, @Req() req: AuthenticatedRequest) {
    return this.auditService.createLog(req.user.sub, body.action, body.resource, body.details, req.user.orgId);
  }
}