import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MaintenanceService } from './maintenance.service';

describe('MaintenanceService', () => {
  const prisma = {
    asset: {
      findFirst: jest.fn(),
    },
    maintenanceOrder: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };
  let service: MaintenanceService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MaintenanceService(prisma as unknown as PrismaService);
  });

  it('lists only maintenance orders belonging to the organization', async () => {
    prisma.maintenanceOrder.findMany.mockResolvedValue([]);

    await service.findAll('org-1');

    expect(prisma.maintenanceOrder.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { asset: { is: { facility: { is: { organizationId: 'org-1' } } } } },
      }),
    );
  });

  it('does not create an order for an asset outside the organization', async () => {
    prisma.asset.findFirst.mockResolvedValue(null);

    await expect(
      service.create({ assetId: 'asset-1', title: 'Inspect pump' }, 'org-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.maintenanceOrder.create).not.toHaveBeenCalled();
  });

  it('does not update an order outside the organization', async () => {
    prisma.maintenanceOrder.findFirst.mockResolvedValue(null);

    await expect(service.updateStatus('order-1', 'COMPLETED', 'org-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.maintenanceOrder.update).not.toHaveBeenCalled();
  });
});
