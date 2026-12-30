import { request } from '@playwright/test';

const API_URL = 'http://localhost:3000';

async function globalSetup() {
  const ctx = await request.newContext();
  const res = await ctx.post(`${API_URL}/auth/login`, {
    data: { email: 'admin@sentinel.local', password: 'Admin123!' },
    failOnStatusCode: false,
  });
  if (!res.ok()) {
    throw new Error(`Global login failed: ${res.status()}`);
  }
  const body = await res.json();
  process.env.TEST_TOKEN = body.access_token;
  console.log('Global token set.');
  await ctx.dispose();
}

export default globalSetup;