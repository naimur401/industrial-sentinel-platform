import { Test, TestingModule } from '@nestjs/testing';
import { ModelsService } from './models.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ModelsService', () => {
  let service: ModelsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ModelsService, { provide: PrismaService, useValue: {} }],
    }).compile();

    service = module.get<ModelsService>(ModelsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

