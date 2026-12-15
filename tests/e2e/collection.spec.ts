import { expect, test } from '@playwright/test';
import { SAVE_VERSION } from '../../src/save/migrations';

test('buying an unlock takes its Fish and it is still owned after a reload', async ({ page }) => {
  await page.addInitScript((version) => {
    if (!localStorage.getItem('cwc:profile'))
      localStorage.setItem(
        'cwc:profile',
        JSON.stringify({
          version,
          profile: {
            settings: {},
            finishedRun: true,
            fish: 60,
            unlocks: [],
            openLevel: 0,
            lastLevel: 0,
          },
        }),
      );
  }, SAVE_VERSION);
  await page.goto('./');
  await page.getByRole('button', { name: 'Collection' }).click();
  await expect(page.getByText('An open window')).toBeVisible();
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Friendly Neighbors' })
    .getByRole('button', { name: 'Buy for 50 Fish' })
    .focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Owned')).toBeVisible();
  await expect(page.getByText('Your Fish: 10')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Collection' }).click();
  await expect(page.getByText('Owned')).toBeVisible();
  await expect(page.getByText('Your Fish: 10')).toBeVisible();
});

test('an unlock that costs too much is disabled and shows its price', async ({ page }) => {
  await page.addInitScript((version) => {
    localStorage.setItem(
      'cwc:profile',
      JSON.stringify({
        version,
        profile: {
          settings: {},
          finishedRun: true,
          fish: 49,
          unlocks: [],
          openLevel: 0,
          lastLevel: 0,
        },
      }),
    );
  }, SAVE_VERSION);
  await page.goto('./');
  await page.getByRole('button', { name: 'Collection' }).click();
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: 'Friendly Neighbors' })
      .getByRole('button', { name: 'Buy for 50 Fish' }),
  ).toBeDisabled();
});
