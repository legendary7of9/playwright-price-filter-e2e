// @ts-check
import js from '@eslint/js'
import playwright from 'eslint-plugin-playwright'
import tseslint from 'typescript-eslint'

const noAssertionsInLayer = {
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          name: '@playwright/test',
          importNames: ['expect'],
          message: 'Pages, components and flows never assert. Assertions belong in specs.',
        },
      ],
      patterns: [
        {
          group: ['**/expect/**'],
          message: 'Pages, components and flows never assert. Assertions belong in specs.',
        },
      ],
    },
  ],
}

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'blob-report/**',
      '*.cjs',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // Playwright fixtures use an empty destructuring pattern when they need no dependencies.
      'no-empty-pattern': 'off',
    },
  },
  // Playwright rules for everything that drives a browser.
  {
    files: ['tests/**/*.spec.ts', 'fixtures/**/*.ts', 'src/**/*.ts'],
    plugins: { playwright },
    rules: {
      'playwright/no-wait-for-timeout': 'error',
      'playwright/missing-playwright-await': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-eval': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/prefer-web-first-assertions': 'error',
    },
  },
  // Spec-only rules.
  {
    files: ['tests/**/*.spec.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
      'playwright/expect-expect': [
        'error',
        { assertFunctionNames: ['expect', 'expect.soft', 'expect.poll'] },
      ],
      'playwright/no-conditional-in-test': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/valid-title': ['error', { disallowedWords: [] }],
    },
  },
  // Pages, components and flows: no assertions.
  {
    files: ['src/pages/**/*.ts', 'src/components/**/*.ts', 'src/flows/**/*.ts'],
    rules: noAssertionsInLayer,
  },
  // Unit tests (Vitest) and plain config files: no type-aware Playwright rules.
  {
    files: ['tests/unit/**/*.ts', 'eslint.config.mjs', 'vitest.config.mts'],
    rules: {
      '@typescript-eslint/no-unsafe-call': 'off',
    },
  },
  {
    files: ['eslint.config.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },
)
