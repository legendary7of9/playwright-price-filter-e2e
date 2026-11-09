# Test cases — category price filter

Possible bugs referenced below are described in [possible-bugs.md](possible-bugs.md).

## 1. Intro

**Feature under test.** This suite covers the price filter on a category page of https://makeup.com.ua.

- The task calls it «Ціна», but on the site the block is labelled **«Вартість»**.
- It has two free-text fields, «Від» and «До», and eight fixed range presets.
- Every active filter shows up as a chip above the product grid.
- The filter state is kept in the URL hash, e.g. `#price_from=500&price_to=750`.
- On desktop the block sits in the left column. On mobile it sits inside a full-screen «Фільтр» panel.

**No specification.** MAKEUP has not shared a specification for this filter. Expected results therefore assert only:

- invariants the site already establishes itself: the meaning of the chip, the backend's whole-hryvnia contract, and that an existing category page exists;
- behaviour observed live on 2026-11-07.

Where the site seems to break such an invariant, the case states the **assumed** correct behaviour, links to a possible bug in [`docs/possible-bugs.md`](possible-bugs.md), and runs as `test.fail` until the product team answers.

**In scope**

- Applying the price filter on desktop and mobile: minimum only, maximum only, both, presets, deep link.
- Boundaries derived from the category's own prices: inclusive edges (min = max), and a value just outside the category's highest price.
- Input handling in the «Від»/«До» fields, and a hand-edited link.
- Clearing the filter: the chip, «Зняти фільтри» (desktop), emptying one field, «Очистити» (mobile panel).
- Persistence: deep link, Back/Forward, page numbers, «Показати ще», sorting, combination with the Brand filter.
- Result integrity: every displayed price is within the range, and the desktop counter matches the result.

**Out of scope**

- Other filter groups as features in their own right (Brand is only a companion filter).
- The price filter on search, brand and promo pages.
- RU locale, SEO, performance.
- Cart, checkout, account; no state-changing actions on production.
- Visual layout. There is no design reference to compare against; see the README, section "What is not automated and why".
- Full accessibility audit.

**Environments.** Three Playwright projects:

- `desktop-chrome` (Chromium, 1920×1080);
- `mobile-android` (Chromium, `Pixel 7` emulation: mobile UA, touch);
- `mobile-ios` (WebKit, `iPhone 13` emulation: mobile UA, touch).

The target is production https://makeup.com.ua with the UA locale (`/ua/`), as a signed-out visitor.

**Assumptions**

- The primary category is «Парфумерія» (`/ua/categorys/3/`) and the control category is «Косметика для обличчя» (`/ua/categorys/20273/`). The category is test configuration, not product data. Automation note: run PF-003 data-driven over both categories to prove the suite does not depend on the category.
- **No product names and no fixed prices.** Every value is derived per test:
  - **Category lowest / highest price** — from the category's price-range data, read without a price filter at the start of each test (not in global setup).
  - **Reference prices** — the current prices of regular, in-stock product cards on the unfiltered first page, default sort «Найпопулярніші». Out-of-stock cards, review carousels and promo tiles are excluded.
  - **Lower / middle / upper reference price** — the 25th / 50th / 75th percentile of the reference prices by the **nearest-rank** method. Each one is therefore a real card price and a whole number.
- **Why the expectations hold whatever the data:**
  - The lower reference price is a first-page card price. Filtering from it keeps that card and drops every cheaper first-page card, so at least one card is dropped unless the cheapest prices tie.
  - The upper reference price is a first-page card price, so filtering up to it always keeps at least that card.
  - The middle reference price is a real price, so a zero-width range on it returns at least one product.
- "Every priced card is within the range" uses the card's **current** price, the discounted one when an old price is struck through. Cards marked «Немає в наявності» show no price and are skipped. Only regular product cards count; promo tiles and review carousels inside the grid are ignored.
- The cookie notice is dismissed by a fixture before every test. On mobile it otherwise covers the panel buttons (PB-12).
- Screenshots are added after review.

### 1.1 Platform-neutral action glossary

Shared cases (no `[Web]`/`[Mob]` prefix) use only the verbs below. Each verb maps to one method of the flow layer, which hides how the filter is reached on each platform.

