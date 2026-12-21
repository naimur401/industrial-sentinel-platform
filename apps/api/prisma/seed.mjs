// Demo seed. All data is SIMULATED. Safe to re-run (skips demo data if the org already has facilities).
// Usage: SEED_ADMIN_PASSWORD=... node prisma/seed.mjs
import pkg from '@prisma/client';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

const ORG_NAME = 'Sentinel Demo Org';
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@sentinel.local';

let state = 42;
const rnd = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const between = (a, b) => a + rnd() * (b - a);
const daysAgo = (d) => new Date(Date.now() - d * 86400000);
const hoursAgo = (h) => new Date(Date.now() - h * 3600000);

const PERMISSIONS = [
  ['ai', 'read'], ['ai', 'create'], ['analytics', 'read'],
  ['asset', 'read'], ['asset', 'create'], ['asset', 'update'], ['asset', 'delete'],
  ['facility', 'read'], ['facility', 'create'],
  ['incident', 'read'], ['incident', 'create'], ['incident', 'update'],
  ['maintenance', 'read'], ['maintenance', 'create'], ['maintenance', 'update'],
  ['notification', 'read'], ['notification', 'create'], ['notification', 'update'],
  ['report', 'read'], ['security', 'read'], ['security', 'update'],
  ['sensor', 'read'], ['sensor', 'create'],
  ['user', 'read'], ['user', 'create'], ['user', 'update'],
  ['audit', 'read'], ['audit', 'create'],
  ['zero-trust', 'read'], ['zero-trust', 'create'], ['zero-trust', 'update'],
  ['model', 'read'], ['model', 'create'], ['model', 'update'],
  ['infrastructure', 'read'], ['infrastructure', 'create'],
];

