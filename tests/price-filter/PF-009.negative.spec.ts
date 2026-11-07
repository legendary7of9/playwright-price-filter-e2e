import { categoriesUnderTest, expect, TAG, test } from '../../fixtures'

/**
 * PF-009 — Letter typed into a price field is not applied.
 * Case: docs/test-cases.md#pf-009
 *
 * Asserts only the safe behaviour: no letter reaches the field, the URL or a chip, and the page
 * is not replaced by «Сторінка не знайдена!» (PB-02). That the letter also wipes the typed digits
 * (PB-06) is deliberately not asserted.
 */
const TYPED = ['1', '2', 'a'] as const

for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-009 Letter typed into a price field is not applied',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-009' }],
      },
      async ({ page, categoryPage, priceFilter, priceData }) => {
        const { priceFilter: block, selectedFilters, productGrid } = categoryPage

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step(`Act: type ${TYPED.map((c) => `"${c}"`).join(', ')} into «Від», then apply`, async () => {
          await priceFilter.typeIntoMinimum(TYPED)
          await priceFilter.moveFocusOut()

          // The mobile panel unmounts the fields when it closes: look at them in the open panel.
          await priceFilter.openPriceFields()

          await expect(block.minInput).not.toHaveValue(/\p{L}/u)
          await priceFilter.closePriceFields()
          await expect(page).not.toHaveURL(/[#&]price_from=\d*[^\d&]/)
          await expect(selectedFilters.malformedPriceChips).toHaveCount(0)
          await expect(categoryPage.heading).toHaveText(priceData.category.title)
          await expect(productGrid.root).toBeVisible()
          await expect(categoryPage.notFoundHeading).toBeHidden()
        })
      },
    )
  })
}
