import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:3100' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: { command: 'node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3100', env: { NEXT_PUBLIC_IDENTITY_ENABLED: 'true', NEXT_DIST_DIR: '.next-playwright' }, url: 'http://127.0.0.1:3100', reuseExistingServer: false, timeout: 120000 },
});
