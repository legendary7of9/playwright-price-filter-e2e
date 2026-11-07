import type { Locator, Page } from '@playwright/test'

import { PAGE_SIZE, type Category } from '../../config/categories'
import { TIMEOUT } from '../../config/timeouts'
import type { ProductListResponse } from '../api/schemas'
import { SORT_OPTIONS, type SortOption } from '../components/Sorting'
import { waitForAnyCatalogResponse, waitForCatalogResponse } from '../network/catalogResponse'
import type { CategoryPage } from '../pages/CategoryPage'
import type { CatalogQuery } from '../utils/catalogQuery'
import {
  hashHasOption,
  hashParam,
  hasNoHash,
  priceHashMatches,
  readOptionFilters,
  readPriceHash,
  type OptionRef,
  type PriceHashState,
} from '../utils/priceHash'
import { parsePresetLabel } from '../utils/priceParser'

/** A brand to tick: its option reference plus the name shown in the Brand group. */
export interface BrandRef extends OptionRef {
  readonly name: string
}

/**
 * Act layer for the price filter. Each public method is one verb of the platform-neutral
 * glossary in docs/test-cases.md §1.1, so a spec reads like the case and never branches on the
 * platform:
 *
 * - desktop: the «Вартість» block in the left column; a value applies when the field loses focus;
 * - mobile: the same block inside the full-screen «Фільтр» panel, closed with «Застосувати».
 *
 * Every method that changes the price state returns only after the state is *applied* (the
 * synchronisation contract, §1.2): the URL hash shows it and the catalogue product-list response
 * for exactly that state has arrived. No assertions here; specs assert the Expected results.
 */
export class PriceFilterActions {
  constructor(
    private readonly page: Page,
    private readonly categoryPage: CategoryPage,
    private readonly isMobile: boolean,
  ) {}

  /** "Apply … as the minimum price". */
  async applyMinimum(value: number): Promise<ProductListResponse | null> {
    return this.inPriceFields(() => this.commitField('from', value))
  }

  /** "Apply … as the maximum price". */
  async applyMaximum(value: number): Promise<ProductListResponse | null> {
    return this.inPriceFields(() => this.commitField('to', value))
  }

  /**
   * "Apply … as a price range". Desktop applies the minimum on its own first, then both
   * (two request cycles); each cycle is awaited so a re-render cannot wipe a half-typed value.
   */
  async applyRange(min: number, max: number): Promise<ProductListResponse | null> {
    return this.inPriceFields(async () => {
      const first = await this.commitField('from', min)
      const second = await this.commitField('to', max)
      return second ?? first
    })
  }

  /** "Clear the «До» field and apply". */
  async clearMaximum(): Promise<ProductListResponse | null> {
    return this.inPriceFields(() => this.commitField('to', null))
  }

  /** "Choose the preset …" by its label, e.g. "500 ₴ - 750 ₴". */
  async choosePreset(label: string): Promise<ProductListResponse> {
    const { from, to } = parsePresetLabel(label)
    const next: PriceHashState = { from: from ?? null, to: to ?? null }
    return this.inPriceFields(() =>
      this.applyState(next, () => this.categoryPage.priceFilter.preset(label).click()),
    )
  }

  /**
   * "Type … into «Від»", one character at a time, without applying. The outcome is not known in
   * advance (validation cases), so there is nothing to wait for; follow with `moveFocusOut`.
   */
  async typeIntoMinimum(characters: readonly string[]): Promise<void> {
    await this.openPriceFields()
    const input = this.categoryPage.priceFilter.minInput
    await input.click()
    for (const character of characters) {
      await input.press(character === ' ' ? 'Space' : character)
    }
  }

  /** Moves focus out of the price field (desktop) and applies the panel (mobile). */
  async moveFocusOut(): Promise<void> {
    await this.page.keyboard.press('Tab')
    if (this.isMobile) {
      await this.closePanelWith(this.categoryPage.mobileFilters.applyButton)
    }
  }

  /** Mobile: taps «Фільтр» unless the panel is already open. No-op on desktop. */
  async openFilterPanel(): Promise<void> {
    if (this.isMobile && !(await this.categoryPage.mobileFilters.root.isVisible())) {
      await this.categoryPage.mobileFilters.openButton.click()
      await this.categoryPage.mobileFilters.root.waitFor({ state: 'visible' })
    }
  }

