/**
 * Categories the price filter is tested on.
 *
 * The category is test configuration, not product data: prices and products inside it are never
 * hard-coded, they are derived from the catalogue at run time (see src/data/priceRange.ts).
 * Both categories were checked live on 2026-11-07 and use the same filter markup and endpoints.
 */
export interface Category {
  /** Stable key used in env vars and test titles. */
  readonly key: CategoryKey
  /** Numeric id used by the catalogue API: /shop/v1/categories/{id}/… */
  readonly id: number
  /** Path of the category page in the UA locale. */
  readonly path: string
  /** Heading shown on the page (UA locale). */
  readonly title: string
}

export type CategoryKey = 'perfume' | 'face'

export const CATEGORIES: Readonly<Record<CategoryKey, Category>> = {
  perfume: { key: 'perfume', id: 3, path: '/ua/categorys/3/', title: 'Парфумерія' },
  face: { key: 'face', id: 20273, path: '/ua/categorys/20273/', title: 'Косметика для обличчя' },
}

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[]

/** Primary category; the fallback is used when the primary has too few priced products. */
export const PRIMARY_CATEGORY: CategoryKey = 'perfume'
export const FALLBACK_CATEGORY: CategoryKey = 'face'

/** Products per page: a site setting, not product data. */
export const PAGE_SIZE = 36

/**
 * Minimum number of distinct in-stock prices on the unfiltered first page needed to derive
 * meaningful lower / middle / upper reference prices. Below it the fallback category is used.
 */
export const MIN_DISTINCT_REFERENCE_PRICES = 4
