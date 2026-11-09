import type { LabelledPrice } from '../data/outliers'

/**
 * Supplies every price a product carries (variants, unavailable variants, gift / sample items),
 * so the in-range matcher can tell an *explained* PB-01 outlier from an unexplained one.
 */
export type OutlierExplainer = (productId: number) => Promise<readonly LabelledPrice[]>

let current: OutlierExplainer | undefined

/**
 * Installed per test by an auto fixture (fixtures/outliers.ts) and removed after it. Tests in a
 * worker run one at a time, so one slot is enough. Without an explainer every outlier fails.
 */
export function setOutlierExplainer(explainer: OutlierExplainer | undefined): void {
  current = explainer
}

export function getOutlierExplainer(): OutlierExplainer | undefined {
  return current
}
