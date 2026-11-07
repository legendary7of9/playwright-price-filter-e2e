/**
 * Catalogue API settings shared by the read-only client (src/api/CatalogApi.ts).
 *
 * Language: the page's own catalogue requests send `Accept-Language: uk` (checked 2026-11-07).
 * Without it the API answers in Russian (e.g. «Группа товара »), so names read from the API would
 * not match the UA page.
 */
export const CATALOG_LANGUAGE = 'uk'

/**
 * Brand is the companion filter group (docs/test-cases.md, in scope: "combination with the Brand
 * filter"). The group is found by its UA name; its numeric id (2243 on 2026-11-07) is read at
 * run time.
 */
export const BRAND_GROUP_NAME = 'Бренд'
