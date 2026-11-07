import { categoriesUnderTest, expect, TAG, test } from '../../fixtures'

/**
 * PF-021 — [Mob] Price range applied from the Filter panel (smoke).
 * Case: docs/test-cases.md#pf-021
 *
 * Owns the panel mechanics; the in-range check runs in the shared PF-003. lower / upper = lower /
 * upper reference price (nearest-rank); the number of presets is read from the catalogue.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-021 [Mob] Price range applied from the Filter panel',
      {
        tag: [TAG.PRICE_FILTER, TAG.SMOKE, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-021' }],
      },
      async ({ page, categoryPage, priceFilter, priceData, catalogApi, log }) => {
        const { lower, upper } = priceData.reference
        const { mobileFilters: panel, priceFilter: block, selectedFilters } = categoryPage
        const presetCount = (await catalogApi.getFilters(priceData.category.id)).price.options
          .length
        log('preset count', presetCount)

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        await test.step('Arrange: tap «Фільтр» above the product list', async () => {
          await priceFilter.openFilterPanel()

          await expect(panel.root).toBeVisible()
          await expect(panel.title).toHaveText('Фільтр')
          await expect(panel.closeButton).toBeVisible()
          await expect(panel.clearButton).toBeVisible()
          await expect(panel.applyButton).toBeVisible()
        })

        await test.step('Arrange: scroll the panel down to the «Вартість» block', async () => {
          await priceFilter.openPriceFields()

          await expect(block.presets).toHaveCount(presetCount)
          await expect(block.presets.first()).toBeInViewport()
          await expect(block.presets.last()).toBeInViewport()
          await expect(block.minInput).toBeInViewport()
          await expect(block.maxInput).toBeInViewport()
        })

        await test.step(`Act: enter ${lower} in «Від», ${upper} in «До» and tap «Застосувати»`, async () => {
          await priceFilter.applyRange(lower, upper)

          await expect(panel.root).toBeHidden()
          await expect(categoryPage.body).not.toHaveCSS('overflow', 'hidden')
          await expect(page).toHavePriceHash({ from: lower, to: upper })
          await expect(selectedFilters.priceChip({ from: lower, to: upper })).toBeVisible()
        })
      },
    )
  })
}
