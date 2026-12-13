import { Test, TestingModule } from '@nestjs/testing';
import { createHash } from 'crypto';
import { HttpException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { base32Decode, generateSecret, hotp } from './totp';
import { encryptSecret } from './mfa-crypto';

process.env.JWT_SECRET = 'unit-test-jwt-secret-unit-test-jwt-secret';

const currentCode = (secret: string) =>
  hotp(base32Decode(secret), Math.floor(Date.now() / 1000 / 30));

describe('AuthService', () => {
  let service: AuthService;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock_token'),
    verifyAsync: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('should return user without secrets if credentials are valid', async () => {
      const password = 'test123';
      const passwordHash = await bcrypt.hash(password, 10);

      mockPrismaService.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'test@test.com',
        name: 'Test User',
        status: 'ACTIVE',
        passwordHash,
        mfaSecret: 'secret',
        mfaRecoveryCodes: [],
        organizationId: 'org-1',
      });

      const result = await service.validateUser('test@test.com', password);

      expect(result.email).toBe('test@test.com');
      expect(result.passwordHash).toBeUndefined();
      expect(result.mfaSecret).toBeUndefined();
    });

    it('should return null if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      expect(await service.validateUser('notfound@test.com', 'password')).toBeNull();
    });

    it('should return null if password is incorrect', async () => {
      const passwordHash = await bcrypt.hash('correct-password', 10);
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'test@test.com',
        status: 'ACTIVE',
        passwordHash,
      });
      expect(await service.validateUser('test@test.com', 'wrong-password')).toBeNull();
    });

    it('should return null for an inactive account even with the right password', async () => {
      const passwordHash = await bcrypt.hash('test123', 10);
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'test@test.com',
        status: 'INACTIVE',
        passwordHash,
      });
      expect(await service.validateUser('test@test.com', 'test123')).toBeNull();
    });
  });

  describe('login', () => {
    const base = { id: 'user-1', email: 'test@test.com', name: 'Test User', organizationId: 'org-1' };

    it('should return access token and user info when MFA is off', async () => {
      const result: any = await service.login({ ...base, mfaEnabled: false });
      expect(result.access_token).toBe('mock_token');
      expect(result.user.id).toBe('user-1');
    });

    it('should NOT return an access token when MFA is on', async () => {
      const result: any = await service.login({ ...base, mfaEnabled: true });
      expect(result.mfaRequired).toBe(true);
      expect(result.mfaToken).toBe('mock_token');
      expect(result.access_token).toBeUndefined();
    });
  });

  describe('verifyMFA', () => {
    const secret = generateSecret();
    const recovery = 'abcde12345';
    const mfaUser = () => ({
      id: 'user-1',
      email: 'test@test.com',
      name: 'Test User',
      organizationId: 'org-1',
      status: 'ACTIVE',
      mfaEnabled: true,
      mfaSecret: encryptSecret(secret),
      mfaFailedAttempts: 0,
      mfaLockedUntil: null,
      mfaRecoveryCodes: [createHash('sha256').update(recovery).digest('hex')],
    });

    beforeEach(() => {
      mockJwtService.verifyAsync.mockResolvedValue({ sub: 'user-1', purpose: 'mfa' });
    });

    it('rejects an invalid or expired MFA token', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new Error('expired'));
      await expect(service.verifyMFA('bad', '123456')).rejects.toThrow(UnauthorizedException);
    });

    it('rejects a token that is not an MFA token', async () => {
      mockJwtService.verifyAsync.mockResolvedValue({ sub: 'user-1' });
      await expect(service.verifyMFA('tok', currentCode(secret))).rejects.toThrow(UnauthorizedException);
    });

    it('issues a session for a valid TOTP code', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mfaUser());
      const result: any = await service.verifyMFA('tok', currentCode(secret));
      expect(result.access_token).toBe('mock_token');
      expect(result.user.id).toBe('user-1');
    });

    it('rejects the old hardcoded 123456 code', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mfaUser());
      const wrong = currentCode(secret) === '123456' ? '654321' : '123456';
      await expect(service.verifyMFA('tok', wrong)).rejects.toThrow('Invalid MFA code');
    });

    it('counts failed attempts and locks after the fifth', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({ ...mfaUser(), mfaFailedAttempts: 4 });
      const wrong = currentCode(secret) === '000000' ? '000001' : '000000';
      await expect(service.verifyMFA('tok', wrong)).rejects.toThrow(UnauthorizedException);
      const data = mockPrismaService.user.update.mock.calls[0][0].data;
      expect(data.mfaLockedUntil).toBeInstanceOf(Date);
    });

    it('refuses while locked, even with the right code', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({
        ...mfaUser(),
        mfaLockedUntil: new Date(Date.now() + 60_000),
      });
      await expect(service.verifyMFA('tok', currentCode(secret))).rejects.toThrow(HttpException);
    });

    it('accepts a recovery code once and consumes it', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mfaUser());
      const result: any = await service.verifyMFA('tok', 'abcde-12345');
      expect(result.access_token).toBe('mock_token');
      const data = mockPrismaService.user.update.mock.calls[0][0].data;
      expect(data.mfaRecoveryCodes).toEqual([]);
    });
  });
});