/**
 * Browser state seeded before every test so that no overlay covers the filter.
 *
 * Cookie notice: clicking «Погоджуюсь» only sets the first-party cookie `accepted=true`
 * (verified 2026-11-07). The fixture sets that cookie directly instead of clicking the banner,
 * so tests do not depend on the banner's timing or position. Third-party trackers are blocked
 * anyway (config/network.ts), so no marketing tag runs whatever the cookie says.
 *
 * «MAKEUP Rewards» tooltip: shown to signed-out visitors under the header on mobile, where it
 * intercepts the tap on «Фільтр». Closing it stores `rewardModalWasShown: true` in the
 * `global-store` localStorage entry; the fixture seeds the same entry.
 */
export const CONSENT_COOKIE = { name: 'accepted', value: 'true' } as const

export const REWARDS_TOOLTIP_STORAGE = {
  key: 'global-store',
  value: JSON.stringify({ state: { rewardModalWasShown: true }, version: 0 }),
} as const
