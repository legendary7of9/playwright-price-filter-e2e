import { describe, expect, it } from 'vitest'

import {
  parsePresetLabel,
  parsePrice,
  priceChipPattern,
  priceChipText,
  tryParsePrice,
} from '../../src/utils/priceParser'

describe('parsePrice', () => {
  it.each([
    ['1059\u00a0₴', 1059],
    ['13048 ₴', 13048],
    ['1 234 ₴', 1234],
    ['1\u202f234\u00a0₴', 1234],
    ['від 450 ₴', 450],
    ['  26 ₴  ', 26],
    ['0 ₴', 0],
  ])('parses %j as %d', (text, expected) => {
    expect(parsePrice(text)).toBe(expected)
  })

  it('throws when there is no number', () => {
    expect(() => parsePrice('Немає в наявності')).toThrow(/No price found/)
  })

  it('rejects fractional prices instead of guessing', () => {
    expect(() => parsePrice('12.50 ₴')).toThrow(/Fractional/)
    expect(() => parsePrice('12,50 ₴')).toThrow(/Fractional/)
  })
})

describe('tryParsePrice', () => {
  it.each([null, undefined, '', 'Немає в наявності'])('returns null for %j', (text) => {
    expect(tryParsePrice(text)).toBeNull()
  })

  it('parses a price', () => {
    expect(tryParsePrice('699 ₴')).toBe(699)
  })
})

describe('parsePresetLabel', () => {
  it.each([
    ['500\u00a0₴ - 750\u00a0₴', { from: 500, to: 750 }],
    ['1000 ₴ - 5000 ₴', { from: 1000, to: 5000 }],
    ['Менше 50\u00a0₴', { to: 50 }],
    ['Більше 5000\u00a0₴', { from: 5000 }],
  ])('parses %j', (label, expected) => {
    expect(parsePresetLabel(label)).toEqual(expected)
  })

  it('throws on an unknown label', () => {
    expect(() => parsePresetLabel('Усі ціни')).toThrow(/Unrecognised/)
  })
})

describe('price chip', () => {
  it.each([
    [{ from: 500, to: 750 }, 'від 500 до 750'],
    [{ from: 500 }, 'від 500'],
    [{ to: 750 }, 'до 750'],
    [{ from: 300, to: null }, 'від 300'],
  ])('renders %j as %j', (range, text) => {
    expect(priceChipText(range)).toBe(text)
  })

  it('needs at least one bound', () => {
    expect(() => priceChipText({})).toThrow()
  })

  it('matches the chip name with its icon ligature but not a longer number', () => {
    const pattern = priceChipPattern({ from: 500, to: 750 })
    expect(pattern.test('від 500 до 750makeup-close-bold-outline')).toBe(true)
    expect(pattern.test('від 500 до 7500makeup-close-bold-outline')).toBe(false)
    expect(pattern.test('Calvin Klein')).toBe(false)
  })
})
