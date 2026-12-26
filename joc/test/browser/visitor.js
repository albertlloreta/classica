// Each test is a different visitor for the server, which limits what each visitor can do per minute
import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const test = base.extend({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires this form
  extraHTTPHeaders: async ({}, use, { testId }) => use({ 'X-Forwarded-For': testId }),
});
