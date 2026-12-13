import { Controller, Post, Body, Get, Patch, UnauthorizedException, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  async login(@Body() body: any) {
    const user = await this.authService.validateUser(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.authService.login(user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile/:userId')
  async getProfile(@Req() req: any) {
    return this.authService.getProfile(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profile/:userId')
  async updateProfile(@Body() body: any, @Req() req: any) {
    return this.authService.updateProfile(req.user.sub, body);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('password')
  async changePassword(@Body() body: any, @Req() req: any) {
    return this.authService.changePassword(req.user.sub, body.oldPassword, body.newPassword);
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post('forgot-password')
  async forgotPassword(@Body('email') email: string) {
    return this.authService.forgotPassword(email);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('reset-password')
  async resetPassword(@Body() body: { token: string; newPassword: string }) {
    return this.authService.resetPassword(body.token, body.newPassword);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('verify-mfa')
  async verifyMFA(@Body() body: { mfaToken: string; code: string }) {
    return this.authService.verifyMFA(body.mfaToken, body.code);
  }

  @UseGuards(JwtAuthGuard)
  @Post('mfa/setup')
  async mfaSetup(@Req() req: any) {
    return this.authService.mfaSetup(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('mfa/enable')
  async mfaEnable(@Body() body: { code: string }, @Req() req: any) {
    return this.authService.mfaEnable(req.user.sub, body.code);
  }

  @UseGuards(JwtAuthGuard)
  @Post('mfa/disable')
  async mfaDisable(@Body() body: { password: string; code: string }, @Req() req: any) {
    return this.authService.mfaDisable(req.user.sub, body.password, body.code);
  }
}