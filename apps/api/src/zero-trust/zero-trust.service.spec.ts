import { Test, TestingModule } from '@nestjs/testing';
import { ZeroTrustService } from './zero-trust.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ZeroTrustService', () => {
  let service: ZeroTrustService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ZeroTrustService, { provide: PrismaService, useValue: {} }],
    }).compile();

    service = module.get<ZeroTrustService>(ZeroTrustService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

