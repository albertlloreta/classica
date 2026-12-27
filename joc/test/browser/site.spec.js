import { expect, test } from '@playwright/test';

// Every page is checked in Catalan and English. Outside services such as YouTube are blocked,
// so that the result depends on this repository only.
const PAGES = [
  { name: 'home', path: '/', title: { ca: /Arxiu sonor/, en: /sound archive/ } },
  { name: 'radio', path: '/radio/', title: { ca: /Ràdio · Cecília/, en: /Radio · Cecília/ } },
];

for (const { name, path, title } of PAGES) {
  for (const lang of ['ca', 'en']) {
    test(`${name} page works in ${lang}`, async ({ page, baseURL }) => {
      const problems = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('response', (r) => {
        if (r.url().startsWith(baseURL) && r.status() >= 400)
          problems.push(`${r.status()} ${r.url()}`);
      });
      await page.route(
        (url) => url.origin !== baseURL,
        (route) => route.abort(),
      );

      await page.goto((lang === 'en' ? '/en' : '') + path);
      await expect(page).toHaveTitle(title[lang]);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);

      // The language link leads to the same page in the other language, and back
      await page.locator('#idioma').click();
      const other = lang === 'en' ? 'ca' : 'en';
      await expect(page).toHaveTitle(title[other]);
      await expect(page.locator('html')).toHaveAttribute('lang', other);
      expect(problems).toEqual([]);
    });
  }
}
