import {
  CATEGORIES,
  FALLBACK_CATEGORY,
  MIN_DISTINCT_REFERENCE_PRICES,
  type Category,
} from '../config/categories'
import { CatalogApi } from '../src/api/CatalogApi'
import {
  deriveReferencePrices,
  type PriceBounds,
  type ReferencePrices,
} from '../src/data/priceRange'
import { test as base } from './options'

export interface PriceData {
  /** Category actually used: the requested one, or the fallback if it had too few prices. */
  readonly category: Category
  /** Category's lowest / highest price, read without a price filter. */
  readonly bounds: PriceBounds
  /** Lower / middle / upper reference prices (P25 / P50 / P75, nearest-rank). */
  readonly reference: ReferencePrices
}

export interface ApiFixtures {
  catalogApi: CatalogApi
  /** Test data derived at the start of each test (never in global setup: prices change daily). */
  priceData: PriceData
}

export const test = base.extend<ApiFixtures>({
  catalogApi: async ({ context }, use) => {
    await use(new CatalogApi(context.request))
  },

  priceData: async ({ category, catalogApi, log }, use) => {
    const fallback = CATEGORIES[FALLBACK_CATEGORY]
    const candidates = category.key === fallback.key ? [category] : [category, fallback]
    for (const candidate of candidates) {
      const prices = await catalogApi.getReferencePagePrices(candidate.id)
      const distinct = new Set(prices).size
      if (distinct < MIN_DISTINCT_REFERENCE_PRICES) {
        log(
          'category fallback',
          `${candidate.key} has ${distinct} distinct reference prices ` +
            `(< ${MIN_DISTINCT_REFERENCE_PRICES}); trying the next category`,
        )
        continue
      }
      const reference = deriveReferencePrices(prices)
      const bounds = await catalogApi.getPriceBounds(candidate.id)
      log('category', `${candidate.key} (${candidate.path})`)
      log('category bounds', bounds)
      log('reference prices', reference)
      await use({ category: candidate, bounds, reference })
      return
    }
    throw new Error(
      `No category has enough priced products: ${candidates.map((c) => c.key).join(', ')}`,
    )
  },
})
