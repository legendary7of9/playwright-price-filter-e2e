import { categoriesUnderTest, expect, priceChipPattern, TAG, test } from '../../fixtures'

/**
 * PF-010 — Decimal price typed into a price field.
 * Case: docs/test-cases.md#pf-010
 *
 * The catalogue accepts whole hryvnias only ("Price from must be an integer."), so a typed decimal
 * must not silently become a ten times larger number. Asserts the assumed behaviour: «Від» shows
 * the whole part or nothing, and the chip is absent or reads "від <whole part>".
 * Observed 2026-11-07: «Від» shows "55" and the chip reads "від 55" (PB-05).
 */
const TYPED = ['5', '.', '5'] as const
const WHOLE_PART = 5

for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-010 Decimal price typed into a price field',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.POSSIBLE_BUG, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-010' }],
      },
      async ({ categoryPage, priceFilter, priceData }) => {
        // docs/possible-bugs.md#pb-05
        test.fail(
          true,
          'Possible bug PB-05: typed decimal "5.5" becomes 55 — see docs/possible-bugs.md#pb-05',
        )
        const { priceFilter: block, selectedFilters } = categoryPage

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Act: type ${TYPED.map((c) => `"${c}"`).join(', ')} into «Від», then apply`, async () => {
          await priceFilter.typeIntoMinimum(TYPED)
          await priceFilter.moveFocusOut()

          // The mobile panel unmounts the fields when it closes: look at them in the open panel.
          await priceFilter.openPriceFields()

          await expect(block.minInput).toHaveValue(new RegExp(`^(${WHOLE_PART})?$`))
          await expect(
            selectedFilters.priceLikeChips.filter({
              hasNotText: priceChipPattern({ from: WHOLE_PART }),
            }),
          ).toHaveCount(0)
        })
      },
    )
  })
}
