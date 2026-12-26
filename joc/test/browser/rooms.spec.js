// A laptop and a phone in the same game, each in its own language
import { expect, test } from './visitor.js';

const TEXTS = {
  ca: {
    path: '',
    join: "Uneix-m'hi",
    leave: 'Surt de la partida',
    phones: (n) => `Mòbils connectats: ${n}`,
    who: (code, n) => `Partida ${code} · Mòbil ${n}`,
    connected: "L'ordinador està connectat.",
    lost: "S'ha perdut el contacte amb l'ordinador. Comprova que tingui la pàgina oberta.",
    notFound: 'No hi ha cap partida amb aquest codi.',
  },
  en: {
    path: '/en',
    join: 'Join',
    leave: 'Leave the game',
    phones: (n) => `Phones connected: ${n}`,
    who: (code, n) => `Game ${code} · Phone ${n}`,
    connected: 'The computer is connected.',
    lost: 'Lost contact with the computer. Check that its page is open.',
    notFound: 'There is no game with this code.',
  },
};

async function openLaptop(browser, lang) {
  const page = await (await browser.newContext()).newPage();
  await page.goto(`${TEXTS[lang].path}/joc/`);
  await expect(page.locator('#codi')).toHaveText(/^[A-Z]{4}$/);
  return { page, code: await page.locator('#codi').textContent() };
}

async function openPhone(browser, lang, hash = '') {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 } });
  const page = await context.newPage();
  await page.goto(`${TEXTS[lang].path}/joc/jugar/${hash}`);
  return page;
}

for (const [laptopLang, phoneLang] of [
  ['ca', 'en'],
  ['en', 'ca'],
]) {
  const onLaptop = TEXTS[laptopLang];
  const onPhone = TEXTS[phoneLang];

  test(`a laptop in ${laptopLang} and a phone in ${phoneLang}`, async ({ browser }) => {
    const { page: laptop, code } = await openLaptop(browser, laptopLang);
    await expect(laptop.locator('#mobils')).toHaveText(onLaptop.phones(0));
    await expect(laptop.locator('#qr svg')).toBeVisible();

    // By typing the code
    const phone = await openPhone(browser, phoneLang);
    await phone.locator('#codi').fill(code.toLowerCase());
    await phone.getByRole('button', { name: onPhone.join }).click();
    await expect(phone.locator('#qui')).toHaveText(onPhone.who(code, 1));
    await expect(phone.locator('#ordinador')).toHaveText(onPhone.connected);
    await expect(laptop.locator('#mobils')).toHaveText(onLaptop.phones(1));

    // With the code in the address, as the QR code has it
    const second = await openPhone(browser, phoneLang, `#${code}`);
    await expect(second.locator('#qui')).toHaveText(onPhone.who(code, 2));
    await expect(laptop.locator('#mobils')).toHaveText(onLaptop.phones(2));

    // Both return to the same game
    await phone.reload();
    await expect(phone.locator('#qui')).toHaveText(onPhone.who(code, 1));
    await laptop.reload();
    await expect(laptop.locator('#codi')).toHaveText(code);

    await second.getByRole('button', { name: onPhone.leave }).click();
    await expect(second.locator('#entrada')).toBeVisible();
    await expect(laptop.locator('#mobils')).toHaveText(onLaptop.phones(1));

    // Changing language stays in the game
    await phone.locator('#idioma').click();
    await expect(phone.locator('#qui')).toHaveText(onLaptop.who(code, 1));
    await phone.locator('#idioma').click();

    await laptop.close();
    await expect(phone.locator('#ordinador')).toHaveText(onPhone.lost, { timeout: 15_000 });
  });

  test(`a wrong code in ${phoneLang}`, async ({ browser }) => {
    const phone = await openPhone(browser, phoneLang, '#XXX');
    await expect(phone.locator('#problema')).toHaveText(onPhone.notFound);
    await expect(phone.locator('#codi')).toHaveValue('XXX');
  });
}
