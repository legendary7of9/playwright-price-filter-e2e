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
 * Sorting control. Desktop: the menu above the grid. Mobile: the «Сортування» button next to
 * «Фільтр» (its name starts with an icon ligature).
 *
 * The option locator was taken from the investigation notes and is not yet verified on mobile.
 */
export class Sorting {
  readonly desktopTrigger: Locator
  readonly desktopTitle: Locator
  readonly mobileTrigger: Locator

  constructor(readonly page: Page) {
    this.desktopTrigger = page.locator('[class~="SortingMenu__button"]')
    this.desktopTitle = page.locator('[class~="SortingMenu__title"]')
    this.mobileTrigger = page.getByRole('button', { name: /Сортування$/ })
  }

  option(option: SortOption): Locator {
    const { label } = SORT_OPTIONS[option]
    return this.page.getByRole('button', { name: new RegExp(`^${escapeRegExp(label)}`) })
  }
}
