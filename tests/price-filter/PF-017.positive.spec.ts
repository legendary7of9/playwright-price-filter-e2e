import {
  buildPriceHash,
  categoriesUnderTest,
  countProducts,
  expect,
  PAGE_SIZE,
  priceChipPattern,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-017 — Price filter kept on cards loaded with «Показати ще».
 * Case: docs/test-cases.md#pf-017
 *
 * range = lower / upper reference price (nearest-rank); skipped when it returns one page or fewer.
 * The expected card counts are the products in the page's own product-list responses.
 * «Показати ще» does not update the URL (PB-10); not asserted.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-017 Price filter kept on cards loaded with «Показати ще»',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-017' }],
      },
      async ({ page, categoryPage, priceFilter, priceData, log }) => {
        const { lower, upper } = priceData.reference
        const { productGrid, selectedFilters } = categoryPage

        const firstPage =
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
            const count = countProducts(response)
            await expect(productGrid.cards).toHaveCount(count)
            return count
          })

        await test.step('Act: click «Показати ще» under the product grid', async () => {
          const appended = countProducts(await priceFilter.showMore())
          log('cards on the first page / appended', { firstPage, appended })

          await expect(productGrid.cards).toHaveCount(firstPage + appended)
          expect(appended).toBeLessThanOrEqual(PAGE_SIZE)
          await expect(selectedFilters.priceChips).toHaveText(
            priceChipPattern({ from: lower, to: upper }),
          )
          await expect(page).toHavePriceHash({ from: lower, to: upper })
        })

        await test.step('Assert: every priced card, first page and appended one, is within the range', async () => {
          await expect(productGrid).toHaveAllPricesWithin({ min: lower, max: upper })
        })
      },
    )
  })
}
