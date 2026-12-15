import { expect, test, type Page } from '@playwright/test';

/** Starts a Run with the White cat and steps into the first fight. */
async function intoFight(page: Page) {
  await page.goto('./?seed=save');
  await page.getByRole('button', { name: /white cat/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.locator('.node:not([disabled])').first().click();
  await expect(page.locator('.hand')).toBeVisible();
}

test('reloading mid-fight keeps hand, HP and intents', async ({ page }) => {
  await intoFight(page);
  await page.keyboard.press('e');
  await expect(page.locator('.hand')).toBeVisible();
  const before = await page.locator('main.combat').innerText();

  await page.reload();
  await page.getByRole('button', { name: 'Continue Run' }).click();
  await expect(page.locator('main.combat')).toBeVisible();
  expect(await page.locator('main.combat').innerText()).toBe(before);
});

test('starting a new Run asks before abandoning the saved one', async ({ page }) => {
  await intoFight(page);
  await page.reload();
  await page.getByRole('button', { name: /red cat/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('alert')).toContainText('Abandon');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Continue Run' })).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Abandon and start' }).click();
  await expect(page.locator('.node').first()).toBeVisible();
});
