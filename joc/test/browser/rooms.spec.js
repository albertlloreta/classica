// A laptop and a phone in the same game, each in its own language
import { loadPieces } from '../../server/pieces.js';
import { listTitles } from '../../server/titles.js';
import { valueIn } from '../../web/shared/custom.js';
import { looksSame } from '../../web/shared/rules.js';
import { createIndex, findWorks } from '../../web/shared/titles.js';
import { siteRoot } from '../texts.js';
import { expect, test } from './visitor.js';

const pieces = loadPieces(siteRoot());
// Games are easy unless the laptop chooses otherwise
const easy = pieces.filter(({ level }) => level === 'easy');
const index = createIndex(listTitles(easy), {});

/** What to type to find the work that has a video, or null if the search has too many like it */
function howToFind(video, lang) {
  const { recordings } = pieces.find((piece) =>
    piece.recordings.some(({ videos }) => videos[0] === video),
  );
  const { title, composer, catalogue, period: exact } = recordings[0].answer;
  const period = valueIn('period', exact, { oneRomantic: true }); // as in every easy game
  const words = `${title[lang]} ${composer} ${catalogue}`;
  const { found } = findWorks(index.values(), words, lang);
  const position = found.findIndex((work) => looksSame(work, recordings[0].answer));
  const wrong = composer === 'Johann Sebastian Bach' ? 'eroica' : 'bwv988';
  return position < 0 ? null : { words, position, title: title[lang], period, wrong };
}

const TEXTS = {
  ca: {
    path: '',
    join: "Uneix-m'hi",
    leave: 'Surt de la partida',
    phones: (n) => `Mòbils connectats: ${n}`,
    who: (code, n) => `Partida ${code} · Mòbil ${n}`,
    saveName: 'Desa el nom',
    playerScore: (name) => `${name} · Punts: 0`,
    stillPlaying: (name) => `${name} · Punts: 0 · encara juga`,
    nextNow: 'Següent, sense esperar els altres',
    silent: "Clica «Activa el so» a l'ordinador.",
    found: 'Variacions Goldberg',
    chosen: 'Has triat: Variacions Goldberg (Johann Sebastian Bach · BWV 988)',
    turnOn: 'Activa el so',
    ready: "L'ordinador està a punt.",
    playing: 'Sona una obra. Quina és?',
    failed: /^L'ordinador no ha pogut reproduir/,
    hidden: /^La pàgina del joc no es veu/,
    start: 'Comença',
    next: 'Següent',
    replay: 'Torna-la a posar',
    giveUp: 'Em rendeixo',
    guess: 'Endevina',
    wrong: 'Equivocat: ',
    right: 'Encertat: ',
    know: 'Ja saps: ',
    hints: 'No la saps?',
    region: 'Alemanya/Àustria/Suïssa',
    first: 'Intent 1 de 10',
    score: /^Obra \d de 10 · Punts: (1[1-9]|2[01])$/,
    second: 'Intent 2 de 10',
    won: /^L'has encertada! Punts: (1[1-9]|2[01])$/,
    gone: 'Aquesta vegada no. La resposta era:',
    lost: "S'ha perdut el contacte amb l'ordinador. Comprova que tingui la pàgina oberta.",
    notFound: 'No hi ha cap partida amb aquest codi.',
  },
  en: {
    path: '/en',
    join: 'Join',
    leave: 'Leave the game',
    phones: (n) => `Phones connected: ${n}`,
    who: (code, n) => `Game ${code} · Phone ${n}`,
    saveName: 'Save the name',
    playerScore: (name) => `${name} · Points: 0`,
    stillPlaying: (name) => `${name} · Points: 0 · still playing`,
    nextNow: 'Next, without waiting for the others',
    silent: 'Click “Turn on the sound” on the computer.',
    found: 'Goldberg Variations',
    chosen: 'You chose: Goldberg Variations (Johann Sebastian Bach · BWV 988)',
    turnOn: 'Turn on the sound',
    ready: 'The computer is ready.',
    playing: 'A piece is playing. What is it?',
    failed: /^The computer couldn't play/,
    hidden: /^The game's page can't be seen/,
    start: 'Start',
    next: 'Next',
    replay: 'Play it again',
    giveUp: 'Give up',
    guess: 'Guess',
    wrong: 'Wrong: ',
    right: 'Right: ',
    know: 'You know: ',
    hints: "Don't know it?",
    region: 'Americas',
    first: 'Guess 1 of 10',
    score: /^Piece \d of 10 · Points: (1[1-9]|2[01])$/,
    second: 'Guess 2 of 10',
    won: /^You got it! Points: (1[1-9]|2[01])$/,
    gone: 'Not this time. The answer was:',
    lost: 'Lost contact with the computer. Check that its page is open.',
    notFound: 'There is no game with this code.',
  },
};

