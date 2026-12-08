import { defineConfig, devices } from '@playwright/test';

/**
 * The smoke test (PRD §12): one run at desktop size, one at phone-landscape size. It starts the
 * game's dev server itself (the dev menu opens with the backquote key), or tests a deployment
 * when TAMGA_URL is set.
 */
const url = process.env.TAMGA_URL;
/** Its own port, so another project's dev server on Vite's default 5173 is never tested by mistake. */
const port = Number(process.env.TAMGA_PORT ?? 5199);

export default defineConfig({
  testDir: '.',
  timeout: 300_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  retries: 0,
  // Reduced motion: the game turns its looping animations off, so buttons hold still to be clicked.
  use: { baseURL: url ?? `http://localhost:${port}`, trace: 'retain-on-failure', screenshot: 'only-on-failure', reducedMotion: 'reduce' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    { name: 'phone-landscape', use: { ...devices['Pixel 7 landscape'] } },
  ],
  webServer: url
    ? undefined
    : { command: `npm run dev -w @tamga/game -- --port ${port} --strictPort`, cwd: '..', url: `http://localhost:${port}`, reuseExistingServer: false, timeout: 120_000 },
});
