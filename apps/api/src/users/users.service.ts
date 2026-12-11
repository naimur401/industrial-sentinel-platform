import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string) {
    const users = await this.prisma.user.findMany({
      where: { organizationId },
      include: {
        userRoles: {
          include: {
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return users.map(user => {
      const { passwordHash, ...rest } = user;
      return rest;
    });
  }

  async create(data: any, organizationId: string, actorUserId: string) {
    const existing = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await this.prisma.$transaction(async (transaction) => {
      if (data.roleId) {
        const role = await transaction.role.findFirst({
          where: { id: data.roleId, organizationId },
          select: {
            id: true,
            rolePermissions: { select: { permissionId: true } },
          },
        });
        if (!role) throw new NotFoundException('Role not found in this organization');
        await this.assertCanGrantPermissions(
          transaction,
          actorUserId,
          organizationId,
          role.rolePermissions.map(({ permissionId }) => permissionId),
        );
      }

      const createdUser = await transaction.user.create({
        data: {
          organizationId,
          name: data.name,
          email: data.email,
          passwordHash,
          status: 'ACTIVE',
        },
      });

      if (data.roleId) {
        await transaction.userRole.create({
          data: { userId: createdUser.id, roleId: data.roleId },
        });
      }

      return createdUser;
    });

    const { passwordHash: _, ...result } = user;
    return result;
  }

  async getRoles(organizationId: string) {
    return this.prisma.role.findMany({
      where: { organizationId },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
        _count: {
          select: {
            userRoles: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createRole(data: any, organizationId: string) {
    const role = await this.prisma.role.create({
      data: {
        organizationId,
        name: data.name,
        isSystem: false,
      },
    });

    return role;
  }

  async getPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [{ resource: 'asc' }, { action: 'asc' }],
    });
  }

  async assignPermissions(
    roleId: string,
    permissionIds: string[],
    organizationId: string,
    actorUserId: string,
  ) {
    if (!Array.isArray(permissionIds) || permissionIds.some((id) => typeof id !== 'string')) {
      throw new BadRequestException('permissionIds must be an array of permission IDs');
    }

    const uniquePermissionIds = [...new Set(permissionIds)];

    await this.prisma.$transaction(async (transaction) => {
      const role = await transaction.role.findFirst({
        where: { id: roleId, organizationId },
        select: { id: true, isSystem: true },
      });
      if (!role) throw new NotFoundException('Role not found');
      if (role.isSystem) {
        throw new ForbiddenException('System role permissions cannot be changed');
      }

      const permissionCount = await transaction.permission.count({
        where: { id: { in: uniquePermissionIds } },
      });
      if (permissionCount !== uniquePermissionIds.length) {
        throw new NotFoundException('One or more permissions were not found');
      }

      await this.assertCanGrantPermissions(
        transaction,
        actorUserId,
        organizationId,
        uniquePermissionIds,
      );

      await transaction.rolePermission.deleteMany({ where: { roleId } });
      if (uniquePermissionIds.length) {
        await transaction.rolePermission.createMany({
          data: uniquePermissionIds.map((permissionId) => ({ roleId, permissionId })),
          skipDuplicates: true,
        });
      }
    });

    return { message: 'Permissions updated successfully' };
  }

  private async assertCanGrantPermissions(
    transaction: Prisma.TransactionClient,
    actorUserId: string,
    organizationId: string,
    permissionIds: string[],
  ) {
    const actor = await transaction.user.findFirst({
      where: { id: actorUserId, organizationId, status: 'ACTIVE' },
      select: {
        userRoles: {
          where: { role: { is: { organizationId } } },
          select: {
            role: {
              select: {
                rolePermissions: { select: { permissionId: true } },
              },
            },
          },
        },
      },
    });
    if (!actor) throw new ForbiddenException('Cannot grant permissions for this user');

    const actorPermissionIds = new Set(
      actor.userRoles.flatMap((userRole) =>
        userRole.role.rolePermissions.map(({ permissionId }) => permissionId),
      ),
    );
    if (permissionIds.some((permissionId) => !actorPermissionIds.has(permissionId))) {
      throw new ForbiddenException('Cannot grant permissions you do not have');
    }
  }
}
