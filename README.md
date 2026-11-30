<div align="center">

# E-commerce Price Filter — Playwright E2E

**Playwright + TypeScript UI tests for the price filter on a category page of a live e-commerce site — desktop and mobile.**

[![CI](https://github.com/legendary7of9/playwright-price-filter-e2e/actions/workflows/ci.yml/badge.svg)](https://github.com/legendary7of9/playwright-price-filter-e2e/actions/workflows/ci.yml)
[![Test report](https://img.shields.io/badge/report-GitHub%20Pages-2ea44f?logo=github)](https://legendary7of9.github.io/playwright-price-filter-e2e/)
![Playwright](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-%E2%89%A520.19-339933?logo=node.js&logoColor=white)

[Quick start](#-quick-start) · [What is covered](#-what-is-covered) · [Architecture](#-architecture) · [Stability](#-stability-and-data-independence) · [Possible bugs](#-possible-bugs) · [CI & reports](#-ci-and-reports)

</div>

---

## 📌 Task

System under test: the category page of [makeup.com.ua](https://makeup.com.ua) (UA locale), tested read-only on production.

> Cover the «Ціна» filter on a category page of makeup.com.ua with autotests, for the desktop and mobile versions. Playwright + TypeScript, clear project structure, stable tests that do not depend on specific products or prices, run instructions in the README.

On the live site the filter is labelled **«Вартість»**: two fields **«Від» / «До»** that apply when focus leaves the field, eight preset ranges, a chip in the selected-filters bar, and the state kept in the URL hash (`#price_from=…&price_to=…`). On mobile it lives inside a full-screen **Filter** panel.

## 🚀 Quick start

```bash
git clone https://github.com/legendary7of9/playwright-price-filter-e2e.git
cd playwright-price-filter-e2e
npm ci                          # Node ≥ 20.19 (.nvmrc: 22)
npx playwright install --with-deps chromium webkit
npm test                        # all projects: desktop-chrome, mobile-android, mobile-ios
npm run report                  # open the HTML report
```

| Command                      | What it runs                                                                |
| ---------------------------- | --------------------------------------------------------------------------- |
| `npm test`                   | the whole suite on all three projects                                       |
| `npm run test:desktop`       | desktop Chrome only                                                         |
| `npm run test:mobile`        | Android (Pixel 7, Chromium) + iOS (iPhone 13, WebKit)                       |
| `npm run test:smoke`         | smoke set: PF-003, PF-005, PF-021                                           |
| `npm run test:a11y`          | accessibility scan of the filter (axe, WCAG 2.1 A/AA) — separate on purpose |
| `npm run test:stability`     | whole suite with `--repeat-each=5`                                          |
| `npm run test:unit`          | Vitest unit tests for the pure logic                                        |
| `npm run validate`           | format + lint + types + dependency rules + unit tests                       |
| `npx playwright test PF-012` | one case by id                                                              |

Optional settings (copy `.env.example` to `.env`):

| Variable   | Default                 | Meaning                                                         |
| ---------- | ----------------------- | --------------------------------------------------------------- |
| `BASE_URL` | `https://makeup.com.ua` | site under test                                                 |
| `CATEGORY` | all                     | `perfume` or `face` — run the data-driven specs on one category |
| `WORKERS`  | `2`                     | parallel workers, capped at 2 (live production site)            |

## ✅ What is covered

**22 test cases → 120 test runs** (every case runs on each of its platforms and on two categories: Парфумерія and Косметика для обличчя). Full cases with ARRANGE / ACT / ASSERT steps: **[docs/test-cases.md](docs/test-cases.md)**.

| Area                                                                       | Cases                                                                                                                                                 | Platforms        |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Apply a range: min only, max only, both, preset                            | [PF-001](docs/test-cases.md#pf-001) · [PF-002](docs/test-cases.md#pf-002) · [PF-003](docs/test-cases.md#pf-003) · [PF-004](docs/test-cases.md#pf-004) | desktop + mobile |
| Deep link restores the filter                                              | [PF-005](docs/test-cases.md#pf-005)                                                                                                                   | desktop + mobile |
| Boundaries: inclusive edges, above the highest price, inverted range       | [PF-006](docs/test-cases.md#pf-006) · [PF-007](docs/test-cases.md#pf-007) · [PF-008](docs/test-cases.md#pf-008)                                       | desktop + mobile |
| Invalid input: letters, decimals, malformed link                           | [PF-009](docs/test-cases.md#pf-009) · [PF-010](docs/test-cases.md#pf-010) · [PF-011](docs/test-cases.md#pf-011)                                       | desktop + mobile |
| Removing / resetting: chip, «Зняти фільтри», one field, «Очистити»         | [PF-012](docs/test-cases.md#pf-012) · [PF-013](docs/test-cases.md#pf-013) · [PF-014](docs/test-cases.md#pf-014) · [PF-022](docs/test-cases.md#pf-022) | mixed            |
| Persistence: Back/Forward, next page, «Показати ще», sorting, Brand filter | [PF-015](docs/test-cases.md#pf-015) … [PF-019](docs/test-cases.md#pf-019)                                                                             | desktop + mobile |
| Result integrity: product counter                                          | [PF-020](docs/test-cases.md#pf-020)                                                                                                                   | desktop          |
| Mobile Filter panel main flow                                              | [PF-021](docs/test-cases.md#pf-021)                                                                                                                   | mobile           |
| Accessibility of the filter (bonus)                                        | `tests/a11y/`                                                                                                                                         | desktop + mobile |

### Test design techniques

| Technique                | Where                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------- |
| Equivalence partitioning | valid / invalid classes of field input (PF-001, PF-002, PF-009, PF-010)            |
| Boundary value analysis  | inclusive edges with min = max, off-point above the highest price (PF-006, PF-007) |
| Decision table           | inverted range, price × sorting, price × brand (PF-008, PF-018, PF-019)            |
| State transition         | apply → remove chip / clear field / reset / Back-Forward (PF-012…PF-015, PF-022)   |
| Use case                 | main and alternative flows, desktop and mobile (PF-003, PF-004, PF-021)            |
| Error guessing           | decimals, malformed links (PF-010, PF-011)                                         |

Every case follows **AAA** both in the document and in code: the spec's `test.step('Arrange: …')`, `'Act: …'`, `'Assert: …'` mirror the case steps one to one, and the case id is in the file name, the test title and an annotation that links back to the case.

## 🏗 Architecture

```mermaid
flowchart TD
    T["tests/<br/>PF-xxx specs · AAA steps · no logic"] --> F["fixtures/<br/>DI: network · site state · api · pages · flows · a11y"]
    F --> FL["src/flows<br/>Act layer: one method per verb,<br/>hides desktop vs mobile"]
    F --> P["src/pages · src/components<br/>locators only"]
    F --> A["src/api + zod schemas<br/>read-only catalogue client"]
    F --> N["src/network<br/>third-party blocker · response waiter"]
    FL --> P
    FL --> N
    T --> X["src/expect<br/>custom matchers"]
    A --> D["src/data<br/>percentiles, bounds — pure"]
    D --> U["src/utils · config<br/>pure, no Playwright"]
```

```
.
├── .github/workflows/      ci.yml (validate → e2e matrix → merged report → Pages) · stability.yml
├── playwright.config.ts
├── playwright-config/      projects · reporters · Job Summary reporter · merge config
├── config/                 env (zod) · categories · tags · timeouts · network hosts · a11y known issues
├── src/
│   ├── pages/              CategoryPage
│   ├── components/         PriceFilter · MobileFiltersPanel · SelectedFilters · ProductGrid/Card · Pagination · Sorting · BrandFilter
│   ├── flows/              PriceFilterActions — applyRange, choosePreset, removePriceChip, sortBy, …
│   ├── network/            thirdPartyBlocker · catalogResponse
│   ├── api/                CatalogApi + zod schemas
│   ├── data/               priceRange — nearest-rank percentiles
│   ├── utils/              priceParser · priceHash · catalogQuery
│   └── expect/             toHaveAllPricesWithin · toHavePriceHash
├── fixtures/               base (mergeTests) + index (the only import for specs)
├── tests/
│   ├── price-filter/       PF-001 … PF-022
│   ├── a11y/               axe scan of the filter
│   └── unit/               Vitest
└── docs/                   test-cases.md · possible-bugs.md
```

**Rules that keep it maintainable** — enforced by tooling, not by good intentions:

- **Locators only** in pages and components, **actions** in flows, **assertions** only in specs and matchers (ESLint forbids `expect` outside them).
- Specs import **only from `fixtures`**; `config/` and `src/utils` never import Playwright; no circular dependencies (dependency-cruiser).
- **One spec, two platforms:** a shared case is tagged `@desktop @mobile` and runs on all projects; the flow decides whether to type into the sidebar or open the mobile Filter panel. No `if (isMobile)` in tests.
- No `waitForTimeout`, no `networkidle`, no floating promises, no `any`, `strict` TypeScript.
- Husky runs lint-staged + type check on commit and commitlint (Conventional Commits) on the message.

## 🛡 Stability and data independence

| Problem on the live site                                                                                          | Solution                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prices and assortment change every day                                                                            | Nothing is hard-coded. Category bounds come from the catalogue API (`/products/filters/`); reference prices are the P25 / P50 / P75 (nearest-rank) of in-stock products. Every derived value is written to the report as an annotation. If a category has too few distinct prices, the fixture switches to the fallback category. |
| The filter state lives in the URL hash, so the server first renders the unfiltered list                           | A state counts as _applied_ only when the URL hash shows it **and** the product-list response for exactly those parameters has arrived.                                                                                                                                                                                           |
| Desktop applies a typed range in two request cycles (minimum, then both)                                          | The flow waits for each cycle.                                                                                                                                                                                                                                                                                                    |
| Typing before the page is interactive is silently lost                                                            | `categoryPage.open()` waits until the price input belongs to the committed React tree and the page's own category-data requests have finished — readiness signals, not delays.                                                                                                                                                    |
| A card can be listed outside the selected range because the filter matched a price the card does not show (PB-01) | The in-range check looks such a card up in the product data. If the product carries another price inside the range (e.g. a gift sample), the outlier is _explained_: recorded in the report and the job summary, not failed. Any other outlier fails with the card named.                                                         |
| Analytics, chat and ad scripts slow the page down                                                                 | Blocked by **hostname** (a first-party bundle chunk is called `sentry-<hash>.js`, so substring matching would break the page).                                                                                                                                                                                                    |
| Cookie notice and «MAKEUP Rewards» tooltip cover the controls                                                     | The fixture sets the same first-party cookie / storage flag the site itself sets when they are closed. Nothing is accepted on the user's behalf for marketing.                                                                                                                                                                    |
| Hashed CSS classes, no `data-testid`                                                                              | Role + accessible name first; otherwise the readable class token `[class~="PriceSelector__field"]`, never the hash.                                                                                                                                                                                                               |
| Bot protection (AWS WAF)                                                                                          | A real browser passes its challenge by itself. Nothing is bypassed; CI fails fast with a clear message if a runner is refused.                                                                                                                                                                                                    |

**Proof:** full suite on all three projects with `--repeat-each=3` — **360 runs, 0 flaky, 0 failed** (306 passed, 54 expected failures for documented possible bugs), 2 workers.

## 🐞 Possible bugs

While investigating the filter I found behaviour that looks wrong. There is no specification, so each item is a **possible bug** with the assumed expected result, the reasoning behind it, and a "bug or by design?" question for the product team: **[docs/possible-bugs.md](docs/possible-bugs.md)**.

Highlights:

- a card priced **980 ₴** appears in the **500–750 ₴** result, and a **10473 ₴** perfume in **1000–5000 ₴** because of its 1390 ₴ gift sample ([PB-01](docs/possible-bugs.md#pb-01));
- a malformed link `#price_from=abc` turns an existing category into **«Сторінка не знайдена!»** ([PB-02](docs/possible-bugs.md#pb-02));
- an inverted range (from 300 to 200) still lists products ([PB-03](docs/possible-bugs.md#pb-03));
- typing **5.5** applies **55** ([PB-05](docs/possible-bugs.md#pb-05));
- the price fields have no accessible name ([PB-13](docs/possible-bugs.md#pb-13)).

Tests tied to a possible bug assert the **assumed correct behaviour** and run as `test.fail()` with a link to the entry. The run stays green while the behaviour is unchanged, and the test turns red ("expected to fail, but passed") the day the site changes — a reminder to revisit the case.

## 🔄 CI and reports

GitHub Actions ([ci.yml](.github/workflows/ci.yml)) on every push and pull request:

1. **Validate** — Prettier, ESLint, `tsc --noEmit`, dependency-cruiser, Vitest.
2. **Health check** — the site and catalogue API answer; otherwise the job stops immediately instead of timing out test by test.
3. **E2E matrix** — `desktop-chrome`, `mobile-android`, `mobile-ios` in parallel.
4. **Merged report** — blob reports from all projects merged into one HTML report, published to **[GitHub Pages](https://legendary7of9.github.io/playwright-price-filter-e2e/)**, plus a pass / fail / flaky / expected-fail table and the list of explained PB-01 outliers in the run's Job Summary.

[stability.yml](.github/workflows/stability.yml) — manual run with a configurable `--repeat-each` to check for flakiness.

Every failure keeps a trace, screenshot and video; open a trace with `npx playwright show-trace <trace.zip>` or straight from the HTML report.

## 🧰 Tech stack

|                    |                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Test runner        | Playwright 1.65, TypeScript (strict)                                                                                  |
| Data and contracts | zod schemas for the catalogue API responses                                                                           |
| Accessibility      | @axe-core/playwright                                                                                                  |
| Unit tests         | Vitest                                                                                                                |
| Quality gates      | ESLint 9 + typescript-eslint + eslint-plugin-playwright, Prettier, dependency-cruiser, Husky, lint-staged, commitlint |
| CI                 | GitHub Actions, GitHub Pages                                                                                          |

## 🤖 How this was built

AI-assisted, human-reviewed — the same workflow I use at work:

1. **Investigation** of the live filter with Playwright MCP (behaviour, URL, network, locators, desktop vs mobile).
2. **Test cases** written to a test-case style guide (AAA steps, plain-language actions, values in Data), then **reviewed** by a separate QA-lead pass and reworked.
3. **Framework and specs** written against the cases; every locator checked on the live DOM; every spec run on all projects and repeated before commit.
4. Conventions for coding agents are in **[AGENTS.md](AGENTS.md)**.

## 🧭 Out of scope

Checkout, cart and account (the task is the price filter); other filters except where combined with price; visual regression (a live catalogue changes daily); load testing (not on someone else's production site).
