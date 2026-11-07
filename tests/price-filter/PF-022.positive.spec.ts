import { buildPriceHash, categoriesUnderTest, expect, TAG, test } from '../../fixtures'

/**
 * PF-022 — [Mob] «Очистити» resets the range shown in the Filter panel.
 * Case: docs/test-cases.md#pf-022
 *
 * range = lower / upper reference price (nearest-rank), applied through the link.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-022 [Mob] «Очистити» resets the range shown in the Filter panel',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-022' }],
      },
      async ({ page, baseURL, categoryPage, priceFilter, priceData }) => {
        const { lower, upper } = priceData.reference
        const { mobileFilters: panel, priceFilter: block, selectedFilters } = categoryPage

        await test.step(`Arrange: open the category page with ${lower}–${upper} applied`, async () => {
          await priceFilter.openLink(
            priceData.category,
            buildPriceHash({ from: lower, to: upper }),
            { from: lower, to: upper },
          )
        })

        await test.step('Arrange: tap «Фільтр» and scroll to the «Вартість» block', async () => {
          await priceFilter.openPriceFields()

          await expect(panel.root).toBeVisible()
          await expect(block.minInput).toHaveValue(String(lower))
          await expect(block.maxInput).toHaveValue(String(upper))
        })

        await test.step('Act: tap «Очистити»', async () => {
          await priceFilter.clearAllInPanel()

          await expect(panel.root).toBeHidden()
          await expect(selectedFilters.priceChips).toHaveCount(0)
          await expect(page).toHaveURL(new URL(priceData.category.path, baseURL).href)
        })

        await test.step('Assert: tap «Фільтр» and scroll to «Вартість» again; the fields are empty', async () => {
          await priceFilter.openPriceFields()

          await expect(block.minInput).toHaveValue('')
          await expect(block.maxInput).toHaveValue('')
        })
      },
    )
  })
}
