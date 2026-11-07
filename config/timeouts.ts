/**
 * Timeouts in milliseconds. The target is a live production site behind a bot-protection
 * challenge with a ~4.5 MB server-rendered category page, so navigation gets generous headroom.
 */
export const TIMEOUT = {
  /** Whole test, including fixtures. */
  TEST: 120_000,
  /** Default for web-first assertions and expect.poll. */
  EXPECT: 15_000,
  /** Single action: click, fill, press. */
  ACTION: 15_000,
  /** page.goto and similar. */
  NAVIGATION: 60_000,
  /** Waiting for the catalogue product-list response after a filter change. */
  CATALOG_RESPONSE: 30_000,
  /** Waiting for the page to become interactive after the server-rendered HTML arrives. */
  HYDRATION: 45_000,
} as const
