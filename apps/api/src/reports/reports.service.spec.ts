import { PrismaService } from '../prisma/prisma.service';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  const prisma = {
    asset: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    incident: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    threatEvent: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    facility: {
      count: jest.fn(),
    },
  };
  let service: ReportsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ReportsService(prisma as unknown as PrismaService);
  });

  it('scopes asset reports to facilities in the organization', async () => {
    prisma.asset.findMany.mockResolvedValue([]);

    await service.getAssetReport('org-1');

    expect(prisma.asset.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { facility: { is: { organizationId: 'org-1' } } },
      }),
    );
  });

  it('scopes incident reports to facilities in the organization', async () => {
    prisma.incident.findMany.mockResolvedValue([]);

    await service.getIncidentReport('org-1');

    expect(prisma.incident.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { facility: { is: { organizationId: 'org-1' } } },
      }),
    );
  });

  it('scopes summary counts to the organization', async () => {
    prisma.asset.count.mockResolvedValue(0);
    prisma.incident.count.mockResolvedValue(0);
    prisma.threatEvent.count.mockResolvedValue(0);
    prisma.facility.count.mockResolvedValue(0);

    await service.getSummary('org-1');

    expect(prisma.asset.count).toHaveBeenCalledWith({
      where: { facility: { is: { organizationId: 'org-1' } } },
    });
    expect(prisma.incident.count).toHaveBeenCalledWith({
      where: { facility: { is: { organizationId: 'org-1' } } },
    });
    expect(prisma.threatEvent.count).toHaveBeenCalledWith({ where: { organizationId: 'org-1' } });
    expect(prisma.facility.count).toHaveBeenCalledWith({ where: { organizationId: 'org-1' } });
  });
});
