import { test, expect, type Page } from '@playwright/test';

// Navigation tests for the approved information architecture
// (30 Nov 2026): six-item main nav (Free Mint Tasks added after Genesis
// Mint the same day), grouped More menu, five-item mobile bottom nav,
// admin-only Admin Panel link, and the /free-mint-tasks page. Live chain
// values are NOT asserted here — the pages render "—" while loading and
// must never crash.

function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

function expectNoPageErrors(errors: string[]) {
  expect(errors, `uncaught page errors: ${errors.join(' | ')}`).toEqual([]);
}

const MAIN_NAV: { label: string; path: string }[] = [
  { label: 'Home', path: '/' },
  { label: 'Genesis Mint', path: '/mint' },
  { label: 'Free Mint Tasks', path: '/free-mint-tasks' },
  { label: 'Token Presale', path: '/presale' },
  { label: 'Marketplace', path: '/marketplace' },
  { label: 'Dashboard', path: '/dashboard' },
];

// The 12 More-menu links visible without an admin wallet on desktop
// (the 13th, Admin Panel, is hidden until the admin wallet connects).
// Free Mint Tasks is NOT here: it lives in the desktop main nav, so the
// desktop More menu drops it to avoid a duplicate link. It stays in the
// mobile More sheet, which the mobile tests check.
const MORE_LINKS: { label: string; path: string }[] = [
  { label: 'Tokenomics', path: '/tokenomics' },
  { label: 'Referrals', path: '/referrals' },
  { label: 'AI Agents', path: '/ai-agents' },
  { label: 'Community', path: '/community' },
  { label: 'Roadmap', path: '/roadmap' },
  { label: 'Governance', path: '/governance' },
  { label: 'Public Sale', path: '/public-sale' },
  { label: 'Vesting', path: '/vesting' },
  { label: 'Treasury', path: '/treasury' },
  { label: 'Liquidity', path: '/liquidity' },
  { label: 'Transparency', path: '/transparency' },
  { label: 'Documentation', path: '/docs' },
];

test.describe('desktop navigation', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('main nav shows the six approved links and each navigates', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/');
    const header = page.locator('header');
    for (const item of MAIN_NAV) {
      await expect(header.getByRole('link', { name: item.label, exact: true })).toBeVisible();
    }
    for (const item of MAIN_NAV) {
      await header.getByRole('link', { name: item.label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${item.path.replace('/', '\\/')}$`));
      await expect(page.getByRole('heading').first()).toBeVisible();
    }
    expectNoPageErrors(errors);
  });

  test('More menu shows the three public groups and every link navigates', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/');
    const header = page.locator('header');
    const moreButton = header.locator('nav[aria-label="Main"] button');
    await moreButton.click();
    for (const heading of ['Explore', 'Finance and Transparency', 'Resources']) {
      await expect(header.getByText(heading, { exact: true })).toBeVisible();
    }
    await expect(header.getByText('Administration', { exact: true })).toBeHidden();
    for (const item of MORE_LINKS) {
      await expect(header.getByRole('link', { name: item.label, exact: true })).toBeVisible();
    }
    // The menu is open from the checks above; close it so the loop
    // below can open it fresh for each link.
    await moreButton.click();
    for (const item of MORE_LINKS) {
      await moreButton.click();
      await header.getByRole('link', { name: item.label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${item.path.replace('/', '\\/')}$`));
      await expect(page.getByRole('heading').first()).toBeVisible();
    }
    expectNoPageErrors(errors);
  });

  test('Admin Panel link is hidden when no admin wallet is connected', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/');
    const header = page.locator('header');
    await header.locator('nav[aria-label="Main"] button').click();
    await expect(
      header.getByRole('link', { name: 'Admin Panel', exact: true }),
    ).toHaveCount(0);
    // The route itself still exists and the page-level gate answers.
    await page.goto('/admin');
    await expect(page.getByText('Not the configured admin wallet')).toBeVisible();
    await expect(
      page.getByText('No admin wallet is connected. Connect the configured admin wallet to see the admin session.'),
    ).toBeVisible();
    expectNoPageErrors(errors);
  });

  test('active page is indicated in the main nav', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/marketplace');
    const header = page.locator('header');
    const active = header.getByRole('link', { name: 'Marketplace', exact: true });
    await expect(active).toHaveAttribute('aria-current', 'page');
    await expect(active).toHaveClass(/bg-gold\/20/);
    const home = header.getByRole('link', { name: 'Home', exact: true });
    await expect(home).not.toHaveAttribute('aria-current', 'page');
    // A More page marks the More button active.
    await page.goto('/tokenomics');
    await expect(header.locator('nav[aria-label="Main"] button')).toHaveClass(/bg-gold\/20/);
    // Free Mint Tasks is a main-nav item now: it marks the main-nav
    // link active and does NOT mark the desktop More button active.
    await page.goto('/free-mint-tasks');
    const tasks = header.getByRole('link', { name: 'Free Mint Tasks', exact: true });
    await expect(tasks).toHaveAttribute('aria-current', 'page');
    await expect(tasks).toHaveClass(/bg-gold\/20/);
    await expect(header.locator('nav[aria-label="Main"] button')).not.toHaveClass(/bg-gold\/20/);
    expectNoPageErrors(errors);
  });
});

