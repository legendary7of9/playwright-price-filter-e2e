/**
 * Matching of catalogue product-list requests: GET /shop/v1/categories/{id}/products/?…
 *
 * The API uses camelCase (priceFrom/priceTo); the URL hash uses snake_case (price_from/price_to).
 */

/**
 * Option filters as the API receives them: `filters={"2243":["23671"]}` (group id → option ids).
 * The URL hash carries the same state as `o[2243][]=23671`.
 */
export type OptionFilters = Readonly<Record<string, readonly string[]>>

/** Expected query of the final state. A key set to null must be absent; an omitted key is ignored. */
export interface CatalogQuery {
  readonly priceFrom?: number | null
  readonly priceTo?: number | null
  readonly offset?: number | null
  readonly sort?: string | null
  readonly filters?: OptionFilters | null
}

const SCALAR_KEYS = ['priceFrom', 'priceTo', 'offset', 'sort'] as const

export function isProductListUrl(url: string, categoryId: number): boolean {
  const { pathname } = new URL(url)
  return pathname === `/shop/v1/categories/${categoryId}/products/`
}

/**
 * True for the category data the page itself loads and caches: the category record
 * (/categories/{id}/), its product list and its filters. Blocks, banners, ads are excluded.
 */
export function isCategoryDataUrl(url: string, categoryId: number): boolean {
  const { pathname } = new URL(url)
  return (
    pathname === `/shop/v1/categories/${categoryId}/` ||
    isProductListUrl(url, categoryId) ||
    isFiltersUrl(url, categoryId)
  )
}

export function isFiltersUrl(url: string, categoryId: number): boolean {
  const { pathname } = new URL(url)
  return pathname === `/shop/v1/categories/${categoryId}/products/filters/`
}

/**
 * True when the request is the product list for exactly this state. Never true for the first
 * response that merely contains priceFrom (see the synchronisation contract in docs/test-cases.md).
 */
export function matchesCatalogQuery(
  url: string,
  categoryId: number,
  expected: CatalogQuery,
): boolean {
  if (!isProductListUrl(url, categoryId)) return false
  const params = new URL(url).searchParams
  const scalarsMatch = SCALAR_KEYS.every((key) => {
    const value = expected[key]
    if (value === undefined) return true
    if (value === null) return !params.has(key)
    return params.get(key) === String(value)
  })
  return scalarsMatch && filtersMatch(params.get('filters'), expected.filters)
}

/** Compares the `filters` JSON parameter regardless of key and id order. */
function filtersMatch(raw: string | null, expected: OptionFilters | null | undefined): boolean {
  if (expected === undefined) return true
  if (expected === null) return raw === null
  if (raw === null) return false
  let actual: unknown
  try {
    actual = JSON.parse(raw)
  } catch {
    return false
  }
  if (typeof actual !== 'object' || actual === null || Array.isArray(actual)) return false
  return normaliseFilters(actual as Record<string, unknown>) === normaliseFilters(expected)
}

function normaliseFilters(filters: Readonly<Record<string, unknown>>): string {
  const entries = Object.entries(filters)
    .map(([group, ids]) => [group, Array.isArray(ids) ? ids.map(String).sort() : ids] as const)
    .sort(([a], [b]) => a.localeCompare(b))
  return JSON.stringify(entries)
}
