import type { Locator, Page } from '@playwright/test'

import { escapeRegExp } from '../utils/priceParser'

/** Sort options as labelled on the site, with the value they write into the URL hash. */
export const SORT_OPTIONS = {
  popular: { label: 'Найпопулярніші', hash: null },
  newest: { label: 'Найновіші', hash: null },
  priceAsc: { label: 'Від найдешевших', hash: 'priceAsc' },
  priceDesc: { label: 'Від найдорожчих', hash: 'priceDesc' },
} as const

export type SortOption = keyof typeof SORT_OPTIONS

/**
 * Sorting control (verified live 2026-11-07).
 *
 * - Desktop: `SortingMenu__button` above the grid opens a dropdown `SortingMenu__options` of
 *   `SortingMenu__option` buttons.
 * - Mobile: the «Сортування» button next to «Фільтр» (its name starts with an icon ligature) opens
 *   a bottom-sheet modal `SortingListContent__options` of `SortingListContent__option` buttons; the
 *   modal closes after a choice.
 *
 * The selected option's name ends with a check-icon ligature, hence the prefix match.
 */
export class Sorting {
  readonly desktopTrigger: Locator
  readonly desktopTitle: Locator
  readonly mobileTrigger: Locator
  /** The open option list on either platform (only one exists at a time). */
  readonly optionList: Locator

  constructor(readonly page: Page) {
    this.desktopTrigger = page.locator('[class~="SortingMenu__button"]')
    this.desktopTitle = page.locator('[class~="SortingMenu__title"]')
    this.mobileTrigger = page.getByRole('button', { name: /Сортування$/ })
    this.optionList = page.locator(
      '[class~="SortingMenu__options"], [class~="SortingListContent__options"]',
    )
  }

  option(option: SortOption): Locator {
    const { label } = SORT_OPTIONS[option]
    return this.optionList.getByRole('button', { name: new RegExp(`^${escapeRegExp(label)}`) })
  }
}
