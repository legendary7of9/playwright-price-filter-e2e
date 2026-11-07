import { categoriesUnderTest, expect, priceChipPattern, TAG, test } from '../../fixtures'

/**
 * PF-002 — Maximum price only narrows the product list.
 * Case: docs/test-cases.md#pf-002
 *
 * value = upper reference price (P75, nearest-rank): a first-page card price, so at least that
 * card stays in the result.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-002 Maximum price only narrows the product list',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-002' }],
      },
      async ({ page, categoryPage, priceFilter, priceData }) => {
        const { upper } = priceData.reference

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Act: apply ${upper} as the maximum price`, async () => {
          await priceFilter.applyMaximum(upper)

          await expect(page).toHavePriceHash({ from: null, to: upper })
          await expect(categoryPage.selectedFilters.priceChips).toHaveCount(1)
          await expect(categoryPage.selectedFilters.priceChips).toHaveText(
            priceChipPattern({ to: upper }),
          )
        })

        await test.step(`Assert: at least one priced card is shown and every one costs at most ${upper}`, async () => {
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({
            max: upper,
            minPricedCards: 1,
          })
        })
      },
    )
  })
}
