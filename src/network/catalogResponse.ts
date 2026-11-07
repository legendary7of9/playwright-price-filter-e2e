import type { Page, Response } from '@playwright/test'

import { TIMEOUT } from '../../config/timeouts'
import { ProductListResponseSchema, type ProductListResponse } from '../api/schemas'
import { isProductListUrl, matchesCatalogQuery, type CatalogQuery } from '../utils/catalogQuery'

/** How many page-initiated resets of the current list are recovered from. */
const MAX_RETRIGGERS = 2

/**
 * Synchronisation contract (docs/test-cases.md §1.2): a price state counts as applied when the
 * product-list response for exactly that state has arrived (and the URL hash shows it, which the
 * flow waits for separately). Never wait for the first response that merely contains priceFrom.
 *
 * Starts listening before `trigger` runs, so a fast response cannot be missed.
 *
 * `resetQuery` (optional): the state the page was in before the trigger. Occasionally the page
 * re-fetches its current list on its own a second or two after hydration (measured 2026-11-07:
 * a stale-data refetch of `products/?offset=0` + `filters/`), which re-initialises the filter and
 * drops a value typed just before. If a response for `resetQuery` arrives instead of the expected
 * one, `beforeRetrigger` runs (wait for the re-initialised form) and the trigger is performed
 * again, at most MAX_RETRIGGERS times. An event-driven recovery, not a retry on timeout.
 */
export async function waitForCatalogResponse(
  page: Page,
  categoryId: number,
  expected: CatalogQuery,
  trigger: () => Promise<unknown>,
  options: {
    readonly resetQuery?: CatalogQuery
    /** Runs after a reset and before the trigger is repeated, e.g. wait for the re-render. */
    readonly beforeRetrigger?: () => Promise<unknown>
  } = {},
): Promise<ProductListResponse> {
  const matching =
    (query: CatalogQuery) =>
    (response: Response): boolean =>
      response.request().method() === 'GET' &&
      matchesCatalogQuery(response.url(), categoryId, query)
  const responsePromise = page.waitForResponse(matching(expected), {
    timeout: TIMEOUT.CATALOG_RESPONSE,
  })
  // Avoid an unhandled rejection if the trigger throws first.
  responsePromise.catch(() => undefined)
  await trigger()

  const { resetQuery, beforeRetrigger } = options
  let retriggers = resetQuery === undefined ? 0 : MAX_RETRIGGERS
  let response: Response | undefined
  while (response === undefined) {
    if (retriggers === 0) {
      response = await responsePromise
      break
    }
    const reset = page
      .waitForResponse(matching(resetQuery ?? {}), { timeout: TIMEOUT.CATALOG_RESPONSE })
      .then(() => 'reset' as const)
    reset.catch(() => undefined)
    const first = await Promise.race([responsePromise, reset])
    if (first === 'reset') {
      retriggers -= 1
      await beforeRetrigger?.()
      await trigger()
    } else {
      response = first
    }
  }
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