// Takes the place of YouTube's script, so that the tests do not depend on the network
function standIn() {
  window.played = [];
  window.YT = {
    Player: class {
      constructor(id, { width, height, events }) {
        const frame = Object.assign(document.createElement('iframe'), { id, width, height });
        document.getElementById(id).replaceWith(frame);
        window.youtube = events;
        setTimeout(events.onReady);
      }
      loadVideoById(video) {
        window.played.push(video);
        setTimeout(() => {
          if (window.failing) window.youtube.onError({ data: 150 });
          else window.youtube.onStateChange({ data: 1 });
        });
      }
      stopVideo() {}
      isMuted() {
        return false;
      }
      getVolume() {
        return 50;
      }
    },
  };
  window.onYouTubeIframeAPIReady();
}

async function openLaptop(browser, lang) {
  const page = await (await browser.newContext()).newPage();
  await page.route('https://www.youtube.com/iframe_api', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: `(${standIn})()` }),
  );
  await page.goto(`${TEXTS[lang].path}/joc/`);
  await expect(page.locator('#codi')).toHaveText(/^[A-Z]{4}$/);
  return { page, code: await page.locator('#codi').textContent() };
}

/** What the phone says that naming the piece is worth, without the points for speed */
const expectWorth = (phone, worth) =>
  expect
    .poll(async () => {
      const [all, speed] = (await phone.locator('#valor').textContent()).match(/\d+/g);
      return all - speed;
    })
    .toBe(worth);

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
    await expect(phone.locator('#ordinador')).toHaveText(onPhone.silent);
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

  test(`the music, with a laptop in ${laptopLang} and a phone in ${phoneLang}`, async ({
    browser,
  }) => {
    test.setTimeout(60_000);
    const { page: laptop, code } = await openLaptop(browser, laptopLang);
    await laptop.setViewportSize({ width: 1280, height: 650 }); // a small laptop
    const phone = await openPhone(browser, phoneLang, `#${code}`);
    const says = (text) => expect(phone.locator('#ordinador')).toHaveText(text);
    const press = (name) => phone.getByRole('button', { name, exact: true }).click();
    const played = () => laptop.evaluate(() => window.played);

    await says(onPhone.silent);
    await laptop.getByRole('button', { name: onLaptop.turnOn }).click();
    await says(onPhone.ready);
    await press(onPhone.start);
    await says(onPhone.playing);
    const [first] = await played();

    // YouTube's rules: 200×200 at least, more than half of it seen, and nothing in front
    await expect(laptop.locator('#reproductor')).toBeInViewport({ ratio: 0.51 });
    const covered = await laptop.locator('#reproductor').evaluate((frame) => {
      frame.scrollIntoView({ block: 'center' });
      const { left, top, width, height } = frame.getBoundingClientRect();
      const points = [0.02, 0.5, 0.98].flatMap((x) => [0.02, 0.5, 0.98].map((y) => [x, y]));
      return {
        small: Math.min(width, height) < 200,
        points: points.filter(
          ([x, y]) => document.elementFromPoint(left + x * width, top + y * height) !== frame,
        ),
      };
    });
    expect(covered).toEqual({ small: false, points: [] });

    // In both languages, whichever the phone has, and with the keyboard
    const search = phone.locator('#obra');
    for (const typed of ['variacions goldberg', 'goldberg variations', 'bwv988']) {
      await search.fill(typed);
      await expect(phone.locator('#obra-llista li').first()).toContainText(onPhone.found);
    }
    await search.press('ArrowDown');
    await search.press('Enter');
    await expect(phone.locator('#obra-triat')).toHaveText(onPhone.chosen);

    await press(onPhone.replay);
    await expect.poll(played).toEqual([first, first]);
    await expect(phone.locator('#resposta')).toBeHidden();
    await expect(laptop.locator('#resposta')).toBeHidden();

    await expect(phone.locator('#intent')).toHaveText(onPhone.first);
    await press(onPhone.giveUp);
    await says(onPhone.gone);
    await expect(phone.locator('#resposta h2')).not.toBeEmpty();
    await expect(laptop.locator('#resposta h2')).not.toBeEmpty();

    await press(onPhone.next);
    await expect(phone.locator('#resposta')).toBeHidden();
    await expect.poll(async () => (await played()).length).toBe(3);
    expect((await played())[2]).not.toBe(first);

    // Nobody has to look at the laptop when some pieces can't be played there
    await laptop.evaluate(() => {
      window.failing = true;
    });
    await press(onPhone.next);
    // Five pieces, at a second or two each
    await expect(phone.locator('#ordinador')).toHaveText(onPhone.failed, { timeout: 25_000 });
    await laptop.evaluate(() => {
      window.failing = false;
    });
    await press(onPhone.next);
    await says(onPhone.playing);

    await laptop.evaluate(() =>
      Object.defineProperty(document, 'hidden', { configurable: true, value: true }),
    );
    await says(onPhone.hidden);
  });

  test(`a full round, with a laptop in ${laptopLang} and a phone in ${phoneLang}`, async ({
    browser,
  }) => {
    const { page: laptop, code } = await openLaptop(browser, laptopLang);
    const phone = await openPhone(browser, phoneLang, `#${code}`);
    const press = (name) => phone.getByRole('button', { name, exact: true }).click();
    const says = (text) => expect(phone.locator('#ordinador')).toHaveText(text);
    await laptop.getByRole('button', { name: onLaptop.turnOn }).click();
    await press(onPhone.start);

    // The laptop knows the video, and with it the test finds out which work it is. A few works
    // have such a common title that the search needs more words than they have: those are skipped.
    let right;
    for (let round = 1; !right; round++) {
      await expect.poll(() => laptop.evaluate(() => window.played.length)).toBe(round);
      right = howToFind(await laptop.evaluate(() => window.played.at(-1)), phoneLang);
      if (!right) await press(onPhone.next);
    }

    await expect(phone.locator('#intent')).toHaveText(onPhone.first);
    const search = phone.locator('#obra');
    await search.fill(right.wrong);
    await phone.locator('#obra-0').click();
    await press(onPhone.guess);
    await expect(phone.locator('#intent')).toHaveText(onPhone.second);
    await expect(phone.locator('#anteriors li')).toHaveCount(1);

    // Neither a reload nor a change of language loses anything
    await phone.reload();
    await expect(phone.locator('#anteriors li')).toContainText(onPhone.wrong);
    await phone.locator('#idioma').click();
    await expect(phone.locator('#anteriors li')).toContainText(onLaptop.wrong);
    await phone.locator('#idioma').click();
    await expect(phone.locator('#anteriors li')).toContainText(onPhone.wrong);
    await expect(phone.locator('#intent')).toHaveText(onPhone.second);

    await expectWorth(phone, 12);

    // The right period narrows the choices
    const before = await phone.locator('#possibles').textContent();
    await phone.getByText(onPhone.hints).click();
    await phone.locator('#epoca').selectOption(right.period);
    await expect(phone.locator('#regio option').nth(1)).toHaveText(onPhone.region);
    await press(onPhone.guess);
    await expect(phone.locator('#anteriors li').nth(1)).toContainText(onPhone.right);
    await expect(phone.locator('#sabut')).toContainText(onPhone.know);
    await expect(phone.locator('#epoca')).toBeHidden();
    await expect(phone.locator('#possibles')).not.toHaveText(before);

    await search.fill(right.words);
    await phone.locator(`#obra-${right.position}`).click();
    await press(onPhone.guess);
    await says(onPhone.won);
    await expect(phone.locator('#marcador')).toHaveText(onPhone.score);
    await expect(phone.locator('#resposta h2')).toHaveText(right.title);
    await expect(laptop.locator('#resposta h2')).not.toBeEmpty();
  });

  test(`a wrong code in ${phoneLang}`, async ({ browser }) => {
    const phone = await openPhone(browser, phoneLang, '#XXX');
    await expect(phone.locator('#problema')).toHaveText(onPhone.notFound);
    await expect(phone.locator('#codi')).toHaveValue('XXX');
  });
}

