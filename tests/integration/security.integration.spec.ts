import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';

test.describe('Security Integration - Intrusion Detection', () => {
  test('network event triggers AI prediction and threat creation', async ({ request }) => {
    const token = process.env.TEST_TOKEN!;
    const res = await request.post(`${API_URL}/security/network-events`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        src_port: 4444,
        dst_port: 49178,
        proto: 'tcp',
        service: '-',
        duration: 290.37,
        src_bytes: 101568,
        dst_bytes: 2592,
        conn_state: 'OTH',
        missed_bytes: 0,
        src_pkts: 108,
        src_ip_bytes: 108064,
        dst_pkts: 31,
        dst_ip_bytes: 3832,
      },
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body).toHaveProperty('networkEvent');
    expect(body).toHaveProperty('prediction');
    expect(body.prediction.is_threat).toBe(true);
    expect(body.prediction.threat_class).toBe('backdoor');
  });

  test('GET /security/threats returns threat events', async ({ request }) => {
    const token = process.env.TEST_TOKEN!;
    const res = await request.get(`${API_URL}/security/threats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
  });
});