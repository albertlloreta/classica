import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/unit/**/*.test.js'],
    coverage: {
      provider: 'v8',
      include: ['server/**/*.js', 'web/**/*.js'],
      // The entry point is started by the browser tests and the Docker check instead
      exclude: ['server/index.js', 'web/vendor/**'],
      reporter: ['text', 'html'],
      thresholds: { 100: true },
    },
  },
});