test('two players in one game, one in each language', async ({ browser }) => {
  const { page: laptop, code } = await openLaptop(browser, 'ca');
  const join = async (lang, name) => {
    const page = await openPhone(browser, lang, `#${code}`);
    const press = (button) => page.getByRole('button', { name: button, exact: true }).click();
    await page.locator('#nom').fill(name);
    await press(TEXTS[lang].saveName);
    await expect(page.locator('#qui')).toContainText(name);
    return { page, press, scores: page.locator('#classificacio li'), says: TEXTS[lang] };
  };
  const anna = await join('ca', 'Anna');
  const paul = await join('en', 'Paul');
  await expect(laptop.locator('#classificacio li')).toHaveText([
    TEXTS.ca.playerScore('Anna'),
    TEXTS.ca.playerScore('Paul'),
  ]);

  await laptop.getByRole('button', { name: TEXTS.ca.turnOn }).click();
  await anna.press(anna.says.start);
  await expect(paul.page.locator('#ordinador')).toHaveText(paul.says.playing);

  // Paul sees the answer, and Anna, who is still guessing, does not
  await paul.press(paul.says.giveUp);
  await expect(paul.scores).toHaveText([
    paul.says.stillPlaying('Anna'),
    paul.says.playerScore('Paul'),
  ]);
  await expect(paul.page.locator('#resposta')).toBeVisible();
  await expect(paul.page.getByRole('button', { name: paul.says.nextNow })).toBeVisible();
  await expect(anna.page.locator('#resposta')).toBeHidden();
  await expect(laptop.locator('#resposta')).toBeHidden();

  await anna.press(anna.says.giveUp);
  await expect(anna.scores).toHaveText([
    anna.says.playerScore('Anna'),
    anna.says.playerScore('Paul'),
  ]);
  await expect(laptop.locator('#resposta')).toBeVisible();

  await paul.press(paul.says.next);
  await expect(anna.page.locator('#ordinador')).toHaveText(anna.says.playing);
  await expect(anna.page.locator('#resposta')).toBeHidden();
});

