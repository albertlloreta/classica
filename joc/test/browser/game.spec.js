import { expect, test } from './visitor.js';

const PAGES = [
  { path: '/joc/', title: { ca: "Endevina l'obra · Cecília", en: 'Guess the piece · Cecília' } },
  {
    path: '/joc/jugar/',
    title: {
      ca: "Juga des del mòbil · Endevina l'obra",
      en: 'Play on your phone · Guess the piece',
    },
  },
];
const HEADING = { ca: "Endevina l'obra", en: 'Guess the piece' };
const PHONE = { width: 360, height: 640 };

for (const { path, title } of PAGES) {
  for (const lang of ['ca', 'en']) {
    const other = lang === 'ca' ? 'en' : 'ca';

    test(`${path} works in ${lang}, and changing language keeps the game code`, async ({
      page,
      baseURL,
      request,
    }) => {
      const { code } = await (await request.post('/api/rooms')).json();
      const problems = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
      });
      page.on('request', (r) => {
        if (!r.url().startsWith(baseURL)) problems.push(`outside request: ${r.url()}`);
      });
      const address = { ca: `${path}#${code}`, en: `/en${path}#${code}` };

      await page.goto(address[lang]);
      await expect(page).toHaveTitle(title[lang]);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(HEADING[lang]);

      await page.locator('#idioma').click();
      await expect(page).toHaveURL(baseURL + address[other]);
      await expect(page).toHaveTitle(title[other]);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(HEADING[other]);
      expect(problems).toEqual([]);
    });

    test(`${path} fits a phone in ${lang}`, async ({ page, request }) => {
      const { code } = await (await request.post('/api/rooms')).json();
      await page.setViewportSize(PHONE);
      await page.goto(`${lang === 'en' ? '/en' : ''}${path}#${code}`);
      await expect(page.locator('#partida')).toBeVisible();
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(PHONE.width);
    });
  }
}

for (const { path } of PAGES) {
  test(`${path} explains how to play, in both languages`, async ({ page }) => {
    await page.goto('/en' + path);
    const help = page.locator('#ajuda');
    await expect(help.locator('li').first()).toBeHidden();
    await help.getByText('How to play').click();
    await expect(help.getByRole('heading', { name: 'Scoring' })).toBeVisible();
    await expect(help).toContainText('The genre: −3 points');
    await page.goto(path);
    await help.getByText("Com s'hi juga").click();
    await expect(help).toContainText('El gènere: −3 punts');
  });
}
