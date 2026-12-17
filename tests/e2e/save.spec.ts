import { expect, test, type Page } from '@playwright/test';
import { returningPlayer } from './returningPlayer';

/** Starts a Run with the White cat and steps into the first fight. */
async function intoFight(page: Page) {
  await returningPlayer(page);
  await page.goto('./?seed=save');
  await page.getByRole('button', { name: /sir biscuit/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.locator('.node:not([disabled])').first().click();
  await expect(page.locator('.hand')).toBeVisible();
}

test('reloading mid-fight keeps hand, HP and intents', async ({ page }) => {
  await intoFight(page);
  await page.keyboard.press('e');
  await expect(page.locator('.hand')).toBeVisible();
  // The buttons' accessible names hold the cards, HP, block and intents (art placeholders load late).
  const state = () =>
    page.locator('main.combat [aria-label]').evaluateAll((els) => els.map((el) => el.ariaLabel));
  const before = await state();

  await page.reload();
  await page.getByRole('button', { name: 'Continue Run' }).click();
  await expect(page.locator('main.combat')).toBeVisible();
  expect(await state()).toEqual(before);
});

test('starting a new Run asks before abandoning the saved one', async ({ page }) => {
  await intoFight(page);
  await page.reload();
  await page.getByRole('button', { name: /cinder/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('alert')).toContainText('Abandon');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Continue Run' })).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Abandon and start' }).click();
  await expect(page.locator('.node').first()).toBeVisible();
});

test('opening Settings keeps the abandon confirmation', async ({ page }) => {
  await intoFight(page);
  await page.reload();
  await page.getByRole('button', { name: /cinder/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('alert')).toContainText('Abandon');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('alert')).toContainText('Abandon');
  await expect(page.getByRole('button', { name: 'Continue Run' })).toBeVisible();
});

test('export, clear the storage, import: the progress is back', async ({ page }) => {
  await intoFight(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save' }).click();
  const path = await (await download).path();

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('button', { name: 'Continue Run' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('input[type=file]').setInputFiles(path);
  await page.getByRole('button', { name: 'Replace and import' }).click();
  await expect(page.getByRole('button', { name: 'Continue Run' })).toBeVisible();
});

test('an invalid file shows an error and changes nothing', async ({ page }) => {
  await intoFight(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":999}'),
  });
  await expect(page.getByRole('alert')).toContainText('not a valid save');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Continue Run' })).toBeVisible();
});
