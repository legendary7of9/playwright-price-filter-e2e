import { categoriesUnderTest, expect, priceChipPattern, TAG, test } from '../../fixtures'

/**
 * PF-008 — Inverted price range.
 * Case: docs/test-cases.md#pf-008
 *
 * minimum = upper reference price (P75), maximum = lower reference price (P25), nearest-rank.
 * Asserts the assumed behaviour (no specification): every listed card satisfies both bounds in
 * the chip, so no priced card is shown. Observed 2026-11-07: cards priced exactly at the «Від»
 * value are listed (PB-03; PB-04 may share the root cause).
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-008 Inverted price range',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.POSSIBLE_BUG, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-008' }],
      },
      async ({ page, categoryPage, priceFilter, priceData }) => {
        const { lower, upper } = priceData.reference
        test.skip(lower === upper, `Lower and upper reference prices are equal (${lower})`)
        // docs/possible-bugs.md#pb-03
        test.fail(
          true,
          'Possible bug PB-03: inverted range lists products that contradict the chip — see docs/possible-bugs.md#pb-03',
        )

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Act: apply ${upper} as the minimum and ${lower} as the maximum`, async () => {
          await priceFilter.applyRange(upper, lower)

          await expect(page).toHavePriceHash({ from: upper, to: lower })
          await expect(categoryPage.selectedFilters.priceChips).toHaveText(
            priceChipPattern({ from: upper, to: lower }),
          )
        })

        await test.step('Assert: every priced card satisfies both bounds, so no priced card is shown', async () => {
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({
            min: upper,
            max: lower,
            minPricedCards: 0,
          })
        })
      },
    )
  })
}
