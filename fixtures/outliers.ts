import { collectPrices } from '../src/data/outliers'
import { setOutlierExplainer } from '../src/expect/outlierExplainer'
import { test as base } from './api'

/**
 * Auto fixture: lets `toHaveAllPricesWithin` explain PB-01 outliers through the read-only
 * catalogue client, without every spec passing it in. A card outside the range is *explained*
 * when its product carries another price inside the range (docs/possible-bugs.md#pb-01).
 */
export const test = base.extend<{ outlierExplainer: undefined }>({
  outlierExplainer: [
    async ({ catalogApi }, use) => {
      setOutlierExplainer(async (productId) =>
        collectPrices(await catalogApi.getProduct(productId)),
      )
      await use(undefined)
      setOutlierExplainer(undefined)
    },
    { auto: true },
  ],
})