test('typing on the phone, with the game open in two tabs of the laptop', async ({ browser }) => {
  const { page: laptop, code } = await openLaptop(browser, 'en');
  const turnOn = (page) => page.getByRole('button', { name: TEXTS.en.turnOn });
  await turnOn(laptop).click();
  const second = await laptop.context().newPage();
  await second.route('https://www.youtube.com/iframe_api', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: `(${standIn})()` }),
  );
  await second.goto('/en/joc/');
  await expect(second.locator('#codi')).toHaveText(code);

  const phone = await openPhone(browser, 'en', `#${code}`);
  await phone.getByRole('button', { name: TEXTS.en.start, exact: true }).click();
  await phone.getByText(TEXTS.en.hints).click();
  // Slowly, so that the phone gets news from the server several times meanwhile
  await phone.locator('#compositor').pressSequentially('beethoven', { delay: 500 });
  await expect(phone.locator('#compositor')).toHaveValue('beethoven');
  await expect(phone.locator('#compositor')).toBeFocused();

  // The sound moves to the second tab, and the first one stops
  await turnOn(second).click();
  await expect(turnOn(laptop)).toBeVisible();
  await expect(turnOn(second)).toBeHidden();
  await expect(phone.locator('#ordinador')).toHaveText(TEXTS.en.playing);
});

