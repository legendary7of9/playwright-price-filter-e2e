/**
 * Pure selection of run-time test data: the brand and the preset a case works with. No Playwright.
 */
import { parsePresetLabel } from '../utils/priceParser'

export interface CountedOption {
  readonly id: number
  readonly name: string
  /** Number of products for the option within the active filters. */
  readonly total?: number
}

/**
 * First option, in the listed order, whose count is within [minCount, maxCount]. "First listed"
 * keeps the choice reproducible and visible in the UI (the panel lists options in API order).
 */
export function firstOptionWithCount<T extends CountedOption>(
  options: readonly T[],
  range: { readonly minCount: number; readonly maxCount: number },
): T | undefined {
  return options.find(
    (option) =>
      option.total !== undefined &&
      option.total >= range.minCount &&
      option.total <= range.maxCount,
  )
}

export interface ClosedPreset {
  readonly label: string
  readonly from: number
  readonly to: number
}

/**
 * First closed-range preset (both bounds; not «Менше …» / «Більше …») whose range contains the
 * price, edges included.
 *
 * @throws when no closed preset contains the price (the case cannot run on this data).
 */
export function presetContaining(labels: readonly string[], price: number): ClosedPreset {
  for (const raw of labels) {
    const label = raw.trim()
    const { from, to } = parsePresetLabel(label)
    if (from !== undefined && to !== undefined && from <= price && price <= to) {
      return { label, from, to }
    }
  }
  throw new Error(`No closed-range preset contains ${price}: ${JSON.stringify(labels)}`)
}

/** Pairs of neighbouring prices that break a non-decreasing order (1-based positions). */
export function orderBreaks(
  prices: readonly number[],
): { readonly position: number; readonly previous: number; readonly current: number }[] {
  const breaks: { position: number; previous: number; current: number }[] = []
  for (let i = 1; i < prices.length; i += 1) {
    const previous = prices[i - 1]
    const current = prices[i]
    if (previous !== undefined && current !== undefined && current < previous) {
      breaks.push({ position: i + 1, previous, current })
    }
  }
  return breaks
}
