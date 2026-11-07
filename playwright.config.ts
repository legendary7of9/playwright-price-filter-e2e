import 'dotenv/config'

import { defineConfig } from '@playwright/test'

import { ENV } from './config/env'
import { TIMEOUT } from './config/timeouts'
import { projects } from './playwright-config/projects'
import { reporters } from './playwright-config/reporters'

/**
 * The target is a live third-party production site: at most 2 workers, retries only in CI, no
 * load, no login, cart or orders. Traces and screenshots are kept for failures only.
 */
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  outputDir: './test-results/artifacts',
  fullyParallel: true,
  forbidOnly: ENV.CI,
  retries: ENV.CI ? 1 : 0,
  workers: ENV.WORKERS,
  timeout: TIMEOUT.TEST,
  expect: { timeout: TIMEOUT.EXPECT },
  reporter: reporters(ENV.CI),
  use: {
    baseURL: ENV.BASE_URL,
    locale: 'uk-UA',
    timezoneId: 'Europe/Kyiv',
    actionTimeout: TIMEOUT.ACTION,
    navigationTimeout: TIMEOUT.NAVIGATION,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects,
})
