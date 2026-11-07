import { buildPriceHash, categoriesUnderTest, expect, TAG, test } from '../../fixtures'

/**
 * PF-011 — Malformed price value in the page link.
 * Case: docs/test-cases.md#pf-011
 *
 * link = category URL + "#price_from=abc". Asserts the assumed behaviour (no specification): the
 * existing category is still shown and no price chip appears. Observed 2026-11-07: the client
 * sends priceFrom=NaN, gets 422 and replaces the page with «Сторінка не знайдена!» (PB-02).
 */
const MALFORMED_VALUE = 'abc'

for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-011 Malformed price value in the page link',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.POSSIBLE_BUG, TAG.DESKTOP, TAG.MOBILE],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-011' }],
      },
      async ({ categoryPage, priceFilter, priceData, log }) => {
        // docs/possible-bugs.md#pb-02
        test.fail(
          true,
          'Possible bug PB-02: non-numeric price in the link shows «Сторінка не знайдена!» — see docs/possible-bugs.md#pb-02',
        )
        const hash = buildPriceHash({ from: MALFORMED_VALUE })

        await test.step(`Act: open the link ${priceData.category.path}${hash}`, async () => {
          const status = await priceFilter.openLinkAsIs(priceData.category, hash)
          log('product list status', status)

          await expect(categoryPage.notFoundHeading).toBeHidden()
          await expect(categoryPage.heading).toHaveText(priceData.category.title)
          await expect(categoryPage.productGrid.root).toBeVisible()
        })

        await test.step('Assert: no price chip is shown', async () => {
          await expect(categoryPage.selectedFilters.priceLikeChips).toHaveCount(0)
        })
      },
    )
  })
}
