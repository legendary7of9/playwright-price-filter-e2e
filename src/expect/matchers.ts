import { expect as baseExpect, test, type Page } from '@playwright/test'

import type { CardSnapshot } from '../components/ProductCard'
import type { ProductGrid } from '../components/ProductGrid'
import { priceExplainingOutlier, productIdFromHref, type LabelledPrice } from '../data/outliers'
import { isWithinRange } from '../data/priceRange'
import { orderBreaks } from '../data/selection'
import { readPriceHash, priceHashMatches, type PriceHashState } from '../utils/priceHash'
import { tryParsePrice } from '../utils/priceParser'
import { getOutlierExplainer } from './outlierExplainer'

export interface PriceRangeExpectation {
  /** Inclusive lower bound; omit for an open range. */
  readonly min?: number
  /** Inclusive upper bound; omit for an open range. */
  readonly max?: number
  /** Minimum number of priced cards required (default 1: an empty grid proves nothing). */
  readonly minPricedCards?: number
}

/** A priced card shown outside the range (or a price that could not be parsed). */
interface Offender {
  /** "#10 "Title": 980 ₴ (old 1371 ₴)" — the line shown in the failure message. */
  readonly line: string
  readonly title: string
  readonly shownPrice: number | null
  readonly productId: number | null
}

interface PriceCheck {
  readonly pricedCount: number
  readonly skippedCount: number
  readonly offenders: readonly Offender[]
}

/** An outlier whose product carries another price inside the range (PB-01). */
interface ExplainedOutlier {
  readonly offender: Offender
  readonly hiddenPrice: LabelledPrice
}

/**
 * Checks every priced card against the range. Out-of-stock cards show no price and are skipped
 * (counted separately). Each offending card is listed with its title and price, so an outlier
 * such as PB-01 is visible in the report without re-running.
 */
function checkPrices(cards: readonly CardSnapshot[], range: PriceRangeExpectation): PriceCheck {
  const offenders: Offender[] = []
  let pricedCount = 0
  let skippedCount = 0
  for (const card of cards) {
    const productId = productIdFromHref(card.productHref)
    let price: number | null
    try {
      price = tryParsePrice(card.currentPriceText)
    } catch (error) {
      offenders.push({
        line: `#${card.index + 1} "${card.title}": ${(error as Error).message}`,
        title: card.title,
        shownPrice: null,
        productId,
      })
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
      offenders.push({
        line: `#${card.index + 1} "${card.title}": ${card.currentPriceText}${old}${sponsored}`,
        title: card.title,
        shownPrice: price,
        productId,
      })
    }
  }
  return { pricedCount, skippedCount, offenders }
}

/**
 * Splits outliers into explained (the product has another price inside the range, PB-01) and
 * unexplained ones. Product prices are fetched once per product id and cached for the polling
 * loop. Without an installed explainer, or when the lookup fails, an outlier stays unexplained.
 */
function makeOutlierSplitter(range: PriceRangeExpectation) {
  const explainer = getOutlierExplainer()
  const cache = new Map<number, Promise<readonly LabelledPrice[] | null>>()
  const pricesOf = (productId: number): Promise<readonly LabelledPrice[] | null> => {
    let prices = cache.get(productId)
    if (!prices) {
      prices = explainer ? explainer(productId).catch(() => null) : Promise.resolve(null)
      cache.set(productId, prices)
    }
    return prices
  }
  return async (
    offenders: readonly Offender[],
  ): Promise<{ explained: ExplainedOutlier[]; unexplained: Offender[] }> => {
    const explained: ExplainedOutlier[] = []
    const unexplained: Offender[] = []
    const lookups = await Promise.all(
      offenders.map(async (offender) => {
        const prices =
          offender.shownPrice !== null && offender.productId !== null
            ? await pricesOf(offender.productId)
            : null
        return { offender, hiddenPrice: prices ? priceExplainingOutlier(prices, range) : undefined }
      }),
    )
    for (const { offender, hiddenPrice } of lookups) {
      if (hiddenPrice) explained.push({ offender, hiddenPrice })
      else unexplained.push(offender)
    }
    return { explained, unexplained }
  }
}

