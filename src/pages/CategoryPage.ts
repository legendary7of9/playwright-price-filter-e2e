import type { Locator, Page } from '@playwright/test'

import type { Category } from '../../config/categories'
import { TIMEOUT } from '../../config/timeouts'
import { BrandFilter } from '../components/BrandFilter'
import { MobileFiltersPanel } from '../components/MobileFiltersPanel'
import { Pagination } from '../components/Pagination'
import { PriceFilter } from '../components/PriceFilter'
import { ProductGrid } from '../components/ProductGrid'
import { SelectedFilters } from '../components/SelectedFilters'
import { Sorting } from '../components/Sorting'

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
   * Opens the category (optionally with a filter hash) and waits until the page is interactive.
   * Does not wait for a filtered list: for a link with a hash use the flow's openLink, which also
   * waits for the catalogue response.
   */
  async open(category: Category, hash = ''): Promise<void> {
    await this.page.goto(`${category.path}${hash}`, { timeout: TIMEOUT.NAVIGATION })
    await this.waitUntilInteractive()
  }

  /**
   * The first response can be a bot-protection challenge that reloads the page by itself, and
   * the real page is server-rendered (~4.5 MB) before React hydrates it. Typing into a price field
   * before hydration is silently lost, so wait for the grid, then for React to attach its props
   * to the price input. This is a readiness signal, not a fixed delay.
   */
  async waitUntilInteractive(): Promise<void> {
    await this.productGrid.root.waitFor({ state: 'attached', timeout: TIMEOUT.HYDRATION })
    await this.page.waitForFunction(
      (selector) => {
        const input = document.querySelector(selector)
        return input !== null && Object.keys(input).some((key) => key.startsWith('__reactProps'))
      },
      PriceFilter.INPUT_SELECTOR,
      { timeout: TIMEOUT.HYDRATION },
    )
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
