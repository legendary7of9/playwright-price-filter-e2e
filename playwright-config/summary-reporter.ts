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

/** Annotation type the in-range matcher records for an explained PB-01 outlier. */
export const PB01_ANNOTATION = 'possible bug PB-01'
const MAX_PB01_LINES = 30

/** Explained PB-01 outliers of a test (last run), as "[project] title — description" lines. */
export function pb01Lines(test: TestCase): string[] {
  const project = test.parent.project()?.name ?? 'unknown'
  return test.annotations
    .filter((annotation) => annotation.type === PB01_ANNOTATION)
    .map((annotation) => `[${project}] ${test.title} — ${annotation.description ?? ''}`)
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
    const pb01 = [
      ...new Set((this.root?.allTests() ?? []).flatMap((test) => pb01Lines(test))),
    ].sort()
    const pb01Section =
      pb01.length === 0
        ? []
        : [
            `#### Explained PB-01 outliers: ${pb01.length}`,
            '',
            'Cards shown outside the filtered range whose product carries another price inside it ' +
              '(docs/possible-bugs.md#pb-01). They do not fail the run.',
            '',
            ...pb01.slice(0, MAX_PB01_LINES).map((line) => `- ${line}`),
            ...(pb01.length > MAX_PB01_LINES
              ? [`- … and ${pb01.length - MAX_PB01_LINES} more (see the HTML report)`]
              : []),
            '',
          ]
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
      ...pb01Section,
    ].join('\n')
  }
}
