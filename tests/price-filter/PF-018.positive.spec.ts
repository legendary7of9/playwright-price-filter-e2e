import {
  buildPriceHash,
  categoriesUnderTest,
  expect,
  priceChipPattern,
  SORT_OPTIONS,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-018 — Price filter kept after sorting by price.
 * Case: docs/test-cases.md#pf-018
 *
 * range = lower / upper reference price (nearest-rank), applied through the link.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-018 Price filter kept after sorting by price',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-018' }],
      },
      async ({ page, categoryPage, priceFilter, priceData }) => {
        const { lower, upper } = priceData.reference
        const { label, hash: sortParam } = SORT_OPTIONS.priceAsc

        await test.step(`Arrange: open the category page with ${lower}–${upper} applied`, async () => {
          await priceFilter.openLink(
            priceData.category,
            buildPriceHash({ from: lower, to: upper }),
            { from: lower, to: upper },
          )
        })

        await test.step(`Act: sort the list by «${label}»`, async () => {
          await priceFilter.sortBy('priceAsc')

          await expect(page).toHavePriceHash({ from: lower, to: upper })
          await expect(page).toHaveURL(new RegExp(`[#&]sort=${sortParam}(&|$)`))
          await expect(categoryPage.selectedFilters.priceChips).toHaveText(
            priceChipPattern({ from: lower, to: upper }),
          )
        })

        await test.step('Assert: prices are in non-decreasing order and all within the range', async () => {
          await expect(categoryPage.productGrid).toHavePricesInAscendingOrder()
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({
            min: lower,
            max: upper,
          })
        })
      },
    )
  })
}
