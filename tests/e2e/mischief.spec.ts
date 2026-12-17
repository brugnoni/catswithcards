import { expect, test } from '@playwright/test';
import { SAVE_VERSION } from '../../src/save/migrations';

test('with level 1 open, picking it starts a Run at that level and remembers it', async ({
  page,
}) => {
  await page.addInitScript((version) => {
    if (!localStorage.getItem('cwc:profile'))
      localStorage.setItem(
        'cwc:profile',
        JSON.stringify({
          version,
          profile: {
            settings: {},
            finishedRun: true,
            fish: 0,
            unlocks: [],
            openLevel: 1,
            lastLevel: 0,
            achievements: [],
            wonWith: [],
            seenEvents: [],
            cosmetics: [],
          },
        }),
      );
  }, SAVE_VERSION);
  await page.goto('./');
  await page.getByLabel('Mischief level').selectOption('1');
  await expect(page.getByText('One more elite on floors 5 and 6')).toBeVisible();
  await page.getByRole('button', { name: /sir biscuit/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.locator('.node').first()).toBeVisible();
  await expect(page.locator('.mischief-level')).toHaveText('Mischief 1');
  await page.reload();
  await page.getByRole('button', { name: 'Continue Run' }).click();
  await expect(page.locator('.mischief-level')).toHaveText('Mischief 1');
});
