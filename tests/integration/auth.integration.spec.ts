import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';

test.describe.serial('Auth Integration', () => {
  test('login returns access_token', async ({ request }) => {
    const res = await request.post(`${API_URL}/auth/login`, {
      data: { email: 'admin@sentinel.local', password: 'Admin123!' },
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body).toHaveProperty('access_token');
    expect(body.access_token.length).toBeGreaterThan(20);
  });

  test('login with wrong password returns 401', async ({ request }) => {
    const res = await request.post(`${API_URL}/auth/login`, {
      data: { email: 'admin@sentinel.local', password: 'wrong' },
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(401);
  });

  test('protected endpoint requires token', async ({ request }) => {
    const res = await request.get(`${API_URL}/assets`, { failOnStatusCode: false });
    expect(res.status()).toBe(401);
  });

  test('protected endpoint works with token', async ({ request }) => {
    const token = process.env.TEST_TOKEN!;
    const res = await request.get(`${API_URL}/assets`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);
  });
});