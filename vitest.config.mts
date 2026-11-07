import { defineConfig } from 'vitest/config'

// Unit tests cover pure logic only (parsing, percentiles, URL matching).
// Browser specs live in tests/**/*.spec.ts and are run by Playwright.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
})
