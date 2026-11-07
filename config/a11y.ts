/**
 * Accessibility findings already documented as possible bugs (docs/possible-bugs.md). The @a11y
 * spec separates them from everything else: a known finding is asserted in its own `test.fail`
 * test, any other violation fails the scan test.
 *
 * A finding is identified by the axe rule and a readable class token in the offending node's HTML
 * (never the generated `shop_…` hash).
 */
export interface KnownA11yIssue {
  /** Possible-bug id, e.g. "PB-13". */
  readonly pb: string
  readonly title: string
  /** axe-core rule id. */
  readonly ruleId: string
  /** Substring of the offending node's outer HTML that identifies the element. */
  readonly nodeHtml: string
}

/** PB-13: the «Від» / «До» inputs have no accessible name (axe rule "label", WCAG 4.1.2). */
export const PB_13: KnownA11yIssue = {
  pb: 'PB-13',
  title: 'Price fields have no accessible name',
  ruleId: 'label',
  nodeHtml: 'PriceSelector__input',
}

/**
 * PB-14: the mobile Filter panel header has an empty, focusable button (axe rule "button-name",
 * WCAG 4.1.2). Marker: the header button class token.
 */
export const PB_14: KnownA11yIssue = {
  pb: 'PB-14',
  title: 'Mobile filter panel header has an empty focusable button',
  ruleId: 'button-name',
  nodeHtml: 'ModalHeader__button',
}

/** axe tags of the scan: WCAG 2.0 and 2.1, levels A and AA. */
export const WCAG_21_AA_TAGS: readonly string[] = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
