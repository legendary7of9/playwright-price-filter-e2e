/**
 * Test data derived from the category's own prices. Pure functions, no Playwright.
 *
 * Nothing here is a hard-coded price: bounds come from the catalogue's price-range data and
 * reference prices from the unfiltered first page, at the start of each test.
 */

export interface PriceBounds {
  /** Category's lowest price. */
  readonly min: number
  /** Category's highest price. */
  readonly max: number
}

export interface ReferencePrices {
  /** 25th percentile, nearest-rank. */
  readonly lower: number
  /** 50th percentile, nearest-rank. */
  readonly middle: number
  /** 75th percentile, nearest-rank. */
  readonly upper: number
  /** Number of prices the percentiles were taken from. */
  readonly sampleSize: number
  /** Number of distinct prices in the sample. */
  readonly distinctCount: number
}

/**
 * Nearest-rank percentile: the smallest value such that at least p% of the sample is less than
 * or equal to it. The result is always one of the input values, so it is a real card price.
 *
 * rank = ceil(p / 100 × n), value = sorted[rank − 1]
 */
export function nearestRank(values: readonly number[], percentile: number): number {
  if (values.length === 0) {
    throw new Error('Cannot take a percentile of an empty sample')
  }
  if (!Number.isFinite(percentile) || percentile <= 0 || percentile > 100) {
    throw new Error(`Percentile must be in (0, 100], got ${percentile}`)
  }
  const sorted = [...values].sort((a, b) => a - b)
  const rank = Math.ceil((percentile / 100) * sorted.length)
  const value = sorted[rank - 1]
  if (value === undefined) {
    throw new Error(`Rank ${rank} is out of range for ${sorted.length} values`)
  }
  return value
}

/** Lower / middle / upper reference prices (P25 / P50 / P75, nearest-rank). */
export function deriveReferencePrices(prices: readonly number[]): ReferencePrices {
  const valid = prices.filter((price) => Number.isInteger(price) && price > 0)
  if (valid.length === 0) {
    throw new Error('No valid prices to derive reference prices from')
  }
  return {
    lower: nearestRank(valid, 25),
    middle: nearestRank(valid, 50),
    upper: nearestRank(valid, 75),
    sampleSize: valid.length,
    distinctCount: new Set(valid).size,
  }
}

/** True when a price satisfies the range; both edges are inclusive, a missing edge is open. */
export function isWithinRange(price: number, range: { min?: number; max?: number }): boolean {
  if (range.min !== undefined && price < range.min) return false
  if (range.max !== undefined && price > range.max) return false
  return true
}
