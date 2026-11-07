import type { APIRequestContext, APIResponse } from '@playwright/test'
import type { z } from 'zod'

import type { CatalogQuery } from '../utils/catalogQuery'
import type { PriceBounds } from '../data/priceRange'
import {
  FiltersResponseSchema,
  ProductListResponseSchema,
  isProduct,
  type FiltersResponse,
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
    })
    return parse(response, FiltersResponseSchema, 'products/filters')
  }

  async getProducts(categoryId: number, query: CatalogQuery = {}): Promise<ProductListResponse> {
    const response = await this.request.get(`/shop/v1/categories/${categoryId}/products/`, {
      params: toParams({ offset: 0, ...query }),
    })
    return parse(response, ProductListResponseSchema, 'products')
  }

  /** Category's lowest / highest price, read without a price filter. */
  async getPriceBounds(categoryId: number): Promise<PriceBounds> {
    const { price } = await this.getFilters(categoryId)
    return { min: price.min, max: price.max }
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

function toParams(query: CatalogQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) params[key] = value as string | number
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
