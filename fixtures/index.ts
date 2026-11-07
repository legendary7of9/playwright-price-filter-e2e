/**
 * The only entry point for specs: `import { test, expect, TAG } from '../../fixtures'`.
 */
import { CATEGORIES, CATEGORY_KEYS, type Category } from '../config/categories'
import { ENV } from '../config/env'
import { MobileFiltersPanel } from '../src/components/MobileFiltersPanel'
import { PriceFilter } from '../src/components/PriceFilter'

export { test, expect } from './base'
export type { PriceData } from './api'

export { TAG, ALL_PLATFORMS } from '../config/tags'
export { CATEGORIES, CATEGORY_KEYS, PAGE_SIZE, type Category } from '../config/categories'
export { ENV } from '../config/env'
export { buildFilterHash, buildPriceHash, optionHashParam } from '../src/utils/priceHash'
export { presetContaining } from '../src/data/selection'
export {
  escapeRegExp,
  parsePresetLabel,
  priceChipPattern,
  priceChipText,
} from '../src/utils/priceParser'
export { productCounterText } from '../src/utils/ukrainianPlural'
export { SORT_OPTIONS, type SortOption } from '../src/components/Sorting'
export type { BrandChoice } from '../src/api/CatalogApi'
export { countProducts } from '../src/api/schemas'
export { PB_13, PB_14 } from '../config/a11y'
export { describeViolations, splitViolations, type AxeViolation } from '../src/utils/a11y'

/** Scopes of the accessibility scans: the «Вартість» block (desktop) and the open Filter panel. */
export const A11Y_SCOPE = {
  priceBlock: PriceFilter.SCOPE_SELECTORS,
  filterPanel: [MobileFiltersPanel.ROOT_SELECTOR],
} as const

/** Categories a data-driven spec iterates: all configured ones, or only CATEGORY when it is set. */
export const categoriesUnderTest: readonly Category[] = (
  ENV.CATEGORY ? [ENV.CATEGORY] : CATEGORY_KEYS
).map((key) => CATEGORIES[key])
