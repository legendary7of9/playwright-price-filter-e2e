import type { Locator, Page } from '@playwright/test'

import { escapeRegExp } from '../utils/priceParser'

/**
 * The Brand group of the filter column (desktop) / Filter panel (mobile). A brand row is a link
 * to the brand page, but clicking it toggles the checkbox instead of navigating. The count in
 * brackets is recalculated for the active price range: "Calvin Klein (41)".
 */
export class BrandFilter {
  readonly options: Locator

  constructor(readonly page: Page) {
    this.options = page.locator('[class~="FilterBrandOptionRow__option"]')
  }

  option(brandName: string): Locator {
    return this.options.filter({ hasText: new RegExp(`^${escapeRegExp(brandName)}\\s*\\(`) })
  }

  checkbox(brandName: string): Locator {
    return this.option(brandName).getByRole('checkbox')
  }
}
