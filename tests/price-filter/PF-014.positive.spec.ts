import {
  buildPriceHash,
  categoriesUnderTest,
  expect,
  priceChipPattern,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-014 — Emptying one price field removes only that bound.
 * Case: docs/test-cases.md#pf-014
 *
 * range = lower / upper reference price (nearest-rank), applied through the link.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-014 Emptying one price field removes only that bound',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-014' }],
      },
      async ({ page, categoryPage, priceFilter, priceData }) => {
        const { lower, upper } = priceData.reference

        await test.step(`Arrange: open the category page with ${lower}–${upper} applied`, async () => {
          await priceFilter.openLink(
            priceData.category,
            buildPriceHash({ from: lower, to: upper }),
            { from: lower, to: upper },
          )
        })

        await test.step('Act: clear the «До» field and apply', async () => {
          await priceFilter.clearMaximum()

          await expect(page).toHavePriceHash({ from: lower, to: null })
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
