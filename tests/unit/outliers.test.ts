import { describe, expect, it } from 'vitest'

import { collectPrices, priceExplainingOutlier, productIdFromHref } from '../../src/data/outliers'

// Shapes trimmed from GET /shop/v1/products/{id}/ (2026-11-09).
const KIRKE = {
  title: 'Tiziana Terenzi Kirke',
  price: { current: 10473, old: 11076 },
  variants: [{ title: '100ml', inStock: true, price: { current: 10473 } }],
  notAvailableVariants: [{ title: '50ml', inStock: false, price: { current: 0 } }],
  promoSample: { title: 'ПРОБНИК У ПОДАРУНОК', price: { current: 1390 } },
}
// GET /shop/v1/products/851805/ (2026-11-30): «Додаткові знижки» — 285 ₴ off the order.
const LE_MALE_LE_PARFUM = {
  title: 'Jean Paul Gaultier Le Male Le Parfum',
  price: { current: 3690, old: 5160 },
  variants: [{ title: '75ml', inStock: true, price: { current: 3690 } }],
  analytics: { price: 3405, variantsData: { '1882731_3': { price: 3405 } } },
}
const BANDERAS_2026_11_07 = {
  title: 'Banderas King of Seduction',
  price: { current: 980 },
  variants: [803, 1105, 1156, 1082].map((current) => ({ price: { current } })),
}

describe('collectPrices', () => {
  it('finds every price.current with its path and title, ignoring 0', () => {
    expect(collectPrices(KIRKE)).toEqual([
      { price: 10473, label: '$ «Tiziana Terenzi Kirke»' },
      { price: 10473, label: '$.variants[0] «100ml»' },
      { price: 1390, label: '$.promoSample «ПРОБНИК У ПОДАРУНОК»' },
    ])
  })

  it('also reads plain numeric price fields such as analytics.price', () => {
    expect(collectPrices(LE_MALE_LE_PARFUM)).toEqual([
      { price: 3690, label: '$ «Jean Paul Gaultier Le Male Le Parfum»' },
      { price: 3690, label: '$.variants[0] «75ml»' },
      { price: 3405, label: '$.analytics.price' },
      { price: 3405, label: '$.analytics.variantsData.1882731_3.price' },
    ])
  })

  it('returns nothing for values without prices', () => {
    expect(collectPrices(null)).toEqual([])
    expect(collectPrices({ price: { current: 'x' }, list: [1, 'a'] })).toEqual([])
    expect(collectPrices({ price: 0, analytics: { price: Number.NaN } })).toEqual([])
  })
})

describe('priceExplainingOutlier', () => {
  it('explains the 2026-11-09 Kirke outlier in 1000–5000 by the gift sample', () => {
    expect(priceExplainingOutlier(collectPrices(KIRKE), { min: 1000, max: 5000 })).toEqual({
      price: 1390,
      label: '$.promoSample «ПРОБНИК У ПОДАРУНОК»',
    })
  })

  it('explains the 2026-11-30 Le Male Le Parfum outlier in 1750–3586 by the order discount', () => {
    expect(
      priceExplainingOutlier(collectPrices(LE_MALE_LE_PARFUM), { min: 1750, max: 3586 }),
    ).toEqual({ price: 3405, label: '$.analytics.price' })
  })

  it('leaves the original PB-01 card (980 in 500–750) unexplained', () => {
    expect(
      priceExplainingOutlier(collectPrices(BANDERAS_2026_11_07), { min: 500, max: 750 }),
    ).toBeUndefined()
  })

  it('treats both edges as inclusive and missing bounds as open', () => {
    const prices = [{ price: 750, label: 'a' }]
    expect(priceExplainingOutlier(prices, { min: 500, max: 750 })?.label).toBe('a')
    expect(priceExplainingOutlier(prices, { min: 751 })).toBeUndefined()
    expect(priceExplainingOutlier(prices, { max: 750 })?.label).toBe('a')
  })

  it('never explains an inverted range', () => {
    expect(priceExplainingOutlier([{ price: 600, label: 'a' }], { min: 700, max: 500 })).toBe(
      undefined,
    )
  })
})

describe('productIdFromHref', () => {
  it('reads the id from a product link', () => {
    expect(productIdFromHref('/ua/product/267819/')).toBe(267819)
    expect(productIdFromHref('https://makeup.com.ua/ua/product/977/?x=1')).toBe(977)
    expect(productIdFromHref('/ua/brand/1/')).toBeNull()
    expect(productIdFromHref(null)).toBeNull()
  })
})
