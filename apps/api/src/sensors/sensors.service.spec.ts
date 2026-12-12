import { Test, TestingModule } from '@nestjs/testing';
import { SensorsService } from './sensors.service';
import { PrismaService } from '../prisma/prisma.service';

describe('SensorsService', () => {
  let service: SensorsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SensorsService, { provide: PrismaService, useValue: {} }],
    }).compile();

    service = module.get<SensorsService>(SensorsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

