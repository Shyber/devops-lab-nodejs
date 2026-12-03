import { defineConfig, devices } from '@playwright/test'
import crypto from 'node:crypto'

process.env.CIRS_E2E_TEST_SEED ||= crypto.randomUUID()

const frontendPort = Number(process.env.CIRS_E2E_FRONTEND_PORT || 5188)
const channel = process.env.CIRS_BROWSER_CHANNEL

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45000,
  expect: { timeout: 10000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  outputDir: 'test-results/artifacts',
  use: { baseURL: `http://127.0.0.1:${frontendPort}/ui/`, trace: 'retain-on-failure', screenshot: 'only-on-failure', ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 }, ...(channel ? { channel } : {}) },
  webServer: {
    command: 'node scripts/e2e-server.mjs',
    url: `http://127.0.0.1:${frontendPort}/api/setup/status`,
    timeout: 180000,
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 15000 }
  }
})
