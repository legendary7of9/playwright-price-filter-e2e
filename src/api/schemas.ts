import { z } from 'zod'

/**
 * Contracts of the catalogue endpoints the category page itself calls (observed 2026-11-07).
 * Only the fields the tests rely on are declared; unknown fields are allowed (`z.looseObject`),
 * so an additive API change does not break the suite, while a removed or retyped field does.
 */

export const PriceSchema = z.looseObject({
  currency: z.string(),
  current: z.number().int(),
  old: z.number().int().nullish(),
})

export const ProductItemSchema = z.looseObject({
  type: z.literal('product'),
  id: z.number().int(),
  title: z.string(),
  inStock: z.boolean(),
  price: PriceSchema.nullish(),
  brand: z.looseObject({ id: z.number().int(), title: z.string() }).nullish(),
  /** Present on sponsored placements («Спонсоровано»). */
  ads: z.unknown().optional(),
})
export type ProductItem = z.infer<typeof ProductItemSchema>

/** Promo tiles ("action") and review carousels ("quote-slider") share the list with products. */
const OtherListItemSchema = z.looseObject({
  type: z.string().refine((type) => type !== 'product', 'product items must match ProductItem'),
})

export const ProductListItemSchema = z.union([ProductItemSchema, OtherListItemSchema])

export const ProductListResponseSchema = z.looseObject({
  type: z.literal('products-list'),
  products: z.array(ProductListItemSchema),
  perPage: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  offset: z.number().int().nonnegative(),
  /** What the desktop counter shows. Equals `total` once a price filter is applied. */
  availableCount: z.number().int().nonnegative(),
})
export type ProductListResponse = z.infer<typeof ProductListResponseSchema>

export const PricePresetSchema = z.looseObject({
  from: z.number().int().optional(),
  to: z.number().int().optional(),
})

export const PriceFilterSchema = z.looseObject({
  name: z.string(),
  options: z.array(PricePresetSchema),
  /** Category's lowest price when no price filter is applied (echoes `from` otherwise). */
  min: z.number().int(),
  /** Category's highest price when no price filter is applied (echoes `to` otherwise). */
  max: z.number().int(),
  currency: z.string(),
  from: z.number().int().optional(),
  to: z.number().int().optional(),
})

export const FilterOptionSchema = z.looseObject({
  id: z.number().int(),
  name: z.string(),
  total: z.number().int().nonnegative().optional(),
  selected: z.boolean().optional(),
})

export const FilterGroupSchema = z.looseObject({
  id: z.number().int(),
  name: z.string(),
  options: z.array(FilterOptionSchema),
})

export const FiltersResponseSchema = z.looseObject({
  filters: z.array(FilterGroupSchema),
  price: PriceFilterSchema,
})
export type FiltersResponse = z.infer<typeof FiltersResponseSchema>

/** Narrows a list item to a regular product. */
export function isProduct(item: z.infer<typeof ProductListItemSchema>): item is ProductItem {
  return item.type === 'product'
}

/** Number of regular products (priced and out of stock) in a product-list response. */
export function countProducts(response: ProductListResponse): number {
  return response.products.filter(isProduct).length
}

/**
 * Product details (GET /shop/v1/products/{id}/). Permissive: only id and title are required, the
 * rest (variants, notAvailableVariants, promoSample, …) passes through for generic price walks.
 */
export const ProductDetailsSchema = z.looseObject({
  id: z.number().int(),
  title: z.string(),
})
export type ProductDetails = z.infer<typeof ProductDetailsSchema>
