/**
 * The filter state lives in the URL hash: "#price_from=500&price_to=750&sort=priceAsc".
 * These helpers read it parameter by parameter, because the order changes once sort, offset or
 * brand parameters join the hash.
 */

/** null means "the parameter must be absent". */
export interface PriceHashState {
  readonly from: number | null
  readonly to: number | null
}

export function hashParams(url: string): URLSearchParams {
  const hashIndex = url.indexOf('#')
  return new URLSearchParams(hashIndex === -1 ? '' : url.slice(hashIndex + 1))
}

/** Raw price values from the hash, kept as strings so malformed values stay visible. */
export function readPriceHash(url: string): { from: string | null; to: string | null } {
  const params = hashParams(url)
  return { from: params.get('price_from'), to: params.get('price_to') }
}

/** True when the hash holds exactly the expected price bounds (other parameters are ignored). */
export function priceHashMatches(url: string, expected: PriceHashState): boolean {
  const actual = readPriceHash(url)
  const same = (raw: string | null, value: number | null): boolean =>
    value === null ? raw === null : raw === String(value)
  return same(actual.from, expected.from) && same(actual.to, expected.to)
}

/** Builds the hash fragment the site itself produces for a price state. */
export function buildPriceHash(state: { from?: number | string; to?: number | string }): string {
  const params: string[] = []
  if (state.from !== undefined) params.push(`price_from=${state.from}`)
  if (state.to !== undefined) params.push(`price_to=${state.to}`)
  return params.length === 0 ? '' : `#${params.join('&')}`
}
