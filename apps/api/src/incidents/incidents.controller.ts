import { Controller, Get, Post, Patch, Param, Body, Req, UseGuards } from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('incidents')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get()
  async findAll(@Req() req: AuthenticatedRequest) {
    return this.incidentsService.findAll(req.user.orgId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.incidentsService.findOne(id, req.user.orgId);
  }

  @Post()
  async create(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.incidentsService.create(body, req.user.orgId);
  }

  @Post(':id/comments')
  async addComment(
    @Param('id') id: string,
    @Body() body: { comment: string },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.incidentsService.addComment(id, body.comment, req.user.sub, req.user.orgId);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.incidentsService.updateStatus(id, status, req.user.orgId);
  }
}
