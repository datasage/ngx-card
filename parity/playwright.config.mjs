import { defineConfig } from '@playwright/test';

// Built by run.sh: dist/reference (4.x) and dist/candidate (this branch).
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    // Set PARITY_CHANNEL=chrome to use an installed Chrome instead of
    // Playwright's downloaded Chromium.
    channel: process.env.PARITY_CHANNEL || undefined,
  },
  webServer: [
    { command: 'node serve.mjs dist/reference 4401', url: 'http://127.0.0.1:4401/', reuseExistingServer: false },
    { command: 'node serve.mjs dist/candidate 4402', url: 'http://127.0.0.1:4402/', reuseExistingServer: false },
  ],
});
