import { defineConfig, devices } from '@playwright/test';
import { ENV, PUERTO } from './e2e/entorno';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: { ...devices['Pixel 7'], baseURL: `http://localhost:${PUERTO}` },
  webServer: {
    command: `pnpm build && pnpm start -p ${PUERTO}`,
    url: `http://localhost:${PUERTO}`,
    env: ENV,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
