import {
  buildPriceHash,
  categoriesUnderTest,
  expect,
  priceChipPattern,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-005 — Price range link restores the filter on open (smoke).
 * Case: docs/test-cases.md#pf-005
 *
 * link = category URL + "#price_from=<lower>&price_to=<upper>" (P25 / P75, nearest-rank).
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-005 Price range link restores the filter on open',
      {
        tag: [TAG.PRICE_FILTER, TAG.SMOKE, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-005' }],
      },
      async ({ categoryPage, priceFilter, priceData, log }) => {
        const { lower, upper } = priceData.reference
        const hash = buildPriceHash({ from: lower, to: upper })
        const { priceFilter: block, selectedFilters } = categoryPage

        await test.step(`Act: open the link ${priceData.category.path}${hash}`, async () => {
          log('link', `${priceData.category.path}${hash}`)
          await priceFilter.openLink(priceData.category, hash, { from: lower, to: upper })

          await expect(selectedFilters.priceChips).toHaveCount(1)
          await expect(selectedFilters.priceChips).toHaveText(
            priceChipPattern({ from: lower, to: upper }),
          )
        })

        await test.step(`Assert: «Від» shows ${lower} and «До» shows ${upper}`, async () => {
          await priceFilter.openPriceFields()

          await expect(block.minInput).toHaveValue(String(lower))
          await expect(block.maxInput).toHaveValue(String(upper))
          await priceFilter.closePriceFields()
        })

        await test.step('Assert: every priced product card is within the range', async () => {
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({ min: lower, max: upper })
        })
      },
    )
  })
}
