import { defineConfig, devices } from '@playwright/test';

/**
 * The smoke test (PRD §12): one run at desktop size, one at phone-landscape size. It starts the
 * game's dev server itself (the dev menu opens with the backquote key), or tests a deployment
 * when TAMGA_URL is set.
 */
const url = process.env.TAMGA_URL;

export default defineConfig({
  testDir: '.',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  retries: 0,
  use: { baseURL: url ?? 'http://localhost:5173', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    { name: 'phone-landscape', use: { ...devices['Pixel 7 landscape'] } },
  ],
  webServer: url
    ? undefined
    : { command: 'npm run dev -w @tamga/game -- --port 5173 --strictPort', cwd: '..', url: 'http://localhost:5173', reuseExistingServer: true, timeout: 120_000 },
});
