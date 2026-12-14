import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173/catswithcards/';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL: url },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: {
    command: 'pnpm preview --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
