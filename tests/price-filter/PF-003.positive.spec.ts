import { categoriesUnderTest, expect, priceChipPattern, TAG, test } from '../../fixtures'

/**
 * PF-003 — Minimum and maximum price applied together (smoke, main flow).
 * Case: docs/test-cases.md#pf-003
 *
 * Data-driven over the configured categories to show the suite does not depend on one category.
 * Range = lower / upper reference price (P25 / P75, nearest-rank) of the category's own prices.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-003 Minimum and maximum price applied together',
      {
        tag: [TAG.PRICE_FILTER, TAG.SMOKE, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-003' }],
      },
      async ({ page, categoryPage, priceFilter, priceData }) => {
        const { lower, upper } = priceData.reference

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Act: apply ${lower} and ${upper} as a price range`, async () => {
          await priceFilter.applyRange(lower, upper)

          await expect(page).toHavePriceHash({ from: lower, to: upper })
          await expect(categoryPage.selectedFilters.priceChips).toHaveCount(1)
          await expect(categoryPage.selectedFilters.priceChips).toHaveText(
            priceChipPattern({ from: lower, to: upper }),
          )
        })

        await test.step('Assert: every priced product card is within the range', async () => {
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({ min: lower, max: upper })
        })
      },
    )
  })
}
