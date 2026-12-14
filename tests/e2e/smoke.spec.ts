import { expect, test } from '@playwright/test';

test('the built app loads and shows the title', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Cats with Cards' })).toBeVisible();
});
