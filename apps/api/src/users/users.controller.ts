import { Controller, Get, Post, Body, Param, Put, Req, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll(@Req() req: AuthenticatedRequest) {
    return this.usersService.findAll(req.user.orgId);
  }

  @Post()
  async create(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.usersService.create(body, req.user.orgId, req.user.sub);
  }

  @Get('roles')
  async getRoles(@Req() req: AuthenticatedRequest) {
    return this.usersService.getRoles(req.user.orgId);
  }

  @Post('roles')
  async createRole(@Body() body: any, @Req() req: AuthenticatedRequest) {
    return this.usersService.createRole(body, req.user.orgId);
  }

  @Get('permissions')
  async getPermissions() {
    return this.usersService.getPermissions();
  }

  @Put('roles/:id/permissions')
  async assignPermissions(
    @Param('id') id: string,
    @Body('permissionIds') permissionIds: string[],
    @Req() req: AuthenticatedRequest,
  ) {
    return this.usersService.assignPermissions(
      id,
      permissionIds,
      req.user.orgId,
      req.user.sub,
    );
  }
}
