import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4321';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/connect.spec.mjs',
  use: { baseURL },
  webServer: {
    command: 'npm run dev -- --host 0.0.0.0',
    url: `${baseURL}/_astro/status`,
    reuseExistingServer: !process.env.CI,
  },
});
