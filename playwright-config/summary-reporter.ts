import { appendFileSync } from 'node:fs'

import type { FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter'

type Bucket = 'passed' | 'failed' | 'flaky' | 'expectedFail' | 'skipped'

const COLUMNS: ReadonlyArray<[Bucket, string]> = [
  ['passed', 'Passed'],
  ['failed', 'Failed'],
  ['flaky', 'Flaky'],
  ['expectedFail', 'Expected fail'],
  ['skipped', 'Skipped'],
]

function emptyCounts(): Record<Bucket, number> {
  return { passed: 0, failed: 0, flaky: 0, expectedFail: 0, skipped: 0 }
}

/** Classifies a test by its final outcome across retries. */
export function bucketOf(test: TestCase): Bucket {
  switch (test.outcome()) {
    case 'skipped':
      return 'skipped'
    case 'flaky':
      return 'flaky'
    case 'unexpected':
      return 'failed'
    case 'expected':
      return test.expectedStatus === 'failed' ? 'expectedFail' : 'passed'
  }
}

/**
 * Writes a Markdown table of results per project to the GitHub Actions job summary
 * ($GITHUB_STEP_SUMMARY). Does nothing outside GitHub Actions. Never throws: a reporter error
 * must not mask test results.
 */
export default class GitHubSummaryReporter implements Reporter {
  private root: Suite | undefined

  onBegin(_config: unknown, suite: Suite): void {
    this.root = suite
  }

  printsToStdio(): boolean {
    return false
  }

  onEnd(result: FullResult): void {
    const target = process.env.GITHUB_STEP_SUMMARY
    if (!target || !this.root) return
    try {
      appendFileSync(target, this.render(result))
    } catch (error) {
      console.warn(`[summary-reporter] could not write the job summary: ${String(error)}`)
    }
  }

  private render(result: FullResult): string {
    const perProject = new Map<string, Record<Bucket, number>>()
    for (const test of this.root?.allTests() ?? []) {
      const project = test.parent.project()?.name ?? 'unknown'
      const counts = perProject.get(project) ?? emptyCounts()
      counts[bucketOf(test)] += 1
      perProject.set(project, counts)
    }
    const total = emptyCounts()
    const rows = [...perProject.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([project, counts]) => {
        for (const [bucket] of COLUMNS) total[bucket] += counts[bucket]
        return `| ${project} | ${COLUMNS.map(([bucket]) => counts[bucket]).join(' | ')} |`
      })
    const header = `| Project | ${COLUMNS.map(([, label]) => label).join(' | ')} |`
    const divider = `|---|${COLUMNS.map(() => '---:').join('|')}|`
    const totalRow = `| **Total** | ${COLUMNS.map(([bucket]) => `**${total[bucket]}**`).join(' | ')} |`
    const minutes = (result.duration / 60_000).toFixed(1)
    return [
      `### Playwright results: ${result.status}`,
      '',
      header,
      divider,
      ...rows,
      totalRow,
      '',
      `Duration: ${minutes} min. "Expected fail" = \`test.fail\` cases tied to a possible bug ` +
        '(docs/possible-bugs.md) that still reproduces.',
      '',
    ].join('\n')
  }
}
