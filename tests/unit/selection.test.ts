import { describe, expect, it } from 'vitest'

import { firstOptionWithCount, orderBreaks, presetContaining } from '../../src/data/selection'

describe('firstOptionWithCount', () => {
  const options = [
    { id: 1, name: 'A', total: 1 },
    { id: 2, name: 'B' },
    { id: 3, name: 'C', total: 40 },
    { id: 4, name: 'D', total: 11 },
    { id: 5, name: 'E', total: 3 },
  ]

  it('returns the first listed option within the count range', () => {
    expect(firstOptionWithCount(options, { minCount: 2, maxCount: 36 })?.name).toBe('D')
    expect(firstOptionWithCount(options, { minCount: 1, maxCount: Infinity })?.name).toBe('A')
  })

  it('returns undefined when nothing fits', () => {
    expect(firstOptionWithCount(options, { minCount: 100, maxCount: 200 })).toBeUndefined()
  })
})

describe('presetContaining', () => {
  const labels = ['Менше 50 ₴', '50 ₴ - 100 ₴', '250 ₴ - 500 ₴', '500 ₴ - 750 ₴', 'Більше 5000 ₴']

  it('picks the closed preset that contains the price', () => {
    expect(presetContaining(labels, 600)).toEqual({ label: labels[3], from: 500, to: 750 })
  })

  it('includes both edges and prefers the first match', () => {
    expect(presetContaining(labels, 500).from).toBe(250)
    expect(presetContaining(labels, 50).from).toBe(50)
  })

  it('never picks an open-ended preset', () => {
    expect(() => presetContaining(labels, 20)).toThrow(/No closed-range preset contains 20/)
    expect(() => presetContaining(labels, 9000)).toThrow(/9000/)
  })
})

describe('orderBreaks', () => {
  it('accepts a non-decreasing list with ties', () => {
    expect(orderBreaks([1, 2, 2, 5])).toEqual([])
  })

  it('reports every descending step with its position', () => {
    expect(orderBreaks([1, 3, 2, 4, 0])).toEqual([
      { position: 3, previous: 3, current: 2 },
      { position: 5, previous: 4, current: 0 },
    ])
  })
})
