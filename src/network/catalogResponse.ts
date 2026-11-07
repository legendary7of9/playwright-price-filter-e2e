import type { Page, Response } from '@playwright/test'

import { TIMEOUT } from '../../config/timeouts'
import { ProductListResponseSchema, type ProductListResponse } from '../api/schemas'
import { isProductListUrl, matchesCatalogQuery, type CatalogQuery } from '../utils/catalogQuery'

/**
 * Synchronisation contract (docs/test-cases.md §1.2): a price state counts as applied when the
 * product-list response for exactly that state has arrived (and the URL hash shows it, which the
 * flow waits for separately). Never wait for the first response that merely contains priceFrom.
 *
 * Starts listening before `trigger` runs, so a fast response cannot be missed.
 */
export async function waitForCatalogResponse(
  page: Page,
  categoryId: number,
  expected: CatalogQuery,
  trigger: () => Promise<unknown>,
): Promise<ProductListResponse> {
  const responsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      matchesCatalogQuery(response.url(), categoryId, expected),
    { timeout: TIMEOUT.CATALOG_RESPONSE },
  )
  // Avoid an unhandled rejection if the trigger throws first.
  responsePromise.catch(() => undefined)
  await trigger()
  const response = await responsePromise
  if (!response.ok()) {
    throw new Error(`Catalogue product list answered ${response.status()}: ${response.url()}`)
  }
  return ProductListResponseSchema.parse(await response.json())
}

/** Product-list responses of a category seen since tracking started. */
export interface CatalogResponseTracker {
  /** Statuses of the product-list responses received so far, in order. */
  readonly statuses: readonly number[]
  /** Resolves on the first product-list response (any query, any status); rejects on timeout. */
  readonly firstResponse: Promise<number>
  stop(): void
}

/**
 * Records the category's product-list responses in the background. For states whose outcome is
 * not known in advance, e.g. a malformed link the client may or may not turn into a request.
 */
export function trackCatalogResponses(page: Page, categoryId: number): CatalogResponseTracker {
  const statuses: number[] = []
  const isCatalog = (response: Response): boolean =>
    response.request().method() === 'GET' && isProductListUrl(response.url(), categoryId)
  const onResponse = (response: Response): void => {
    if (isCatalog(response)) statuses.push(response.status())
  }
  page.on('response', onResponse)
  const firstResponse = (async () => {
    const response = await page.waitForResponse(isCatalog, { timeout: TIMEOUT.CATALOG_RESPONSE })
    return response.status()
  })()
  firstResponse.catch(() => undefined)
  return {
    statuses,
    firstResponse,
    stop() {
      page.off('response', onResponse)
    },
  }
}
