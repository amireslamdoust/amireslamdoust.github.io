import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const identityEmail = 'amireslamdoust@gmail.com';

test.describe('portfolio smoke', () => {
  test('home exposes recruiter path', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Amir Eslamdoust',
    );
    await expect(page.getByRole('link', { name: 'Email' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'View CV' }).first()).toBeVisible();
  });

  test('case study pages render', async ({ page }) => {
    await page.goto('/work/shared-frontend-platform');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto('/work/ai-agent-tooling');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('cv matches the public positioning', async ({ page }) => {
    await page.goto('/cv');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Amir Eslamdoust',
    );
    await expect(page.locator('body')).toContainText('Senior Frontend Engineer');
    await expect(page.locator('body')).toContainText('Frontend Tech Lead');
    await expect(page.locator('body')).toContainText('5–8 engineers');
    await expect(page.locator('body')).toContainText(identityEmail);
    await expect(page.locator('body')).not.toContainText('+49');
    await expect(page.locator('body')).not.toContainText('4–5');
    await expect(page.locator('body')).toContainText('BSc Information Technology');
    const pdf = await page.request.get('/cv/amir-eslamdoust.pdf');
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

  test('city journey, portrait, and reader view', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/');
    await expect(page.getByRole('img', { name: 'Portrait of Amir Eslamdoust' })).toBeVisible();
    await expect(page.locator('.city-canvas')).toBeVisible();
    await page.getByRole('button', { name: 'Kollex' }).click();
    await expect(page.locator('#kollex')).toContainText('66');
    await page.getByRole('button', { name: 'Reader view' }).click();
    await expect(page.locator('#experience')).toContainText('Parand');
    await page.goto('/cv');
    await expect(page.getByRole('img', { name: 'Portrait of Amir Eslamdoust' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('+49');
    expect(errors).toEqual([]);
  });

  test('mobile city controls stay on screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Drive' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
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
