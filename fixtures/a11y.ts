import AxeBuilder from '@axe-core/playwright'
import { test as base } from '@playwright/test'

export interface A11yFixtures {
  /** Axe builder preconfigured for WCAG 2.x A/AA rules. Used by @a11y specs only. */
  makeAxeBuilder: () => AxeBuilder
}

export const test = base.extend<A11yFixtures>({
  makeAxeBuilder: async ({ page }, use) => {
    await use(() => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']))
  },
})
