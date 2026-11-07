import {
  categoriesUnderTest,
  expect,
  PAGE_SIZE,
  productCounterText,
  TAG,
  test,
} from '../../fixtures'

/**
 * PF-020 — [Web] Product counter matches the filtered result.
 * Case: docs/test-cases.md#pf-020
 *
 * lower / upper = lower / upper reference price (nearest-rank). N = `total` of the product-list
 * response for the applied range (equal to `availableCount` once a price filter is applied).
 * The counter is hidden on mobile, so this case is desktop only.
 */
for (const category of categoriesUnderTest) {
  test.describe(`Category page > Price filter [${category.key}]`, () => {
    test.use({ category })

    test(
      'PF-020 [Web] Product counter matches the filtered result',
      {
        tag: [TAG.PRICE_FILTER, TAG.REGRESSION, TAG.DESKTOP],
        annotation: [{ type: 'test case', description: 'docs/test-cases.md#pf-020' }],
      },
      async ({ categoryPage, priceFilter, priceData, log }) => {
        const { lower, upper } = priceData.reference
        const { productGrid, pagination } = categoryPage

        await test.step('Arrange: open the category page with no filters applied', async () => {
          await categoryPage.open(priceData.category)
        })

        const total =
          await test.step(`Act: apply ${lower} and ${upper} as a price range`, async () => {
            const response = await priceFilter.applyRange(lower, upper)
            expect(response, 'the range loads a new product list').not.toBeNull()
            const n = response?.total ?? Number.NaN
            log('N (total / availableCount)', {
              total: n,
              availableCount: response?.availableCount,
            })

            await expect(productGrid.counter).toHaveText(productCounterText(n))
            return n
          })

        await test.step('Assert: the last page number is N / page size, rounded up', async () => {
          await expect(pagination.pageButtons.last()).toHaveText(
            String(Math.ceil(total / PAGE_SIZE)),
          )
        })

        await test.step('Assert: the grid shows min(N, page size) regular cards', async () => {
          await expect(productGrid.cards).toHaveCount(Math.min(total, PAGE_SIZE))
        })
      },
    )
  })
}
