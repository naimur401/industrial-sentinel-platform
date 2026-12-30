import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  globalSetup: './tests/integration/global-setup.ts',
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'security',
      testDir: './tests/security',
      use: { baseURL: 'http://localhost:3000' },
    },
    {
      name: 'integration',
      testDir: './tests/integration',
      use: { baseURL: 'http://localhost:3000' },
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});