| Verb in a case                         | Web                                                      | Mob                                                    |
| -------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------ |
| Apply … as the minimum / maximum price | type into «Від» / «До», then move focus out of the field | «Фільтр» → scroll to «Вартість» → type → «Застосувати» |
| Apply … as a price range               | type into both fields, then move focus out of «До»       | type into both fields inside the panel → «Застосувати» |
| Choose the preset …                    | click the preset                                         | tap the preset in the panel → «Застосувати»            |
| Clear the «До» field and apply         | empty the field, then move focus out                     | the same inside the panel → «Застосувати»              |
| Type … into «Від»                      | type into «Від», one character at a time                 | the same inside the open panel                         |
| Open the price fields                  | the «Вартість» block in the left column                  | «Фільтр» → scroll to «Вартість»                        |
| Remove the price chip                  | click the chip's close icon                              | tap the chip                                           |
| Sort the list by …                     | sorting menu above the grid                              | «Сортування»                                           |
| Tick a brand                           | Brand group in the left column                           | Brand group inside the panel → «Застосувати»           |
| Open the link                          | navigate to the URL                                      | navigate to the URL                                    |

Desktop-only observables are allowed in `[Web]` cases only: the product counter, «Зняти фільтри», and the label on the sorting button. Shared cases assert through the chip, the URL hash, the cards and the fields (seen via "Open the price fields").

### 1.2 Synchronisation contract (for automation)

None of the following appears in the steps; it is the automation layer's job.

- **When a state counts as applied.** A price state is _applied_ when the URL hash contains the expected parameters **and** the response of the catalogue product list (`GET /shop/v1/categories/{id}/products/`) for exactly those parameters has arrived. Never wait for the first response that merely contains `priceFrom`. "URL hash contains" is always checked parameter by parameter; the order changes once `sort`, `offset` or `o[…]` join the hash.
- **Two-phase render.** The server always renders the unfiltered list first, and the filtered list replaces it afterwards (deep link, reload, Back/Forward). Card assertions run only after the response for the final state.
- **Two request cycles on desktop.** Entering a range on desktop produces two cycles: minimum only, then minimum + maximum. Wait for the second one.
- **The counter's N.** It equals `availableCount` in the product-list response. With a price filter applied this equals `total`. Without one, `total` also counts unavailable products and is larger (observed 45688 vs 28593).
- **Brand check (optional).** For PF-019 a secondary check is that every `type === "product"` item carries the chosen brand id.
- **Chip text.** The DOM text of a chip ends with the icon ligature `makeup-close-bold-outline`. Match the chip with a prefix pattern (`^від 500 до 750`), not exact text. Preset labels contain a non-breaking space before `₴`.
- **Locator trap.** `[class*="FilterSortingControls__button"]` also matches the container `FilterSortingControls__buttons` (and the same goes for `Filters__button(s)`). Use role and name, e.g. the button named `/Фільтр$/`, or a class-token match.
- **Logging.** Every derived value (category bounds, reference prices, chosen brand and preset) is written to the test annotations so a failure can be reproduced. In-range failures list **every** offending card (title and price) in one message.
- **Outlier.** A card priced outside the range can appear because of PB-01. The full-grid in-range invariant therefore runs only in cases where it is the subject (by design of this suite), and is not weakened. A card outside the range counts as an _explained_ PB-01 outlier, recorded instead of failed, only when its product carries another price inside the range (variant, unavailable variant, gift / sample item); any other outlier fails.

### 1.3 Possible bugs referenced by this suite

There is no specification, so none of these is stated to be a bug. Full write-ups are in [`docs/possible-bugs.md`](possible-bugs.md).

