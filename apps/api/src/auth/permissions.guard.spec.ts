import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { PATH_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsGuard } from './permissions.guard';

describe('PermissionsGuard', () => {
  class AssetsController {}

  let guard: PermissionsGuard;
  let prisma: { user: { findFirst: jest.Mock } };

  const createContext = (method: string): ExecutionContext => {
    const request = {
      method,
      user: { sub: 'user-1', orgId: 'org-1', email: 'user@example.com' },
    };

    return {
      getClass: () => AssetsController,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    Reflect.defineMetadata(PATH_METADATA, 'assets', AssetsController);
    prisma = { user: { findFirst: jest.fn() } };
    guard = new PermissionsGuard(prisma as unknown as PrismaService, new Reflector());
  });

  it('allows a permission assigned to a role in the authenticated organization', async () => {
    prisma.user.findFirst.mockResolvedValue({
      userRoles: [
        {
          role: {
            rolePermissions: [{ permission: { resource: 'asset', action: 'read' } }],
          },
        },
      ],
    });

    await expect(guard.canActivate(createContext('GET'))).resolves.toBe(true);
    expect(prisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'user-1', organizationId: 'org-1' }),
      }),
    );
  });

  it('rejects a request without the required permission', async () => {
    prisma.user.findFirst.mockResolvedValue({ userRoles: [] });

    await expect(guard.canActivate(createContext('GET'))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects inactive or cross-organization users', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(guard.canActivate(createContext('GET'))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
