import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';

test.describe('Security Tests', () => {
  test('SQL injection in login fails safely', async ({ request }) => {
    const res = await request.post(`${API_URL}/auth/login`, {
      data: {
        email: "' OR 1=1 --",
        password: "' OR 1=1 --",
      },
      failOnStatusCode: false,
    });
    expect([400, 401]).toContain(res.status());
    const body = await res.json();
    expect(body).not.toHaveProperty('access_token');
  });

  test('XSS payload in asset name is sanitized or rejected', async ({ request }) => {
    const token = process.env.TEST_TOKEN!;
    const res = await request.post(`${API_URL}/assets`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        name: '<script>alert("xss")</script>',
        type: 'PUMP',
        criticality: 'HIGH',
      },
      failOnStatusCode: false,
    });
    // হয় reject করবে (400) অথবা sanitize করে 저장 করবে
    expect([201, 400]).toContain(res.status());
    if (res.status() === 201) {
      const body = await res.json();
      // 저장된 name-এ <script> থাকা উচিত নয়
      expect(body.name).not.toContain('<script>');
    }
  });

  test('Protected endpoint without token returns 401', async ({ request }) => {
    const res = await request.get(`${API_URL}/assets`, { failOnStatusCode: false });
    expect(res.status()).toBe(401);
  });

  test('Invalid token returns 401', async ({ request }) => {
    const res = await request.get(`${API_URL}/assets`, {
      headers: { Authorization: 'Bearer invalid.token.here' },
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(401);
  });

  test('IDOR - accessing non-existent asset returns 404', async ({ request }) => {
    const token = process.env.TEST_TOKEN!;
    const res = await request.get(`${API_URL}/assets/00000000-0000-0000-0000-000000000000`, {
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
    });
    expect([403, 404]).toContain(res.status());
  });

  test('Rate limiting - many login attempts return 429', async ({ request }) => {
    let rateLimited = false;
    for (let i = 0; i < 15; i++) {
      const res = await request.post(`${API_URL}/auth/login`, {
        data: { email: 'nonexistent@example.com', password: 'wrong' },
        failOnStatusCode: false,
      });
      if (res.status() === 429) {
        rateLimited = true;
        break;
      }
    }
    expect(rateLimited).toBe(true);
  });
});