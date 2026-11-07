import { categoriesUnderTest, expect, priceChipPattern, TAG, test } from '../../fixtures'

/**
 * PF-006 — Range edges are inclusive (BVA on-point, min = max).
 * Case: docs/test-cases.md#pf-006
 *
 * price = middle reference price (P50, nearest-rank): a real card price, so a zero-width range on
 * it returns at least one product only if both edges are inclusive.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-006 Range edges are inclusive',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-006' }],
      },
      async ({ categoryPage, priceFilter, priceData }) => {
        const { middle } = priceData.reference

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Act: apply ${middle} as both the minimum and the maximum price`, async () => {
          await priceFilter.applyRange(middle, middle)

          await expect(categoryPage.selectedFilters.priceChips).toHaveText(
            priceChipPattern({ from: middle, to: middle }),
          )
        })

        await test.step(`Assert: at least one priced card is shown and every one costs exactly ${middle}`, async () => {
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({
            min: middle,
            max: middle,
            minPricedCards: 1,
          })
        })
      },
    )
  })
}
