import { PriceFilterActions } from '../src/flows/PriceFilterActions'
import { test as base } from './pages'

export interface FlowFixtures {
  /** Glossary verbs of docs/test-cases.md §1.1; hides desktop vs mobile differences. */
  priceFilter: PriceFilterActions
}

export const test = base.extend<FlowFixtures>({
  priceFilter: async ({ page, categoryPage, isMobile }, use) => {
    await use(new PriceFilterActions(page, categoryPage, isMobile))
  },
})
