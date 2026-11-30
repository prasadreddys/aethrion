import { test, expect, type Page } from '@playwright/test';

// Smoke tests: pages load, render their static content, and throw no
// uncaught errors. Live chain values are NOT asserted here — they depend
// on the BSC testnet RPC, which may be slow or unavailable in CI. The
// pages render "—" while loading and must never crash.

function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

function expectNoPageErrors(errors: string[]) {
  expect(errors, `uncaught page errors: ${errors.join(' | ')}`).toEqual([]);
}

test('home loads and shows the hero', async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto('/');
  await expect(page.getByText('AETHRION', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Marketplace' })).toBeVisible();
  expectNoPageErrors(errors);
});

test('marketplace loads and shows the activation gate', async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto('/marketplace');
  await expect(page.getByText('Trade. One collection. Open order book.')).toBeVisible();
  await expect(page.getByText('Trading is not open yet')).toBeVisible();
  expectNoPageErrors(errors);
});

test('mint loads and renders', async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto('/mint');
  await expect(page.getByRole('heading').first()).toBeVisible();
  expectNoPageErrors(errors);
});

test('vesting loads and shows the seven schedules', async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto('/vesting');
  await expect(page.getByText('Seven schedules, defined.')).toBeVisible();
  expectNoPageErrors(errors);
});
