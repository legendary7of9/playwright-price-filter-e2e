import type { Page } from '@playwright/test'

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

/**
 * Waits for the first product-list response of the category whatever its query and status. For
 * cases whose resulting state is not known in advance (a malformed link). Returns the status.
 */
export async function waitForAnyCatalogResponse(
  page: Page,
  categoryId: number,
  trigger: () => Promise<unknown>,
): Promise<number> {
  const responsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' && isProductListUrl(response.url(), categoryId),
    { timeout: TIMEOUT.CATALOG_RESPONSE },
  )
  responsePromise.catch(() => undefined)
  await trigger()
  const response = await responsePromise
  return response.status()
}
