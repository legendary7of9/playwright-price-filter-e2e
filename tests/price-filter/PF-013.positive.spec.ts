import {
  buildFilterHash,
  categoriesUnderTest,
  expect,
  productCounterText,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-013 — [Web] «Зняти фільтри» clears price and other filters.
 * Case: docs/test-cases.md#pf-013
 *
 * range = lower / upper reference price (nearest-rank); brand = the first listed brand whose count
 * within the range is greater than 0. The unfiltered count is the `availableCount` of the
 * product-list response the page loads after the reset (synchronisation contract, §1.2).
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-013 [Web] «Зняти фільтри» clears price and other filters',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-013' }],
      },
      async ({ page, baseURL, categoryPage, priceFilter, priceData, catalogApi, log }) => {
        const { lower, upper } = priceData.reference
        const { priceFilter: block, selectedFilters, brandFilter, productGrid } = categoryPage
        const brand = await catalogApi.findBrand(
          priceData.category.id,
          { priceFrom: lower, priceTo: upper },
          { minCount: 1, maxCount: Number.POSITIVE_INFINITY },
        )
        log('brand', brand)

        await test.step(`Arrange: open the category with ${lower}–${upper} and «${brand.name}» applied`, async () => {
          await priceFilter.openLink(
            priceData.category,
            buildFilterHash({ from: lower, to: upper, options: [brand] }),
            { from: lower, to: upper },
            { filters: { [brand.groupId]: [String(brand.id)] } },
          )

          await expect(selectedFilters.chips).toHaveCount(2)
          await expect(selectedFilters.chip(brand.name)).toBeVisible()
          await expect(brandFilter.checkbox(brand.name)).toBeChecked()
          await expect(selectedFilters.priceChip({ from: lower, to: upper })).toBeVisible()
          await expect(selectedFilters.clearAllButton).toBeVisible()
        })

        const unfiltered = await test.step('Act: click «Зняти фільтри»', async () => {
          const response = await priceFilter.removeAllFilters()
          log('unfiltered availableCount', response.availableCount)

          await expect(selectedFilters.chips).toHaveCount(0)
          await expect(selectedFilters.clearAllButton).toBeHidden()
          await expect(page).toHaveURL(new URL(priceData.category.path, baseURL).href)
          return response.availableCount
        })

        await test.step('Assert: the price fields are empty, no brand is ticked, the counter is unfiltered', async () => {
          await expect(block.minInput).toHaveValue('')
          await expect(block.maxInput).toHaveValue('')
          await expect(brandFilter.checkedBoxes).toHaveCount(0)
          await expect(productGrid.counter).toHaveText(productCounterText(unfiltered))
        })
      },
    )
  })
}
