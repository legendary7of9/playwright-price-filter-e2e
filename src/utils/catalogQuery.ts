/**
 * Matching of catalogue product-list requests: GET /shop/v1/categories/{id}/products/?…
 *
 * The API uses camelCase (priceFrom/priceTo); the URL hash uses snake_case (price_from/price_to).
 */

/** Expected query of the final state. A key set to null must be absent; an omitted key is ignored. */
export interface CatalogQuery {
  readonly priceFrom?: number | null
  readonly priceTo?: number | null
  readonly offset?: number | null
  readonly sort?: string | null
}

const QUERY_KEYS = ['priceFrom', 'priceTo', 'offset', 'sort'] as const

export function isProductListUrl(url: string, categoryId: number): boolean {
  const { pathname } = new URL(url)
  return pathname === `/shop/v1/categories/${categoryId}/products/`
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
  return QUERY_KEYS.every((key) => {
    const value = expected[key]
    if (value === undefined) return true
    if (value === null) return !params.has(key)
    return params.get(key) === String(value)
  })
}
