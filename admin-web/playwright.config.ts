import { defineConfig } from '@playwright/test';

const STUB = 'http://localhost:54399';
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:3100',
    // Sans CHROME_PATH, Playwright utilise son Chromium interne (portable Windows/macOS/Linux).
    launchOptions: {
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
      args: ['--no-sandbox'],
    },
  },
  webServer: [
    { command: 'node e2e/stub-supabase.mjs', url: `${STUB}/__calls`, reuseExistingServer: true },
    {
      command: 'npx next start -p 3100',
      url: 'http://localhost:3100/login',
      reuseExistingServer: false,
      env: { NEXT_PUBLIC_SUPABASE_URL: STUB, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-test', APP_ENV: 'development' },
    },
  ],
});
