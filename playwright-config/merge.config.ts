import { defineConfig } from '@playwright/test'

import { mergeReporters } from './reporters'

/**
 * Config for `npx playwright merge-reports --config playwright-config/merge.config.ts blob-report`
 * in the CI merge job: one HTML report, one JUnit file and one job-summary table for all projects.
 */
export default defineConfig({
  testDir: '../tests',
  reporter: mergeReporters,
})
