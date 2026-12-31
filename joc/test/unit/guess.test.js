// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createGuess } from '../../web/guess.js';
import { ENGLISH, LIST } from '../list.js';
import { fakeServer, openPage, t, text, visible } from '../pages.js';

let answers, requests, form, onSend;
const byId = (id) => document.getElementById(id);
const type = (id, value) => {
  byId(id).value = value;
  byId(id).dispatchEvent(new Event('input'));
};
const results = (id) =>
  [...document.querySelectorAll(`#${id}-llista li`)].map((o) => o.textContent);
const choose = (id, value) => {
  type(id, value);
  document.querySelector(`#${id}-llista li`).click();
};
const options = (id) => [...byId(id).options].map((o) => o.textContent);
const select = (id, value) => {
  byId(id).value = value;
  byId(id).dispatchEvent(new Event('change', { bubbles: true }));
};
const clue = (field, value, right) => ({ field, value, right });
const state = (round, guesses, more) => ({
  round,
  guesses,
  hints: [],
  level: 'easy',
  filter: {},
  seconds: 100,
  ...more,
});

beforeEach(() => {
  openPage('jugar/index.html');
  byId('partida').hidden = false;
  byId('intents').hidden = false;
  answers = { 'GET titles': LIST };
  requests = fakeServer(answers);
  onSend = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());
async function start(lang = 'ca', guesses = []) {
  form = createGuess({ t, lang, english: ENGLISH, onSend });
  await form.show(state(1, guesses));
  form.show(state(1, guesses));
}

test('gets the list of works once, and says that it is loading', async () => {
  form = createGuess({ t, lang: 'ca', english: ENGLISH, onSend });
  const loaded = form.show(state(1, []));
  form.show(state(1, []));
  expect(visible('carregant')).toBe(true);
  expect(visible('formulari')).toBe(false);
  await loaded;
  form.show(state(1, []));
  expect(visible('carregant')).toBe(false);
  expect(visible('formulari')).toBe(true);
  expect(requests).toHaveLength(1);
});

test('tries again if the list does not arrive', async () => {
  answers['GET titles'] = 'no_connection';
  form = createGuess({ t, lang: 'ca', english: ENGLISH, onSend });
  await form.show(state(1, []));
  form.show(state(1, []));
  expect(visible('formulari')).toBe(false);
  answers['GET titles'] = LIST;
  await vi.waitFor(async () => {
    await form.show(state(1, []));
    expect(visible('formulari')).toBe(true);
  });
});

test('starts with everything possible', async () => {
  await start();
  expect(text('intent')).toBe('t(Intent {0} de {1}|1|10)');
  expect(text('possibles')).toBe('t(Obres possibles: {0}|6)');
  expect(text('compositors-possibles')).toBe('t(Compositors possibles: {0}|3)');
  expect(text('sabut')).toBe('');
  expect(text('anteriors')).toBe('');
  // The periods in order of time, and the rest by name
  expect(options('epoca')).toEqual([
    't(No ho sé)',
    't(Edat mitjana)',
    't(Barroc)',
    't(Romanticisme tardà)',
  ]);
  expect(options('genere')).toEqual(['t(No ho sé)', 't(Cambra)', 't(Simfonia)', 't(Veu)']);
  expect(options('regio')).toEqual(['t(No ho sé)', 't(Alemanya)', 't(Polònia, Ucraïna i Rússia)']);
  expect(byId('epoca').value).toBe('');
  for (const field of ['compositor', 'regio', 'epoca', 'genere'])
    expect(visible(`${field}-camp`)).toBe(true);
  expect(byId('endevina').disabled).toBe(true);
});

test('sorts the choices by their name in the language of the phone', async () => {
  const names = {
    Cambra: 'Zarzuela',
    Alemanya: 'Zembla',
  };
  form = createGuess({ t: (text) => names[text] ?? text, lang: 'en', english: {}, onSend });
  await form.show(state(1, []));
  form.show(state(1, []));
  expect(options('genere').slice(1)).toEqual(['Simfonia', 'Veu', 'Zarzuela']);
  expect(options('regio').slice(1)).toEqual(['Polònia, Ucraïna i Rússia', 'Zembla']);
});

test('sends all that is filled in', async () => {
  await start();
  const focus = vi.spyOn(byId('endevina'), 'focus');
  choose('obra', 'missa');
  expect(focus).toHaveBeenCalledWith({ preventScroll: true }); // the page must not jump
  expect(text('obra-triat')).toBe('t(Has triat: {0}|Missa (t(Bach) · BWV 232))');
  expect(byId('endevina').disabled).toBe(false);
  expect(document.activeElement).toBe(byId('endevina'));
  choose('compositor', 'tchai');
  expect(text('compositor-triat')).toBe('t(Has triat: {0}|t(Txaikovski))');
  select('regio', 'Alemanya');
  select('epoca', 'barroc');
  select('genere', 'Veu');
  byId('endevina').click();
  expect(onSend).toHaveBeenCalledTimes(1);
  const [path, query] = onSend.mock.calls[0][0].split('?');
  expect(path).toBe('/guess/1/0');
  expect([...new URLSearchParams(query)]).toEqual([
    ['work', 'missa'],
    ['composer', 'Txaikovski'],
    ['region', 'Alemanya'],
    ['period', 'barroc'],
    ['genre', 'Veu'],
  ]);
});

test('one clue is enough, but an empty guess cannot be sent', async () => {
  await start();
  select('genere', 'Veu');
  expect(byId('endevina').disabled).toBe(false);
  select('genere', '');
  expect(byId('endevina').disabled).toBe(true);
  select('epoca', 'barroc');
  expect(byId('endevina').disabled).toBe(false);
  select('epoca', '');
  expect(byId('endevina').disabled).toBe(true);
});

test('offers only what is still possible after a guess', async () => {
  await start('ca', [
    [clue('composer', 'Txaikovski', false), clue('genre', 'Veu', true)],
    [clue('work', 'missa', false)],
    [clue('period', 'medieval', true)],
  ]);
  expect(text('intent')).toBe('t(Intent {0} de {1}|4|10)');
  expect(text('valor')).toBe(
    't(Punts per aquesta obra si la dius ara: {0} ({1} per rapidesa)|9|0)',
  );
  expect([...byId('anteriors').children].map((li) => li.textContent)).toEqual([
    't(Encertat: {0}|t(Veu)). t(Equivocat: {0}|t(Txaikovski))',
    't(Equivocat: {0}|Missa (t(Bach) · BWV 232))',
    't(Encertat: {0}|t(Edat mitjana))',
  ]);
  expect(text('possibles')).toBe('t(Obres possibles: {0}|2)');
  expect(text('compositors-possibles')).toBe('t(Compositors possibles: {0}|1)');
  expect(text('sabut')).toBe('t(Ja saps: {0}|t(Anònim), t(Edat mitjana), t(Veu))');
  for (const field of ['compositor', 'regio', 'epoca', 'genere'])
    expect(visible(`${field}-camp`)).toBe(false);
  type('obra', 'missa');
  expect(results('obra')).toEqual([]);
  type('obra', 'cant');
  expect(results('obra')).toEqual(['Cant de la Sibil·la (t(Anònim))']);
});

test('several clues of a guess are listed together, and composers are narrowed', async () => {
  await start('ca', [[clue('composer', 'Bach', false), clue('genre', 'Cambra', false)]]);
  expect(text('anteriors')).toBe('t(Equivocat: {0}|t(Bach), t(Cambra))');
  type('compositor', 'bach');
  expect(results('compositor')).toEqual([]);
  type('compositor', 'txai');
  expect(results('compositor')).toEqual(['t(Txaikovski)']);
});

test('a click in a box shows all that is possible, when it is little', async () => {
  await start('ca', [[clue('composer', 'Bach', false)]]);
  byId('obra').click();
  expect(results('obra')).toHaveLength(3);
  byId('compositor').click();
  expect(results('compositor')).toEqual(['t(Txaikovski)', 't(Anònim)']);
});

test('names and numbers are in the language of the phone', async () => {
  const works = Array.from({ length: 1234 }, (_, i) => [`${i}`, 1, 'Obra', 'Work', '', 0, 0, [1]]);
  const composers = works.map(([id]) => `Bach ${id}`);
  answers['GET titles'] = { ...LIST, composers, works: works.map((row, i) => row.with(1, i)) };
  await start('en');
  expect(text('compositors-possibles')).toBe('t(Compositors possibles: {0}|1,234)');
  expect(text('possibles')).toBe('t(Obres possibles: {0}|1,234)');
  type('obra', 'obra 7');
  expect(results('obra')).toEqual(['Work (t(Bach 7))']);
});

test('keeps what is filled in until the guess has been counted', async () => {
  await start();
  choose('obra', 'missa');
  choose('compositor', 'bach');
  select('epoca', 'barroc');
  form.show(state(1, []));
  expect(byId('epoca').value).toBe('barroc');
  expect(text('obra-triat')).not.toBe('');
  byId('obra').focus();
  form.show(state(1, [[clue('genre', 'Veu', true)]]));
  expect(byId('epoca').value).toBe('');
  expect(text('obra-triat')).toBe('');
  expect(text('compositor-triat')).toBe('');
  expect(byId('endevina').disabled).toBe(true);
  expect(document.activeElement).toBe(byId('obra'));
  select('epoca', 'barroc');
  form.show(state(2, []));
  expect(byId('epoca').value).toBe('');
  byId('endevina').disabled = false;
  byId('endevina').click();
  expect(onSend).toHaveBeenLastCalledWith('/guess/2/0?');
});

test('another game starts empty, even in the same round', async () => {
  await start();
  choose('obra', 'missa');
  form.forget();
  form.show(state(1, []));
  expect(text('obra-triat')).toBe('');
});

test('counts down the points for speed, and keeps what is filled in', async () => {
  await start();
  choose('obra', 'missa');
  form.show(state(1, [], { seconds: 9 }));
  expect(text('valor')).toContain('|30|10)');
  form.show(state(1, [], { seconds: 25 }));
  expect(text('valor')).toContain('|28|8)');
  expect(text('obra-triat')).toContain('Missa');
});

test('offers only the pieces of the level', async () => {
  const works = LIST.works.map((row) => (row[0] === 'missa' ? row.with(-1, 1) : row)); // hard
  answers['GET titles'] = { ...LIST, works };
  await start();
  expect(text('possibles')).toBe('t(Obres possibles: {0}|5)');
  type('obra', 'missa');
  expect(results('obra')).toEqual([]);
  form.show(state(2, [], { level: 'hard' }));
  expect(text('possibles')).toBe('t(Obres possibles: {0}|6)');
  form.show(state(3, [], { level: 'custom', filter: { composer: ['Bach'] } }));
  expect(text('possibles')).toBe('t(Obres possibles: {0}|2)');
  expect(text('sabut')).toContain('t(Bach)');
  form.show(state(3, [[]], { level: 'custom', pool: 'easy' }));
  expect(text('possibles')).toBe('t(Obres possibles: {0}|5)');
  form.show(state(4, [], { level: 'custom', oneRomantic: true }));
  expect(options('epoca')).toContain('t(Romanticisme i Romanticisme tardà)');
  expect(options('epoca')).not.toContain('t(Romanticisme tardà)');
  expect(options('genere')).toContain('t(Veu)');
  form.show(state(5, [], { level: 'custom', broadGenres: true }));
  expect(options('epoca')).toContain('t(Romanticisme tardà)');
  expect(options('genere')).toContain('t(Música vocal)');
  expect(options('genere')).not.toContain('t(Veu)');
  form.show(state(6, [], { level: 'custom', broadRegions: true }));
  expect(options('regio')).toContain('t(Alemanya/Àustria/Suïssa)');
  expect(options('regio')).not.toContain('t(Alemanya)');
});

describe('hints', () => {
  const HINT = {
    region: clue('region', 'Alemanya', true),
    composer: clue('composer', 'Bach', true),
  };

  test('say what they cost, and are asked for in the round that is shown', async () => {
    await start('ca', [[clue('genre', 'Cambra', false)]]);
    expect(text('pista-region')).toBe("t(Pista: d'on era el compositor (−{0} punts)|2)");
    expect(text('pista-composer')).toBe('t(Pista: el compositor (−{0} punts)|4)');
    expect(text('pista-genre')).toBe('t(Pista: el gènere (−{0} punts)|3)');
    byId('pista-region').click();
    form.show(state(12, []));
    byId('pista-composer').click();
    byId('pista-genre').click();
    expect(onSend.mock.calls).toEqual([
      ['/hint/1/region'],
      ['/hint/12/composer'],
      ['/hint/12/genre'],
    ]);
  });

  test('narrow the choices without using a guess', async () => {
    await start();
    choose('obra', 'missa');
    form.show(state(1, [], { hints: [HINT.region] }));
    expect(text('intent')).toBe('t(Intent {0} de {1}|1|10)');
    expect(text('anteriors')).toBe('t(Pista: {0} (−{1} punts)|t(Alemanya)|2)');
    expect(text('valor')).toContain('|12|0)');
    expect(text('possibles')).toBe('t(Obres possibles: {0}|2)');
    expect(text('obra-triat')).toBe('');
    choose('obra', 'trio');
    byId('endevina').click();
    expect(onSend).toHaveBeenLastCalledWith('/guess/1/0?work=trio');
  });

  test('are offered only for what is not known yet', async () => {
    const offered = () =>
      ['region', 'genre', 'composer'].filter((field) => visible(`pista-${field}`));
    await start('ca', [[clue('period', 'medieval', false)]]);
    expect(offered()).toEqual(['region', 'genre', 'composer']);
    form.show(state(2, [], { hints: [HINT.composer] }));
    expect(offered()).toEqual(['genre']);
    form.show(state(3, [], { hints: [clue('genre', 'Veu', true)] }));
    expect(offered()).toEqual(['region', 'composer']);
  });

  test('one leaves only 12 works, when there are too many to show', async () => {
    const works = Array.from({ length: 13 }, (_, i) => [
      `${i}`,
      1,
      `Obra ${i}`,
      '',
      '',
      0,
      0,
      [],
      0,
    ]);
    answers['GET titles'] = { ...LIST, works };
    await start();
    expect(text('pista-few')).toBe('t(Pista: deixa només {1} obres (−{0} punts)|7|12)');
    expect(visible('pista-few')).toBe(true);
    byId('pista-few').click();
    expect(onSend).toHaveBeenLastCalledWith('/hint/1/few');
    form.show(state(1, [], { hints: [clue('few', ['3', '5'], true)] }));
    expect(text('anteriors')).toBe('t(Pista: {0} (−{1} punts)|t(queden {0} obres|2)|7)');
    expect(text('possibles')).toBe('t(Obres possibles: {0}|2)');
    expect(visible('pista-few')).toBe(false);
    byId('obra').click();
    expect(results('obra')).toHaveLength(2);
  });

  test('can say that the work has no region', async () => {
    await start();
    form.show(state(1, [], { hints: [clue('region', null, true)] }));
    expect(text('anteriors')).toBe('t(Pista: {0} (−{1} punts)|t(Sense territori)|2)');
    expect(text('possibles')).toBe('t(Obres possibles: {0}|2)');
  });
});
