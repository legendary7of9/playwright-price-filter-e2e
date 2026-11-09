/**
 * The composed `test` object: every fixture layer merged into one.
 *
 * - network   — aborts third-party analytics/ads/chat (auto)
 * - siteState — seeds cookie consent and the rewards-tooltip flag (auto)
 * - options   — `category` option and the `log` annotations helper
 * - api       — `catalogApi` and `priceData` (bounds + reference prices derived per test)
 * - outliers  — lets the in-range matcher explain PB-01 outliers via `catalogApi` (auto)
 * - pages     — `categoryPage` (locators only)
 * - flows     — `priceFilter` (glossary verbs, platform-aware)
 * - a11y      — `makeAxeBuilder`
 *
 * AAA mapping: Arrange → fixtures + categoryPage.open / priceFilter.openLink;
 * Act → priceFilter.*; Assert → expect(...) against categoryPage locators and custom matchers.
 */
import { mergeTests } from '@playwright/test'

import { test as a11yTest } from './a11y'
import { test as apiTest } from './api'
import { test as flowsTest } from './flows'
import { test as networkTest } from './network'
import { test as outliersTest } from './outliers'
import { test as siteStateTest } from './siteState'

export const test = mergeTests(
  networkTest,
  siteStateTest,
  apiTest,
  outliersTest,
  flowsTest,
  a11yTest,
)

export { expect } from '../src/expect/matchers'
