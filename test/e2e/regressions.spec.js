// Functional regressions found in the redesign bug sweep. Synthetic data only.
import { test, expect } from '@playwright/test';
import { openApp } from './harness.js';

const todayCell = (scope) => scope.locator('[aria-current="date"]');

test('Home: the week strip counts a dose as soon as it is recorded', async ({ browser }) => {
  const { page, context } = await openApp(browser);
  const cell = todayCell(page.locator('.cal--week'));
  await expect(cell).toHaveAttribute('aria-label', /0 taken/);
  await page.getByRole('button', { name: /^Record as taken/ }).first().click();
  await expect(page.locator('.toast').first()).toContainText('Recorded');
  // It used to keep saying "0 taken" until the page was reloaded.
  await expect(cell).toHaveAttribute('aria-label', /1 taken/);
  await context.close();
});

test('Medicines (wide): the calendar beside the day updates after recording, today and yesterday', async ({ browser }) => {
  const { page, context } = await openApp(browser, { width: 1280, height: 800, mobile: false, path: '/medication' });
  const cal = page.locator('.med-split .cal');
  await expect(todayCell(cal)).toHaveAttribute('aria-label', /0 taken/);
  await page.getByRole('button', { name: /^Record as taken/ }).first().click();
  await expect(todayCell(cal)).toHaveAttribute('aria-label', /1 taken/);

  const yesterday = cal.getByRole('button', { name: /^Tuesday, October 6/ });
  await expect(yesterday).toHaveAttribute('aria-label', /1 not recorded/);
  await yesterday.click();
  await expect(page.getByRole('heading', { name: 'Yesterday' })).toBeVisible();
  await page.getByRole('button', { name: /^Record as taken/ }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: /^Use / }).click();
  await expect(yesterday).toHaveAttribute('aria-label', /all taken/);
  await context.close();
});

test('Medicines: the browser Back button returns from History to Today instead of leaving', async ({ browser }) => {
  const { page, context } = await openApp(browser, { path: '/medication' });
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Your history' }).click();
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/medication$/);
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
  // The on-screen back is the same step, so it does not pile up history.
  await page.getByRole('button', { name: 'Medicines', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).not.toHaveURL(/\/medication/);
  await context.close();
});

test('History: a past day that cannot load says so instead of crashing the page', async ({ browser }) => {
  const { page, mock, context } = await openApp(browser, { path: '/medication' });
  await page.getByRole('button', { name: 'Your history' }).click();
  await page.getByRole('radio', { name: 'Calendar' }).click();
  await expect(page.locator('.cal__grid').first()).toBeVisible();
  mock.setOffline(true);
  await context.setOffline(true);
  await page.locator('.cal__grid').getByRole('button', { name: /^Saturday, October 3/ }).first().click();
  await expect(page.getByText('Could not load this day.')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
  await context.close();
});

test('Games: a double tap on "See result" saves the round once', async ({ browser }) => {
  const { page, mock, context } = await openApp(browser, { path: '/games' });
  await page.getByRole('button', { name: /Quick Math/ }).first().click();
  await page.getByRole('button', { name: /^1\s*Level/ }).click();
  const start = page.getByRole('button', { name: 'Start playing' });
  if (await start.count()) await start.click();
  for (let i = 0; i < 30; i++) {
    await page.locator('.choice:not([disabled])').first().click();
    const next = page.getByRole('button', { name: /Next question|See result/ });
    if (/See result/.test(await next.textContent())) { await next.dblclick(); break; }
    await next.click();
  }
  await page.waitForTimeout(800);
  const inserts = mock.calls.filter((c) => c.path === '/rest/v1/myday_game_results' && c.method === 'POST');
  expect(inserts).toHaveLength(1);
  await context.close();
});
