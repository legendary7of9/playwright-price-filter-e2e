import type { Locator, Page } from '@playwright/test'

import { escapeRegExp } from '../utils/priceParser'

/**
 * The «Вартість» block (the task calls it «Ціна»). On desktop it sits at the bottom of the left
 * filter column; on mobile the same markup lives inside the full-screen Filter panel.
 *
 * Locator notes (docs/test-cases.md §1.2):
 * - no data-testid on the site; classes look like "PriceSelector__field shop_<hash>". The readable
 *   part is a separate class token, so `[class~="…"]` matches it exactly, unlike `[class*="…"]`,
 *   which also hits "PriceSelector__fields";
 * - the inputs have no accessible name (PB-13), so they are found through their labelled field.
 */
export class PriceFilter {
  /** Selector used to detect hydration: React attaches its props to this input once interactive. */
  static readonly INPUT_SELECTOR = '[class~="PriceSelector__input"]'
  /**
   * The block has no wrapper, so an accessibility scan is scoped to its three sibling parts: the
   * «Вартість» toggle, the preset list and the field list.
   */
  static readonly SCOPE_SELECTORS: readonly string[] = [
    '[class~="PriceSelector__button"]',
    '[class~="PriceSelector__price"]',
    '[class~="PriceSelector__fields"]',
  ]

  /** Heading toggle «Вартість» that expands / collapses the block. */
  readonly toggle: Locator
  /** Container of the eight preset buttons. */
  readonly presetList: Locator
  readonly presets: Locator
  /** Container of the «Від» / «До» fields. */
  readonly fieldList: Locator
  readonly minInput: Locator
  readonly maxInput: Locator

  /*
   * The block has no wrapper of its own: the toggle, the preset list (`PriceSelector__price`) and
   * the field list (`PriceSelector__fields`) are siblings inside the filter column. Each part is
   * therefore scoped by its own class token; each is unique on the page.
   */
  constructor(readonly page: Page) {
    // Its name ends with an icon ligature ("Вартістьmakeup-minus-…"), hence the prefix match.
    this.toggle = page.getByRole('button', { name: /^Вартість/ })
    this.presetList = page.locator('[class~="PriceSelector__price"]')
    this.presets = this.presetList.locator('[class~="PriceSelector__priceButton"]')
    this.fieldList = page.locator('[class~="PriceSelector__fields"]')
    this.minInput = this.field('Від')
    this.maxInput = this.field('До')
  }

  /** Preset button by its label; any whitespace in the label matches the site's non-breaking space. */
  preset(label: string): Locator {
    const pattern = escapeRegExp(label.trim()).replace(/\s+/g, '\\s')
    return this.presetList.getByRole('button', { name: new RegExp(`^${pattern}$`) })
  }

  private field(label: 'Від' | 'До'): Locator {
    return this.fieldList
      .locator('[class~="PriceSelector__field"]', { hasText: new RegExp(`^${label}$`) })
      .getByRole('textbox')
  }
}
