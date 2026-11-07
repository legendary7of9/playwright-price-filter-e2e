/**
 * Pure post-processing of axe-core results. Own minimal types, so this module needs neither axe
 * nor Playwright.
 */

export interface AxeNode {
  readonly html: string
  readonly target: unknown
  readonly failureSummary?: string
}

export interface AxeViolation {
  readonly id: string
  readonly impact?: string | null
  readonly help: string
  readonly helpUrl: string
  readonly tags: readonly string[]
  readonly nodes: readonly AxeNode[]
}

export interface KnownIssueMatcher {
  readonly ruleId: string
  readonly nodeHtml: string
}

export interface ViolationSplit {
  /** Nodes that match a known issue, grouped by rule. */
  readonly known: AxeViolation[]
  /** Everything else, grouped by rule. */
  readonly unexpected: AxeViolation[]
}

/**
 * Splits violations node by node: a node belongs to a known issue when the rule matches and its
 * HTML contains the issue's marker. A rule with both kinds of nodes appears on both sides, so a
 * known rule can never hide a new offending element.
 */
export function splitViolations(
  violations: readonly AxeViolation[],
  knownIssues: readonly KnownIssueMatcher[],
): ViolationSplit {
  const known: AxeViolation[] = []
  const unexpected: AxeViolation[] = []
  for (const violation of violations) {
    const isKnown = (node: AxeNode): boolean =>
      knownIssues.some(
        (issue) => issue.ruleId === violation.id && node.html.includes(issue.nodeHtml),
      )
    const knownNodes = violation.nodes.filter(isKnown)
    const otherNodes = violation.nodes.filter((node) => !isKnown(node))
    if (knownNodes.length > 0) known.push({ ...violation, nodes: knownNodes })
    if (otherNodes.length > 0) unexpected.push({ ...violation, nodes: otherNodes })
  }
  return { known, unexpected }
}

/** One line per offending node: "rule (impact): help — <html>". For readable failure messages. */
export function describeViolations(violations: readonly AxeViolation[]): string[] {
  return violations.flatMap((violation) =>
    violation.nodes.map(
      (node) =>
        `${violation.id} (${violation.impact ?? 'n/a'}): ${violation.help} — ${node.html.slice(0, 160)}`,
    ),
  )
}
