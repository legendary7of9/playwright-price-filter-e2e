import type { Locator, Page } from '@playwright/test'

import { PAGE_SIZE, type Category } from '../../config/categories'
import { TIMEOUT } from '../../config/timeouts'
import type { ProductListResponse } from '../api/schemas'
import { SORT_OPTIONS, type SortOption } from '../components/Sorting'
import { trackCatalogResponses, waitForCatalogResponse } from '../network/catalogResponse'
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

/** Retypes after the page re-mounted the form under the keyboard (see `typeIntoMinimum`). */
const MAX_RETYPES = 2

/** How the page settled after opening a link whose outcome is not known in advance. */
export interface LinkOutcome {
  readonly outcome: 'not-found' | 'category'
  /** Statuses of the catalogue product-list responses, if the client made any request. */
  readonly catalogStatuses: readonly number[]
}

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
   * advance (validation cases), so there is no response to wait for; follow with `moveFocusOut`.
   *
   * The only thing known is that the field must not be empty after typing. If it is, the page
   * re-mounted the form under the keyboard (the stale-list refetch, see `applyState`): wait until
   * the form is interactive again and type once more, at most twice. Otherwise a lost keystroke
   * would look like "the site rejected the value" and hide the possible bug under test.
   */
  async typeIntoMinimum(characters: readonly string[]): Promise<void> {
    const input = this.categoryPage.priceFilter.minInput
    for (let attempt = 0; ; attempt += 1) {
      await this.openPriceFields()
      await input.click()
      for (const character of characters) {
        await input.press(character === ' ' ? 'Space' : character)
      }
      if (attempt === MAX_RETYPES || (await input.inputValue()) !== '') return
      await this.categoryPage.waitForRender()
      await this.categoryPage.waitUntilInteractive()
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
   * "Open the link" for a link whose outcome is not known in advance (a malformed value). Does not
   * require the client to make a product-list request. The page settles into one of its outcomes:
   *
   * - the 404 page («Сторінка не знайдена!») becomes visible, or
   * - a product-list response for the category arrives (any query, any status) and is rendered;
   *   the outcome is then read from the page, or
   * - neither happens within the catalogue-response window: the client did not act on the hash,
   *   so nothing replaces the server-rendered category.
   *
   * The page offers no signal for "the client decided not to request" (measured 2026-11-07: the
   * hash request starts 0.4–0.7 s after hydration, among continuous React commits), so that last
   * branch is bounded by TIMEOUT.CATALOG_RESPONSE. It is only reached when the client sends no
   * request at all; with a request or a 404 the flow returns as soon as the page reacts.
   */
  async openLinkAsIs(category: Category, hash: string): Promise<LinkOutcome> {
    const tracker = trackCatalogResponses(this.page, category.id)
    try {
      await this.page.goto(`${category.path}${hash}`, { timeout: TIMEOUT.NAVIGATION })
      const notFound = this.categoryPage.notFoundHeading
        .waitFor({ state: 'visible', timeout: TIMEOUT.CATALOG_RESPONSE })
        .then(() => 'not-found' as const)
      const answered = tracker.firstResponse.then(() => 'answered' as const)
      notFound.catch(() => undefined)
      const first = await Promise.any([notFound, answered]).catch(() => 'no-request' as const)
      if (first === 'answered') {
        await this.categoryPage.waitForRender()
      }
      const outcome = (await this.categoryPage.notFoundHeading.isVisible())
        ? 'not-found'
        : 'category'
      return { outcome, catalogStatuses: [...tracker.statuses] }
    } finally {
      tracker.stop()
    }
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
    // Typing is idempotent, so it may be repeated if the page reloads its list and drops the value.
    return this.applyState(next, type, { retypeOnReset: true })
  }

  /**
   * Performs `trigger` and waits until `next` is applied (URL hash + catalogue response).
   * `retypeOnReset` is only for idempotent triggers (typing into a field): never for navigation
   * (Back/Forward) or clicks on elements that disappear.
   */
  private async applyState(
    next: PriceHashState,
    trigger: () => Promise<unknown>,
    { retypeOnReset = false }: { readonly retypeOnReset?: boolean } = {},
  ): Promise<ProductListResponse> {
    const current = this.currentState()
    const response = await waitForCatalogResponse(
      this.page,
      this.categoryPage.categoryId(),
      { priceFrom: next.from, priceTo: next.to },
      trigger,
      retypeOnReset
        ? {
            resetQuery: { priceFrom: current.from, priceTo: current.to },
            // The reset re-mounts the filter form: type again only once it is interactive.
            beforeRetrigger: async () => {
              await this.categoryPage.waitForRender()
              await this.categoryPage.waitUntilInteractive()
            },
          }
        : {},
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
