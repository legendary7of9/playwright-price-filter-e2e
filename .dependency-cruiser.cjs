/**
 * Architecture rules (run with `npm run deps`, part of `npm run validate`).
 *
 *   tests/        → fixtures/ only (unit tests: src/utils, src/data)
 *   fixtures/     → src/, config/
 *   src/flows     → src/pages, src/components, src/network, src/api, src/utils, config/
 *   src/pages     → src/components, src/utils, config/
 *   src/utils     → nothing internal, no Playwright (pure)
 *   src/data      → src/utils only, no Playwright (pure)
 *   config/       → config/ only, no Playwright
 */
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular imports make initialisation order unpredictable.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'config-is-pure',
      severity: 'error',
      comment: 'config/ holds constants and env parsing only.',
      from: { path: '^config/' },
      to: { path: ['^(src|fixtures|tests|playwright-config)/', '@playwright/test', 'playwright'] },
    },
    {
      name: 'utils-and-data-are-pure',
      severity: 'error',
      comment: 'src/utils and src/data are pure functions: no Playwright, no other layers.',
      from: { path: '^src/(utils|data)/' },
      to: {
        path: [
          '@playwright/test',
          '^playwright',
          '^src/(api|components|expect|flows|network|pages)/',
          '^(fixtures|tests)/',
        ],
      },
    },
    {
      name: 'e2e-specs-only-via-fixtures',
      severity: 'error',
      comment: 'Specs get pages, flows and data through fixtures/index.ts.',
      from: { path: '^tests/', pathNot: '^tests/unit/' },
      to: { path: ['^(src|config|playwright-config)/', '^fixtures/(?!index\\.ts$)'] },
    },
    {
      name: 'unit-tests-only-pure-code',
      severity: 'error',
      comment: 'Unit tests cover pure logic; browser code is covered by specs.',
      from: { path: '^tests/unit/' },
      to: { path: ['^src/(?!utils/|data/)', '^(fixtures|config)/', '@playwright/test'] },
    },
    {
      name: 'src-does-not-know-fixtures-or-tests',
      severity: 'error',
      from: { path: '^src/' },
      to: { path: '^(fixtures|tests|playwright-config)/' },
    },
    {
      name: 'pages-and-components-do-not-act',
      severity: 'error',
      comment: 'Pages and components are locators only: no flows, no network waits, no API.',
      from: { path: '^src/(pages|components)/' },
      to: { path: '^src/(flows|network|api|expect)/' },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      from: {
        orphan: true,
        pathNot: ['\\.d\\.ts$', '\\.(spec|test)\\.ts$', '(^|/)\\.[^/]+\\.(js|cjs|mjs|json)$'],
      },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '^(playwright-report|test-results|blob-report)/' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
}
