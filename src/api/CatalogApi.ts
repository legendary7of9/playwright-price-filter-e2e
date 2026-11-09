import type { APIRequestContext, APIResponse } from '@playwright/test'
import type { z } from 'zod'

import { BRAND_GROUP_NAME, CATALOG_LANGUAGE } from '../../config/catalog'
import type { CatalogQuery } from '../utils/catalogQuery'
import type { PriceBounds } from '../data/priceRange'
import { firstOptionWithCount } from '../data/selection'
import {
  FiltersResponseSchema,
  ProductDetailsSchema,
  ProductListResponseSchema,
  isProduct,
  type FiltersResponse,
  type ProductDetails,
  type ProductItem,
  type ProductListResponse,
} from './schemas'

/**
 * Read-only client for the public catalogue endpoints the category page itself calls.
 * Used to derive test data (bounds, reference prices) and as an oracle; never to change state.
 *
 * Built on the browser context's request object, so it shares cookies (including the
 * bot-protection token) with the page.
 */
export class CatalogApi {
  constructor(private readonly request: APIRequestContext) {}

  async getFilters(categoryId: number, query: CatalogQuery = {}): Promise<FiltersResponse> {
    const response = await this.request.get(`/shop/v1/categories/${categoryId}/products/filters/`, {
      params: toParams(query),
      headers: HEADERS,
      maxRetries: NETWORK_RETRIES,
    })
    return parse(response, FiltersResponseSchema, 'products/filters')
  }

  async getProducts(categoryId: number, query: CatalogQuery = {}): Promise<ProductListResponse> {
    const response = await this.request.get(`/shop/v1/categories/${categoryId}/products/`, {
      params: toParams({ offset: 0, ...query }),
      headers: HEADERS,
      maxRetries: NETWORK_RETRIES,
    })
    return parse(response, ProductListResponseSchema, 'products')
  }

  /** Product details: every variant, unavailable variant and gift / sample item with its price. */
  async getProduct(productId: number): Promise<ProductDetails> {
    const response = await this.request.get(`/shop/v1/products/${productId}/`, {
      headers: HEADERS,
      maxRetries: NETWORK_RETRIES,
    })
    return parse(response, ProductDetailsSchema, 'product')
  }

  /** Category's lowest / highest price, read without a price filter. */
  async getPriceBounds(categoryId: number): Promise<PriceBounds> {
    const { price } = await this.getFilters(categoryId)
    return { min: price.min, max: price.max }
  }

  /**
   * The first listed brand whose count, within the filter state `query`, is in `range`. Options
   * come in the order the Brand group lists them on the page (checked 2026-11-07).
   */
  async findBrand(
    categoryId: number,
    query: CatalogQuery,
    range: BrandCountRange,
  ): Promise<BrandChoice> {
    const { filters } = await this.getFilters(categoryId, query)
    // Names can carry trailing spaces in the API (e.g. "Бренд "); the page shows them trimmed.
    const group = filters.find((candidate) => candidate.name.trim() === BRAND_GROUP_NAME)
    if (!group) {
      throw new Error(`Category ${categoryId} has no «${BRAND_GROUP_NAME}» filter group`)
    }
    const option = firstOptionWithCount(group.options, range)
    if (option?.total === undefined) {
      throw new Error(
        `No brand in category ${categoryId} has a count within [${range.minCount}, ` +
          `${range.maxCount}] for ${JSON.stringify(query)}`,
      )
    }
    return { groupId: group.id, id: option.id, name: option.name.trim(), total: option.total }
  }

  /**
   * Current prices of regular, in-stock, non-sponsored products on the unfiltered first page in
   * the default sort: the "reference prices" population of docs/test-cases.md.
   */
  async getReferencePagePrices(categoryId: number): Promise<number[]> {
    const { products } = await this.getProducts(categoryId)
    return products
      .filter(isProduct)
      .filter((product: ProductItem) => product.inStock && product.ads === undefined)
      .flatMap((product) => (product.price ? [product.price.current] : []))
  }
}

/**
 * Playwright retries only on network errors (e.g. ECONNRESET), never on HTTP statuses. Safe here:
 * every call is a read-only GET.
 */
const NETWORK_RETRIES = 2

/** Same language as the page's own catalogue requests (config/catalog.ts). */
const HEADERS = { 'accept-language': CATALOG_LANGUAGE }

/** A brand option as listed in the Brand group for a given filter state. */
export interface BrandChoice {
  /** Id of the Brand group (the `2243` in `o[2243][]=…`). */
  readonly groupId: number
  readonly id: number
  readonly name: string
  /** Products of this brand within the filter state it was read for. */
  readonly total: number
}

export interface BrandCountRange {
  readonly minCount: number
  readonly maxCount: number
}

function toParams(query: CatalogQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue
    params[key] = typeof value === 'object' ? JSON.stringify(value) : (value as string | number)
  }
  return params
}

async function parse<T extends z.ZodType>(
  response: APIResponse,
  schema: T,
  label: string,
): Promise<z.infer<T>> {
  const contentType = response.headers()['content-type'] ?? ''
  if (!response.ok() || !contentType.includes('application/json')) {
    throw new Error(
      `Catalogue ${label} request failed: ${response.status()} ${contentType} ${response.url()}. ` +
        'A 202 with HTML usually means the bot-protection challenge answered instead of the API.',
    )
  }
  const result = schema.safeParse(await response.json())
  if (!result.success) {
    throw new Error(
      `Catalogue ${label} response does not match the contract:\n${result.error.message}`,
    )
  }
  return result.data
}
