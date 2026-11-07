import { expect as baseExpect, type Page } from '@playwright/test'

import type { CardSnapshot } from '../components/ProductCard'
import type { ProductGrid } from '../components/ProductGrid'
import { isWithinRange } from '../data/priceRange'
import { readPriceHash, priceHashMatches, type PriceHashState } from '../utils/priceHash'
import { tryParsePrice } from '../utils/priceParser'

export interface PriceRangeExpectation {
  /** Inclusive lower bound; omit for an open range. */
  readonly min?: number
  /** Inclusive upper bound; omit for an open range. */
  readonly max?: number
  /** Minimum number of priced cards required (default 1: an empty grid proves nothing). */
  readonly minPricedCards?: number
}

interface PriceCheck {
  readonly ok: boolean
  readonly pricedCount: number
  readonly skippedCount: number
  readonly offenders: readonly string[]
}

/**
 * Checks every priced card against the range. Out-of-stock cards show no price and are skipped
 * (counted separately). Each offending card is listed with its title and price, so an outlier
 * such as PB-01 is visible in the report without re-running.
 */
function checkPrices(cards: readonly CardSnapshot[], range: PriceRangeExpectation): PriceCheck {
  const offenders: string[] = []
  let pricedCount = 0
  let skippedCount = 0
  for (const card of cards) {
    let price: number | null
    try {
      price = tryParsePrice(card.currentPriceText)
    } catch (error) {
      offenders.push(`#${card.index + 1} "${card.title}": ${(error as Error).message}`)
      continue
    }
    if (price === null) {
      skippedCount += 1
      continue
    }
    pricedCount += 1
    if (!isWithinRange(price, range)) {
      const old = card.oldPriceText ? ` (old ${card.oldPriceText})` : ''
      const sponsored = card.sponsored ? ' [sponsored]' : ''
      offenders.push(
        `#${card.index + 1} "${card.title}": ${card.currentPriceText}${old}${sponsored}`,
      )
    }
  }
  const minPriced = range.minPricedCards ?? 1
  return {
    ok: offenders.length === 0 && pricedCount >= minPriced,
    pricedCount,
    skippedCount,
    offenders,
  }
}

function describeRange(range: PriceRangeExpectation): string {
  const min = range.min === undefined ? '−∞' : String(range.min)
  const max = range.max === undefined ? '+∞' : String(range.max)
  return `[${min}, ${max}]`
}

function describeHash(state: PriceHashState): string {
  const show = (value: number | null): string => (value === null ? '(absent)' : String(value))
  return `price_from=${show(state.from)}, price_to=${show(state.to)}`
}

/**
 * Project expect: Playwright's expect plus domain matchers. Polling matchers retry until the
 * expect timeout, because the grid re-renders shortly after the catalogue response.
 */
export const expect = baseExpect.extend({
  async toHaveAllPricesWithin(
    grid: ProductGrid,
    range: PriceRangeExpectation,
    options?: { timeout?: number },
  ) {
    const name = 'toHaveAllPricesWithin'
    let check: PriceCheck = { ok: false, pricedCount: 0, skippedCount: 0, offenders: [] }
    try {
      await baseExpect
        .poll(
          async () => {
            check = checkPrices(await grid.readCards(), range)
            return check.ok
          },
          { timeout: options?.timeout ?? this.timeout },
        )
        .toBe(!this.isNot)
    } catch {
      // Fall through: `check` holds the last observed state for the message.
    }
    const pass = check.ok
    const message = (): string => {
      const header = `${this.utils.matcherHint(name, 'grid', 'range', { isNot: this.isNot })}\n\n`
      const summary =
        `Expected every priced card${this.isNot ? ' not' : ''} to be within ${describeRange(range)} ` +
        `(at least ${range.minPricedCards ?? 1} priced card(s)).\n` +
        `Priced cards: ${check.pricedCount}, without price (skipped): ${check.skippedCount}.`
      const list =
        check.offenders.length > 0
          ? `\nOut of range (${check.offenders.length}):\n  ${check.offenders.join('\n  ')}`
          : ''
      return header + summary + list
    }
    return { pass, message, name, expected: range, actual: check.offenders }
  },

  async toHavePriceHash(page: Page, expected: PriceHashState, options?: { timeout?: number }) {
    const name = 'toHavePriceHash'
    let url = page.url()
    try {
      await baseExpect
        .poll(
          () => {
            url = page.url()
            return priceHashMatches(url, expected)
          },
          { timeout: options?.timeout ?? this.timeout },
        )
        .toBe(!this.isNot)
    } catch {
      // Fall through to the message below.
    }
    const pass = priceHashMatches(url, expected)
    const actual = readPriceHash(url)
    const message = (): string =>
      `${this.utils.matcherHint(name, 'page', 'state', { isNot: this.isNot })}\n\n` +
      `Expected URL hash${this.isNot ? ' not' : ''} to have ${describeHash(expected)}\n` +
      `Received price_from=${actual.from ?? '(absent)'}, price_to=${actual.to ?? '(absent)'}\n` +
      `URL: ${url}`
    return { pass, message, name, expected, actual }
  },
})