| PB                                                               | Possible bug                                                                                                                                 | Case(s)                                                  | Test status                                                                                      |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [PB-01](possible-bugs.md#pb-01)                                  | A card priced outside the selected range appears in the result (`980 ₴` in `500–750`)                                                        | all in-range checks                                      | explained outliers recorded (annotation, job summary); unexplained ones fail with the card named |
| [PB-02](possible-bugs.md#pb-02)                                  | A non-numeric price in the link shows «Сторінка не знайдена!» for an existing category                                                       | PF-011                                                   | `test.fail`                                                                                      |
| [PB-03](possible-bugs.md#pb-03)                                  | With «Від» above «До», cards priced at the «Від» value are listed                                                                            | PF-008                                                   | `test.fail`                                                                                      |
| [PB-04](possible-bugs.md#pb-04)                                  | «До» below the category's lowest price still returns products at that price                                                                  | PF-008 (description; suspected same root cause as PB-03) | covered by PB-03's `test.fail`                                                                   |
| [PB-05](possible-bugs.md#pb-05)                                  | A typed decimal becomes a tenfold value (`5.5` → `55`)                                                                                       | PF-010                                                   | `test.fail`                                                                                      |
| [PB-06](possible-bugs.md#pb-06)                                  | A letter wipes the whole field                                                                                                               | PF-009 (current behaviour is asserted as safe)           | none                                                                                             |
| PB-07 … PB-12                                                    | Negative value via link, preset not indicated, bare empty result, «Показати ще» not in URL, count mismatch, cookie notice over panel buttons | —                                                        | none (documentation only)                                                                        |
| [PB-13](possible-bugs.md#pb-13), [PB-14](possible-bugs.md#pb-14) | Price fields without accessible name; empty focusable button in the mobile Filter panel header                                               | accessibility spec (`npm run test:a11y`), not a PF case  | `test.fail`                                                                                      |

## 2. Coverage matrix

| ID                | Title                                                       | Technique                          | Priority | Platforms   | Automation                                 |
| ----------------- | ----------------------------------------------------------- | ---------------------------------- | -------- | ----------- | ------------------------------------------ |
| [PF-001](#pf-001) | Minimum price only narrows the product list                 | EP (valid class)                   | High     | Web, Mobile | To be automated                            |
| [PF-002](#pf-002) | Maximum price only narrows the product list                 | EP (valid class)                   | High     | Web, Mobile | To be automated                            |
| [PF-003](#pf-003) | Minimum and maximum price applied together                  | Use case (main flow)               | High     | Web, Mobile | To be automated                            |
| [PF-004](#pf-004) | Price preset applies its range                              | EP, use case (alternative flow)    | Medium   | Web, Mobile | To be automated                            |
| [PF-005](#pf-005) | Price range link restores the filter on open                | Use case, state transition         | High     | Web, Mobile | To be automated                            |
| [PF-006](#pf-006) | Range edges are inclusive                                   | BVA (on-point, min = max)          | High     | Web, Mobile | To be automated                            |
| [PF-007](#pf-007) | Minimum above the category highest price                    | BVA (off-point), empty result      | Medium   | Web, Mobile | To be automated                            |
| [PF-008](#pf-008) | Inverted price range                                        | Decision table, error guessing     | Medium   | Web, Mobile | To be automated — expected to fail (PB-03) |
| [PF-009](#pf-009) | Letter typed into a price field is not applied              | EP (invalid class)                 | Low      | Web, Mobile | To be automated                            |
| [PF-010](#pf-010) | Decimal price typed into a price field                      | EP (invalid class), error guessing | Low      | Web, Mobile | To be automated — expected to fail (PB-05) |
| [PF-011](#pf-011) | Malformed price value in the page link                      | Error guessing                     | Medium   | Web, Mobile | To be automated — expected to fail (PB-02) |
| [PF-012](#pf-012) | Removing the price chip keeps other filters                 | State transition                   | High     | Web, Mobile | To be automated                            |
| [PF-013](#pf-013) | [Web] «Зняти фільтри» clears price and other filters        | State transition, decision table   | Medium   | Web         | To be automated                            |
| [PF-014](#pf-014) | Emptying one price field removes only that bound            | State transition                   | Medium   | Web, Mobile | To be automated                            |
| [PF-015](#pf-015) | Back and Forward restore previous price states              | State transition                   | Medium   | Web, Mobile | To be automated                            |
| [PF-016](#pf-016) | Price filter kept on the next results page                  | Use case                           | Medium   | Web, Mobile | To be automated                            |
| [PF-017](#pf-017) | Price filter kept on cards loaded with «Показати ще»        | Use case                           | Medium   | Web, Mobile | To be automated                            |
| [PF-018](#pf-018) | Price filter kept after sorting by price                    | Decision table                     | Medium   | Web, Mobile | To be automated                            |
| [PF-019](#pf-019) | Price filter combined with the Brand filter                 | Decision table                     | Medium   | Web, Mobile | To be automated                            |
| [PF-020](#pf-020) | [Web] Product counter matches the filtered result           | Use case (result integrity)        | Medium   | Web         | To be automated                            |
| [PF-021](#pf-021) | [Mob] Price range applied from the Filter panel             | Use case (mobile main flow)        | High     | Mobile      | To be automated                            |
| [PF-022](#pf-022) | [Mob] «Очистити» resets the range shown in the Filter panel | State transition                   | Medium   | Mobile      | To be automated                            |

**Totals.** 22 cases, all «To be automated»; 3 are expected to fail while a possible bug is present (PF-008, PF-010, PF-011).

- Platform split: 18 shared, 2 `[Web]`, 2 `[Mob]`.
- Priority: 7 High, 13 Medium, 2 Low.
- Smoke: PF-003, PF-005, PF-021.
- Negative: PF-007 … PF-011.

## 3. Test cases

<a id="pf-001"></a>

### PF-001 — Minimum price only narrows the product list

```
Title:        Minimum price only narrows the product list
Suite:        Category Page > Price Filter

Priority:     High
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, min-only

Description:
  Entering only a lower bound must hide every product cheaper than it.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Apply the lower reference price as the minimum price
     Expected: The URL hash contains "price_from=<value>" and no
     "price_to"; exactly one price chip reads "від <value>"

  ASSERT
  2. Check every priced product card in the grid
     Expected: Every current price is greater than or equal to <value>

Data:
  Step 1 — value = lower reference price (25th percentile, nearest-rank)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-002"></a>

### PF-002 — Maximum price only narrows the product list

```
Title:        Maximum price only narrows the product list
Suite:        Category Page > Price Filter

Priority:     High
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, max-only

Description:
  Entering only an upper bound must hide every product more expensive
  than it.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Apply the upper reference price as the maximum price
     Expected: The URL hash contains "price_to=<value>" and no
     "price_from"; exactly one price chip reads "до <value>"

  ASSERT
  2. Check every priced product card in the grid
     Expected: Every current price is less than or equal to <value>; at
     least one priced product card is shown

Data:
  Step 1 — value = upper reference price (75th percentile, nearest-rank)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-003"></a>

### PF-003 — Minimum and maximum price applied together

```
Title:        Minimum and maximum price applied together
Suite:        Category Page > Price Filter

Priority:     High
Type:         Smoke
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, range

Description:
  The main flow: a closed price range entered in both fields.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Apply the lower and upper reference prices as a price range
     Expected: The URL hash contains "price_from=<lower>" and
     "price_to=<upper>"; exactly one price chip reads
     "від <lower> до <upper>"

  ASSERT
  2. Check every priced product card in the grid
     Expected: Every current price is between <lower> and <upper>, both
     ends included

Data:
  Step 1 — lower = lower reference price (25th percentile, nearest-rank)
  Step 1 — upper = upper reference price (75th percentile, nearest-rank)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-004"></a>

### PF-004 — Price preset applies its range

```
Title:        Price preset applies its range
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, preset

Description:
  The eight fixed presets are a shortcut that fills both fields and
  applies the range.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Choose the preset whose range contains the middle reference price
     Expected: The URL hash contains "price_from=<from>" and
     "price_to=<to>"; the chip reads "від <from> до <to>"

  ASSERT
  2. Open the price fields
     Expected: «Від» shows <from> and «До» shows <to>
  3. Check every priced product card in the grid
     Expected: Every current price is between <from> and <to>, both ends
     included

Data:
  Step 1 — preset = the closed-range preset (neither «Менше 50 ₴» nor
           «Більше 5000 ₴») whose range contains the middle reference
           price (50th percentile, nearest-rank)
  Step 1 — <from> / <to> = parsed from the preset label at run time; the
           space before "₴" is a non-breaking space

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-005"></a>

### PF-005 — Price range link restores the filter on open

```
Title:        Price range link restores the filter on open
Suite:        Category Page > Price Filter

Priority:     High
Type:         Smoke
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, deep-link

Description:
  A shared link with a price range must open the category already
  filtered.

Preconditions:
  A visitor who is not signed in has a link to the category page that
  contains a price range.

Steps:

  ACT
  1. Open the link
     Expected: The category page opens; after the product list refreshes,
     the chip "від <lower> до <upper>" is shown above the grid

  ASSERT
  2. Open the price fields
     Expected: «Від» shows <lower> and «До» shows <upper>
  3. Check every priced product card in the grid
     Expected: Every current price is between <lower> and <upper>, both
     ends included

Data:
  Step 1 — link = category URL + "#price_from=<lower>&price_to=<upper>"
  Step 1 — lower / upper = lower / upper reference price (nearest-rank)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-006"></a>

### PF-006 — Range edges are inclusive

```
Title:        Range edges are inclusive
Suite:        Category Page > Price Filter

Priority:     High
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, boundary

Description:
  A zero-width range returns products only if both edges are inclusive.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Apply the same existing product price as both the minimum and the
     maximum price
     Expected: The chip reads "від <price> до <price>"; at least one
     priced product card is shown

  ASSERT
  2. Check every priced product card in the grid
     Expected: Every priced card shows exactly <price>

Data:
  Step 1 — price = middle reference price (50th percentile, nearest-rank,
           so it is a real card price)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-007"></a>

### PF-007 — Minimum above the category highest price

```
Title:        Minimum above the category highest price
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Negative
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, empty-result

Description:
  Just outside the category's upper boundary nothing can match, and the
  filter must stay removable.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Apply a minimum price one above the category's highest price
     Expected: No product cards are shown; neither the page numbers nor
     «Показати ще» are shown; the chip "від <value>" is shown

Data:
  Step 1 — value = category highest price + 1

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

Not asserted: the empty result carries no "nothing found" message (desktop shows only «0 товарів»; mobile shows only the chip). See PB-09.

<a id="pf-008"></a>

### PF-008 — Inverted price range

```
Title:        Inverted price range
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Negative
Layer:        e2e
Automation:   To be automated — expected to fail while possible bug PB-03
              is present (see docs/possible-bugs.md#pb-03)
Tags:         price-filter, web, mobile, validation, possible-bug

Description:
  A minimum above the maximum matches no price, and the page shows no
  validation message, so the listed cards must not contradict the chip.
  Observed 2026-11-07: cards priced exactly at the «Від» value are listed.
  A «До» below the category's lowest price also returns products at that
  lowest price (PB-04), which may share the root cause.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Apply the upper reference price as the minimum and the lower
     reference price as the maximum
     Expected: The URL hash contains "price_from=<upper>" and
     "price_to=<lower>"; the chip reads "від <upper> до <lower>"

  ASSERT
  2. Check every priced product card in the grid
     Expected (assumed — no specification): Every priced card satisfies
     both bounds shown in the chip; as no price can be at least <upper>
     and at most <lower>, no priced card is shown

Data:
  Step 1 — minimum = upper reference price (75th percentile, nearest-rank)
  Step 1 — maximum = lower reference price (25th percentile, nearest-rank,
           strictly smaller than the minimum; skip if they are equal)

Screenshots:
  (added after review)

Postconditions: (empty)
```

<a id="pf-009"></a>

### PF-009 — Letter typed into a price field is not applied

```
Title:        Letter typed into a price field is not applied
Suite:        Category Page > Price Filter

Priority:     Low
Type:         Regression
Behavior:     Negative
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, validation

Description:
  The price fields accept digits only. A letter must never reach the
  applied filter, because a non-numeric value in the URL breaks the page
  (PB-02). This asserts the current safe behaviour; that the letter also
  wipes the typed digits is listed as PB-06 and is not asserted.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Type digits followed by a letter into «Від», then apply
     Expected: The field contains no letter; any "price_from" in the URL
     hash is digits only; no chip contains a letter; the category heading
     and product grid are still shown («Сторінка не знайдена!» is not
     shown)

Data:
  Step 1 — typed characters = "1", "2", "a" (one at a time)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-010"></a>

### PF-010 — Decimal price typed into a price field

```
Title:        Decimal price typed into a price field
Suite:        Category Page > Price Filter

Priority:     Low
Type:         Regression
Behavior:     Negative
Layer:        e2e
Automation:   To be automated — expected to fail while possible bug PB-05
              is present (see docs/possible-bugs.md#pb-05)
Tags:         price-filter, web, mobile, validation, possible-bug

Description:
  The catalogue rejects fractional prices ("Price from must be an
  integer."), so the site's own contract is whole hryvnias. A typed decimal
  must not silently become a different, larger number.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ACT
  1. Type a whole number, a decimal point and one more digit into «Від»,
     then apply
     Expected (assumed — no specification): The applied minimum is never
     ten times the typed whole number: «Від» shows "5" or is empty, and
     the chip is either absent or reads "від 5"
     (observed 2026-11-07: «Від» shows "55" and the chip reads "від 55")

Data:
  Step 1 — typed characters = "5", ".", "5" (one at a time)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-011"></a>

### PF-011 — Malformed price value in the page link

```
Title:        Malformed price value in the page link
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Negative
Layer:        e2e
Automation:   To be automated — expected to fail while possible bug PB-02
              is present (see docs/possible-bugs.md#pb-02)
Tags:         price-filter, web, mobile, deep-link, possible-bug

Description:
  A hand-edited or truncated link must not make an existing category look
  deleted. How the invalid value is handled is not prescribed.

Preconditions:
  A visitor who is not signed in has a category link whose price value is
  not a number.

Steps:

  ACT
  1. Open the link
     Expected (assumed — no specification): The category page is shown
     with its heading and product grid; «Сторінка не знайдена!» is not
     shown

  ASSERT
  2. Check the active filter area
     Expected (assumed — no specification): No price chip is shown

Data:
  Step 1 — link = category URL + "#price_from=abc"

Screenshots:
  (added after review — Web + Mobile)

Postconditions: (empty)
```

<a id="pf-012"></a>

### PF-012 — Removing the price chip keeps other filters

```
Title:        Removing the price chip keeps other filters
Suite:        Category Page > Price Filter

Priority:     High
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, chips, brand-filter

Preconditions:
  A visitor who is not signed in has opened the category page with a
  price range and one brand applied.

Steps:

  ARRANGE
  1. Look at the active filter area
     Expected: Two chips are shown: the brand name and
     "від <lower> до <upper>"

  ACT
  2. Remove the price chip
     Expected: The price chip disappears; the brand chip remains; the URL
     hash keeps the brand parameter and contains neither "price_from" nor
     "price_to"

  ASSERT
  3. Open the price fields
     Expected: «Від» and «До» are empty

Data:
  Precondition — range = lower / upper reference price (nearest-rank)
  Precondition — brand = the first listed brand whose count within the
                 range is between 2 and 36 (read at run time)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-013"></a>

### PF-013 — [Web] «Зняти фільтри» clears price and other filters

```
Title:        [Web] «Зняти фільтри» clears price and other filters
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, chips, brand-filter

Description:
  «Зняти фільтри» exists on desktop only; the mobile counterpart is
  «Очистити» in the Filter panel (PF-022).

Preconditions:
  A visitor who is not signed in has opened the category page in a desktop
  browser with a price range and one brand applied.

Steps:

  ARRANGE
  1. Look at the active filter area
     Expected: Two chips are shown, the brand name and
     "від <lower> до <upper>", followed by the «Зняти фільтри» button

  ACT
  2. Click «Зняти фільтри»
     Expected: All chips and the «Зняти фільтри» button disappear; the URL
     is the category path without a hash

  ASSERT
  3. Check the price fields, the brand checkbox and the counter
     Expected: «Від» and «До» are empty; the brand is unticked; the counter
     equals the unfiltered count

Data:
  Precondition — range = lower / upper reference price (nearest-rank)
  Precondition — brand = the first listed brand whose count within the
                 range is greater than 0

Screenshots:
  (added after review — Web)

Postconditions: (empty)
```

<a id="pf-014"></a>

### PF-014 — Emptying one price field removes only that bound

```
Title:        Emptying one price field removes only that bound
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, state

Preconditions:
  A visitor who is not signed in has opened the category page with a
  price range applied.

Steps:

  ACT
  1. Clear the «До» field and apply
     Expected: The URL hash contains "price_from=<lower>" and no
     "price_to"; the chip reads "від <lower>"

  ASSERT
  2. Check every priced product card in the grid
     Expected: Every current price is greater than or equal to <lower>

Data:
  Precondition — range = lower / upper reference price (nearest-rank)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-015"></a>

### PF-015 — Back and Forward restore previous price states

```
Title:        Back and Forward restore previous price states
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, history

Description:
  Every applied price state is a browser history entry; opening the mobile
  Filter panel adds none.

Preconditions:
  A visitor who is not signed in has opened the category page; no filters
  are applied.

Steps:

  ARRANGE
  1. Apply the lower reference price as the minimum price
     Expected: The chip reads "від <lower>"
  2. Apply the upper reference price as the maximum price
     Expected: The chip reads "від <lower> до <upper>"

  ACT
  3. Press the browser Back button
     Expected: The URL hash contains "price_from=<lower>" and no
     "price_to"; the chip reads "від <lower>"

  ASSERT
  4. Press the browser Forward button
     Expected: The URL hash contains "price_from=<lower>" and
     "price_to=<upper>"; the chip reads "від <lower> до <upper>"

Data:
  Step 1 — lower = lower reference price (nearest-rank)
  Step 2 — upper = upper reference price (nearest-rank)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-016"></a>

### PF-016 — Price filter kept on the next results page

```
Title:        Price filter kept on the next results page
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, pagination

Preconditions:
  A visitor who is not signed in has opened the category page with a price
  range applied that returns more than one page of products.

Steps:

  ACT
  1. Go to page 2 using the page numbers under the product grid
     Expected: The URL hash contains "price_from=<lower>",
     "price_to=<upper>" and "offset=<page size>"; page 2 is marked active;
     the chip is unchanged

  ASSERT
  2. Check every priced product card in the grid
     Expected: Every current price is between <lower> and <upper>, both
     ends included

Data:
  Precondition — range = lower / upper reference price (nearest-rank); if
                 it returns one page or fewer, the test is skipped with
                 that reason
  Step 1 — page size = 36 (site setting, not product data)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-017"></a>

### PF-017 — Price filter kept on cards loaded with «Показати ще»

```
Title:        Price filter kept on cards loaded with «Показати ще»
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, load-more

Description:
  «Показати ще» is the main paging pattern on mobile. It does not update
  the URL (PB-10); that is not asserted here.

Preconditions:
  A visitor who is not signed in has opened the category page with a price
  range applied that returns more than one page of products.

Steps:

  ACT
  1. Click «Показати ще» under the product grid
     Expected: The number of regular product cards grows by up to one page;
     the chip is unchanged; the URL hash still contains both price bounds

  ASSERT
  2. Check every priced product card, the first page and the appended one
     Expected: Every current price is between <lower> and <upper>, both
     ends included

Data:
  Precondition — range = lower / upper reference price (nearest-rank); if
                 it returns one page or fewer, the test is skipped
  Step 1 — page size = 36

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-018"></a>

### PF-018 — Price filter kept after sorting by price

```
Title:        Price filter kept after sorting by price
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, sorting

Preconditions:
  A visitor who is not signed in has opened the category page with a price
  range applied.

Steps:

  ACT
  1. Sort the list by «Від найдешевших»
     Expected: The URL hash keeps both price bounds and contains
     "sort=priceAsc"; the chip is unchanged

  ASSERT
  2. Check the priced product cards in the grid
     Expected: Prices are in non-decreasing order and every price is
     between <lower> and <upper>, both ends included

Data:
  Precondition — range = lower / upper reference price (nearest-rank)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-019"></a>

### PF-019 — Price filter combined with the Brand filter

```
Title:        Price filter combined with the Brand filter
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, mobile, brand-filter

Description:
  Two filters combine as an intersection.

Preconditions:
  A visitor who is not signed in has opened the category page with a price
  range applied.

Steps:

  ARRANGE
  1. Note the count shown next to the chosen brand in the Brand filter
     Expected: The brand row reads "<Brand> (<count>)" with a count between
     2 and 36

  ACT
  2. Tick the chosen brand
     Expected: The URL hash keeps both price bounds and adds the brand
     parameter; chips for the brand and for the price are both shown; the
     number of regular product cards, priced and out of stock, equals the
     count noted in step 1

  ASSERT
  3. Check every priced product card in the grid
     Expected: Every current price is between <lower> and <upper>, both
     ends included

Data:
  Precondition — range = lower / upper reference price (nearest-rank)
  Step 1 — brand = the first listed brand whose count within the range is
           between 2 and 36 (read at run time, so all its cards fit on one
           page)

Screenshots:
  (added after review — Web + Mobile, the UI differs)

Postconditions: (empty)
```

<a id="pf-020"></a>

### PF-020 — [Web] Product counter matches the filtered result

```
Title:        [Web] Product counter matches the filtered result
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, web, counter

Description:
  The counter, the page numbers and the cards must describe the same
  result set. The counter is hidden on mobile, so this case is desktop
  only.

Preconditions:
  A visitor who is not signed in has opened the category page in a desktop
  browser; no filters are applied.

Steps:

  ACT
  1. Apply the lower and upper reference prices as a price range
     Expected: The counter reads "<N> товар", "<N> товари" or
     "<N> товарів", where N is the number of products in the filtered
     result and the word form follows the Ukrainian plural rule

  ASSERT
  2. Check the last page number under the grid
     Expected: It equals N divided by the page size, rounded up
  3. Count the regular product cards (priced and out of stock; promo tiles
     and review carousels excluded)
     Expected: The count equals the smaller of N and the page size

Data:
  Step 1 — lower / upper = lower / upper reference price (nearest-rank)
  Steps 2–3 — page size = 36

Screenshots:
  (added after review — Web)

Postconditions: (empty)
```

<a id="pf-021"></a>

### PF-021 — [Mob] Price range applied from the Filter panel

```
Title:        [Mob] Price range applied from the Filter panel
Suite:        Category Page > Price Filter

Priority:     High
Type:         Smoke
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, mobile, filter-panel

Description:
  Owns the mobile panel mechanics; the in-range check runs in the shared
  PF-003 on both mobile projects.

Preconditions:
  A visitor who is not signed in has opened the category page on a mobile
  phone; no filters are applied.

Steps:

  ARRANGE
  1. Tap «Фільтр» above the product list
     Expected: A full-screen panel titled «Фільтр» opens with a close icon
     and the «Очистити» and «Застосувати» buttons at the bottom
  2. Scroll the panel down to the «Вартість» block
     Expected: The eight presets and the «Від» / «До» fields are visible

  ACT
  3. Enter the range and apply it
     3.1. Enter the lower bound in «Від»
     3.2. Enter the upper bound in «До»
     3.3. Tap «Застосувати»
     Expected: The panel closes and the page behind it scrolls again; the
     URL hash contains "price_from=<lower>" and "price_to=<upper>"; the
     chip "від <lower> до <upper>" is shown above the grid

Data:
  Step 3.1 — lower = lower reference price (nearest-rank)
  Step 3.2 — upper = upper reference price (nearest-rank)

Screenshots:
  (added after review — Mobile)

Postconditions: (empty)
```

<a id="pf-022"></a>

### PF-022 — [Mob] «Очистити» resets the range shown in the Filter panel

```
Title:        [Mob] «Очистити» resets the range shown in the Filter panel
Suite:        Category Page > Price Filter

Priority:     Medium
Type:         Regression
Behavior:     Positive
Layer:        e2e
Automation:   To be automated
Tags:         price-filter, mobile, filter-panel

Preconditions:
  A visitor who is not signed in has opened the category page on a mobile
  phone with a price range applied.

Steps:

  ARRANGE
  1. Tap «Фільтр» and scroll to the «Вартість» block
     Expected: The panel opens; «Від» shows <lower> and «До» shows <upper>

  ACT
  2. Tap «Очистити»
     Expected: The panel closes; the price chip disappears; the URL is the
     category path without a hash

  ASSERT
  3. Tap «Фільтр» and scroll to the «Вартість» block again
     Expected: «Від» and «До» are empty

Data:
  Precondition — range = lower / upper reference price (nearest-rank)

Screenshots:
  (added after review — Mobile)

Postconditions: (empty)
```

## 4. Open questions

1. Should Enter apply the filter on desktop? Today only moving focus out of the field does. No case asserts this, because proving that something does _not_ happen needs a fixed wait.
2. Is a card priced outside the range (PB-01) a data defect, or does the filter match a different variant or warehouse price? The answer decides whether the in-range check should read the card or the catalogue data.
3. Can `data-testid` be added to the price fields, chips and counter? The fields currently have no accessible name (PB-13).
4. Is CI traffic from GitHub-hosted runners acceptable to the site's AWS WAF, or is there a test environment or an allowlist?
