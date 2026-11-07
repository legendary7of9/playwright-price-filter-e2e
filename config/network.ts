/**
 * Third-party hosts aborted during tests: analytics, ads, session replay, error reporting, chat.
 * They do not affect the price filter, slow the page down and add noise to traces.
 *
 * Matching is by hostname (exact or subdomain), never by URL substring: the site ships its own
 * first-party bundle chunk named `/assets/sentry-<hash>.js`, and aborting it breaks hydration so
 * the price fields silently stop working. The bot-protection token host (*.awswaf.com) and the
 * image CDN (u.makeup.com.ua) are deliberately not listed.
 */
export const BLOCKED_HOSTS: readonly string[] = [
  'googletagmanager.com',
  'google-analytics.com',
  'analytics.google.com',
  'doubleclick.net',
  'www.google.com',
  'www.google.com.ua',
  'clarity.ms',
  'facebook.net',
  'facebook.com',
  'tiktok.com',
  'tiktokw.us',
  'bing.com',
  'sentry.shopster.com.ua',
  'franken-analytics.makeup.global',
  'chat.makeup.global',
]
