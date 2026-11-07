import { test as base } from '@playwright/test'

import { CONSENT_COOKIE, REWARDS_TOOLTIP_STORAGE } from '../config/siteState'

/**
 * Auto fixture: seeds the browser state that keeps overlays off the filter (config/siteState.ts).
 *
 * - Cookie notice: sets the first-party `accepted=true` cookie the «Погоджуюсь» button would set,
 *   instead of clicking the banner. On mobile the banner otherwise covers the panel buttons (PB-12).
 * - «MAKEUP Rewards» tooltip: seeds its "already shown" localStorage flag; on mobile it otherwise
 *   intercepts the tap on «Фільтр».
 */
export const test = base.extend<{ siteState: undefined }>({
  siteState: [
    async ({ context, baseURL }, use) => {
      if (!baseURL) {
        throw new Error('baseURL is not configured')
      }
      await context.addCookies([{ ...CONSENT_COOKIE, url: baseURL }])
      await context.addInitScript(
        ({ host, key, value }) => {
          if (window.location.hostname === host && window.localStorage.getItem(key) === null) {
            window.localStorage.setItem(key, value)
          }
        },
        { host: new URL(baseURL).hostname, ...REWARDS_TOOLTIP_STORAGE },
      )
      await use(undefined)
    },
    { auto: true },
  ],
})
