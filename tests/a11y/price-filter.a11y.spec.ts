import {
  A11Y_SCOPE,
  describeViolations,
  expect,
  PB_13,
  PB_14,
  splitViolations,
  TAG,
  test,
} from '../../fixtures'

/**
 * Accessibility scan of the price filter (WCAG 2.0/2.1, levels A and AA), scoped to the
 * «Вартість» block on desktop and to the open Filter panel on mobile. Not a full audit
 * (docs/test-cases.md, out of scope). Runs only with `npm run test:a11y`.
 *
 * Known possible bugs cannot hide a new finding:
 * 1. per platform, the scan has no violations other than the nodes of the known possible bugs
 *    (must pass); the full axe result is attached as JSON either way;
 * 2. each known possible bug has its own test that asserts the assumed correct behaviour and runs
 *    as `test.fail` while the bug is present, like every other possible-bug case.
 */
const SCOPES = [
  {
    platform: TAG.DESKTOP,
    name: '«Вартість» block',
    selectors: A11Y_SCOPE.priceBlock,
    known: [PB_13],
  },
  {
    platform: TAG.MOBILE,
    name: 'Filter panel',
    selectors: A11Y_SCOPE.filterPanel,
    known: [PB_13, PB_14],
  },
] as const

for (const scope of SCOPES) {
  const knownIds = scope.known.map((issue) => issue.pb).join(', ')

  test.describe(`Category page > Price filter > Accessibility [${scope.name}]`, () => {
    test.beforeEach(async ({ categoryPage, priceFilter, priceData }) => {
      await categoryPage.open(priceData.category)
      await priceFilter.openPriceFields()
    })

    test(
      `A11Y ${scope.name} has no WCAG 2.1 A/AA violations other than ${knownIds}`,
      { tag: [TAG.A11Y, TAG.PRICE_FILTER, scope.platform] },
      async ({ makeAxeBuilder, log }, testInfo) => {
        const violations = await test.step(`Act: scan the ${scope.name}`, async () => {
          const builder = makeAxeBuilder()
          for (const selector of scope.selectors) builder.include(selector)
          const results = await builder.analyze()
          await testInfo.attach('axe-results.json', {
            body: JSON.stringify(
              { violations: results.violations, incomplete: results.incomplete },
              null,
              2,
            ),
            contentType: 'application/json',
          })
          return results.violations
        })

        const { known, unexpected } = splitViolations(violations, scope.known)
        log(`known ${knownIds} nodes`, describeViolations(known))

        await test.step(`Assert: no violation other than the known ${knownIds} nodes`, () => {
          expect(describeViolations(unexpected)).toEqual([])
        })
      },
    )

    test(
      `A11Y ${scope.name}: price fields have an accessible name (${PB_13.pb})`,
      { tag: [TAG.A11Y, TAG.PRICE_FILTER, TAG.POSSIBLE_BUG, scope.platform] },
      async ({ makeAxeBuilder }) => {
        // docs/possible-bugs.md#pb-13
        test.fail(
          true,
          `Possible bug ${PB_13.pb}: ${PB_13.title} — see docs/possible-bugs.md#pb-13`,
        )

        const violations = await test.step(`Act: scan the ${scope.name}`, async () => {
          const builder = makeAxeBuilder()
          for (const selector of scope.selectors) builder.include(selector)
          return (await builder.analyze()).violations
        })

        await test.step('Assert: axe reports no unnamed price field', () => {
          expect(describeViolations(splitViolations(violations, [PB_13]).known)).toEqual([])
        })
      },
    )
  })
}

test.describe('Category page > Price filter > Accessibility [Filter panel header]', () => {
  test(
    `A11Y Filter panel: every header button has an accessible name (${PB_14.pb})`,
    { tag: [TAG.A11Y, TAG.PRICE_FILTER, TAG.POSSIBLE_BUG, TAG.MOBILE] },
    async ({ categoryPage, priceFilter, priceData }) => {
      // docs/possible-bugs.md#pb-14
      test.fail(true, `Possible bug ${PB_14.pb}: ${PB_14.title} — see docs/possible-bugs.md#pb-14`)
      const { headerButtons } = categoryPage.mobileFilters

      await test.step('Arrange: open the category page and tap «Фільтр»', async () => {
        await categoryPage.open(priceData.category)
        await priceFilter.openFilterPanel()

        await expect(headerButtons).not.toHaveCount(0)
      })

      await test.step('Assert: every button in the panel header has an accessible name', async () => {
        for (const button of await headerButtons.all()) {
          await expect(button).toHaveAccessibleName(/\S/)
        }
      })
    },
  )
})
