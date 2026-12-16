import { expect, test } from '@playwright/test';
import { returningPlayer } from './returningPlayer';

test('volumes and mute are saved and shown again after a reload', async ({ page }) => {
  await returningPlayer(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Settings' }).click();

  const music = page.getByRole('slider', { name: 'Music volume' });
  await expect(page.getByRole('slider', { name: 'Master volume' })).toHaveValue('80');
  await expect(music).toHaveValue('50');
  await expect(page.getByRole('checkbox', { name: 'Mute' })).not.toBeChecked();

  await music.fill('20');
  await page.getByRole('checkbox', { name: 'Mute' }).check();
  await expect(music).toHaveValue('20');

  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('slider', { name: 'Music volume' })).toHaveValue('20');
  await expect(page.getByRole('slider', { name: 'Master volume' })).toHaveValue('80');
  await expect(page.getByRole('checkbox', { name: 'Mute' })).toBeChecked();

  // Mute keeps the slider values: unmuting brings the sound back as it was.
  await page.getByRole('checkbox', { name: 'Mute' }).uncheck();
  await expect(page.getByRole('slider', { name: 'Music volume' })).toHaveValue('20');
});