test.describe('free mint tasks page', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('shows the four tasks, the campaign post links and the eligibility prompt', async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await page.goto('/free-mint-tasks');
    await expect(page.getByText('Four tasks.')).toBeVisible();
    for (const title of ['Follow', 'Like', 'Repost', 'Reply']) {
      await expect(page.getByText(title, { exact: true })).toBeVisible();
    }
    await expect(
      page.getByRole('link', { name: 'Open @AethrionHQ' }),
    ).toHaveAttribute('href', 'https://x.com/AethrionHQ');
    const postLinks = page.getByRole('link', { name: 'Open the post' });
    await expect(postLinks).toHaveCount(3);
    for (const link of await postLinks.all()) {
      await expect(link).toHaveAttribute(
        'href',
        'https://x.com/AethrionHQ/status/2126439455510962303',
      );
    }
    await expect(
      page.getByText('Connect a wallet to check your free-mint eligibility.'),
    ).toBeVisible();
    // The checklist is local: ticking Follow marks it done.
    await page.getByRole('button', { name: 'Mark done' }).first().click();
    await expect(page.getByRole('button', { name: /Done/ }).first()).toBeVisible();
    expectNoPageErrors(errors);
  });
});

test.describe('mobile bottom navigation', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('bottom bar shows five items and More opens the grouped sheet', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/');
    const bottomNav = page.locator('nav[aria-label="Mobile"]');
    for (const label of ['Home', 'Mint', 'Marketplace', 'Dashboard', 'More']) {
      await expect(bottomNav.getByText(label, { exact: false }).first()).toBeVisible();
    }
    await bottomNav.getByRole('button', { name: /More/ }).click();
    const sheet = page.locator('div[role="dialog"]');
    for (const heading of ['Explore', 'Finance and Transparency', 'Resources']) {
      await expect(sheet.getByText(heading, { exact: true })).toBeVisible();
    }
    await expect(sheet.getByRole('link', { name: 'Admin Panel', exact: true })).toHaveCount(0);
    // Free Mint Tasks stays in the mobile More sheet (Explore group):
    // the mobile bottom bar has no room for a sixth item.
    await expect(
      sheet.getByRole('link', { name: 'Free Mint Tasks', exact: true }),
    ).toBeVisible();
    await sheet.getByRole('link', { name: 'Tokenomics', exact: true }).click();
    await expect(page).toHaveURL(/\/tokenomics$/);
    expectNoPageErrors(errors);
  });

  test('active page is indicated in the bottom bar', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/marketplace');
    const bottomNav = page.locator('nav[aria-label="Mobile"]');
    await expect(
      bottomNav.getByRole('link', { name: 'Marketplace', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    expectNoPageErrors(errors);
  });
});