  /** "Open the price fields": scroll to «Вартість» (desktop) or open the panel first (mobile). */
  async openPriceFields(): Promise<void> {
    await this.openFilterPanel()
    const { toggle, minInput } = this.categoryPage.priceFilter
    await toggle.scrollIntoViewIfNeeded()
    if (!(await minInput.isVisible())) {
      await toggle.click()
    }
    await minInput.scrollIntoViewIfNeeded()
  }

  /** Closes the mobile panel with its close icon. No-op on desktop. */
  async closePriceFields(): Promise<void> {
    if (this.isMobile && (await this.categoryPage.mobileFilters.root.isVisible())) {
      await this.closePanelWith(this.categoryPage.mobileFilters.closeButton)
    }
  }

  /** «Очистити» in the mobile panel: resets every filter and closes the panel. */
  async clearAllInPanel(): Promise<void> {
    if (!this.isMobile) {
      throw new Error('«Очистити» exists only in the mobile Filter panel; use «Зняти фільтри»')
    }
    await this.openPriceFields()
    await this.applyState({ from: null, to: null }, () =>
      this.closePanelWith(this.categoryPage.mobileFilters.clearButton),
    )
  }

  /** "Remove the price chip". */
  async removePriceChip(): Promise<ProductListResponse> {
    const chip = this.categoryPage.selectedFilters.priceChips.first()
    return this.applyState({ from: null, to: null }, () => chip.click())
  }

  /** "Sort the list by …". Keeps the current price state. */
  async sortBy(option: SortOption): Promise<ProductListResponse> {
    const { sorting } = this.categoryPage
    const sort = SORT_OPTIONS[option].hash
    const current = this.currentState()
    const response = await waitForCatalogResponse(
      this.page,
      this.categoryPage.categoryId(),
      { priceFrom: current.from, priceTo: current.to, sort },
      async () => {
        await (this.isMobile ? sorting.mobileTrigger : sorting.desktopTrigger).click()
        await sorting.option(option).click()
      },
    )
    await this.page.waitForURL((url) => hashParam(url.href, 'sort') === sort, {
      timeout: TIMEOUT.CATALOG_RESPONSE,
    })
    return response
  }

  /**
   * "Tick a brand": the brand row in the Brand group (desktop column / mobile panel, then
   * «Застосувати»). The brand applies at once on both platforms; waits for the list with the
   * current price state plus the brand.
   */
  async tickBrand(brand: BrandRef): Promise<ProductListResponse> {
    await this.openFilterPanel()
    const current = this.currentState()
    const filters = readOptionFilters(this.page.url())
    const group = String(brand.groupId)
    const expected: CatalogQuery = {
      priceFrom: current.from,
      priceTo: current.to,
      filters: { ...filters, [group]: [...(filters[group] ?? []), String(brand.id)] },
    }
    const row = this.categoryPage.brandFilter.option(brand.name)
    const response = await waitForCatalogResponse(
      this.page,
      this.categoryPage.categoryId(),
      expected,
      () => row.click(),
    )
    await this.page.waitForURL((url) => hashHasOption(url.href, brand), {
      timeout: TIMEOUT.CATALOG_RESPONSE,
    })
    if (this.isMobile) {
      await this.closePanelWith(this.categoryPage.mobileFilters.applyButton)
    }
    return response
  }

  /** Desktop «Зняти фільтри»: removes every filter; waits for the unfiltered list and bare URL. */
  async removeAllFilters(): Promise<ProductListResponse> {
    if (this.isMobile) {
      throw new Error('«Зняти фільтри» exists only on desktop; use clearAllInPanel on mobile')
    }
    const response = await waitForCatalogResponse(
      this.page,
      this.categoryPage.categoryId(),
      { priceFrom: null, priceTo: null, filters: null },
      () => this.categoryPage.selectedFilters.clearAllButton.click(),
    )
    await this.page.waitForURL((url) => hasNoHash(url.href), { timeout: TIMEOUT.CATALOG_RESPONSE })
    return response
  }

  /** "Go to page N" with the page numbers under the grid; keeps the current price state. */
  async goToPage(pageNumber: number): Promise<ProductListResponse> {
    const current = this.currentState()
    const offset = (pageNumber - 1) * PAGE_SIZE
    const response = await waitForCatalogResponse(
      this.page,
      this.categoryPage.categoryId(),
      { priceFrom: current.from, priceTo: current.to, offset },
      () => this.categoryPage.pagination.pageNumber(pageNumber).click(),
    )
    await this.page.waitForURL((url) => hashParam(url.href, 'offset') === String(offset), {
      timeout: TIMEOUT.CATALOG_RESPONSE,
    })
    return response
  }

