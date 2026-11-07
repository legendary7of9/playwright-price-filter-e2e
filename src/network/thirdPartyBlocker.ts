import type { BrowserContext } from '@playwright/test'

import { isBlockedUrl } from '../utils/hosts'

/**
 * Aborts requests to third-party hosts (analytics, ads, replay, chat) for the whole context.
 * Returns a function that removes the route again.
 */
export async function blockThirdParty(
  context: BrowserContext,
  blockedHosts: readonly string[],
): Promise<() => Promise<void>> {
  const matcher = (url: URL): boolean => isBlockedUrl(url.href, blockedHosts)
  await context.route(matcher, (route) => route.abort('blockedbyclient'))
  return () => context.unroute(matcher)
}
