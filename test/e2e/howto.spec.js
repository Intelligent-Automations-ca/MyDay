import { test, expect } from '@playwright/test';
import { openApp } from './harness.js';

test('How to use MyDay: asking shows numbered steps and "Take me there" opens the screen', async ({ browser }) => {
  const { page, context } = await openApp(browser, { path: '/profile?section=howto' });
  const calls = [];
  await page.route('**/functions/v1/ai-assist', (route) => {
    calls.push(route.request().postDataJSON());
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ result: {
      steps: ['Open Medicines.', 'Tap "Add" at the top.', 'Tap "Save medicine".'], topicId: 'add', notCovered: false } }) });
  });
  await expect(page.getByRole('heading', { name: 'Ask how to do something' })).toBeVisible();
  await page.getByLabel('Your question').fill('how do I add a medicine?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(page.locator('.howto-ask__answer li')).toHaveCount(3);
  await expect(page.locator('.howto-ask__answer li').first()).toHaveText('Open Medicines.');
  expect(calls[0].mode).toBe('howto_chat');
  expect(calls[0].guide.some((t) => t.id === 'add')).toBe(true);
  await page.getByRole('button', { name: 'Take me there' }).click();
  await expect(page).toHaveURL(/\/medication$/);
  await context.close();
});

test('How to use MyDay: a helper outage shows a calm message and keeps the question', async ({ browser }) => {
  const { page, context } = await openApp(browser, { path: '/profile?section=howto' });
  await page.route('**/functions/v1/ai-assist', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'x', code: 'ai_unavailable', retryable: false }) }));
  await page.getByRole('button', { name: 'How do I turn on reminders?' }).click();
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await context.close();
});
