import { devices, type Project } from '@playwright/test'

import { ENV } from '../config/env'
import { TAG } from '../config/tags'

/**
 * Browser projects. A spec runs in a project only if it carries the project's platform tag, so a
 * shared case tagged @desktop + @mobile runs three times and a [Web]/[Mob] case only where it
 * belongs. No `if (isMobile)` in specs: flows hide the platform difference.
 *
 * Accessibility specs (@a11y) are excluded from every regular run and are the only ones selected
 * when A11Y=1 (`npm run test:a11y`), so they never fail the main run.
 */
function platformFilter(platformTag: string): Pick<Project, 'grep' | 'grepInvert'> {
  if (ENV.A11Y) {
    return { grep: new RegExp(`^(?=.*${TAG.A11Y})(?=.*${platformTag})`) }
  }
  return { grep: new RegExp(platformTag), grepInvert: new RegExp(TAG.A11Y) }
}

export const projects: Project[] = [
  {
    name: 'desktop-chrome',
    use: {
      ...devices['Desktop Chrome'],
      viewport: { width: 1920, height: 1080 },
    },
    ...platformFilter(TAG.DESKTOP),
  },
  {
    // Chromium with a real mobile user agent, touch and DPR. The site serves the same markup to
    // mobile user agents (checked 2026-11-07); the layout is responsive CSS.
    name: 'mobile-android',
    use: { ...devices['Pixel 7'] },
    ...platformFilter(TAG.MOBILE),
  },
  {
    name: 'mobile-ios',
    use: { ...devices['iPhone 13'] },
    ...platformFilter(TAG.MOBILE),
  },
]
