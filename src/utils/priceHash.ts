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

/** An option of the Brand group (or any option filter): group id + option id. */
export interface OptionRef {
  readonly groupId: number
  readonly id: number
}

/** Hash parameter the site writes for a ticked option: "o[2243][]=23671". */
export function optionHashParam(option: OptionRef): string {
  return `o[${option.groupId}][]=${option.id}`
}

/** Hash for a price state plus ticked options, in the order the site writes them. */
export function buildFilterHash(state: {
  from?: number
  to?: number
  options?: readonly OptionRef[]
}): string {
  const price = buildPriceHash(state).replace(/^#/, '')
  const parts = [price, ...(state.options ?? []).map(optionHashParam)].filter(Boolean)
  return parts.length === 0 ? '' : `#${parts.join('&')}`
}

/** True when the URL hash contains the option, whatever the other parameters and their order. */
export function hashHasOption(url: string, option: OptionRef): boolean {
  return hashParams(url).getAll(`o[${option.groupId}][]`).includes(String(option.id))
}

/** Value of one hash parameter, or null when absent. */
export function hashParam(url: string, name: string): string | null {
  return hashParams(url).get(name)
}

/** True when the URL has no hash at all (or an empty one). */
export function hasNoHash(url: string): boolean {
  const hashIndex = url.indexOf('#')
  return hashIndex === -1 || hashIndex === url.length - 1
}

/** Ticked options from the hash ("o[2243][]=1&o[2243][]=2" → {"2243": ["1", "2"]}). */
export function readOptionFilters(url: string): Record<string, string[]> {
  const filters: Record<string, string[]> = {}
  for (const [key, value] of hashParams(url)) {
    const match = /^o\[(\d+)\]\[\]$/.exec(key)
    if (match?.[1]) {
      ;(filters[match[1]] ??= []).push(value)
    }
  }
  return filters
}