test('the laptop chooses the level, and remembers it', async ({ browser }) => {
  const { page: laptop, code } = await openLaptop(browser, 'ca');
  const phone = await openPhone(browser, 'en', `#${code}`);
  await expect(laptop.getByRole('radio', { name: 'Fàcil' })).toBeChecked();
  // Before the button, so that the host sees it first
  const top = async (locator) => (await locator.boundingBox()).y;
  const button = laptop.getByRole('button', { name: TEXTS.ca.turnOn });
  expect(await top(laptop.locator('#nivells'))).toBeLessThan(await top(button));
  await expect(phone.locator('#nivell')).toHaveText('Difficulty: Easy');
  await laptop.getByRole('radio', { name: 'Difícil' }).check();
  await expect(phone.locator('#nivell')).toHaveText('Difficulty: Hard');

  await laptop.getByRole('button', { name: TEXTS.ca.turnOn }).click();
  await phone.getByRole('button', { name: TEXTS.en.start, exact: true }).click();
  await expect(phone.locator('#possibles')).toHaveText(
    `Possible pieces: ${pieces.length.toLocaleString('en')}`,
  );

  // A change now is for the next game
  await laptop.getByRole('radio', { name: 'Mitjà' }).check();
  await expect(laptop.locator('#nivell-avis')).toBeVisible();
  await laptop.reload();
  await expect(laptop.getByRole('radio', { name: 'Mitjà' })).toBeChecked();
  await expect(phone.locator('#nivell')).toHaveText('Difficulty: Hard');
});

