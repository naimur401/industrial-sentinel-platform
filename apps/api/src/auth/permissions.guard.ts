import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PATH_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedRequest } from './auth.types';

const RESOURCE_BY_CONTROLLER: Record<string, string> = {
  ai: 'ai',
  analytics: 'analytics',
  assets: 'asset',
  facilities: 'facility',
  incidents: 'incident',
  maintenance: 'maintenance',
  notifications: 'notification',
  reports: 'report',
  security: 'security',
  sensors: 'sensor',
  users: 'user',
  audit: 'audit',
  models: 'model',
  infrastructure: 'infrastructure',
  'zero-trust': 'zero-trust',
};

const ACTION_BY_METHOD: Record<string, string> = {
  GET: 'read',
  POST: 'create',
  PUT: 'update',
  PATCH: 'update',
  DELETE: 'delete',
};

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const resourcePath = this.reflector.get<string>(PATH_METADATA, context.getClass());
    const resource = RESOURCE_BY_CONTROLLER[resourcePath ?? ''];
    const action = ACTION_BY_METHOD[request.method];
    if (!resource || !action) {
      throw new ForbiddenException('No permission mapping exists for this endpoint');
    }

    const { sub: userId, orgId: organizationId } = request.user;
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        organizationId,
        status: 'ACTIVE',
        organization: { is: { status: 'ACTIVE' } },
      },
      select: {
        userRoles: {
          where: { role: { is: { organizationId } } },
          select: {
            role: {
              select: {
                rolePermissions: {
                  select: {
                    permission: {
                      select: { resource: true, action: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!user) throw new UnauthorizedException('User or organization is no longer active');

    const granted = user.userRoles.some((userRole) =>
      userRole.role.rolePermissions.some(
        ({ permission }) => permission.resource === resource && permission.action === action,
      ),
    );
    if (!granted) throw new ForbiddenException(`Missing permission: ${resource}.${action}`);

    return true;
  }
}
