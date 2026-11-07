import {
  buildPriceHash,
  categoriesUnderTest,
  escapeRegExp,
  expect,
  optionHashParam,
  PAGE_SIZE,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-019 — Price filter combined with the Brand filter.
 * Case: docs/test-cases.md#pf-019
 *
 * range = lower / upper reference price (nearest-rank); brand = the first listed brand whose count
 * within the range is between 2 and the page size, so all its cards fit on one page.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-019 Price filter combined with the Brand filter',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-019' }],
      },
      async ({ page, categoryPage, priceFilter, priceData, catalogApi, log }) => {
        const { lower, upper } = priceData.reference
        const { brandFilter, selectedFilters, productGrid } = categoryPage
        const brand = await catalogApi.findBrand(
          priceData.category.id,
          { priceFrom: lower, priceTo: upper },
          { minCount: 2, maxCount: PAGE_SIZE },
        )
        log('brand', brand)

        await test.step(`Arrange: open the category page with ${lower}–${upper} applied`, async () => {
          await priceFilter.openLink(
            priceData.category,
            buildPriceHash({ from: lower, to: upper }),
            { from: lower, to: upper },
          )
        })

        await test.step(`Arrange: the Brand filter reads «${brand.name} (${brand.total})»`, async () => {
          await priceFilter.openFilterPanel()

          await expect(brandFilter.label(brand.name)).toHaveText(
            new RegExp(`^${escapeRegExp(brand.name)} \\(${brand.total}\\)`),
          )
        })

        await test.step(`Act: tick «${brand.name}»`, async () => {
          await priceFilter.tickBrand(brand)

          await expect(page).toHavePriceHash({ from: lower, to: upper })
          await expect(page).toHaveURL(
            new RegExp(`[#&]${escapeRegExp(optionHashParam(brand))}(&|$)`),
          )
          await expect(selectedFilters.chip(brand.name)).toBeVisible()
          await expect(selectedFilters.priceChip({ from: lower, to: upper })).toBeVisible()
          await expect(productGrid.cards).toHaveCount(brand.total)
        })

        await test.step('Assert: every priced product card is within the range', async () => {
          await expect(productGrid).toHaveAllPricesWithin({ min: lower, max: upper })
        })
      },
    )
  })
}
