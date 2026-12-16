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
            achievements: [],
            wonWith: [],
            seenEvents: [],
            cosmetics: [],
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
          achievements: [],
          wonWith: [],
          seenEvents: [],
          cosmetics: [],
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

test('the Achievements tab lists all of them with their condition, earned or not', async ({
  page,
}) => {
  await page.addInitScript((version) => {
    localStorage.setItem(
      'cwc:profile',
      JSON.stringify({
        version,
        profile: {
          settings: {},
          finishedRun: true,
          fish: 20,
          unlocks: [],
          openLevel: 0,
          lastLevel: 0,
          achievements: ['firstPounce'],
          wonWith: [],
          seenEvents: [],
          cosmetics: [],
        },
      }),
    );
  }, SAVE_VERSION);
  await page.goto('./');
  await page.getByRole('button', { name: 'Collection' }).click();
  await page.getByRole('button', { name: 'Achievements' }).click();
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(25);
  const first = page.getByRole('listitem').filter({ hasText: 'First Pounce' });
  await expect(first).toContainText('Win a fight');
  await expect(first).toContainText('Earned');
  const rainbow = page.getByRole('listitem').filter({ hasText: 'Rainbow' });
  await expect(rainbow).toContainText('Win with every color at least once');
  await expect(rainbow).toContainText('Not earned yet');
});

test('a hat turned on stays on after a reload', async ({ page }) => {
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
            openLevel: 0,
            lastLevel: 0,
            achievements: ['whiteChampion'],
            wonWith: [],
            seenEvents: [],
            cosmetics: [],
          },
        }),
      );
  }, SAVE_VERSION);
  const hat = async () => {
    await page.getByRole('button', { name: 'Collection' }).click();
    await page.getByRole('button', { name: 'Cosmetics' }).click();
    return page
      .getByRole('listitem')
      .filter({ hasText: 'White knight helmet' })
      .getByRole('button');
  };
  await page.goto('./');
  const toggle = await hat();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(await hat()).toHaveAttribute('aria-pressed', 'true');
});
