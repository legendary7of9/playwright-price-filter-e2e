# Agent instructions

Conventions for AI coding agents (and humans) working in this repository. Read this before
changing code. The test cases live in [`docs/test-cases.md`](docs/test-cases.md), the possible
bugs in [`docs/possible-bugs.md`](docs/possible-bugs.md).

## Ground rules for the target site

- The target is a **live third-party production site**. At most 2 workers, retries only in CI,
  modest `--repeat-each`, no load of any kind.
- Never sign in, add to cart, place orders or change any state on the site.
- Never bypass or work around the bot protection (AWS WAF). A real browser solves its challenge by
  itself; if it blocks a runner, report it instead of evading it.
- Do not click «Погоджуюсь» on the cookie notice. The `siteState` fixture sets the same
  first-party cookie (`accepted=true`) and the «MAKEUP Rewards» tooltip flag before each test.

## Layers

```
tests/        specs: import only from fixtures/index.ts            (unit tests: src/utils, src/data)
fixtures/     DI: mergeTests of network, siteState, options, api, pages, flows, a11y
src/flows     Act layer: one method per glossary verb, platform-aware, waits for "applied" state
src/pages     locators + navigation only
src/components locators only
src/network   third-party blocker, catalogue-response waiter
src/api       read-only catalogue client + zod schemas
src/expect    custom matchers (toHaveAllPricesWithin, toHavePriceHash)
src/data      pure test-data derivation (nearest-rank percentiles)
src/utils     pure helpers, no Playwright
config/       constants and env parsing, no Playwright
```

`npm run deps` (dependency-cruiser) enforces this; `npm run lint` forbids `expect` in pages,
components and flows.

## Locator rules

- No `data-testid` exists. Prefer role + name (`getByRole('button', { name: 'Застосувати' })`).
- For hashed classes (`PriceSelector__field shop_<hash>`), match the readable class **token** with
  `[class~="PriceSelector__field"]`. Never `[class*="…"]`: `__field` also matches `__fields`, and
  `FilterSortingControls__button` also matches `FilterSortingControls__buttons` (it opened
  «Сортування» instead of «Фільтр»). Never use the `shop_…` / `ui_…` hash part.
- Button names often include an icon-font ligature (`Вартістьmakeup-minus-…`,
  `makeup-filter-bold-outlineФільтр`): use anchored regexes (`/^Вартість/`, `/Фільтр$/`).
- Chip names end with a ligature too; use `priceChipPattern()` (prefix + no trailing digit).
- The «Вартість» block has no wrapper: toggle, presets (`PriceSelector__price`) and fields
  (`PriceSelector__fields`) are siblings. Price inputs have no accessible name (PB-13).

## Synchronisation

- Never `waitForTimeout`, never `networkidle`. Wait for signals.
- Page readiness: `categoryPage.open()` waits for the grid and for React hydration of the price
  input. Typing before hydration is silently lost.
- A price state is _applied_ when the URL hash shows it **and** the product-list response for
  exactly those parameters has arrived (`waitForCatalogResponse` + `matchesCatalogQuery`). Desktop
  applies a range in two cycles (minimum, then both); flows wait for each.
- Third-party blocking matches **hostnames only** (`config/network.ts`). The site's own bundle has a
  chunk named `/assets/sentry-<hash>.js`; blocking it by substring breaks hydration.

## Specs

- One file per case: `tests/price-filter/PF-xxx.<positive|negative>.spec.ts`.
- Title starts with the case id: `'PF-003 Minimum and maximum price applied together'`.
- Annotation `{ type: 'test case', description: 'docs/test-cases.md#pf-xxx' }`.
- Tags from `TAG`: platform (`@desktop` and/or `@mobile`; `[Web]` cases desktop only, `[Mob]` cases
  mobile only), plus `@price-filter`, `@smoke` / `@regression`, `@possible-bug`, `@a11y`.
- AAA with `test.step('Arrange: …')`, `test.step('Act: …')`, `test.step('Assert: …')`, mirroring
  the case steps. Expected results of an Act step are asserted inside that step.
- No `if (isMobile)` in specs: flows hide the platform difference. No hard-coded prices or product
  names: use `priceData` (bounds and P25/P50/P75 reference prices derived per test) and log
  anything else you derive with the `log` fixture.
- A case tied to a possible bug runs as `test.fail()` with a comment linking
  `docs/possible-bugs.md#pb-xx`, and carries `@possible-bug`.
- Never weaken the in-range assertion to make a run green. The only tolerated outlier is an
  _explained_ PB-01 one: a card outside the range whose product carries another price inside it
  (variant, unavailable variant, gift / sample item; `GET /shop/v1/products/{id}/`). The matcher
  records it (annotation, JSON attachment, CI job summary) instead of failing. An _unexplained_
  outlier always fails with the card named. Do not widen this rule without updating
  `docs/possible-bugs.md#pb-01`.

## Before committing

1. `npm run validate` (format, lint, types, dependency rules, unit tests).
2. Run the affected specs on every project they are tagged for, e.g.
   `npx playwright test PF-003 --repeat-each=3`.
3. Conventional Commits (`feat(filter): …`, `test(pf-004): …`, `chore: …`); enforced by commitlint.
