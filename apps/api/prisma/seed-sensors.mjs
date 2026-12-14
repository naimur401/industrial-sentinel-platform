// Adds temperature, vibration and pressure sensors (with the units the RUL model expects)
// to every demo-org asset that lacks them. Safe to re-run. Data is SIMULATED.
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

const SPECS = {
  temperature: { unit: '\u00b0C', threshold: 90, base: 65, spread: 10 },
  vibration: { unit: 'mm/s', threshold: 7, base: 3.5, spread: 1.2 },
  pressure: { unit: 'PSI', threshold: 150, base: 100, spread: 15 },
};
const hoursAgo = (h) => new Date(Date.now() - h * 3600000);

async function main() {
  const org = await prisma.organization.findUnique({ where: { name: 'Sentinel Demo Org' } });
  if (!org) { console.log('Demo org not found, nothing to do.'); return; }

  const assets = await prisma.asset.findMany({
    where: { facility: { is: { organizationId: org.id } } },
    include: { sensors: true },
  });

  let added = 0;
  for (const asset of assets) {
    // Normalise legacy seed units on existing sensors.
    for (const s of asset.sensors) {
      const key = s.sensorType.toLowerCase();
      if (SPECS[key] && s.unit !== SPECS[key].unit) {
        await prisma.sensor.update({ where: { id: s.id }, data: { unit: SPECS[key].unit } });
      }
    }
    const have = new Set(asset.sensors.map((s) => s.sensorType.toLowerCase()));
    for (const [type, spec] of Object.entries(SPECS)) {
      if (have.has(type)) continue;
      const sensor = await prisma.sensor.create({
        data: { assetId: asset.id, sensorType: type, unit: spec.unit, threshold: spec.threshold, status: 'ACTIVE' },
      });
      await prisma.sensorReading.createMany({
        data: Array.from({ length: 24 }, (_, h) => ({
          sensorId: sensor.id,
          value: Number((spec.base + (Math.random() * 2 - 1) * spec.spread).toFixed(2)),
          timestamp: hoursAgo(23 - h),
        })),
      });
      added++;
    }
  }
  console.log('Assets checked: ' + assets.length + ', sensors added: ' + added);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());