import type { Locator, Page } from '@playwright/test'

/**
 * Page numbers and «Показати ще» under the grid. Without a filter the page numbers link to
 * /offset-36/ paths; with a filter they write `offset` into the URL hash.
 * «Показати ще» appends a page without touching the URL (PB-10).
 *
 * Verified live 2026-11-07: each page number is `li > button.Pagination__page` wrapping an `<a>`
 * whose href is the unfiltered /offset-N/ path; with a filter, the click is handled in JS and
 * writes `offset` into the hash instead.
 */
export class Pagination {
  readonly root: Locator
  readonly showMoreButton: Locator
  readonly pages: Locator
  readonly activePage: Locator
  /** Page-number buttons; the last one is the last page (an ellipsis may precede it). */
  readonly pageButtons: Locator

  constructor(readonly page: Page) {
    this.root = page.locator('[class~="Pagination__container"]')
    this.showMoreButton = this.root.getByRole('button', { name: 'Показати ще', exact: true })
    this.pages = this.root.locator('[class~="Pagination__pages"]')
    this.activePage = this.pages.locator('[class~="Pagination__isActive"]')
    this.pageButtons = this.pages.locator('[class~="Pagination__page"]')
  }

  pageNumber(n: number): Locator {
    return this.pages.getByRole('button', { name: String(n), exact: true })
  }
}
