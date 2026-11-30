# Possible bugs — category price filter («Вартість»)

I found these items while preparing the test task (UI tests for the price filter on a category page of https://makeup.com.ua). No specification of the filter was available. So nothing below is claimed to be a bug: each item is a **possible bug**, or a question for the product team, together with the reason I think the current behaviour may be unintended.

- **Found:** 2026-11-07. **Re-checked live:** 2026-11-07.
- **Environment:** production https://makeup.com.ua/ua/, signed-out visitor, cookie notice not accepted.
  - Desktop: Chromium (Playwright), 1440×900.
  - Mobile: the same browser resized to 390×844. The tool used for the investigation (Playwright MCP) could not change the user agent, so "mobile" means a mobile viewport with a desktop user agent. Mobile items still need confirming with real device emulation (Playwright `Pixel 7` / `iPhone 13`). PB-02, PB-03 and PB-05 were since confirmed by the automated suite with real device emulation (`Pixel 7` in Chromium, `iPhone 13` in WebKit) in both categories on 2026-11-07; PB-14 was found that way.
- **Categories:** «Парфумерія» `/ua/categorys/3/` (price range 26–70300 ₴) and «Косметика для обличчя» `/ua/categorys/20273/`.
- Test-case ids (PF-xxx) refer to [test-cases.md](test-cases.md).

## Summary

| ID              | Title                                                                      | Proposed severity | Status (re-check 2026-11-07)                                                                                | Related test case(s)                                                      |
| --------------- | -------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [PB-01](#pb-01) | Card priced outside the selected range appears in the result               | Major             | Reproducible; more instances 2026-11-09 (gift sample) and 2026-11-30 (order discount)                       | every in-range check (explained outliers recorded, unexplained ones fail) |
| [PB-02](#pb-02) | Non-numeric price in the link shows «Сторінка не знайдена!»                | Major             | Reproducible (desktop); confirmed on Pixel 7 and iPhone 13 device emulation in both categories (2026-11-07) | PF-011 (`test.fail`)                                                      |
| [PB-03](#pb-03) | Inverted range («Від» > «До») lists products that contradict the chip      | Minor             | Reproducible; confirmed on Pixel 7 and iPhone 13 device emulation in both categories (2026-11-07)           | PF-008 (`test.fail`)                                                      |
| [PB-04](#pb-04) | «До» below the category's lowest price still returns products              | Minor             | Reproducible                                                                                                | PF-008 (description)                                                      |
| [PB-05](#pb-05) | Typed decimal "5.5" becomes 55                                             | Minor             | Reproducible; confirmed on Pixel 7 and iPhone 13 device emulation in both categories (2026-11-07)           | PF-010 (`test.fail`)                                                      |
| [PB-06](#pb-06) | A letter typed into a price field wipes the whole field                    | Minor             | Reproducible                                                                                                | PF-009                                                                    |
| [PB-07](#pb-07) | Negative price accepted via the link                                       | Trivial           | Reproducible                                                                                                | —                                                                         |
| [PB-08](#pb-08) | Selected preset is not indicated                                           | Minor             | Reproducible                                                                                                | PF-004                                                                    |
| [PB-09](#pb-09) | Empty result has no message                                                | Minor             | Reproducible (desktop + mobile viewport)                                                                    | PF-007                                                                    |
| [PB-10](#pb-10) | «Показати ще» does not update the URL                                      | Minor             | Reproducible                                                                                                | PF-017                                                                    |
| [PB-11](#pb-11) | Count with a minimum of 1 is higher than the unfiltered count              | Trivial           | Reproducible (difference changed from +1 to +2)                                                             | —                                                                         |
| [PB-12](#pb-12) | Cookie notice covers «Очистити» / «Застосувати» in the mobile Filter panel | Minor             | Reproducible (mobile viewport)                                                                              | PF-021, PF-022 (fixture dismisses the notice)                             |
| [PB-13](#pb-13) | Price fields have no accessible name                                       | Minor             | Reproducible                                                                                                | a11y spec (`test.fail`, `npm run test:a11y`)                              |
| [PB-14](#pb-14) | Mobile filter panel header has an empty focusable button                   | Minor             | Reproducible (Pixel 7 and iPhone 13 device emulation)                                                       | a11y spec (`test.fail`, `npm run test:a11y`)                              |

Severity scale: Blocker / Critical / Major / Minor / Trivial. These are proposals only; the product team owns the final call.

---

<a id="pb-01"></a>

## PB-01 — Card priced outside the selected range appears in the result

### Summary

With the range 500–750 ₴ applied, the first page lists a card priced 980 ₴ (old price 1371 ₴). None of that product's variants is priced inside the range, so this is either stale product data or a filter-index defect. We cannot tell which from the outside. A second instance on 2026-11-09 (a 10473 ₴ card in 1000–5000) is explained by a price the card does not show: the product's gift sample (1390 ₴). A third instance on 2026-11-30 (a 3690 ₴ card in 1750–3586) is explained by the price after an additional order discount (3405 ₴).

### Environment

Desktop, 1440×900. Category «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/#price_from=500&price_to=750
2. Wait for the list to refresh (chip «від 500 до 750», counter «2563 товари»).
3. Check the current price on every product card of the first page.

### Expected (assumed)

Every priced card shows a current price from 500 to 750 ₴. Why we assume this:

- the chip says «від 500 до 750»;
- all the other 35 cards on that page, and every card on the other pages and ranges checked (100–150, 300–350, 1000–1200, 1000–2000), are within their range;
- the filter clearly matches the _current_ (discounted) price, because discounted cards with an old price above the range are listed correctly.

### Actual

The 10th card is «Banderas King of Seduction» (`/ua/product/129533/`) at **980 ₴**. Its variants, according to the product data: 50ml 980, 100ml 803, 100ml 1105, 200ml 1082, 200ml 1156. None is within 500–750. The same card also appears for 500–800.

### Second instance (2026-11-09)

Found by CI (GitHub Actions run 42586318508, PF-004 on «Парфумерія», preset 1000–5000; all three projects and the retry). The result lists «Tiziana Terenzi Kirke» (`/ua/product/267819/`) at **10473 ₴** (old 11076 ₴). Its product data (`GET /shop/v1/products/267819/`):

- 100ml: 10473, in stock;
- 50ml (`notAvailableVariants`): price 0, not in stock;
- `promoSample` «ПРОБНИК У ПОДАРУНОК» (gift sample): **1390** — inside 1000–5000.

### Third instance (2026-11-30)

Found by CI (GitHub Actions run 46372232405; PF-003, PF-005, PF-017, PF-019 on «Парфумерія», range 1750–3586; all three projects and the retry). The result lists «Jean Paul Gaultier Le Male Le Parfum» (`/ua/product/851805/`) at **3690 ₴** (old 5160 ₴). Its product data (`GET /shop/v1/products/851805/`):

- 75ml: 3690, in stock;
- `discount` «Додаткові знижки»: «При покупці цього товару діє знижка на замовлення в розмірі 285 ₴»;
- `analytics.price` (and `analytics.variantsData.1882731_3.price`): **3405** = 3690 − 285 — inside 1750–3586.

### Suspected mechanism

The filter seems to match **any** price attached to the product, not only the price the card shows: here the gift-sample price (1390 ₴) puts a 10473 ₴ perfume into 1000–5000, and the price after an order-level discount (3405 ₴, shown nowhere on the card) puts a 3690 ₴ perfume into 1750–3586. An unavailable variant's last price may count the same way (here it is 0, so it cannot be told apart). The original 980 ₴ card in 500–750 has no price in that range at all (variants 980, 803, 1105, 1156, 1082; gift sample 1390), so that instance needs another explanation (stale index or an earlier price).

### Proposed severity

Major — the filter returns a result that contradicts the range the user chose, which damages trust in the filter.

### Bug or by design?

Is the price filter indexed by something other than the variant prices shown on the site (another warehouse, a cached price, a price before a promotion ended)? If so, which price is the source of truth? Should the price of a gift sample (or of a variant that is not in stock) put a product into a price range? Should an order-level discount that applies only at checkout?

### Impact on automation

Not marked `test.fail`: it depends on live data and on which range a test derives. The in-range check (`toHaveAllPricesWithin`) looks up every card outside the range in the product data (`GET /shop/v1/products/{id}/`, every `price.current` and plain numeric `price` except 0: variants, unavailable variants, gift / sample items, `analytics.price` after an additional order discount):

- **explained** — the product carries another price inside the range: the check does not fail; the case is recorded as a `possible bug PB-01` annotation (card, shown price, in-range hidden price and where it comes from), a JSON attachment, and a line in the CI job summary;
- **unexplained** — no such price: the check fails and the message names every such card and its price (as for the original 980 ₴ card).

### Evidence

- Screenshot (the offending card is outlined in red by the tester): `attachments/pb-01-desktop.png`
- `GET /shop/v1/categories/3/products/?priceFrom=500&priceTo=750&offset=0` → 200; the item has `price.current = 980`.
- `GET /shop/v1/products/129533/` → `variants[].price.current` = 980, 803, 1105, 1156, 1082.
- `GET /shop/v1/products/267819/` (2026-11-09) → variants 10473, `notAvailableVariants` 0, `promoSample.price.current` = 1390.
- `GET /shop/v1/products/851805/` (2026-11-30) → variants 3690, `discount` 285 ₴ on the order, `analytics.price` = 3405.

![PB-01](attachments/pb-01-desktop.png)

---

<a id="pb-02"></a>

## PB-02 — Non-numeric price in the link shows «Сторінка не знайдена!»

### Summary

If the price value in the link is not a number, the page sends `priceFrom=NaN` to the catalogue, gets 422, and then shows the 404 page «Сторінка не знайдена!» for a category that exists.

### Environment

Desktop 1440×900 and mobile viewport 390×844. Categories «Косметика для обличчя» and «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/20273/#price_from=abc (as a fresh page load, not a hash change on an already open page).

### Expected (assumed)

The category page is shown; the invalid value is ignored or rejected, and no price chip is shown. Why we assume this:

- the category exists and works without the hash;
- a typo in a shared or truncated link should not make a category look deleted (support, SEO, marketing links);
- the UI itself never lets a letter into the price fields (see PB-06).

### Actual

- The page title and heading become «Сторінка не знайдена!» with the 404 illustration and the «За красою» button.
- Network: `GET /shop/v1/categories/20273/products/?priceFrom=NaN&offset=0` → **422**, and `GET …/products/filters/?priceFrom=NaN` → **422**.

### Proposed severity

Major — an existing category becomes unreachable through a link with a damaged parameter.

### Bug or by design?

Should invalid price parameters in the URL be ignored (show the unfiltered category) or reported to the user?

### Impact on automation

PF-011 runs with `test.fail` while this is present.

### Evidence

- Screenshots: `attachments/pb-02-desktop.png`, `attachments/pb-02-mobile.png`
- 422 response body (same endpoint, `priceFrom=abc`): `{"message":"Price from must be an integer.","validation":[{"field":"price_from","message":"Price from must be an integer."}]}`

![PB-02 desktop](attachments/pb-02-desktop.png)
![PB-02 mobile](attachments/pb-02-mobile.png)

---

<a id="pb-03"></a>

## PB-03 — Inverted range («Від» > «До») lists products that contradict the chip

### Summary

A minimum above the maximum is accepted without any message. The page shows the chip «від 300 до 200» next to products priced exactly 300 ₴.

### Environment

Desktop, 1440×900. Category «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/#price_from=300&price_to=200 (or type 300 into «Від», 200 into «До», then move focus out of «До»).

### Expected (assumed)

No product satisfies "from 300 to 200", so either no cards are shown or the inverted range is prevented (a message, or swapped bounds). Why we assume this: the chip states both bounds, so every listed card should satisfy both.

### Actual

The chip reads «від 300 до 200»; the counter is «5 товарів»; all five cards are priced **300 ₴**. There is no validation message.

### Proposed severity

Minor — unusual input, but the page contradicts itself.

### Bug or by design?

What should happen when «Від» is greater than «До»: empty result, swapped bounds, or a validation message?

### Impact on automation

PF-008 runs with `test.fail` while this is present.

### Evidence

- Screenshot: `attachments/pb-03-desktop.png`
- `GET /shop/v1/categories/3/products/?priceFrom=300&priceTo=200&offset=0` → 200, `total: 5`, every `price.current = 300`.

![PB-03](attachments/pb-03-desktop.png)

---

<a id="pb-04"></a>

## PB-04 — «До» below the category's lowest price still returns products

### Summary

The lowest price in «Парфумерія» is 26 ₴. Filtering «до 25» should match nothing, but it returns 50 products priced 26 ₴. This may share a root cause with PB-03: it looks as if the upper bound is raised to at least the lower bound or the category minimum.

### Environment

Desktop, 1440×900. Category «Парфумерія».

### Steps to Reproduce

1. Read the category's lowest price: `GET /shop/v1/categories/3/products/filters/` → `price.min` (26 on 2026-11-07).
2. Open https://makeup.com.ua/ua/categorys/3/#price_to=25 (lowest price − 1).

### Expected (assumed)

No product cards, the same as the symmetric case «від» above the highest price (`#price_from=70301`), which does return an empty list.

### Actual

The chip reads «до 25»; the counter is «50 товарів»; every card is priced **26 ₴**.

### Proposed severity

Minor — edge case, but the result contradicts the chip.

### Bug or by design?

Is the upper bound deliberately raised to the category minimum? If so, should the chip show the effective value?

### Impact on automation

No separate test. It is mentioned in PF-008's description and covered by that case's `test.fail` (PB-03).

### Evidence

- Screenshot: `attachments/pb-04-desktop.png`

![PB-04](attachments/pb-04-desktop.png)

---

<a id="pb-05"></a>

## PB-05 — Typed decimal "5.5" becomes 55

### Summary

When a decimal price is typed key by key, the decimal point is dropped and the digits join up, so "5.5" becomes **55**, a value ten times larger. It is applied without any warning.

### Environment

Desktop, 1440×900. Category «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/
2. In the «Вартість» block, type `5`, `.`, `5` into «Від», one key at a time.
3. Press Tab.

### Expected (assumed)

The applied minimum is not 55: either «Від» keeps "5" (the point and what follows are rejected), or the input is rejected. Why we assume this:

- the catalogue itself accepts whole hryvnias only (`422 "Price from must be an integer."` for `500.5`);
- every price on the site is a whole number;
- silently multiplying the user's value by ten changes the result set without telling them.

### Actual

After the `.` key the field shows "5"; after the second `5` it shows **"55"**. On Tab the URL becomes `#price_from=55`, the chip reads «від 55» and the counter drops to «28533 товари».

### Proposed severity

Minor — the wrong value is visible in the field and the chip, but the user did not type it.

### Bug or by design?

How should a decimal price be handled: rejected, truncated to the whole part, or rounded?

### Impact on automation

PF-010 runs with `test.fail` while this is present. Typing must be key by key; pasting the whole value behaves differently.

### Evidence

- Screenshot (field shows 55): `attachments/pb-05-desktop.png`

![PB-05](attachments/pb-05-desktop.png)

---

<a id="pb-06"></a>

## PB-06 — A letter typed into a price field wipes the whole field

### Summary

The fields accept digits only. But a letter typed after digits clears **everything** already typed, instead of being ignored.

### Environment

Desktop, 1440×900. Category «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/
2. Type `1`, `2` into «Від» (the field shows "12").
3. Type `a`.

### Expected (assumed)

The letter is ignored and the field keeps "12". This is the common behaviour of numeric inputs, and it matches how the same field already ignores a leading "-".

### Actual

The field becomes empty. Nothing is applied: the URL has no `price_from`.

### Proposed severity

Minor — the typed value is lost, but nothing wrong is applied.

### Bug or by design?

Is clearing the field on any non-digit intentional?

### Impact on automation

None. PF-009 asserts only the safe part (no letter reaches the field, URL or chip; no 404) and passes today.

### Evidence

- Screenshot (empty «Від» after typing 12a): `attachments/pb-06-desktop.png`

![PB-06](attachments/pb-06-desktop.png)

---

<a id="pb-07"></a>

## PB-07 — Negative price accepted via the link

### Summary

The minus sign cannot be typed into the price fields, but a link with a negative minimum is accepted and displayed as is.

### Environment

Desktop, 1440×900. Category «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/#price_from=-50&price_to=100

### Expected (assumed)

The negative value is ignored or treated as no minimum, consistent with the field, which refuses "-".

### Actual

«Від» shows "-50", the chip reads «від -50 до 100», and the list is filtered («408 товарів»).

### Proposed severity

Trivial — it can only be reached by editing the URL.

### Bug or by design?

Should URL values be validated the same way as typed values?

### Impact on automation

None.

### Evidence

- Screenshot: `attachments/pb-07-desktop.png`

![PB-07](attachments/pb-07-desktop.png)

---

<a id="pb-08"></a>

## PB-08 — Selected preset is not indicated

### Summary

After a preset such as «500 ₴ - 750 ₴» is clicked, the preset looks exactly like the other seven.

### Environment

Desktop, 1440×900 (the mobile panel uses the same component). Category «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/
2. In «Вартість», click «500 ₴ - 750 ₴».

### Expected (assumed)

The chosen preset is highlighted (or marked `aria-pressed`), as is usual for selectable options. On this site the selected sort option already gets a check mark.

### Actual

All eight presets keep the same colour (`rgb(114, 113, 120)`), weight (400) and background, and none has `aria-pressed`. The range is visible only in the fields and the chip.

### Proposed severity

Minor — UX and accessibility.

### Bug or by design?

Is the lack of a selected state intentional?

### Impact on automation

None (PF-004 checks the fields, chip and cards).

### Evidence

- Screenshot after the click: `attachments/pb-08-desktop.png`

![PB-08](attachments/pb-08-desktop.png)

---

<a id="pb-09"></a>

## PB-09 — Empty result has no message

### Summary

When no product matches, the grid is simply empty. On desktop only «0 товарів» is shown; on mobile (where the counter is hidden) only the chip is shown.

### Environment

Desktop 1440×900 and mobile viewport 390×844. Category «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/#price_from=70301 (category highest price + 1).

### Expected (assumed)

A short "nothing found" message with a hint to widen or reset the range, which is common e-commerce practice for empty filter results.

### Actual

- Desktop: chip «від 70301», «Зняти фільтри», «0 товарів», an empty grid, no pagination.
- Mobile viewport: only the chip «від 70301» above an empty area.

### Proposed severity

Minor — UX; on mobile the page looks broken.

### Bug or by design?

Is there a designed empty state for filtered lists?

### Impact on automation

None. PF-007 asserts no cards, no pagination, and the chip.

### Evidence

- Screenshots: `attachments/pb-09-desktop.png`, `attachments/pb-09-mobile.png`

![PB-09 desktop](attachments/pb-09-desktop.png)
![PB-09 mobile](attachments/pb-09-mobile.png)

---

<a id="pb-10"></a>

## PB-10 — «Показати ще» does not update the URL

### Summary

With a filter applied, the page numbers write `offset` into the URL hash, but «Показати ще» does not. After a reload or when the link is shared, the appended cards are gone.

### Environment

Desktop, 1440×900. Categories «Парфумерія» and «Косметика для обличчя».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/#price_from=500&price_to=750
2. Click «Показати ще».

### Expected (assumed)

The URL reflects the loaded state, consistent with how the page numbers already behave (`#…&offset=36`).

### Actual

The grid grows from 36 to 72 cards; the URL stays `#price_from=500&price_to=750`. In the page list only «2» is marked active, although pages 1 and 2 are both shown.

### Proposed severity

Minor — the state is lost on reload or Back.

### Bug or by design?

Is «Показати ще» meant to be a transient "infinite scroll" without a URL state?

### Impact on automation

None. PF-017 asserts the cards and chip, not the URL offset.

### Evidence

- Screenshot: `attachments/pb-10-desktop.png`

![PB-10](attachments/pb-10-desktop.png)

---

<a id="pb-11"></a>

## PB-11 — Count with a minimum of 1 is higher than the unfiltered count

### Summary

A price filter that excludes nothing (a minimum of 1 ₴, or a negative minimum) returns more products than the unfiltered category counter shows.

### Environment

Desktop, 1440×900. Category «Парфумерія». Checked through the catalogue responses the page itself uses.

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/ and note the counter (`28593 товари` on the re-check).
2. Compare it with `GET /shop/v1/categories/3/products/?priceFrom=1&offset=0` → `total`.

### Expected (assumed)

A filter that removes nothing gives the same count as no filter. A count can only shrink when a filter is added.

### Actual

- Unfiltered: counter 28593 (`availableCount` 28593, `total` 45688).
- `priceFrom=1` (and `priceFrom=-100`): `total` = `availableCount` = **28595**, i.e. 2 more.
- On the first check the difference was +1 (28592 vs 28593).
- `priceFrom=0` behaves as no filter.

### Proposed severity

Trivial — a small count inconsistency, probably products whose availability is computed differently in the two queries.

### Bug or by design?

Which products are counted with a price filter but not without one?

### Impact on automation

None. The counter oracle in PF-020 uses the response for the same filtered state.

### Evidence

Response fields listed above (no screenshot; this is a data comparison).

---

<a id="pb-12"></a>

## PB-12 — Cookie notice covers «Очистити» / «Застосувати» in the mobile Filter panel

### Summary

On a phone-sized screen, until the cookie notice is accepted it sits on top of the Filter panel's bottom buttons.

### Environment

Mobile viewport 390×844 (desktop user agent). Category «Парфумерія».

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/ in a new session (the cookie notice is shown).
2. Tap «Фільтр».

### Expected (assumed)

The panel's action buttons are reachable: the notice either sits above the panel or the panel sits above the notice.

### Actual

The notice (y 647–844) overlaps the panel's button bar (y 763–844). The element at the centre of both «Застосувати» and «Очистити» is the notice's «Погоджуюсь» button.

### Proposed severity

Minor — first-time visitors must accept cookies before they can apply or clear filters on mobile.

### Bug or by design?

Is forcing the cookie decision first intentional?

### Impact on automation

None; the test fixture dismisses the notice before every test.

### Evidence

- Screenshot: `attachments/pb-12-mobile.png`

![PB-12](attachments/pb-12-mobile.png)

---

<a id="pb-13"></a>

## PB-13 — Price fields have no accessible name

### Summary

The «Від» and «До» labels sit outside the `<label>` element, so screen readers announce two unnamed text boxes. Icon fonts also leak into button names (for example the mobile close button is named `makeup-close-light-outline`).

### Environment

Desktop, 1440×900 (accessibility tree via Playwright). The same markup is used on mobile.

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/
2. Inspect the accessibility tree of the «Вартість» block.

### Expected (assumed)

Each field has an accessible name («Від» / «До»), per basic WCAG labelling (1.3.1, 4.1.2).

### Actual

The accessibility tree shows `text: Від`, `textbox` (no name), `text: До`, `textbox` (no name). The inputs have no `aria-label`, `name` or `placeholder`.

### Proposed severity

Minor — accessibility.

### Bug or by design?

Can the labels be connected to the inputs (and test ids added)?

### Impact on automation

Tests locate the fields by their container rather than by label. The accessibility spec (`npm run test:a11y`) treats these two inputs as known PB-13 nodes and asserts the assumed behaviour in a separate `test.fail` test.

### Evidence

- Accessibility snapshot of the `PriceSelector__fields` block, 2026-11-07.

---

<a id="pb-14"></a>

## PB-14 — Mobile filter panel header has an empty focusable button

### Summary

The header of the mobile «Фільтр» panel contains two buttons. The first one has no text, no icon and no `aria-label`, and is 16×0 px, so it is invisible but still a focusable button. Screen readers announce it as an unnamed "button", and keyboard users land on it.

### Environment

Playwright device emulation: `mobile-android` (Chromium, `Pixel 7`) and `mobile-ios` (WebKit, `iPhone 13`). Categories «Парфумерія» and «Косметика для обличчя». Found by the accessibility scan (axe-core, WCAG 2.0/2.1 A and AA) on 2026-11-07; re-checked 2026-11-07.

### Steps to Reproduce

1. Open https://makeup.com.ua/ua/categorys/3/ on a phone (or with device emulation).
2. Tap «Фільтр».
3. Inspect the buttons in the panel header (`ModalHeader__header`), or run axe on the open panel.

### Expected (assumed — no specification)

Every button in the panel header has an accessible name (WCAG 4.1.2 Name, Role, Value), or an element that is not meant to be used is not rendered as a button (removed, or hidden from assistive technology and taken out of the tab order). Why we assume this: the button has no visible content and no action a user could expect from it.

### Actual

- First header button: `<button class="Button__button ModalHeader__button" type="button"></button>`, size 16×0 px, `display: flex`, `visibility: visible`; axe rule `button-name` (critical).
- Note (same header, not a separate possible bug): the close button's accessible name is the icon-font ligature `makeup-close-light-outline`, so a screen reader reads out the icon name instead of "Закрити". axe does not report it, because the name is not empty.

### Proposed severity

Minor — accessibility; no impact for sighted mouse or touch users.

### Bug or by design?

Is the empty button a placeholder (for example a "back" slot used by other modals)? If so, can it be left out when empty, and can the close button get a proper name?

### Impact on automation

The accessibility spec treats this node as known PB-14 in the panel scan, and a mobile-only `test.fail` test asserts that every button in the panel header has an accessible name.

### Evidence

- axe result of the open panel (`axe-results.json` attached to the a11y scan test), rule `button-name`, node `ModalHeader__button`.

---

## Observations (not bugs)

Listed for completeness; they are UX or implementation notes, not claims of defects.

- The block is labelled «Вартість», not «Ціна» as in the task description.
- A typed value is applied only when the field loses focus; **Enter does nothing** on desktop, and there is no apply button.
- Typing a full range on desktop applies twice: the minimum alone, then minimum + maximum.
- In the mobile Filter panel a typed value is applied as soon as the field loses focus. So the close icon does not discard changes, and «Застосувати» mainly closes the panel.
- On mobile the product counter and «Зняти фільтри» are hidden, and the «Фільтр» button shows no count of active filters.
- The eight presets are fixed (50 … 5000 ₴) and do not depend on the category's own price range.
- Leading zeros are removed ("0070" → "70"), so a minimum of 0 cannot be typed. A 14-digit value is accepted; a 21-digit value clears the field.
- With a filter in the link, the server first renders the unfiltered list and the filtered one replaces it a moment later.
- When sorted by price, the sponsored cards that open the default list are not shown.
- The category page HTML is about 4.5 MB.
- The filter state lives in the URL hash (`#price_from=…&price_to=…`), which the server never sees.