  /**
   * «Показати ще»: appends the next page to the grid. The URL is not updated (PB-10), so the
   * only signal is the product-list response for the next offset.
   */
  async showMore(): Promise<ProductListResponse> {
    const current = this.currentState()
    const offset = Number(hashParam(this.page.url(), 'offset') ?? 0) + PAGE_SIZE
    return waitForCatalogResponse(
      this.page,
      this.categoryPage.categoryId(),
      { priceFrom: current.from, priceTo: current.to, offset },
      () => this.categoryPage.pagination.showMoreButton.click(),
    )
  }

  /** Browser Back to a previous price state; waits until that state is applied again. */
  async goBack(expected: PriceHashState): Promise<ProductListResponse> {
    return this.applyState(expected, () => this.page.goBack())
  }

  /** Browser Forward to a later price state; waits until that state is applied again. */
  async goForward(expected: PriceHashState): Promise<ProductListResponse> {
    return this.applyState(expected, () => this.page.goForward())
  }

  /**
   * "Open the link": navigates to the category with a hash and waits for the filtered list
   * (the server renders the unfiltered list first; the client then loads the hash state).
   * `extra` names other parameters of the final state, e.g. the brand filter.
   */
  async openLink(
    category: Category,
    hash: string,
    expected: PriceHashState,
    extra: Omit<CatalogQuery, 'priceFrom' | 'priceTo'> = {},
  ): Promise<ProductListResponse> {
    return waitForCatalogResponse(
      this.page,
      category.id,
      { ...extra, priceFrom: expected.from, priceTo: expected.to },
      () => this.categoryPage.open(category, hash),
    )
  }

  /**
   * "Open the link" for a link whose outcome is not known in advance (a malformed value): waits
   * for the first product-list request the client makes for the hash, whatever its parameters and
   * status, and for the page to render its reaction. Returns the response status.
   */
  async openLinkAsIs(category: Category, hash: string): Promise<number> {
    const status = await waitForAnyCatalogResponse(this.page, category.id, () =>
      this.page.goto(`${category.path}${hash}`, { timeout: TIMEOUT.NAVIGATION }),
    )
    await this.categoryPage.waitForRender()
    return status
  }

  // ---------------------------------------------------------------------------------------------

  /** Runs `act` with the price fields reachable, then closes the mobile panel. */
  private async inPriceFields<T>(act: () => Promise<T>): Promise<T> {
    await this.openPriceFields()
    const result = await act()
    if (this.isMobile) {
      await this.closePanelWith(this.categoryPage.mobileFilters.applyButton)
    }
    return result
  }

  /**
   * Types a value into one field (null = empty it) and moves focus out, which applies it on both
   * platforms. Waits for the resulting state unless the value is already applied.
   */
  private async commitField(
    field: 'from' | 'to',
    value: number | null,
  ): Promise<ProductListResponse | null> {
    const { minInput, maxInput } = this.categoryPage.priceFilter
    const input = field === 'from' ? minInput : maxInput
    const current = this.currentState()
    const next: PriceHashState = { ...current, [field]: value }
    const type = async (): Promise<void> => {
      await input.fill(value === null ? '' : String(value))
      await input.press('Tab')
    }
    if (next.from === current.from && next.to === current.to) {
      await type()
      return null
    }
    return this.applyState(next, type)
  }

  /** Performs `trigger` and waits until `next` is applied (URL hash + catalogue response). */
  private async applyState(
    next: PriceHashState,
    trigger: () => Promise<unknown>,
  ): Promise<ProductListResponse> {
    const response = await waitForCatalogResponse(
      this.page,
      this.categoryPage.categoryId(),
      { priceFrom: next.from, priceTo: next.to },
      trigger,
    )
    await this.page.waitForURL((url) => priceHashMatches(url.href, next), {
      timeout: TIMEOUT.CATALOG_RESPONSE,
    })
    return response
  }

  private async closePanelWith(button: Locator): Promise<void> {
    await button.click()
    await this.categoryPage.mobileFilters.root.waitFor({ state: 'hidden' })
  }

  /** Price state currently applied, read from the URL hash. */
  private currentState(): PriceHashState {
    const raw = readPriceHash(this.page.url())
    const toNumber = (value: string | null): number | null =>
      value === null ? null : Number(value)
    return { from: toNumber(raw.from), to: toNumber(raw.to) }
  }
}