async function main() {
  let password = process.env.SEED_ADMIN_PASSWORD;
  let generated = false;
  if (!password) {
    password = randomBytes(9).toString('base64url');
    generated = true;
  }
  if (password.length < 8) throw new Error('SEED_ADMIN_PASSWORD must be at least 8 characters');

  const org = await prisma.organization.upsert({
    where: { name: ORG_NAME },
    update: {},
    create: { name: ORG_NAME, status: 'ACTIVE', timezone: 'UTC' },
  });

  const permissions = [];
  for (const [resource, action] of PERMISSIONS) {
    permissions.push(
      await prisma.permission.upsert({
        where: { resource_action: { resource, action } },
        update: {},
        create: { resource, action },
      }),
    );
  }

  const role = await prisma.role.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'Super Admin' } },
    update: {},
    create: { organizationId: org.id, name: 'Super Admin', isSystem: true },
  });
  await prisma.rolePermission.createMany({
    data: permissions.map((p) => ({ roleId: role.id, permissionId: p.id })),
    skipDuplicates: true,
  });

  let admin = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } });
  let createdAdmin = false;
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        organizationId: org.id,
        name: 'Demo Admin',
        email: ADMIN_EMAIL,
        passwordHash: await bcrypt.hash(password, 10),
        status: 'ACTIVE',
        mfaEnabled: false,
      },
    });
    createdAdmin = true;
  }
  if ((await prisma.userRole.count({ where: { userId: admin.id, roleId: role.id } })) === 0) {
    await prisma.userRole.create({ data: { userId: admin.id, roleId: role.id } });
  }

  if ((await prisma.facility.count({ where: { organizationId: org.id } })) > 0) {
    console.log('Demo data already present, skipping.');
  } else {
    const facilities = [];
    for (const [name, location] of [
      ['North Processing Plant (simulated)', 'Simulated Site A'],
      ['South Export Terminal (simulated)', 'Simulated Site B'],
    ]) {
      facilities.push(await prisma.facility.create({ data: { organizationId: org.id, name, location, status: 'ACTIVE' } }));
    }

    const TYPES = ['PUMP', 'MOTOR', 'COMPRESSOR', 'TANK', 'PIPELINE'];
    const assets = [];
    for (let i = 1; i <= 60; i++) {
      const type = TYPES[i % TYPES.length];
      const r = rnd();
      const criticality = r < 0.15 ? 'CRITICAL' : r < 0.4 ? 'HIGH' : r < 0.75 ? 'MEDIUM' : 'LOW';
      const asset = await prisma.asset.create({
        data: {
          facilityId: facilities[i % 2].id,
          name: type + '-' + String(i).padStart(4, '0'),
          type,
          criticality,
          status: 'OPERATIONAL',
          location: 'Area ' + (1 + (i % 6)),
          installationDate: daysAgo(Math.floor(between(200, 2500))),
          metadata: { simulated: true },
        },
      });
      assets.push(asset);

      const isTemp = i % 2 === 0;
      const sensor = await prisma.sensor.create({
        data: {
          assetId: asset.id,
          sensorType: isTemp ? 'temperature' : 'vibration',
          unit: isTemp ? 'C' : 'mm/s',
          threshold: isTemp ? 90 : 7,
          status: 'ACTIVE',
        },
      });
      const base = isTemp ? 65 : 3.5;
      const spread = isTemp ? 12 : 1.5;
      await prisma.sensorReading.createMany({
        data: Array.from({ length: 24 }, (_, h) => ({
          sensorId: sensor.id,
          value: Number((base + between(-spread, spread)).toFixed(2)),
          timestamp: hoursAgo(23 - h),
        })),
      });

      const q = rnd();
      const probability = q < 0.1 ? between(0.6, 0.9) : q < 0.35 ? between(0.3, 0.55) : between(0.02, 0.28);
      await prisma.prediction.create({
        data: {
          assetId: asset.id,
          remainingUsefulLife: Number(((1 - probability) * 120).toFixed(1)),
          failureProbability: Number(probability.toFixed(3)),
          confidence: Number(between(0.7, 0.95).toFixed(2)),
          recommendation:
            '[Simulated] ' +
            (probability >= 0.6 ? 'Schedule inspection immediately.' : probability >= 0.3 ? 'Plan maintenance within 30 days.' : 'No action needed.'),
        },
      });
    }

    const THREATS = [
      ['Port Scan', 'HIGH'], ['Brute Force Login', 'HIGH'], ['DDoS Attempt', 'MEDIUM'],
      ['Suspicious DNS Query', 'LOW'], ['Malware Beacon', 'CRITICAL'], ['SQL Injection Attempt', 'HIGH'],
    ];
    for (let i = 0; i < 12; i++) {
      const [eventType, severity] = pick(THREATS);
      await prisma.threatEvent.create({
        data: {
          organizationId: org.id,
          sourceIp: '203.0.113.' + Math.floor(between(1, 250)),
          destinationIp: '10.0.' + Math.floor(between(0, 5)) + '.' + Math.floor(between(2, 250)),
          eventType,
          severity,
          status: pick(['NEW', 'NEW', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE']),
          description: '[Simulated] ' + eventType + ' detected by lab IDS replay.',
          createdAt: daysAgo(between(0, 6.8)),
        },
      });
    }

    const INCIDENTS = [
      ['Pump vibration above threshold', 'OPERATIONAL', 'HIGH'],
      ['Unusual login pattern on admin account', 'SECURITY', 'HIGH'],
      ['Network latency spike on gateway', 'INFRASTRUCTURE', 'MEDIUM'],
      ['Overdue bearing lubrication', 'MAINTENANCE', 'LOW'],
      ['Compressor temperature trending up', 'OPERATIONAL', 'CRITICAL'],
      ['Disk usage above 85% on log server', 'INFRASTRUCTURE', 'MEDIUM'],
    ];
    for (const [title, category, severity] of INCIDENTS) {
      await prisma.incident.create({
        data: {
          facilityId: pick(facilities).id,
          title,
          description: '[Simulated] ' + title,
          category,
          severity,
          status: pick(['DETECTED', 'INVESTIGATING', 'INVESTIGATING', 'RESOLVED']),
          createdAt: daysAgo(between(0, 10)),
        },
      });
    }

    const ORDERS = ['Bearing lubrication', 'Seal replacement', 'Pipeline corrosion check', 'Valve inspection',
      'Motor alignment', 'Filter replacement', 'Vibration sensor calibration', 'Tank level sensor check'];
    for (const title of ORDERS) {
      const status = pick(['OPEN', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE']);
      await prisma.maintenanceOrder.create({
        data: {
          assetId: pick(assets).id,
          title,
          description: '[Simulated] ' + title,
          status,
          priority: pick(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
          dueDate: daysAgo(-Math.floor(between(-5, 20))),
          assignedTo: 'Demo Engineer',
          completedAt: status === 'COMPLETED' ? daysAgo(between(0, 5)) : null,
        },
      });
    }

    for (const [title, message, severity] of [
      ['Critical asset risk', 'Compressor-level asset exceeds failure probability 0.6 (simulated).', 'HIGH'],
      ['New threat detected', 'Malware beacon pattern in replayed traffic (simulated).', 'CRITICAL'],
      ['Work order overdue', 'A maintenance order is past its due date (simulated).', 'MEDIUM'],
      ['Server health', 'A server reports degraded status (simulated).', 'LOW'],
      ['Welcome', 'Demo data loaded. Everything here is simulated.', 'LOW'],
    ]) {
      await prisma.notification.create({ data: { userId: admin.id, title, message, severity } });
    }

    const SERVERS = [
      ['demo-app-01', '10.0.1.11', 'Ubuntu 22.04', 'ONLINE'],
      ['demo-db-01', '10.0.1.12', 'Ubuntu 22.04', 'ONLINE'],
      ['demo-gw-01', '10.0.1.13', 'Debian 12', 'DEGRADED'],
      ['demo-log-01', '10.0.1.14', 'Ubuntu 22.04', 'ONLINE'],
    ];
    for (const [hostname, ipAddress, os, status] of SERVERS) {
      await prisma.server.upsert({
        where: { hostname },
        update: {},
        create: { facilityId: pick(facilities).id, hostname, ipAddress, os, environment: 'demo', status },
      });
    }
    console.log('Demo data created: 2 facilities, 60 assets, sensors, readings, predictions, threats, incidents, orders.');
  }

  console.log('Admin email: ' + ADMIN_EMAIL);
  if (createdAdmin && generated) console.log('Generated password (shown once): ' + password);
  else if (createdAdmin) console.log('Admin password: taken from SEED_ADMIN_PASSWORD');
  else console.log('Admin already existed, password unchanged.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());