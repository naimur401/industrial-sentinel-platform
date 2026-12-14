import { Test, TestingModule } from '@nestjs/testing';
import { ZeroTrustController } from './zero-trust.controller';
import { ZeroTrustService } from './zero-trust.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

describe('ZeroTrustController', () => {
  let controller: ZeroTrustController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ZeroTrustController],
      providers: [{ provide: ZeroTrustService, useValue: {} }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<ZeroTrustController>(ZeroTrustController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});