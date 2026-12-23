import { expect, test, type Page } from '@playwright/test';
import type { GameState } from '../../src/engine/state';
import { returningPlayer } from './returningPlayer';

/** Starts a Run with the White cat, steps into the first fight, then edits the saved game and resumes it. */
async function resume(page: Page, patch: (state: GameState) => void) {
  await returningPlayer(page);
  await page.goto('./?seed=layout');
  await page.getByRole('button', { name: /sir biscuit/i }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.locator('.node:not([disabled])').first().click();
  await expect(page.locator('.hand')).toBeVisible();
  await page.evaluate((source) => {
    const save = JSON.parse(localStorage.getItem('cwc:run')!);
    new Function('state', source)(save.state);
    localStorage.setItem('cwc:run', JSON.stringify(save));
  }, `(${patch})(state)`);
  await page.reload();
  await page.getByRole('button', { name: 'Continue Run' }).click();
}

test('cards in a reward list are as big as cards in the hand', async ({ page }) => {
  await resume(page, (state) => {
    state.fight!.outcome = 'won';
    state.run!.reward = state.run!.deck.slice(0, 3);
  });
  const box = await page.locator('.node-screen .cards li').first().boundingBox();
  expect([box!.width, box!.height]).toEqual([176, 242]);
});

test('a full hand fits the window', async ({ page }) => {
  await resume(page, (state) => {
    state.fight!.hand = Array(10).fill(state.run!.deck[0]);
  });
  const boxes = await page.locator('.hand .card').evaluateAll((cards) =>
    cards.map((card) => {
      const { left, right } = card.getBoundingClientRect();
      return [left, right];
    }),
  );
  expect(boxes).toHaveLength(10);
  for (const [left, right] of boxes) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(1280);
  }
});

test('the party screen in front of a saved Run hides the Run’s deck and relics', async ({
  page,
}) => {
  await resume(page, (state) => {
    state.run!.relics = ['looseChange'];
  });
  await expect(page.getByRole('button', { name: /^Deck/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Continue Run' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Deck/ })).toBeHidden();
  await expect(page.getByRole('list', { name: 'Relics' })).toBeHidden();
});
