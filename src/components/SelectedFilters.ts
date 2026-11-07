import type { Locator, Page } from '@playwright/test'

import { escapeRegExp, priceChipPattern } from '../utils/priceParser'

/**
 * Chips of the active filters above the grid. The chip text is the main oracle for the applied
 * price state. «Зняти фільтри» exists on desktop only (hidden with display:none on mobile).
 */
export class SelectedFilters {
  readonly root: Locator
  readonly chips: Locator
  /** Chips whose name starts with "від " or "до ": the price chip. */
  readonly priceChips: Locator
  /** Any chip that starts like a price chip ("від …" / "до …"), whatever its value. */
  readonly priceLikeChips: Locator
  /**
   * Price-like chips whose value is not a whole number: anything other than "від N", "до N" or
   * "від N до M" before the trailing close-icon ligature ("…makeup-close-bold-outline").
   */
  readonly malformedPriceChips: Locator
  readonly clearAllButton: Locator

  constructor(readonly page: Page) {
    this.root = page.locator('[class~="Tags__tags"]')
    const list = this.root.locator('[class~="Tags__list"]')
    this.chips = list.getByRole('button')
    this.priceChips = list.getByRole('button', { name: /^(від|до) -?\d/ })
    this.priceLikeChips = list.getByRole('button', { name: /^(від|до) / })
    this.malformedPriceChips = this.priceLikeChips.filter({
      hasNotText: /^(?:від -?\d+(?: до -?\d+)?|до -?\d+)(?:makeup-|$)/,
    })
    this.clearAllButton = this.root.getByRole('button', { name: 'Зняти фільтри', exact: true })
  }

  /** The price chip for a given state, e.g. {from: 500, to: 750} → «від 500 до 750». */
  priceChip(range: { from?: number | null; to?: number | null }): Locator {
    return this.chips.filter({ hasText: priceChipPattern(range) })
  }

  /** A non-price chip by its exact label (e.g. a brand name). */
  chip(label: string): Locator {
    return this.chips.filter({ hasText: new RegExp(`^${escapeRegExp(label)}`) })
  }
}
