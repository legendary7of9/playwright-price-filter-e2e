import { categoriesUnderTest, expect, priceChipPattern, TAG, test } from '../../fixtures'

/**
 * PF-001 — Minimum price only narrows the product list.
 * Case: docs/test-cases.md#pf-001
 *
 * value = lower reference price (P25, nearest-rank) of the category's own prices.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-001 Minimum price only narrows the product list',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-001' }],
      },
      async ({ page, categoryPage, priceFilter, priceData }) => {
        const { lower } = priceData.reference

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Act: apply ${lower} as the minimum price`, async () => {
          await priceFilter.applyMinimum(lower)

          await expect(page).toHavePriceHash({ from: lower, to: null })
          await expect(categoryPage.selectedFilters.priceChips).toHaveCount(1)
          await expect(categoryPage.selectedFilters.priceChips).toHaveText(
            priceChipPattern({ from: lower }),
          )
        })

        await test.step(`Assert: every priced product card costs at least ${lower}`, async () => {
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({ min: lower })
        })
      },
    )
  })
}
