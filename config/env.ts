import { z } from 'zod'

import { CATEGORY_KEYS, type CategoryKey } from './categories'

/**
 * Environment contract, validated once at import time.
 *
 * A wrong value fails fast with a readable message instead of surfacing later as `undefined`
 * deep inside a test. `.env` is loaded by playwright.config.ts before this module is imported.
 */
const EnvSchema = z.object({
  BASE_URL: z.url().default('https://makeup.com.ua'),
  CATEGORY: z
    .enum(CATEGORY_KEYS as [CategoryKey, ...CategoryKey[]])
    .optional()
    .describe('Run category-driven specs for this category only'),
  WORKERS: z.coerce.number().int().min(1).max(2).default(2),
  CI: z
    .string()
    .optional()
    .transform((value) => value === 'true' || value === '1'),
  A11Y: z
    .string()
    .optional()
    .transform((value) => value === 'true' || value === '1'),
})

export type Env = z.infer<typeof EnvSchema>

function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = EnvSchema.safeParse(source)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid environment variables:\n${details}`)
  }
  return result.data
}

export const ENV: Env = parseEnv(process.env)
