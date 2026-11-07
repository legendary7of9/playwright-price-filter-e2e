import { describe, expect, it } from 'vitest'

import { deriveReferencePrices, isWithinRange, nearestRank } from '../../src/data/priceRange'

describe('nearestRank', () => {
  // Classic textbook sample: P25 = 20, P50 = 35, P75 = 40, P100 = 50.
  const sample = [15, 20, 35, 40, 50]

  it.each([
    [5, 15],
    [25, 20],
    [30, 20],
    [40, 20],
    [50, 35],
    [75, 40],
    [100, 50],
  ])('P%d is %d', (percentile, expected) => {
    expect(nearestRank(sample, percentile)).toBe(expected)
  })

  it('does not depend on input order and does not mutate it', () => {
    const shuffled = [50, 15, 40, 20, 35]
    expect(nearestRank(shuffled, 50)).toBe(35)
    expect(shuffled).toEqual([50, 15, 40, 20, 35])
  })

  it('always returns a value from the sample', () => {
    const prices = [699, 624, 546, 980, 672, 728, 1059]
    for (const p of [1, 10, 25, 33, 50, 66, 75, 90, 100]) {
      expect(prices).toContain(nearestRank(prices, p))
    }
  })

  it('works for a single value', () => {
    expect(nearestRank([26], 25)).toBe(26)
    expect(nearestRank([26], 100)).toBe(26)
  })

  it.each([0, -1, 101, Number.NaN])('rejects percentile %d', (percentile) => {
    expect(() => nearestRank([1, 2, 3], percentile)).toThrow(/Percentile/)
  })

  it('rejects an empty sample', () => {
    expect(() => nearestRank([], 50)).toThrow(/empty/)
  })
})

describe('deriveReferencePrices', () => {
  it('returns P25 / P50 / P75 and sample stats', () => {
    const prices = [100, 200, 300, 400, 500, 600, 700, 800]
    expect(deriveReferencePrices(prices)).toEqual({
      lower: 200,
      middle: 400,
      upper: 600,
      sampleSize: 8,
      distinctCount: 8,
    })
  })

  it('keeps lower <= middle <= upper with ties', () => {
    const { lower, middle, upper, distinctCount } = deriveReferencePrices([300, 300, 300, 300, 900])
    expect([lower, middle, upper]).toEqual([300, 300, 300])
    expect(distinctCount).toBe(2)
  })

  it('ignores non-positive and fractional values', () => {
    expect(deriveReferencePrices([0, -5, 10.5, 40]).sampleSize).toBe(1)
  })

  it('throws when nothing valid is left', () => {
    expect(() => deriveReferencePrices([0, -1])).toThrow(/No valid prices/)
  })
})

describe('isWithinRange', () => {
  it.each([
    [500, { min: 500, max: 750 }, true],
    [750, { min: 500, max: 750 }, true],
    [499, { min: 500, max: 750 }, false],
    [751, { min: 500, max: 750 }, false],
    [1, { max: 750 }, true],
    [99999, { min: 500 }, true],
    [300, { min: 300, max: 300 }, true],
  ])('%d in %j → %s', (price, range, expected) => {
    expect(isWithinRange(price, range)).toBe(expected)
  })
})
