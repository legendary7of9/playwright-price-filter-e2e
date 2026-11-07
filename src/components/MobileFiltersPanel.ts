import type { Locator, Page } from '@playwright/test'

/**
 * Mobile full-screen Filter panel. The desktop filter column (`Filters__filters`) gets the
 * `Filters__isFilterShow` class and becomes a fixed overlay; the open state is visible only
 * through that class.
 *
 * «Фільтр» and «Сортування» names start with an icon ligature, hence the suffix patterns.
 * Do not use `[class*="FilterSortingControls__button"]`: it also matches the container
 * `FilterSortingControls__buttons`, and a click there opened «Сортування» instead.
 */
export class MobileFiltersPanel {
  readonly openButton: Locator
  readonly root: Locator
  readonly title: Locator
  readonly closeButton: Locator
  /** Every button in the panel header (an empty one and the close icon, PB-14). */
  readonly headerButtons: Locator
  readonly applyButton: Locator
  readonly clearButton: Locator
  /** Scope for accessibility scans of the open panel. */
  static readonly ROOT_SELECTOR = '[class~="Filters__isFilterShow"]'

  constructor(readonly page: Page) {
    this.openButton = page.getByRole('button', { name: /Фільтр$/ })
    this.root = page.locator(MobileFiltersPanel.ROOT_SELECTOR)
    const header = this.root.locator('[class~="ModalHeader__header"]')
    this.title = header.locator('[class~="ModalHeader__title"]')
    // The header has two buttons; the close icon is the last one (its name is the icon ligature).
    this.closeButton = header.getByRole('button').last()
    // Not getByRole: the empty header button has zero height and must still be found (PB-14).
    this.headerButtons = header.locator('button')
    this.applyButton = this.root.getByRole('button', { name: 'Застосувати', exact: true })
    this.clearButton = this.root.getByRole('button', { name: 'Очистити', exact: true })
  }
}
