import { defineConfig } from '@playwright/test';

const port = 8790;

export default defineConfig({
  testDir: 'test/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: 'node server/index.js',
    url: `http://127.0.0.1:${port}/api/health`,
    env: { PORT: String(port) },
  },
});
