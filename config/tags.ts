/**
 * Test tags. Projects select tests by platform tag (see playwright-config/projects.ts):
 * a spec must carry @desktop and/or @mobile to run at all.
 */
export const TAG = {
  DESKTOP: '@desktop',
  MOBILE: '@mobile',
  SMOKE: '@smoke',
  REGRESSION: '@regression',
  PRICE_FILTER: '@price-filter',
  /** Accessibility checks. Excluded from regular runs; run with `npm run test:a11y`. */
  A11Y: '@a11y',
  /** Runs as `test.fail` while a possible bug from docs/possible-bugs.md is present. */
  POSSIBLE_BUG: '@possible-bug',
} as const

export type Tag = (typeof TAG)[keyof typeof TAG]

/** Shorthand for shared cases that run on every platform. */
export const ALL_PLATFORMS: readonly Tag[] = [TAG.DESKTOP, TAG.MOBILE]
