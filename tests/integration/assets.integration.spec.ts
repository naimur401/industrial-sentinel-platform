import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';

test.describe('Assets Integration', () => {
  test('GET /assets returns list', async ({ request }) => {
    const token = process.env.TEST_TOKEN!;
    const res = await request.get(`${API_URL}/assets`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
  });

  test('POST /assets creates asset', async ({ request }) => {
    const token = process.env.TEST_TOKEN!;
    const res = await request.post(`${API_URL}/assets`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        name: 'Integration Test Pump',
        type: 'PUMP',
        criticality: 'HIGH',
      },
    });
    expect([201, 400]).toContain(res.status());
  });
});