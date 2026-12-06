import { defineConfig } from '@playwright/test';

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests',
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 8_000,
  },
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3099',
    trace: 'retain-on-failure',
    launchOptions: isCI
      ? {
          args: ['--use-gl=angle', '--use-angle=swiftshader'],
        }
      : undefined,
  },
  projects: [
    {
      name: 'chromium',
      use: isCI
        ? { browserName: 'chromium' }
        : { browserName: 'chromium', channel: 'chrome' },
    },
  ],
});
