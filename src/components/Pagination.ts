import type { Locator, Page } from '@playwright/test'

/**
 * Page numbers and «Показати ще» under the grid. Without a filter the page numbers link to
 * /offset-36/ paths; with a filter they write `offset` into the URL hash.
 * «Показати ще» appends a page without touching the URL (PB-10).
 */
export class Pagination {
  readonly root: Locator
  readonly showMoreButton: Locator
  readonly pages: Locator
  readonly activePage: Locator

  constructor(readonly page: Page) {
    this.root = page.locator('[class~="Pagination__container"]')
    this.showMoreButton = this.root.getByRole('button', { name: 'Показати ще', exact: true })
    this.pages = this.root.locator('[class~="Pagination__pages"]')
    this.activePage = this.pages.locator('[class~="Pagination__isActive"]')
  }

  pageNumber(n: number): Locator {
    return this.pages.getByRole('button', { name: String(n), exact: true })
  }
}
