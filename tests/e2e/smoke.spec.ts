import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const identityEmail = 'amireslamdoust@gmail.com';

test.describe('portfolio smoke', () => {
  test('home exposes recruiter path', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Amir ES',
    );
    await expect(page.getByRole('link', { name: 'Email' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'View CV' }).first()).toBeVisible();
  });

  test('case study pages render', async ({ page }) => {
    await page.goto('/work/shared-frontend-platform');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto('/work/real-time-platform');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto('/work/ticketing-platform');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('cv matches the public positioning', async ({ page }) => {
    await page.goto('/cv');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Amir ES',
    );
    await expect(page.locator('body')).toContainText('Senior Frontend Engineer');
    await expect(page.locator('body')).toContainText('Frontend Tech Lead');
    await expect(page.locator('body')).toContainText('5–8 engineers');
    await expect(page.locator('body')).toContainText(identityEmail);
    await expect(page.locator('body')).toContainText('Leadership');
    await expect(page.locator('body')).toContainText('PR #5366');
    await expect(page.locator('body')).toContainText(
      'Real-Time Social & Location Platform',
    );
    await expect(page.locator('body')).not.toContainText('+49');
    await expect(page.locator('body')).not.toContainText('4–5');
    await expect(page.locator('body')).toContainText('Bachelor of Science (BSc)');
    await expect(page.locator('body')).toContainText('English (full professional)');
    await expect(page.locator('body')).toContainText('German (elementary)');
    await expect(page.locator('body')).toContainText('Persian (native)');
    const pdf = await page.request.get('/cv/amir-es.pdf');
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()['content-type'] ?? '').toContain('pdf');
  });

  test('mobile home does not overflow horizontally', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Tech Lead').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'View CV' }).first()).toBeVisible();
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(overflows).toBe(false);
  });

  test('desktop split keeps the city beside the portfolio', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'View CV' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open command palette' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Reader view' })).toHaveCount(0);
    const box = await page.locator('.split__stage').boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(700);
    expect(box?.x ?? 0).toBeGreaterThan(500);
    await expect(page.locator('.city-canvas')).toBeVisible();
    await page.getByRole('button', { name: '/kollex' }).click();
    await expect(page.locator('#kollex')).toBeInViewport();
    await page.getByRole('button', { name: /switch to light/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'light');
    await expect(page.locator('#experience')).toContainText('5–8');
    expect(errors).toEqual([]);
  });

  test('mobile uses a bottom car strip instead of the 3D stage', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.mobile-road')).toBeVisible();
    await expect(page.locator('.city-canvas')).toHaveCount(0);
    await page.getByRole('button', { name: 'Work' }).click();
    await expect(page.locator('#work')).toBeInViewport();
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(overflows).toBe(false);
  });

  test('home has no serious axe violations', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page })
      .disableRules(['color-contrast'])
      .analyze();
    const serious = results.violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    );
    expect(serious).toEqual([]);
  });
});
