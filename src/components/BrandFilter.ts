import type { Locator, Page } from '@playwright/test'

import { escapeRegExp } from '../utils/priceParser'

/**
 * The Brand group of the filter column (desktop) / Filter panel (mobile). A brand row is a link
 * to the brand page, but clicking it toggles the checkbox instead of navigating. The count in
 * brackets is recalculated for the active price range: "Calvin Klein (41)".
 *
 * Verified live 2026-11-07:
 * - the row is `a.FilterBrandOptionRow__option > label.CheckboxInput__checkbox > input + spans`;
 * - the `<input type="checkbox">` is `display:none`, so it is not in the accessibility tree and
 *   `getByRole('checkbox')` finds nothing; its `checked` state is still readable;
 * - a ticked row gains a check-icon ligature before the name ("makeup-check-regular-outline13…"),
 *   and some rows end with a gift ligature, so the name is matched on the label text span
 *   (`CheckboxInput__children`), which holds only "Name (count)" + an optional trailing ligature.
 */
export class BrandFilter {
  readonly options: Locator
  /**
   * Hidden checkboxes of the ticked rows. Use it to assert that no brand is ticked: with nothing
   * selected the group renders only the top brands and the start of the alphabet (checked live
   * 2026-11-30), so the row of a brand that was unticked may not exist at all.
   */
  readonly checkedBoxes: Locator

  constructor(readonly page: Page) {
    this.options = page.locator('[class~="FilterBrandOptionRow__option"]')
    this.checkedBoxes = this.options.locator('input[type="checkbox"]:checked')
  }

  /** Text span of the row: "Name (count)" followed by an optional icon ligature. */
  label(brandName: string): Locator {
    return this.options.locator(this.labelText(brandName))
  }

  /** The whole row (the click target that toggles the brand). */
  option(brandName: string): Locator {
    // `has` is resolved inside each row, so the inner locator must be page-rooted.
    return this.options.filter({ has: this.labelText(brandName) })
  }

  private labelText(brandName: string): Locator {
    return this.page
      .locator('[class~="CheckboxInput__children"]')
      .filter({ hasText: new RegExp(`^${escapeRegExp(brandName)}\\s\\(\\d+\\)`) })
  }

  /** The hidden checkbox input of the row; use for checked-state assertions only. */
  checkbox(brandName: string): Locator {
    return this.option(brandName).locator('input[type="checkbox"]')
  }
}
