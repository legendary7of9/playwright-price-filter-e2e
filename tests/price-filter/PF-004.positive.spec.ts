import {
  categoriesUnderTest,
  expect,
  presetContaining,
  priceChipPattern,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-004 — Price preset applies its range.
 * Case: docs/test-cases.md#pf-004
 *
 * preset = the first closed-range preset whose range contains the middle reference price (P50,
 * nearest-rank); its bounds are parsed from the label at run time (non-breaking space before ₴).
 * The chosen preset is not highlighted afterwards (PB-08); that is not asserted.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-004 Price preset applies its range',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-004' }],
      },
      async ({ page, categoryPage, priceFilter, priceData, log }) => {
        const { middle } = priceData.reference
        const { priceFilter: block, selectedFilters } = categoryPage

        const preset =
          await test.step('Arrange: open the category page and find the preset containing the middle price', async () => {
            await categoryPage.open(priceData.category)
            const chosen = presetContaining(await block.presets.allTextContents(), middle)
            log('preset', chosen)
            return chosen
          })

        const { from, to } = preset

        await test.step(`Act: choose the preset «${preset.label}»`, async () => {
          await priceFilter.choosePreset(preset.label)

          await expect(page).toHavePriceHash({ from, to })
          await expect(selectedFilters.priceChips).toHaveCount(1)
          await expect(selectedFilters.priceChips).toHaveText(priceChipPattern({ from, to }))
        })

        await test.step(`Assert: «Від» shows ${from} and «До» shows ${to}`, async () => {
          await priceFilter.openPriceFields()

          await expect(block.minInput).toHaveValue(String(from))
          await expect(block.maxInput).toHaveValue(String(to))
          await priceFilter.closePriceFields()
        })

        await test.step(`Assert: every priced product card is within ${from}–${to}, both ends included`, async () => {
          await expect(categoryPage.productGrid).toHaveAllPricesWithin({ min: from, max: to })
        })
      },
    )
  })
}
