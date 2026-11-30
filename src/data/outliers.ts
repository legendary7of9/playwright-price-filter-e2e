/**
 * PB-01 outliers: a card shown outside the filtered price range. Pure functions, no Playwright.
 *
 * The decision rule (agreed with the product owner of this suite, 2026-11-09): an outlier is
 * *explained* when the product carries another price that is inside the range: a hidden variant,
 * an unavailable variant, a gift / sample item or the price after an additional order discount
 * (`analytics.price`, 2026-11-30). The filter then matched a price the card does
 * not show (PB-01). Otherwise it is *unexplained* and still fails the in-range check.
 */

/** One price found in a product's data, with a human-readable label of where it came from. */
export interface LabelledPrice {
  readonly price: number
  readonly label: string
}

/**
 * Walks any JSON value and returns every price it carries, labelled with its path and title:
 * objects with a numeric `price.current` (variants, notAvailableVariants, promoSample) and plain
 * numeric `price` fields (`analytics.price`: the price after an additional order discount, which
 * the card does not show). Prices of 0 (unpriced, unavailable variants) and non-finite values are
 * ignored. Generic on purpose: future fields are covered without knowing their names.
 */
export function collectPrices(value: unknown, path = '$'): LabelledPrice[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectPrices(item, `${path}[${index}]`))
  }
  if (value === null || typeof value !== 'object') return []
  const record = value as Record<string, unknown>
  const found: LabelledPrice[] = []
  const price = record.price
  if (typeof price === 'number' && Number.isFinite(price) && price !== 0) {
    found.push({ price, label: `${path}.price` })
  }
  if (price !== null && typeof price === 'object') {
    const current = (price as Record<string, unknown>).current
    if (typeof current === 'number' && Number.isFinite(current) && current !== 0) {
      const title = typeof record.title === 'string' ? ` «${record.title.trim()}»` : ''
      const stock = record.inStock === false ? ' (not in stock)' : ''
      found.push({ price: current, label: `${path}${title}${stock}` })
    }
  }
  for (const [key, child] of Object.entries(record)) {
    if (key === 'price') continue
    found.push(...collectPrices(child, `${path}.${key}`))
  }
  return found
}

/** The first price inside [min, max] (both inclusive, a missing bound is open), if any. */
export function priceExplainingOutlier(
  prices: readonly LabelledPrice[],
  range: { readonly min?: number; readonly max?: number },
): LabelledPrice | undefined {
  return prices.find(
    ({ price }) =>
      price !== 0 &&
      (range.min === undefined || price >= range.min) &&
      (range.max === undefined || price <= range.max),
  )
}

/** Product id from a card link such as "/ua/product/267819/" (null when there is none). */
export function productIdFromHref(href: string | null | undefined): number | null {
  const match = /\/product\/(\d+)(?:\/|$|\?)/.exec(href ?? '')
  return match?.[1] ? Number(match[1]) : null
}
