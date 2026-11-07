import type { Locator, Page, Request } from '@playwright/test'

import type { Category } from '../../config/categories'
import { TIMEOUT } from '../../config/timeouts'
import { BrandFilter } from '../components/BrandFilter'
import { MobileFiltersPanel } from '../components/MobileFiltersPanel'
import { Pagination } from '../components/Pagination'
import { PriceFilter } from '../components/PriceFilter'
import { ProductGrid } from '../components/ProductGrid'
import { SelectedFilters } from '../components/SelectedFilters'
import { Sorting } from '../components/Sorting'
import { isCategoryDataUrl } from '../utils/catalogQuery'

/**
 * Category page: locators and navigation only. No assertions, no business steps
 * (those live in src/flows).
 */
export class CategoryPage {
  readonly heading: Locator
  /** The document body; the mobile Filter panel locks page scrolling with overflow:hidden on it. */
  readonly body: Locator
  readonly notFoundHeading: Locator
  readonly priceFilter: PriceFilter
  readonly mobileFilters: MobileFiltersPanel
  readonly selectedFilters: SelectedFilters
  readonly productGrid: ProductGrid
  readonly pagination: Pagination
  readonly sorting: Sorting
  readonly brandFilter: BrandFilter

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 })
    this.body = page.locator('body')
    this.notFoundHeading = page.getByText('Сторінка не знайдена!')
    this.priceFilter = new PriceFilter(page)
    this.mobileFilters = new MobileFiltersPanel(page)
    this.selectedFilters = new SelectedFilters(page)
    this.productGrid = new ProductGrid(page)
    this.pagination = new Pagination(page)
    this.sorting = new Sorting(page)
    this.brandFilter = new BrandFilter(page)
  }

  /**
   * Opens the category (optionally with a filter hash) and waits until the page is interactive:
   * hydrated, committed, and done with the category data it loads on its own (see
   * waitUntilInteractive and waitForOwnCategoryRequests). Does not wait for a filtered list: for a
   * link with a hash use the flow's openLink, which also waits for the catalogue response.
   */
  async open(category: Category, hash = ''): Promise<void> {
    const ownRequests = this.trackOwnCategoryRequests(category.id)
    try {
      await this.page.goto(`${category.path}${hash}`, { timeout: TIMEOUT.NAVIGATION })
      await this.waitUntilInteractive()
      // Passive effects of the hydration commit run after paint; they start the client's own
      // loads (e.g. a refetch of stale server-rendered category data).
      await this.waitForRender()
      await ownRequests.settled()
    } finally {
      ownRequests.stop()
    }
  }

  /**
   * The first response can be a bot-protection challenge that reloads the page by itself, and
   * the real page is server-rendered (~4.5 MB) before React hydrates it. Typing into a price field
   * before hydration is committed is silently lost, so wait for the grid, then until the price
   * input belongs to the committed React tree.
   *
   * React attaches its props to a DOM node during the hydration *render*; event handlers only work
   * after the *commit*, which was measured 0–100 ms later and can lag more on a slow run. The
   * check mirrors React's own getNearestMountedFiber: a fiber without an alternate is mounted only
   * if none of its ancestors still carries the Placement or Hydrating flag, and the walk ends at
   * the HostRoot. A readiness signal, not a fixed delay.
   */
  async waitUntilInteractive(): Promise<void> {
    await this.productGrid.root.waitFor({ state: 'attached', timeout: TIMEOUT.HYDRATION })
    await this.page.waitForFunction(
      (selector) => {
        interface Fiber {
          flags: number
          tag: number
          alternate: Fiber | null
          return: Fiber | null
        }
        const PLACEMENT = 0b10
        const HYDRATING = 0b1_0000_0000_0000
        const HOST_ROOT = 3
        const input = document.querySelector(selector)
        if (input === null) return false
        const node = input as unknown as Record<string, unknown>
        const fiberKey = Object.keys(node).find((key) => key.startsWith('__reactFiber'))
        if (fiberKey === undefined) return false
        let fiber = node[fiberKey] as Fiber | null
        const fresh = fiber?.alternate === null
        let top: Fiber | null = null
        while (fiber !== null) {
          if (fresh && (fiber.flags & (PLACEMENT | HYDRATING)) !== 0) return false
          top = fiber
          fiber = fiber.return
        }
        return top?.tag === HOST_ROOT
      },
      PriceFilter.INPUT_SELECTOR,
      { timeout: TIMEOUT.HYDRATION },
    )
  }

  /**
   * Page-initiated category-data requests (fetch/XHR from the page; the test's own API calls go
   * through `context.request` and never appear here). Registered before navigation.
   */
  private trackOwnCategoryRequests(categoryId: number): {
    settled: () => Promise<void>
    stop: () => void
  } {
    const pending = new Set<Request>()
    const onRequest = (request: Request): void => {
      const type = request.resourceType()
      if ((type === 'fetch' || type === 'xhr') && isCategoryDataUrl(request.url(), categoryId)) {
        pending.add(request)
      }
    }
    const onDone = (request: Request): void => {
      pending.delete(request)
    }
    this.page.on('request', onRequest)
    this.page.on('requestfinished', onDone)
    this.page.on('requestfailed', onDone)
    return {
      settled: async () => {
        while (pending.size > 0) {
          await Promise.all(
            [...pending].map(async (request) => {
              const response = await request.response().catch(() => null)
              await response?.finished().catch(() => null)
              pending.delete(request)
            }),
          )
        }
      },
      stop: () => {
        this.page.off('request', onRequest)
        this.page.off('requestfinished', onDone)
        this.page.off('requestfailed', onDone)
      },
    }
  }

  /**
   * Waits until the page has painted the result of the last state change: two animation frames
   * after the call, i.e. after React committed the update triggered by a resolved request. A
   * rendering signal, not a fixed delay.
   */
  async waitForRender(): Promise<void> {
    await this.page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              resolve()
            })
          })
        }),
    )
  }

  /** Category id from the current URL (/ua/categorys/{id}/…). */
  categoryId(): number {
    const match = /\/categorys\/(\d+)\//.exec(new URL(this.page.url()).pathname)
    if (!match?.[1]) {
      throw new Error(`Not on a category page: ${this.page.url()}`)
    }
    return Number(match[1])
  }
}
