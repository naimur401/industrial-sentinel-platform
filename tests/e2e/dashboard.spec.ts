import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('you@company.com').fill('admin@sentinel.local');
    await page.getByPlaceholder('Enter password').fill('Admin123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/dashboard', { timeout: 10000 });
  });

  test('dashboard shows KPI cards', async ({ page }) => {
    await expect(page.getByText(/facilities|assets|incidents/i).first()).toBeVisible();
  });

  test('navigation to assets works', async ({ page }) => {
    await page.getByRole('link', { name: /assets/i }).click();
    await page.waitForURL('**/assets', { timeout: 5000 });
    await expect(page).toHaveURL(/assets/);
  });

  test('navigation to incidents works', async ({ page }) => {
    await page.getByRole('link', { name: 'Incidents', exact: true }).click();
    await page.waitForURL('**/incidents', { timeout: 5000 });
    await expect(page).toHaveURL(/incidents/);
  });
});