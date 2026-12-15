import { expect, test } from '@playwright/test';
import { returningPlayer } from './returningPlayer';

test('choose a party and win a fight with only the keyboard', async ({ page }) => {
  await returningPlayer(page);
  await page.goto('./?seed=e2e');
  // The three cats, then Start.
  for (const key of ['Space', 'Space', 'Space', 'Enter']) {
    await page.keyboard.press('Tab');
    await page.keyboard.press(key);
  }
  await expect(page.locator('.node').first()).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.hand')).toBeVisible();

  const reward = page.getByRole('heading', { name: 'Reward' });
  for (let turn = 0; turn < 30 && !(await reward.isVisible()); turn++) {
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('1');
      await page.keyboard.press('Enter');
      // Enter on the reward screen would leave it.
      if (await reward.isVisible()) break;
    }
    if (!(await reward.isVisible())) await page.keyboard.press('e');
  }
  await expect(reward).toBeVisible();
  // The first win shows its notice without blocking the reward screen.
  await expect(page.getByRole('status').filter({ hasText: 'First Pounce' })).toBeVisible();
});

test('switching to Spanish changes the party screen text', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Choose 1 to 3 cats' })).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Español' }).click();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('heading', { name: 'Elegí de 1 a 3 gatos' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Empezar' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  // The choice is saved in the profile and survives a reload.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Elegí de 1 a 3 gatos' })).toBeVisible();
  // Esc opens and closes the settings.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Elegí de 1 a 3 gatos' })).toBeVisible();
});

test('a first-time player starts with White suggested, and it is cleared by picking another cat', async ({
  page,
}) => {
  await page.goto('./');
  const white = page.getByRole('button', { name: /white cat/i });
  await expect(white).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Suggested for your first Run')).toBeVisible();
  await page.getByRole('button', { name: /red cat/i }).click();
  await expect(page.getByText('Suggested for your first Run')).toBeHidden();
  await expect(white).toHaveAttribute('aria-pressed', 'true');
});

test('opening Settings on party select keeps the chosen party, also after a language change', async ({
  page,
}) => {
  await returningPlayer(page);
  await page.goto('./');
  const pressed = (name: RegExp) => page.getByRole('button', { name });
  await pressed(/blue cat/i).click();
  await pressed(/black cat/i).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Español' }).click();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(pressed(/gato azul/i)).toHaveAttribute('aria-pressed', 'true');
  await expect(pressed(/gato negro/i)).toHaveAttribute('aria-pressed', 'true');
  await expect(pressed(/gato blanco/i)).toHaveAttribute('aria-pressed', 'false');
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('cwc:profile')!));
  expect(profile.profile).toMatchObject({ finishedRun: true, settings: { language: 'es' } });
});

test('a dismissed first-Run suggestion stays dismissed after opening Settings', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: /red cat/i }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByText('Suggested for your first Run')).toBeHidden();
  await expect(page.getByRole('button', { name: /red cat/i })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