/** Records explained PB-01 outliers on the running test: one annotation each plus a JSON file. */
async function recordExplained(
  explained: readonly ExplainedOutlier[],
  range: PriceRangeExpectation,
): Promise<void> {
  const info = test.info()
  for (const { offender, hiddenPrice } of explained) {
    info.annotations.push({
      type: 'possible bug PB-01',
      description:
        `"${offender.title}" shown at ${offender.shownPrice ?? '?'} ₴ in ${describeRange(range)}; ` +
        `in-range hidden price ${hiddenPrice.price} ₴ (${hiddenPrice.label}), ` +
        `product ${offender.productId ?? '?'}`,
    })
  }
  await info.attach('pb-01-explained-outliers.json', {
    contentType: 'application/json',
    body: JSON.stringify(
      {
        range: { min: range.min ?? null, max: range.max ?? null },
        outliers: explained.map(({ offender, hiddenPrice }) => ({
          productId: offender.productId,
          title: offender.title,
          shownPrice: offender.shownPrice,
          hiddenPrice: hiddenPrice.price,
          hiddenPriceSource: hiddenPrice.label,
        })),
      },
      null,
      2,
    ),
  })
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
  /**
   * Every priced card is within the range, both ends inclusive. A card outside it is tolerated
   * only when it is an *explained* PB-01 outlier (its product carries another price inside the
   * range, e.g. a gift sample or an unavailable variant); that is recorded as a "possible bug
   * PB-01" annotation and a JSON attachment. Unexplained outliers fail, listed one per line.
   */
  async toHaveAllPricesWithin(
    grid: ProductGrid,
    range: PriceRangeExpectation,
    options?: { timeout?: number },
  ) {
    const name = 'toHaveAllPricesWithin'
    const minPriced = range.minPricedCards ?? 1
    const split = makeOutlierSplitter(range)
    // Only a completed poll iteration updates the observed state, all at once: a timeout can
    // interrupt an iteration that is still looking up product prices.
    let check: PriceCheck = { pricedCount: 0, skippedCount: 0, offenders: [] }
    let explained: ExplainedOutlier[] = []
    let unexplained: Offender[] = []
    let observed = false
    const ok = (): boolean => observed && unexplained.length === 0 && check.pricedCount >= minPriced
    try {
      await baseExpect
        .poll(
          async () => {
            const nextCheck = checkPrices(await grid.readCards(), range)
            const next = await split(nextCheck.offenders)
            check = nextCheck
            explained = next.explained
            unexplained = next.unexplained
            observed = true
            return ok()
          },
          { timeout: options?.timeout ?? this.timeout },
        )
        .toBe(!this.isNot)
    } catch {
      // Fall through: the last observed state is reported below.
    }
    const pass = ok()
    if (pass && !this.isNot && explained.length > 0) {
      await recordExplained(explained, range)
    }
    const message = (): string => {
      const header = `${this.utils.matcherHint(name, 'grid', 'range', { isNot: this.isNot })}\n\n`
      const summary =
        `Expected every priced card${this.isNot ? ' not' : ''} to be within ${describeRange(range)} ` +
        `(at least ${minPriced} priced card(s)).\n` +
        `Priced cards: ${check.pricedCount}, without price (skipped): ${check.skippedCount}.`
      const list =
        unexplained.length > 0
          ? `\nOut of range (${unexplained.length}):\n  ${unexplained.map((o) => o.line).join('\n  ')}`
          : ''
      const tolerated =
        explained.length > 0
          ? `\nExplained PB-01 outliers (${explained.length}, product has an in-range price):\n  ` +
            explained
              .map(
                ({ offender, hiddenPrice }) =>
                  `${offender.line} → ${hiddenPrice.price} ₴ ${hiddenPrice.label}`,
              )
              .join('\n  ')
          : ''
      return header + summary + list + tolerated
    }
    return { pass, message, name, expected: range, actual: unexplained.map((o) => o.line) }
  },

  /**
   * Priced cards appear in non-decreasing price order (sort «Від найдешевших»). Out-of-stock cards
   * have no price and are skipped. Every break in the order is listed with both cards.
   */
  async toHavePricesInAscendingOrder(grid: ProductGrid, options?: { timeout?: number }) {
    const name = 'toHavePricesInAscendingOrder'
    let priced: { title: string; price: number }[] = []
    let breaks: ReturnType<typeof orderBreaks> = []
    const read = async (): Promise<boolean> => {
      priced = (await grid.readCards()).flatMap((card) => {
        const price = tryParsePrice(card.currentPriceText)
        return price === null ? [] : [{ title: card.title, price }]
      })
      breaks = orderBreaks(priced.map((card) => card.price))
      return priced.length > 0 && breaks.length === 0
    }
    try {
      await baseExpect.poll(read, { timeout: options?.timeout ?? this.timeout }).toBe(!this.isNot)
    } catch {
      // Fall through: the last observed state is reported below.
    }
    const pass = priced.length > 0 && breaks.length === 0
    const message = (): string => {
      const header = `${this.utils.matcherHint(name, 'grid', '', { isNot: this.isNot })}\n\n`
      const summary =
        `Expected priced cards${this.isNot ? ' not' : ''} to be in non-decreasing price order.\n` +
        `Priced cards: ${priced.length}.`
      const list = breaks
        .map((b) => {
          const previous = priced[b.position - 2]
          const current = priced[b.position - 1]
          return (
            `#${b.position - 1} "${previous?.title ?? ''}" ${b.previous} > ` +
            `#${b.position} "${current?.title ?? ''}" ${b.current}`
          )
        })
        .join('\n  ')
      return header + summary + (list ? `\nOrder breaks (${breaks.length}):\n  ${list}` : '')
    }
    return { pass, message, name, expected: 'non-decreasing', actual: breaks }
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
