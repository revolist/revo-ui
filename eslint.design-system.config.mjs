import parser from '@typescript-eslint/parser';
import revoUi from './scripts/design-system-lint.mjs';

// Explicit opt-in; the root readability audit and package build are unchanged.
export default [
  {
    name: 'revo-ui/design-system-ignores',
    ignores: [
      'package/**',
      'internal/**',
      '**/{tests,test,__tests__,fixtures,generated,dist,dist-*,node_modules}/**',
      '**/*.{test,spec,bench}.{jsx,tsx}',
    ],
  },
  {
    name: 'revo-ui/application-jsx',
    files: ['src/**/*.{jsx,tsx}', 'examples/**/*.{jsx,tsx}'],
    languageOptions: {
      parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'revo-ui': revoUi },
    rules: {
      'revo-ui/prefer-shared-controls': ['error', { adapter: 'preact' }],
    },
  },
  {
    name: 'revo-ui/react-starter-jsx',
    files: ['examples/**/*.{jsx,tsx}'],
    rules: {
      'revo-ui/prefer-shared-controls': ['error', { adapter: 'react' }],
    },
  },
];
