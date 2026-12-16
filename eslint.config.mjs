import tseslint from 'typescript-eslint';
import next from '@next/eslint-plugin-next';
import { fileURLToPath } from 'node:url';

const webRoot = fileURLToPath(new URL('./apps/web/', import.meta.url));

// This initial lint profile catches dangerous constructs and unreachable code.
// It deliberately does not claim complete React, accessibility or style coverage.
export default [
  { ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**', '**/test-results/**'] },
  {
    files: ['apps/api/src/**/*.ts', 'apps/web/app/**/*.{ts,tsx}', 'apps/web/components/**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      'no-debugger': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-unreachable': 'error',
      'no-constant-condition': ['error', { checkLoops: false }],
    },
  },
  {
    files: ['apps/web/app/**/*.{ts,tsx}'],
    plugins: { '@next/next': next },
    settings: { next: { rootDir: webRoot } },
    rules: { ...next.configs.recommended.rules, '@next/next/no-html-link-for-pages': ['error', `${webRoot}/app`] },
  },
];
