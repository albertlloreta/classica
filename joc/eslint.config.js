import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      'node_modules/',
      'coverage/',
      'reports/',
      '.stryker-tmp/',
      'test-results/',
      'playwright-report/',
    ],
  },
  js.configs.recommended,
  { files: ['server/**', 'test/**', '*.config.js'], languageOptions: { globals: globals.node } },
  { files: ['web/**', 'test/browser/**'], languageOptions: { globals: globals.browser } },
];
