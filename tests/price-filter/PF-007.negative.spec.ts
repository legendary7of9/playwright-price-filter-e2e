import { categoriesUnderTest, expect, priceChipPattern, TAG, test } from '../../fixtures'

/**
 * PF-007 — Minimum above the category highest price (BVA off-point, empty result).
 * Case: docs/test-cases.md#pf-007
 *
 * value = category highest price + 1, read from the catalogue without a price filter.
 * Not asserted: the empty result has no "nothing found" message (PB-09).
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-007 Minimum above the category highest price',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-007' }],
      },
      async ({ categoryPage, priceFilter, priceData, log }) => {
        const value = priceData.bounds.max + 1
        log('minimum (highest price + 1)', value)
        const { productGrid, pagination, selectedFilters } = categoryPage

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Act: apply ${value} as the minimum price`, async () => {
          await priceFilter.applyMinimum(value)

          await expect(productGrid.cards).toHaveCount(0)
          await expect(pagination.pages).toBeHidden()
          await expect(pagination.showMoreButton).toBeHidden()
          await expect(selectedFilters.priceChips).toHaveText(priceChipPattern({ from: value }))
        })
      },
    )
  })
}
