import type { Locator, Page } from '@playwright/test'

import { PRODUCT_CARD_SELECTORS, ProductCard, type CardSnapshot } from './ProductCard'

/**
 * The product grid. Its direct children are regular cards (`ProductCard__cardContainer`), promo
 * tiles (`ActionCard__card`) and review carousels; only regular cards count, hence the `>`.
 */
export class ProductGrid {
  readonly root: Locator
  readonly cards: Locator
  /** «28588 товарів». Hidden on mobile (its row has display:none). */
  readonly counter: Locator

  constructor(readonly page: Page) {
    this.root = page.locator('[class~="Products__cards"]')
    this.cards = page.locator('[class~="Products__cards"] > [class~="ProductCard__cardContainer"]')
    this.counter = page.locator('[class~="Products__total"]')
  }

  card(index: number): ProductCard {
    return new ProductCard(this.cards.nth(index))
  }

  /** Reads every regular card in one call. Text only; parsing happens in the assertion layer. */
  async readCards(): Promise<CardSnapshot[]> {
    return this.cards.evaluateAll((nodes, selectors) => {
      const text = (root: Element, selector: string): string | null =>
        root.querySelector(selector)?.textContent.trim() ?? null
      return nodes.map((node, index) => ({
        index,
        title: [text(node, selectors.title), text(node, selectors.subTitle)]
          .filter(Boolean)
          .join(' — '),
        currentPriceText: text(node, selectors.currentPrice),
        oldPriceText: text(node, selectors.oldPrice),
        sponsored: node.querySelector(selectors.sponsored) !== null,
        productHref: node.querySelector(selectors.link)?.getAttribute('href') ?? null,
      }))
    }, PRODUCT_CARD_SELECTORS)
  }
}
