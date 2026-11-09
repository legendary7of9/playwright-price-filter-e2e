import type { Locator } from '@playwright/test'

/** Class tokens inside a regular product card. Shared with ProductGrid's bulk snapshot. */
export const PRODUCT_CARD_SELECTORS = {
  title: '[class~="ProductCard__title"]',
  /** Main card link: "/ua/product/{id}/". */
  link: '[class~="ProductCard__link"]',
  subTitle: '[class~="ProductCard__subTitle"]',
  currentPrice: '[class~="Price__priceCurrent"]',
  oldPrice: '[class~="Price__priceOld"]',
  sponsored: '[class~="Sponsored__sponsored"]',
} as const

/** Text shown instead of a price on out-of-stock cards. */
export const OUT_OF_STOCK_TEXT = 'Немає в наявності'

/** One regular product card (`ProductCard__cardContainer` directly inside the grid). */
export class ProductCard {
  readonly title: Locator
  readonly currentPrice: Locator
  readonly oldPrice: Locator
  readonly outOfStockLabel: Locator

  constructor(readonly root: Locator) {
    this.title = root.locator(PRODUCT_CARD_SELECTORS.title)
    this.currentPrice = root.locator(PRODUCT_CARD_SELECTORS.currentPrice)
    this.oldPrice = root.locator(PRODUCT_CARD_SELECTORS.oldPrice)
    this.outOfStockLabel = root.getByText(OUT_OF_STOCK_TEXT)
  }
}

/** Raw, unparsed view of a card, read in one round trip for in-range checks. */
export interface CardSnapshot {
  readonly index: number
  readonly title: string
  readonly currentPriceText: string | null
  readonly oldPriceText: string | null
  readonly sponsored: boolean
  /** href of the card link ("/ua/product/{id}/"), null if the card has none. */
  readonly productHref: string | null
}
