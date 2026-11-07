import {
  buildPriceHash,
  categoriesUnderTest,
  expect,
  PAGE_SIZE,
  priceChipPattern,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-016 — Price filter kept on the next results page.
 * Case: docs/test-cases.md#pf-016
 *
 * range = lower / upper reference price (nearest-rank); skipped when it returns one page or fewer.
 * Page size = 36 (site setting, config/categories.ts).
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-016 Price filter kept on the next results page',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-016' }],
      },
      async ({ page, categoryPage, priceFilter, priceData, log }) => {
        const { lower, upper } = priceData.reference
        const { pagination, selectedFilters } = categoryPage
        const chip = priceChipPattern({ from: lower, to: upper })

        await test.step(`Arrange: open the category page with ${lower}–${upper} applied`, async () => {
          const response = await priceFilter.openLink(
            priceData.category,
            buildPriceHash({ from: lower, to: upper }),
            { from: lower, to: upper },
          )
          log('filtered total', response.total)
          test.skip(
            response.total <= PAGE_SIZE,
            `The range returns ${response.total} products: one page or fewer`,
          )
        })

        await test.step('Act: go to page 2 using the page numbers', async () => {
          await priceFilter.goToPage(2)

          await expect(page).toHavePriceHash({ from: lower, to: upper })
          await expect(page).toHaveURL(new RegExp(`[#&]offset=${PAGE_SIZE}(&|$)`))
          await expect(pagination.activePage).toHaveText('2')
          await expect(selectedFilters.priceChips).toHaveText(chip)
        })

        await test.step('Assert: every priced product card is within the range', async () => {
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({ min: lower, max: upper })
        })
      },
    )
  })
}
