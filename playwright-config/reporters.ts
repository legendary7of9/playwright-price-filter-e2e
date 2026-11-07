import path from 'node:path'

import type { ReporterDescription } from '@playwright/test'

// Absolute, because Playwright resolves reporter paths relative to the config file and the merge
// config lives in a different directory than playwright.config.ts.
const summaryReporter = path.join(__dirname, 'summary-reporter.ts')
const repoRoot = path.join(__dirname, '..')
const htmlReportDir = path.join(repoRoot, 'playwright-report')
const junitFile = path.join(repoRoot, 'test-results', 'junit.xml')

/**
 * Local: list + HTML. CI: each matrix job writes a blob report that the merge job turns into one
 * HTML report; JUnit for CI integrations; the job summary table is written by the custom reporter.
 */
export function reporters(isCi: boolean): ReporterDescription[] {
  if (isCi) {
    return [
      ['list'],
      ['blob', { outputDir: 'blob-report' }],
      ['junit', { outputFile: 'test-results/junit.xml' }],
      [summaryReporter],
    ]
  }
  return [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ]
}

/** Reporters of the merge-reports job (see playwright-config/merge.config.ts). */
export const mergeReporters: ReporterDescription[] = [
  ['html', { open: 'never', outputFolder: htmlReportDir }],
  ['junit', { outputFile: junitFile }],
  [summaryReporter],
]
