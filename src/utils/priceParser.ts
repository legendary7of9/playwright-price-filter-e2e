/**
 * Pure price-text parsing. No Playwright, no DOM.
 *
 * Card prices look like "1059 ₴" (non-breaking space before the currency, no thousands separator
 * observed), but the parser also accepts "1 234 ₴", "від 450 ₴" and narrow no-break spaces so a
 * cosmetic change in formatting does not break every test.
 */

const DIGIT_GROUP = /\d+/g

/**
 * Parses a whole-hryvnia price from display text.
 *
 * @throws when the text contains no digits, or digits split by something other than spaces
 *   (e.g. "12.50"), because prices on the site are whole numbers and guessing would hide a bug.
 */
export function parsePrice(text: string): number {
  const normalised = text.replace(/[\s\u00a0\u202f]+/g, ' ').trim()
  const match = /\d+(?: \d{3})*/.exec(normalised)
  if (!match) {
    throw new Error(`No price found in "${text}"`)
  }
  const rest = normalised.slice(match.index + match[0].length)
  if (/^[.,]\d/.test(rest)) {
    throw new Error(`Fractional price is not supported: "${text}"`)
  }
  return Number(match[0].replace(/ /g, ''))
}

/** Same as parsePrice, but returns null for empty or price-less text (e.g. out-of-stock cards). */
export function tryParsePrice(text: string | null | undefined): number | null {
  if (text === null || text === undefined || !/\d/.test(text)) {
    return null
  }
  return parsePrice(text)
}

export interface PresetRange {
  readonly from?: number
  readonly to?: number
}

/**
 * Parses a preset label: "50 ₴ - 100 ₴" → {from: 50, to: 100}, "Менше 50 ₴" → {to: 50},
 * "Більше 5000 ₴" → {from: 5000}.
 */
export function parsePresetLabel(label: string): PresetRange {
  const numbers = (label.match(DIGIT_GROUP) ?? []).map(Number)
  const lower = label.toLocaleLowerCase('uk-UA')
  if (numbers.length === 2) {
    const [from, to] = numbers as [number, number]
    return { from, to }
  }
  if (numbers.length === 1) {
    const [value] = numbers as [number]
    if (lower.includes('менше') || lower.includes('до ')) return { to: value }
    if (lower.includes('більше') || lower.includes('від ')) return { from: value }
  }
  throw new Error(`Unrecognised price preset label: "${label}"`)
}

/**
 * Text of the price chip for an applied state, as rendered by the site:
 * "від 500 до 750", "від 500", "до 750".
 */
export function priceChipText(range: { from?: number | null; to?: number | null }): string {
  const parts: string[] = []
  if (range.from !== undefined && range.from !== null) parts.push(`від ${range.from}`)
  if (range.to !== undefined && range.to !== null) parts.push(`до ${range.to}`)
  if (parts.length === 0) {
    throw new Error('A price chip needs at least one bound')
  }
  return parts.join(' ')
}

/** Escapes a string for literal use inside a RegExp. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Pattern for a chip's accessible name. The DOM text ends with an icon ligature
 * ("від 500 до 750makeup-close-bold-outline"), so the match is a prefix; the negative lookahead
 * keeps "від 500 до 750" from matching "від 500 до 7500".
 */
export function priceChipPattern(range: { from?: number | null; to?: number | null }): RegExp {
  return new RegExp(`^${escapeRegExp(priceChipText(range))}(?!\\d)`)
}
