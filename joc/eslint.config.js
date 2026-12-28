import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      'web/vendor/',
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
  {
    files: [
      'web/**',
      'test/browser/**',
      'test/pages.js',
      'test/youtube.js',
      'test/unit/{page,laptop,phone,blocked,combobox,guess,player,awake,answer,ranking,help,custom}.test.js',
    ],
    languageOptions: { globals: globals.browser },
  },
  // From the site's i18n.js
  { files: ['web/en-joc.js'], languageOptions: { globals: { EN: 'writable' } } },
];
