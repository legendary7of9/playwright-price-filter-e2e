import { test as base } from '@playwright/test'

import { CATEGORIES, PRIMARY_CATEGORY, type Category } from '../config/categories'
import { ENV } from '../config/env'

export interface OptionFixtures {
  /** Category under test. Override per describe with `test.use({ category })`. */
  category: Category
}

export interface LogFixtures {
  /**
   * Records a derived value (bounds, reference prices, chosen preset…) as a test annotation, so
   * a failure in the report can be reproduced without re-running.
   */
  log: (name: string, value: unknown) => void
}

export const test = base.extend<LogFixtures & OptionFixtures>({
  category: [CATEGORIES[ENV.CATEGORY ?? PRIMARY_CATEGORY], { option: true }],

  log: async ({}, use, testInfo) => {
    await use((name, value) => {
      const description = typeof value === 'string' ? value : JSON.stringify(value)
      testInfo.annotations.push({ type: name, description })
    })
  },
})
