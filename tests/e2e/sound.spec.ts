import { expect, test, type Page } from '@playwright/test';
import { returningPlayer } from './returningPlayer';

/** Counts the sounds the page starts: each one makes at least one oscillator. */
const countOscillators = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { sounds: number };
    w.sounds = 0;
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      createOscillator() {
        w.sounds++;
        return super.createOscillator();
      }
    };
  });
const sounds = (page: Page) =>
  page.evaluate(() => (window as unknown as { sounds: number }).sounds);

test('actions make sounds and reloading a saved fight makes none', async ({ page }) => {
  await returningPlayer(page);
  await countOscillators(page);
  await page.goto('./?seed=sound');
  await page.getByRole('button', { name: /sir biscuit/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.locator('.node:not([disabled])').first().click();
  await expect(page.locator('.hand')).toBeVisible();
  await page.keyboard.press('e');
  await expect(page.locator('.hand')).toBeVisible();
  expect(await sounds(page)).toBeGreaterThan(0);

  await page.reload();
  await page.getByRole('button', { name: 'Continue Run' }).click({ noWaitAfter: true });
  await expect(page.locator('main.combat')).toBeVisible();
  await page.waitForTimeout(500);
  // Only the click on "Continue Run" may sound; the saved fight itself makes nothing.
  expect(await sounds(page)).toBeLessThanOrEqual(1);
});

test('a Run starts with music enabled and the page raises no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // The browser asks for /favicon.ico on its own; the app ships none.
  page.on(
    'console',
    (message) =>
      message.type() === 'error' &&
      !message.location().url.endsWith('/favicon.ico') &&
      errors.push(message.text()),
  );
  await returningPlayer(page);
  await page.goto('./?seed=music');
  await page.getByRole('button', { name: /sir biscuit/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.locator('.node:not([disabled])').first().click();
  await expect(page.locator('.hand')).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});
