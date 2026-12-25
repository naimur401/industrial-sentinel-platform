import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { SecurityService } from './security.service';
import { SecurityController } from './security.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule, HttpModule],
  controllers: [SecurityController],
  providers: [SecurityService],
})
export class SecurityModule {}
