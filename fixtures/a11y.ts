import AxeBuilder from '@axe-core/playwright'
import { test as base } from '@playwright/test'

import { WCAG_21_AA_TAGS } from '../config/a11y'

export interface A11yFixtures {
  /** Axe builder preconfigured for WCAG 2.x A/AA rules. Used by @a11y specs only. */
  makeAxeBuilder: () => AxeBuilder
}

export const test = base.extend<A11yFixtures>({
  makeAxeBuilder: async ({ page }, use) => {
    await use(() => new AxeBuilder({ page }).withTags([...WCAG_21_AA_TAGS]))
  },
})
