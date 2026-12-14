import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://ai-engine:8000';

type SensorFeature = 'temperature' | 'vibration' | 'pressure';

const SENSOR_FEATURES: Partial<Record<string, SensorFeature>> = {
  TEMPERATURE: 'temperature',
  VIBRATION: 'vibration',
  PRESSURE: 'pressure',
};
const SENSOR_UNITS: Record<SensorFeature, string> = {
  temperature: '°C',
  vibration: 'mm/s',
  pressure: 'PSI',
};
const REQUIRED_FEATURES: SensorFeature[] = ['temperature', 'vibration', 'pressure'];

@Injectable()
export class AiService {
  constructor(private prisma: PrismaService) {}

  async predictRUL(assetId: string, organizationId: string) {
    const asset = await this.prisma.asset.findFirst({
      where: { id: assetId, facility: { is: { organizationId } } },
      include: {
        sensors: {
          include: {
            readings: {
              orderBy: { timestamp: 'desc' },
              take: 1,
            },
          },
        },
      },
    });
    if (!asset) throw new NotFoundException('Asset not found');

    const latestReadings = new Map<SensorFeature, { value: number; timestamp: Date }>();
    for (const sensor of asset.sensors) {
      const feature = SENSOR_FEATURES[sensor.sensorType.trim().toUpperCase()];
      const reading = sensor.readings[0];
      if (!feature || !reading) continue;
      if (sensor.unit !== SENSOR_UNITS[feature]) {
        throw new UnprocessableEntityException(
          `${sensor.sensorType} sensor must use ${SENSOR_UNITS[feature]}, received ${sensor.unit}`,
        );
      }

      const current = latestReadings.get(feature);
      if (!current || reading.timestamp > current.timestamp) {
        latestReadings.set(feature, { value: reading.value, timestamp: reading.timestamp });
      }
    }

    const missingFeatures = REQUIRED_FEATURES.filter((feature) => !latestReadings.has(feature));
    if (missingFeatures.length) {
      throw new UnprocessableEntityException(
        `Latest sensor readings are missing for: ${missingFeatures.join(', ')}`,
      );
    }

    const temperature = latestReadings.get('temperature');
    const vibration = latestReadings.get('vibration');
    const pressure = latestReadings.get('pressure');
    if (!temperature || !vibration || !pressure) {
      throw new UnprocessableEntityException('Latest readings are incomplete for RUL prediction');
    }

    const sensorData = {
      temperature: temperature.value,
      vibration: vibration.value,
      pressure: pressure.value,
    };

    const response = await axios.post(`${AI_SERVICE_URL}/predict/rul/from-sensors`, sensorData);

    const aiData = response.data;

    const prediction = await this.prisma.prediction.create({
      data: {
        assetId: asset.id,
        remainingUsefulLife: aiData.remaining_useful_life_days,
        failureProbability: null,
        confidence: null,
        recommendation: aiData.remaining_useful_life_days < 30 ? 'Schedule urgent maintenance' : 'Asset is healthy',
      },
    });

    return prediction;
  }

  async getLatestPredictions(organizationId: string) {
    return this.prisma.prediction.findMany({
      where: { asset: { is: { facility: { is: { organizationId } } } } },
      include: { asset: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
  }
}
