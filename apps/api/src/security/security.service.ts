import { Injectable, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SecurityService {
  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
  ) {}

  async getAllThreats(organizationId: string) {
    return this.prisma.threatEvent.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getStats(organizationId: string) {
    const totalThreats = await this.prisma.threatEvent.count({ where: { organizationId } });
    const criticalThreats = await this.prisma.threatEvent.count({
      where: { organizationId, severity: 'CRITICAL' },
    });
    const activeThreats = await this.prisma.threatEvent.count({
      where: { organizationId, status: 'NEW' },
    });
    return { totalThreats, criticalThreats, activeThreats };
  }

  async findOne(id: string, organizationId: string) {
    const threat = await this.prisma.threatEvent.findFirst({ where: { id, organizationId } });
    if (!threat) throw new NotFoundException('Threat not found');
    return threat;
  }

  async updateStatus(id: string, status: string, organizationId: string) {
    const threat = await this.findOne(id, organizationId);
    return this.prisma.threatEvent.update({
      where: { id: threat.id },
      data: { status: status as any },
    });
  }

  async updateNotes(id: string, notes: string, organizationId: string) {
    const threat = await this.findOne(id, organizationId);
    return this.prisma.threatEvent.update({
      where: { id: threat.id },
      data: { description: notes },
    });
  }

  async getNetworkMonitoring() {
    // Simulated network traffic data
    const protocols = [
      { protocol: 'TCP', percentage: 65, connections: 1250 },
      { protocol: 'UDP', percentage: 25, connections: 480 },
      { protocol: 'ICMP', percentage: 5, connections: 95 },
      { protocol: 'Other', percentage: 5, connections: 96 },
    ];

    // Simulated suspicious activity
    const suspiciousActivity = [
      { source: '203.0.113.42', type: 'Port Scan', severity: 'HIGH', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
      { source: '192.168.1.105', type: 'SQL Injection Attempt', severity: 'CRITICAL', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString() },
      { source: '10.0.0.22', type: 'Brute Force Login', severity: 'HIGH', timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString() },
      { source: '198.51.100.7', type: 'Malware Traffic', severity: 'CRITICAL', timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString() },
      { source: '172.16.0.4', type: 'DDoS Attempt', severity: 'LOW', timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString() },
    ];

    // Simulated traffic over time (last 24h)
    const trafficHistory = Array.from({ length: 24 }, (_, i) => {
      const hour = new Date();
      hour.setHours(hour.getHours() - (23 - i));
      return {
        time: hour.getHours() + ':00',
        inbound: 50 + Math.random() * 150,
        outbound: 30 + Math.random() * 100,
      };
    });

    return {
      summary: {
        totalConnections: 1921,
        activeConnections: 245,
        blockedRequests: 87,
        bandwidthUsage: 68.5,
      },
      protocols,
      suspiciousActivity,
      trafficHistory,
    };
  }

  async ingestNetworkEvent(event: any, organizationId: string) {
    const saved = await this.prisma.networkEvent.create({ data: event });

    try {
      const { data } = await firstValueFrom(
        this.httpService.post<any>('http://ai-engine:8000/predict/intrusion', {
          src_port: event.srcPort,
          dst_port: event.dstPort,
          proto: event.proto,
          service: event.service ?? '-',
          duration: event.duration ?? 0,
          src_bytes: event.srcBytes ?? 0,
          dst_bytes: event.dstBytes ?? 0,
          conn_state: event.connState ?? '-',
          missed_bytes: event.missedBytes ?? 0,
          src_pkts: event.srcPkts ?? 0,
          src_ip_bytes: event.srcIpBytes ?? 0,
          dst_pkts: event.dstPkts ?? 0,
          dst_ip_bytes: event.dstIpBytes ?? 0,
        }),
      );

      if (data.is_threat) {
        await this.prisma.threatEvent.create({
          data: {
            sourceIp: '0.0.0.0',
            destinationIp: '0.0.0.0',
            eventType: data.threat_class,
            severity: data.severity.toUpperCase(),
            description: `AI detected ${data.threat_class} with probability ${data.probability}`,
            organizationId,
            networkEventId: saved.id,
            threatClass: data.threat_class,
            probability: data.probability,
          },
        });
      }

      return { networkEvent: saved, prediction: data };
    } catch (err) {
      return { networkEvent: saved, prediction: null, error: (err as Error).message };
    }
  }
}