import {
  buildFilterHash,
  categoriesUnderTest,
  escapeRegExp,
  expect,
  optionHashParam,
  PAGE_SIZE,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-012 — Removing the price chip keeps other filters.
 * Case: docs/test-cases.md#pf-012
 *
 * range = lower / upper reference price (nearest-rank); brand = the first listed brand whose count
 * within the range is between 2 and the page size (read from the catalogue at run time).
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-012 Removing the price chip keeps other filters',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-012' }],
      },
      async ({ page, categoryPage, priceFilter, priceData, catalogApi, log }) => {
        const { lower, upper } = priceData.reference
        const { priceFilter: block, selectedFilters } = categoryPage
        const brand = await catalogApi.findBrand(
          priceData.category.id,
          { priceFrom: lower, priceTo: upper },
          { minCount: 2, maxCount: PAGE_SIZE },
        )
        log('brand', brand)
        const brandParam = new RegExp(`[#&]${escapeRegExp(optionHashParam(brand))}(&|$)`)

        await test.step(`Arrange: open the category with ${lower}–${upper} and «${brand.name}» applied`, async () => {
          await priceFilter.openLink(
            priceData.category,
            buildFilterHash({ from: lower, to: upper, options: [brand] }),
            { from: lower, to: upper },
            { filters: { [brand.groupId]: [String(brand.id)] } },
          )

          await expect(selectedFilters.chips).toHaveCount(2)
          await expect(selectedFilters.chip(brand.name)).toBeVisible()
          await expect(selectedFilters.priceChip({ from: lower, to: upper })).toBeVisible()
        })

        await test.step('Act: remove the price chip', async () => {
          await priceFilter.removePriceChip()

          await expect(selectedFilters.priceChips).toHaveCount(0)
          await expect(selectedFilters.chip(brand.name)).toBeVisible()
          await expect(page).toHavePriceHash({ from: null, to: null })
          await expect(page).toHaveURL(brandParam)
        })

        await test.step('Assert: «Від» and «До» are empty', async () => {
          await priceFilter.openPriceFields()

          await expect(block.minInput).toHaveValue('')
          await expect(block.maxInput).toHaveValue('')
        })
      },
    )
  })
}
