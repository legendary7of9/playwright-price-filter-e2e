import { describe, expect, it } from 'vitest'

import { isCategoryDataUrl, matchesCatalogQuery } from '../../src/utils/catalogQuery'
import { isBlockedUrl } from '../../src/utils/hosts'
import {
  buildFilterHash,
  buildPriceHash,
  hashHasOption,
  hasNoHash,
  readOptionFilters,
  priceHashMatches,
  readPriceHash,
} from '../../src/utils/priceHash'
import { productCounterText } from '../../src/utils/ukrainianPlural'

const CATEGORY = 'https://makeup.com.ua/ua/categorys/3/'
const API = 'https://makeup.com.ua/shop/v1/categories/3'

describe('price hash', () => {
  it('reads parameters regardless of order', () => {
    const url = `${CATEGORY}#sort=priceAsc&price_to=750&offset=36&price_from=500`
    expect(readPriceHash(url)).toEqual({ from: '500', to: '750' })
    expect(priceHashMatches(url, { from: 500, to: 750 })).toBe(true)
  })

  it('treats null as "must be absent"', () => {
    expect(priceHashMatches(`${CATEGORY}#price_from=500`, { from: 500, to: null })).toBe(true)
    expect(priceHashMatches(`${CATEGORY}#price_from=500&price_to=9`, { from: 500, to: null })).toBe(
      false,
    )
    expect(priceHashMatches(CATEGORY, { from: null, to: null })).toBe(true)
  })

  it('builds the hash the site produces', () => {
    expect(buildPriceHash({ from: 500, to: 750 })).toBe('#price_from=500&price_to=750')
    expect(buildPriceHash({ from: 'abc' })).toBe('#price_from=abc')
    expect(buildPriceHash({})).toBe('')
  })
})

describe('filter hash', () => {
  const brand = { groupId: 2243, id: 23671 }

  it('appends ticked options after the price bounds', () => {
    expect(buildFilterHash({ from: 500, to: 750, options: [brand] })).toBe(
      '#price_from=500&price_to=750&o[2243][]=23671',
    )
    expect(buildFilterHash({ options: [brand] })).toBe('#o[2243][]=23671')
  })

  it('finds an option in any position', () => {
    expect(hashHasOption(`${CATEGORY}#sort=priceAsc&o[2243][]=23671&price_from=5`, brand)).toBe(
      true,
    )
    expect(hashHasOption(`${CATEGORY}#o[2243][]=1`, brand)).toBe(false)
  })

  it('reads ticked options grouped by filter group', () => {
    expect(readOptionFilters(`${CATEGORY}#price_from=5&o[2243][]=1&o[2243][]=2&o[7][]=3`)).toEqual({
      '2243': ['1', '2'],
      '7': ['3'],
    })
    expect(readOptionFilters(`${CATEGORY}#price_from=5`)).toEqual({})
  })

  it('detects a URL without a hash', () => {
    expect(hasNoHash(CATEGORY)).toBe(true)
    expect(hasNoHash(`${CATEGORY}#`)).toBe(true)
    expect(hasNoHash(`${CATEGORY}#price_from=1`)).toBe(false)
  })
})

describe('isCategoryDataUrl', () => {
  it('matches the category record, product list and filters of that category only', () => {
    expect(isCategoryDataUrl(`${API}/?withoutReviews=false&priceFrom=5`, 3)).toBe(true)
    expect(isCategoryDataUrl(`${API}/products/?offset=0`, 3)).toBe(true)
    expect(isCategoryDataUrl(`${API}/products/filters/`, 3)).toBe(true)
    expect(isCategoryDataUrl(`${API}/blocks/?blockId=915`, 3)).toBe(false)
    expect(isCategoryDataUrl('https://makeup.com.ua/shop/v1/categories/20273/products/', 3)).toBe(
      false,
    )
  })
})

describe('matchesCatalogQuery', () => {
  it('compares option filters regardless of order', () => {
    const filters = encodeURIComponent('{"2243":["2","1"]}')
    const url = `${API}/products/?filters=${filters}&priceFrom=500&offset=0`
    expect(matchesCatalogQuery(url, 3, { filters: { '2243': ['1', '2'] } })).toBe(true)
    expect(matchesCatalogQuery(url, 3, { filters: { '2243': ['1'] } })).toBe(false)
    expect(matchesCatalogQuery(url, 3, { filters: null })).toBe(false)
    expect(matchesCatalogQuery(`${API}/products/?offset=0`, 3, { filters: null })).toBe(true)
  })

  it('matches the product list for exactly the expected bounds', () => {
    const url = `${API}/products/?priceFrom=500&priceTo=750&offset=0`
    expect(matchesCatalogQuery(url, 3, { priceFrom: 500, priceTo: 750 })).toBe(true)
  })

  it('does not match the intermediate minimum-only response', () => {
    const url = `${API}/products/?priceFrom=500&offset=0`
    expect(matchesCatalogQuery(url, 3, { priceFrom: 500, priceTo: 750 })).toBe(false)
  })

  it('requires absent keys to be absent', () => {
    const url = `${API}/products/?priceFrom=500&priceTo=750&offset=0`
    expect(matchesCatalogQuery(url, 3, { priceFrom: 500, priceTo: null })).toBe(false)
  })

  it('ignores the filters endpoint and other categories', () => {
    expect(
      matchesCatalogQuery(`${API}/products/filters/?priceFrom=500`, 3, { priceFrom: 500 }),
    ).toBe(false)
    expect(
      matchesCatalogQuery(
        'https://makeup.com.ua/shop/v1/categories/20273/products/?priceFrom=500',
        3,
        { priceFrom: 500 },
      ),
    ).toBe(false)
  })
})

describe('isBlockedUrl', () => {
  const hosts = ['doubleclick.net', 'sentry.shopster.com.ua']

  it('blocks a listed host and its subdomains', () => {
    expect(isBlockedUrl('https://googleads.g.doubleclick.net/pagead', hosts)).toBe(true)
    expect(isBlockedUrl('https://sentry.shopster.com.ua/api/1/envelope/', hosts)).toBe(true)
  })

  it('never matches by substring (the first-party sentry chunk must load)', () => {
    expect(isBlockedUrl('https://makeup.com.ua/assets/sentry-DU2_AdcC.js', hosts)).toBe(false)
    expect(isBlockedUrl('https://notdoubleclick.net/x', hosts)).toBe(false)
  })

  it('ignores non-http and malformed URLs', () => {
    expect(isBlockedUrl('data:text/plain,doubleclick.net', hosts)).toBe(false)
    expect(isBlockedUrl('not a url', hosts)).toBe(false)
  })
})

describe('productCounterText', () => {
  it.each([
    [0, '0 товарів'],
    [1, '1 товар'],
    [2, '2 товари'],
    [4, '4 товари'],
    [5, '5 товарів'],
    [11, '11 товарів'],
    [14, '14 товарів'],
    [21, '21 товар'],
    [41, '41 товар'],
    [111, '111 товарів'],
    [5584, '5584 товари'],
    [28588, '28588 товарів'],
  ])('%d → %j', (count, text) => {
    expect(productCounterText(count)).toBe(text)
  })
})
