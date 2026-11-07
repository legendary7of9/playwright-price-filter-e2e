import { categoriesUnderTest, expect, priceChipPattern, TAG, test } from '../../fixtures'

/**
 * PF-015 — Back and Forward restore previous price states.
 * Case: docs/test-cases.md#pf-015
 *
 * lower / upper = lower / upper reference price (nearest-rank). Every applied price state is a
 * history entry; opening the mobile Filter panel adds none.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-015 Back and Forward restore previous price states',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-015' }],
      },
      async ({ page, categoryPage, priceFilter, priceData }) => {
        const { lower, upper } = priceData.reference
        const { priceChips } = categoryPage.selectedFilters

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Arrange: apply ${lower} as the minimum price`, async () => {
          await priceFilter.applyMinimum(lower)

          await expect(priceChips).toHaveText(priceChipPattern({ from: lower }))
        })

        await test.step(`Arrange: apply ${upper} as the maximum price`, async () => {
          await priceFilter.applyMaximum(upper)

          await expect(priceChips).toHaveText(priceChipPattern({ from: lower, to: upper }))
        })

        await test.step('Act: press the browser Back button', async () => {
          await priceFilter.goBack({ from: lower, to: null })

          await expect(page).toHavePriceHash({ from: lower, to: null })
          await expect(priceChips).toHaveText(priceChipPattern({ from: lower }))
        })

        await test.step('Assert: press the browser Forward button', async () => {
          await priceFilter.goForward({ from: lower, to: upper })

          await expect(page).toHavePriceHash({ from: lower, to: upper })
          await expect(priceChips).toHaveText(priceChipPattern({ from: lower, to: upper }))
        })
      },
    )
  })
}
