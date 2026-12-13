import { Injectable, UnauthorizedException, BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { jwtSecret } from './jwt-auth.guard';
import { generateSecret, otpauthUrl, verifyTotp } from './totp';
import { decryptSecret, encryptSecret } from './mfa-crypto';

const MFA_MAX_ATTEMPTS = 5;
const MFA_LOCK_MINUTES = 15;
const MFA_ISSUER = 'Industrial Sentinel';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const mfaTokenSecret = () => jwtSecret() + ':mfa';
const normalizeCode = (code: unknown) => String(code ?? '').replace(/[\s-]/g, '').toLowerCase();

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    if (typeof email !== 'string' || typeof pass !== 'string') return null;
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user && user.status === 'ACTIVE' && await bcrypt.compare(pass, user.passwordHash)) {
      const { passwordHash, mfaSecret, mfaRecoveryCodes, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    if (user.mfaEnabled) {
      // No real access token yet: only a short-lived token that can be exchanged at /auth/verify-mfa.
      const mfaToken = this.jwtService.sign(
        { sub: user.id, purpose: 'mfa' },
        { secret: mfaTokenSecret(), expiresIn: '5m' },
      );
      return { mfaRequired: true, mfaToken };
    }
    return this.issueSession(user);
  }

  private issueSession(user: any) {
    const payload = { email: user.email, sub: user.id, orgId: user.organizationId };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        organizationId: user.organizationId,
      },
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, mfaEnabled: true, status: true, createdAt: true },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return user;
  }

  async updateProfile(userId: string, data: any) {
    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.email) updateData.email = data.email;

    return this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: { id: true, name: true, email: true },
    });
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    this.checkNewPassword(newPassword);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    const isValid = await bcrypt.compare(String(oldPassword ?? ''), user.passwordHash);
    if (!isValid) throw new BadRequestException('Current password is incorrect');

    const newHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    return { message: 'Password changed successfully' };
  }

  async forgotPassword(email: string) {
    if (typeof email !== 'string' || !email) throw new BadRequestException('Email is required');
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (user) {
      // The key includes the current password hash, so the link stops working after one use.
      const token = this.jwtService.sign(
        { sub: user.id },
        { secret: jwtSecret() + user.passwordHash, expiresIn: '15m' },
      );
      // No email service yet: show the link in the server console, never in production.
      if (process.env.NODE_ENV !== 'production') {
        console.log(`Password reset link: http://localhost:3001/reset-password?token=${token}`);
      }
    }

    // Same answer for known and unknown emails.
    return { message: 'If the email exists, a reset link has been sent' };
  }

  async resetPassword(token: string, newPassword: string) {
    const invalid = () => new BadRequestException('Invalid or expired token');
    this.checkNewPassword(newPassword);
    if (typeof token !== 'string') throw invalid();

    const decoded: any = this.jwtService.decode(token);
    if (typeof decoded?.sub !== 'string') throw invalid();

    const user = await this.prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user) throw invalid();

    try {
      this.jwtService.verify(token, { secret: jwtSecret() + user.passwordHash });
    } catch {
      throw invalid();
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    return { message: 'Password reset successfully' };
  }

  // ---- MFA (TOTP, RFC 6238) ----

  async verifyMFA(mfaToken: string, code: string) {
    const bad = () => new UnauthorizedException('Invalid or expired MFA session');
    if (typeof mfaToken !== 'string') throw bad();

    let decoded: any;
    try {
      decoded = await this.jwtService.verifyAsync(mfaToken, { secret: mfaTokenSecret() });
    } catch {
      throw bad();
    }
    if (decoded?.purpose !== 'mfa' || typeof decoded.sub !== 'string') throw bad();

    const user = await this.prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user || user.status !== 'ACTIVE' || !user.mfaEnabled || !user.mfaSecret) throw bad();

    if (user.mfaLockedUntil && user.mfaLockedUntil > new Date()) {
      throw new HttpException('Too many failed attempts. Try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const submitted = normalizeCode(code);
    let ok = verifyTotp(decryptSecret(user.mfaSecret), submitted);
    let usedRecoveryHash: string | null = null;
    if (!ok) {
      const hash = sha256(submitted);
      if (user.mfaRecoveryCodes.includes(hash)) {
        ok = true;
        usedRecoveryHash = hash;
      }
    }

    if (!ok) {
      const attempts = user.mfaFailedAttempts + 1;
      const lock = attempts >= MFA_MAX_ATTEMPTS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          mfaFailedAttempts: lock ? 0 : attempts,
          mfaLockedUntil: lock ? new Date(Date.now() + MFA_LOCK_MINUTES * 60_000) : null,
        },
      });
      throw new UnauthorizedException('Invalid MFA code');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        mfaFailedAttempts: 0,
        mfaLockedUntil: null,
        ...(usedRecoveryHash
          ? { mfaRecoveryCodes: user.mfaRecoveryCodes.filter((c) => c !== usedRecoveryHash) }
          : {}),
      },
    });

    return this.issueSession(user);
  }

  async mfaSetup(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    if (user.mfaEnabled) throw new BadRequestException('MFA is already enabled');

    const secret = generateSecret();
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaSecret: encryptSecret(secret) },
    });
    return { secret, otpauthUrl: otpauthUrl(MFA_ISSUER, user.email, secret) };
  }

  async mfaEnable(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    if (user.mfaEnabled) throw new BadRequestException('MFA is already enabled');
    if (!user.mfaSecret) throw new BadRequestException('Run MFA setup first');

    if (!verifyTotp(decryptSecret(user.mfaSecret), normalizeCode(code))) {
      throw new BadRequestException('Invalid code');
    }

    const codes = Array.from({ length: 8 }, () => randomBytes(5).toString('hex'));
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        mfaEnabled: true,
        mfaFailedAttempts: 0,
        mfaLockedUntil: null,
        mfaRecoveryCodes: codes.map(sha256),
      },
    });
    // Shown once. Only hashes are stored.
    return { enabled: true, recoveryCodes: codes.map((c) => c.slice(0, 5) + '-' + c.slice(5)) };
  }

  async mfaDisable(userId: string, password: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    if (!user.mfaEnabled || !user.mfaSecret) throw new BadRequestException('MFA is not enabled');

    const passwordOk = await bcrypt.compare(String(password ?? ''), user.passwordHash);
    if (!passwordOk || !verifyTotp(decryptSecret(user.mfaSecret), normalizeCode(code))) {
      throw new BadRequestException('Invalid password or code');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        mfaEnabled: false,
        mfaSecret: null,
        mfaRecoveryCodes: [],
        mfaFailedAttempts: 0,
        mfaLockedUntil: null,
      },
    });
    return { enabled: false };
  }

  private checkNewPassword(password: string) {
    if (typeof password !== 'string' || password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }
  }
}