import { test as base } from '@playwright/test'

import { CategoryPage } from '../src/pages/CategoryPage'

export interface PageFixtures {
  categoryPage: CategoryPage
}

export const test = base.extend<PageFixtures>({
  categoryPage: async ({ page }, use) => {
    await use(new CategoryPage(page))
  },
})
