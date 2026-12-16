import { expect, test } from '@playwright/test';
import { content } from '../../src/content';
import { apply } from '../../src/engine/apply';
import { createGame } from '../../src/engine/state';
import { SAVE_VERSION } from '../../src/save/migrations';

// A saved fight where the only cat is one hit from death: ending the turn loses the Run.
const started = apply(
  createGame('fish'),
  { type: 'startRun', party: ['white'], seed: 'fish' },
  content,
);
const fighting = apply(started, { type: 'chooseNode', column: 0 }, content);
const dying = {
  ...fighting,
  run: { ...fighting.run!, cats: [{ ...fighting.run!.cats[0]!, hp: 1 }] },
  fight: { ...fighting.fight!, cats: [{ ...fighting.fight!.cats[0]!, hp: 1, block: 0 }] },
};

test('a lost Run pays Fish once, and reloading does not pay again', async ({ page }) => {
  await page.addInitScript(
    ([run, version]) => {
      if (!localStorage.getItem('cwc:profile'))
        localStorage.setItem(
          'cwc:profile',
          JSON.stringify({
            version,
            profile: {
              settings: {},
              finishedRun: true,
              fish: 4,
              unlocks: [],
              openLevel: 0,
              lastLevel: 0,
              achievements: [],
              wonWith: [],
              seenEvents: [],
              cosmetics: [],
            },
          }),
        );
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('cwc:run', run);
      }
    },
    [JSON.stringify({ version: SAVE_VERSION, state: dying }), SAVE_VERSION] as const,
  );
  await page.goto('./');
  await page.getByRole('button', { name: 'Continue Run' }).click();
  for (let i = 0; i < 5 && !(await page.getByText('You lost.').isVisible()); i++)
    await page.keyboard.press('e');
  await expect(page.getByText('Floors reached: 1 → 1 Fish')).toBeVisible();
  await expect(page.getByText('Fish earned: 1')).toBeVisible();
  await expect(page.getByText('Your Fish: 5')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  const fish = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('cwc:profile')!).profile.fish);
  expect(await fish()).toBe(5);
});

test('abandoning a Run pays like a loss, once', async ({ page }) => {
  await page.addInitScript(
    ([run, version]) => {
      if (localStorage.getItem('cwc:profile')) return;
      localStorage.setItem(
        'cwc:profile',
        JSON.stringify({
          version,
          profile: {
            settings: {},
            finishedRun: true,
            fish: 4,
            unlocks: [],
            openLevel: 0,
            lastLevel: 0,
            achievements: [],
            wonWith: [],
            seenEvents: [],
            cosmetics: [],
          },
        }),
      );
      localStorage.setItem('cwc:run', run);
    },
    [JSON.stringify({ version: SAVE_VERSION, state: fighting }), SAVE_VERSION] as const,
  );
  await page.goto('./');
  await page.getByRole('button', { name: /red cat/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Abandon and start' }).click();
  await expect(page.locator('.node').first()).toBeVisible();
  const fish = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('cwc:profile')!).profile.fish);
  expect(await fish()).toBe(5);
  await page.reload();
  expect(await fish()).toBe(5);
});
