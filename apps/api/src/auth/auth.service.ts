import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { jwtSecret } from './jwt-auth.guard';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    if (typeof email !== 'string' || typeof pass !== 'string') return null;
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user && await bcrypt.compare(pass, user.passwordHash)) {
      const { passwordHash, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id, orgId: user.organizationId };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        organizationId: user.organizationId,
      }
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

  async verifyMFA(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    // TODO: still a demo check. Real TOTP comes in the next step.
    if (code !== '123456') {
      throw new UnauthorizedException('Invalid MFA code');
    }

    return {
      message: 'MFA verified successfully',
      verified: true,
    };
  }

  private checkNewPassword(password: string) {
    if (typeof password !== 'string' || password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }
  }
}