test('the laptop creates a custom game', async ({ browser }) => {
  const { page: laptop, code } = await openLaptop(browser, 'en');
  await laptop.setViewportSize({ width: 1280, height: 650 });
  const phone = await openPhone(browser, 'ca', `#${code}`);
  const custom = laptop.getByRole('radio', { name: 'Custom' });
  const dialog = laptop.getByRole('dialog', { name: 'Custom game' });
  const count = dialog.locator('#personalitzat-obres');
  const answers = pieces.map(({ level, recordings }) => ({ ...recordings[0].answer, level }));
  const text = (wanted) =>
    `Pieces that can come up: ${answers.filter(wanted).length.toLocaleString('en')}`;

  // Cancelling goes back to Easy, with the button and with the keyboard
  await laptop.getByRole('radio', { name: 'Hard' }).check();
  await custom.click();
  await expect(count).toHaveText(text(() => true));
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect(laptop.getByRole('radio', { name: 'Easy' })).toBeChecked();
  await expect(phone.locator('#nivell')).toHaveText('Dificultat: Fàcil');
  await custom.click();
  await expect(dialog).toBeVisible();
  await laptop.keyboard.press('Escape');
  await expect(laptop.getByRole('radio', { name: 'Easy' })).toBeChecked();

  // The two Romantic periods as one, also on the phone
  await custom.click();
  await dialog.getByRole('switch', { name: 'Romantic' }).check();
  await expect(count).toHaveText(text(() => true));
  await expect(dialog.getByRole('checkbox', { name: 'Late Romantic' })).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Create Custom Game' }).click();
  await expect(phone.locator('#nivell')).toHaveText('Dificultat: Personalitzat');
  await custom.click();
  await expect(dialog.getByRole('switch', { name: 'Romantic' })).toBeChecked();
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  // Fewer regions
  await custom.click();
  await dialog.getByRole('switch', { name: 'Use fewer, broader regions' }).check();
  const regions = dialog.getByRole('group', { name: 'Where the composer was from' });
  await regions.getByRole('button', { name: 'None' }).click();
  await regions.getByRole('checkbox', { name: 'Germany/Austria/Switzerland' }).check();
  const german = ['Alemanya', 'Àustria i Suïssa'];
  await expect(count).toHaveText(text(({ region }) => region.some((one) => german.includes(one))));
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  // The boxes, and a composer instead of them. It never covers the player
  await laptop.getByRole('button', { name: TEXTS.en.turnOn }).click();
  await expect(phone.locator('#ordinador')).toHaveText(TEXTS.ca.ready);
  await custom.click();
  const genres = dialog.getByRole('group', { name: 'Genre' });
  const create = dialog.getByRole('button', { name: 'Create Custom Game' });
  await genres.getByRole('button', { name: 'None' }).click();
  await expect(dialog).toContainText('You need at least 10 pieces to have a viable game');
  await expect(create).toBeDisabled();
  await genres.getByRole('checkbox', { name: 'Ballet' }).check();
  await expect(count).toHaveText(text(({ genre }) => genre === 'Ballet'));
  await expect(create).toBeEnabled();
  await expect(dialog).not.toContainText('You need at least');
  await genres.getByRole('button', { name: 'All' }).click();
  await expect(count).toHaveText(text(() => true));
  const fewer = dialog.getByRole('switch', { name: 'Use fewer, broader genres' });
  await fewer.check();
  await genres.getByRole('button', { name: 'None' }).click();
  await genres.getByRole('checkbox', { name: 'Keyboard and organ' }).check();
  await expect(count).toHaveText(text(({ genre }) => ['Teclat', 'Orgue'].includes(genre)));
  await genres.getByRole('button', { name: 'All' }).click();
  for (const width of [1920, 1280, 800]) {
    await laptop.setViewportSize({ width, height: 650 });
    const video = await laptop.locator('#reproductor').boundingBox();
    expect(video.x + video.width).toBeLessThanOrEqual((await dialog.boundingBox()).x);
    await expect(dialog.getByRole('button', { name: 'Create Custom Game' })).toBeInViewport();
  }
  await dialog.getByRole('radio', { name: 'Easy' }).check();
  const easyOnes = easy.length.toLocaleString('en');
  await expect(count).toHaveText(`Pieces that can come up: ${easyOnes}`);
  await dialog.getByRole('radio', { name: 'Medium' }).check();
  const search = dialog.getByRole('combobox', { name: 'Composers' });
  for (const name of ['Gustav Holst', 'Maurice Ravel']) {
    await search.fill(name);
    await dialog.getByRole('option', { name }).click();
  }
  await expect(dialog.getByRole('checkbox', { name: 'Late Romantic' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Remove Gustav Holst' }).click();
  await expect(search).toBeFocused();
  const ravel = ({ composer, level }) => composer === 'Maurice Ravel' && level !== 'hard';
  await expect(count).toHaveText(text(ravel));

  // The symphonies of three composers
  await dialog.getByRole('button', { name: 'Remove Maurice Ravel' }).click();
  await dialog.getByRole('radio', { name: 'Hard' }).check();
  await fewer.uncheck();
  const three = ['Robert Schumann', 'Franz Schubert', 'Johannes Brahms'];
  for (const name of three) {
    await search.fill(name);
    await dialog.getByRole('option', { name }).click();
  }
  await genres.getByRole('button', { name: 'None' }).click();
  await genres.getByRole('checkbox', { name: 'Symphony' }).check();
  const symphonies = ({ composer, genre }) => three.includes(composer) && genre === 'Simfonia';
  await expect(count).toHaveText(text(symphonies));
  await dialog.getByRole('button', { name: 'Create Custom Game' }).click();
  await expect(dialog).toBeHidden();
  await expect(custom).toBeChecked();
  await expect(phone.locator('#nivell')).toHaveText('Dificultat: Personalitzat');

  await phone.getByRole('button', { name: TEXTS.ca.start, exact: true }).click();
  await expect(phone.locator('#possibles')).toHaveText(
    `Obres possibles: ${answers.filter(symphonies).length}`,
  );
  await expect(phone.locator('#sabut')).toContainText('Simfonia');
  await phone.getByRole('button', { name: TEXTS.ca.giveUp }).click();
  await expect(phone.locator('#resposta')).toContainText(/Schumann|Schubert|Brahms/);
  await laptop.reload();
  await expect(custom).toBeChecked();
});

test('a hint costs points and narrows the choices', async ({ browser }) => {
  const { page: laptop, code } = await openLaptop(browser, 'ca');
  const phone = await openPhone(browser, 'en', `#${code}`);
  await laptop.getByRole('button', { name: TEXTS.ca.turnOn }).click();
  await phone.getByRole('button', { name: TEXTS.en.start, exact: true }).click();
  await expect(phone.locator('#possibles')).toHaveText(`Possible pieces: ${easy.length}`);
  await phone.getByRole('button', { name: 'Hint: the composer (−4 points)' }).click();
  await expectWorth(phone, 10);
  // The time runs from when the laptop plays
  await expect(phone.locator('#valor')).toContainText('(9 for speed)', { timeout: 15_000 });
  await expect(phone.locator('#anteriors li')).toHaveText(/^Hint: .+ \(−4 points\)$/);
  await expect(phone.locator('#possibles')).not.toHaveText(`Possible pieces: ${easy.length}`);
  await expect(phone.locator('#intent')).toHaveText(TEXTS.en.first);
  await expect(phone.getByRole('button', { name: /^Hint: (the|where the) composer/ })).toHaveCount(
    0,
  );
});

test('a click in the search box shows the pieces that are left, if they are few', async ({
  browser,
}) => {
  const { page: laptop, code } = await openLaptop(browser, 'en');
  const phone = await openPhone(browser, 'ca', `#${code}`);
  await laptop.getByRole('button', { name: TEXTS.en.turnOn }).click();
  await phone.getByRole('button', { name: TEXTS.ca.start, exact: true }).click();
  const composers = new Set(easy.map(({ recordings }) => recordings[0].answer.composer));
  const possible = phone.locator('#compositors-possibles');
  await expect(possible).toHaveText(`Compositors possibles: ${composers.size}`);
  await phone.locator('#obra').click();
  await expect(phone.locator('#obra-llista li')).toHaveCount(0);

  await phone.getByRole('button', { name: 'Pista: el compositor (−4 punts)' }).click();
  await expect(possible).toHaveText('Compositors possibles: 1');
  const hint = await phone.locator('#anteriors li').textContent();
  const composer = hint.match(/^Pista: (.+) \(/)[1];
  const left = [...index.values()].filter((work) => work.composer === composer);
  const { found } = findWorks(left, '', 'ca');
  await phone.locator('#obra').click();
  await expect(phone.locator('#obra-llista li')).toHaveCount(found.length); // none if too many
});

test('a hint leaves only 12 pieces, and the search box lists them', async ({ browser }) => {
  const { page: laptop, code } = await openLaptop(browser, 'ca');
  const phone = await openPhone(browser, 'en', `#${code}`);
  await laptop.getByRole('button', { name: TEXTS.ca.turnOn }).click();
  await phone.getByRole('button', { name: TEXTS.en.start, exact: true }).click();
  await phone.getByRole('button', { name: 'Hint: leave only 12 pieces (−7 points)' }).click();
  await expect(phone.locator('#anteriors li')).toHaveText('Hint: 12 pieces left (−7 points)');
  await expectWorth(phone, 7);
  await expect(phone.locator('#possibles')).toHaveText('Possible pieces: 12');
  await expect(phone.getByRole('button', { name: /leave only/ })).toHaveCount(0);
  await phone.locator('#obra').click();
  await expect(phone.locator('#obra-llista li')).toHaveCount(12);
});
