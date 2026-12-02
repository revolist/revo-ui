import parser from '@typescript-eslint/parser';

const sizeRules = {
  'max-lines': ['warn', { max: 350, skipBlankLines: true, skipComments: true }],
  'max-lines-per-function': [
    'warn',
    { max: 60, skipBlankLines: true, skipComments: true, IIFEs: true },
  ],
  'max-statements': ['warn', 25],
  'max-params': ['warn', 5],
  'max-depth': ['warn', 3],
  'max-nested-callbacks': ['warn', 3],
  complexity: ['warn', { max: 12, variant: 'modified' }],
};

const testFiles = [
  '**/*.{test,spec,bench}.{js,jsx,mjs,cjs,ts,tsx,mts,cts}',
  '**/{tests,test,__tests__}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}',
];

export default [
  {
    name: 'readability/ignores',
    ignores: [
      'docs/api/**',
      'package/component-controls/**',
      'package/angular-components/**',
      'package/svelte-entries/**',
      'package/svelte/**',
      'package/svelte.ts',
      'package/svelte-adapter.models.ts',
      '**/dist/**',
      '**/dist-*/**',
      '**/vendor/**',
      '**/generated/**',
      '**/.generated/**',
      '**/.astro/**',
      '**/.angular/**',
      '**/.vite/**',
      '**/.turbo/**',
      '**/.nuxt/**',
      '**/.output/**',
      '**/.next/**',
      '**/.svelte-kit/**',
      '**/coverage/**',
      '**/test-results/**',
      '**/playwright-report/**',
      '**/.artifacts/**',
      '**/artifacts/**',
      '**/out-tsc/**',
      '**/angular-preview/**',
      '**/built-consumer/**',
      '**/output/**',
      '**/outputs/**',
      '**/fixtures/**',
      '**/test-fixtures/**',
      '**/api-snapshots/**',
      '**/*.d.{ts,mts,cts}',
      '**/*.min.js',
      '**/*.snap',
    ],
  },
  {
    name: 'readability/source',
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: {
      ecmaVersion: 'latest',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      ...sizeRules,
      curly: ['warn', 'all'],
      'no-nested-ternary': 'warn',
      'no-unneeded-ternary': 'warn',
      'no-else-return': ['warn', { allowElseIf: true }],
      'no-lonely-if': 'warn',
      'no-multi-assign': 'warn',
      'no-var': 'warn',
      'prefer-const': 'warn',
    },
  },
  {
    name: 'readability/typescript',
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: { parser },
  },
  {
    name: 'readability/tests',
    files: testFiles,
    // A complete regression scenario should stay together.
    rules: Object.fromEntries(
      Object.keys(sizeRules).map((rule) => [rule, 'off']),
    ),
  },
];
