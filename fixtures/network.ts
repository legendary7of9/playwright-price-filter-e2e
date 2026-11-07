import { test as base } from '@playwright/test'

import { BLOCKED_HOSTS } from '../config/network'
import { blockThirdParty } from '../src/network/thirdPartyBlocker'

/**
 * Auto fixture: aborts third-party analytics, ads, replay and chat requests for every test
 * (config/network.ts). Faster pages, fewer moving parts in traces.
 */
export const test = base.extend<{ thirdPartyBlocker: undefined }>({
  thirdPartyBlocker: [
    async ({ context }, use) => {
      const unblock = await blockThirdParty(context, BLOCKED_HOSTS)
      await use(undefined)
      await unblock().catch(() => undefined)
    },
    { auto: true },
  ],
})
