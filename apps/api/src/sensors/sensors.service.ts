import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import axios from 'axios';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://ai-engine:8000';
const HISTORY_WINDOW = 24;

@Injectable()
export class SensorsService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string) {
    return this.prisma.sensor.findMany({
      where: { asset: { is: { facility: { is: { organizationId } } } } },
      include: { asset: true, anomalies: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAnomalies(organizationId: string) {
    return this.prisma.anomaly.findMany({
      where: {
        sensor: { is: { asset: { is: { facility: { is: { organizationId } } } } } },
      },
      include: { sensor: { include: { asset: true } } },
      orderBy: { detectedAt: 'desc' },
    });
  }

  async detectAndSaveAnomaly(sensorId: string, value: number, organizationId: string) {
    const sensor = await this.prisma.sensor.findFirst({
      where: { id: sensorId, asset: { is: { facility: { is: { organizationId } } } } },
    });
    if (!sensor) throw new NotFoundException('Sensor not found');
    if (sensor.threshold == null || sensor.threshold <= 0) {
      throw new UnprocessableEntityException('Sensor has no positive threshold configured');
    }

    // Recent readings give the model context (oldest first).
    const recent = await this.prisma.sensorReading.findMany({
      where: { sensorId },
      orderBy: { timestamp: 'desc' },
      take: HISTORY_WINDOW,
    });
    const history = recent.map((r) => r.value).reverse();

    let aiData: any;
    try {
      const response = await axios.post(
        `${AI_SERVICE_URL}/detect/anomaly`,
        { sensor_id: sensorId, value, threshold: sensor.threshold, history },
        { timeout: 5000 },
      );
      aiData = response.data;
    } catch {
      throw new ServiceUnavailableException('AI service is unavailable');
    }

    if (aiData.is_anomaly) {
      return this.prisma.anomaly.create({
        data: {
          sensorId: sensorId,
          score: aiData.anomaly_score,
          severity: aiData.severity,
          description: aiData.explanation,
        },
      });
    }

    return { message: 'No anomaly detected', details: aiData };
  }

  async getReadings(sensorId: string, organizationId: string) {
    const sensor = await this.prisma.sensor.findFirst({
      where: { id: sensorId, asset: { is: { facility: { is: { organizationId } } } } },
      select: { id: true },
    });
    if (!sensor) throw new NotFoundException('Sensor not found');

    return this.prisma.sensorReading.findMany({
      where: { sensorId: sensor.id },
      orderBy: { timestamp: 'desc' },
      take: 24,
    });
  }
}