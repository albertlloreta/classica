// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createCustom } from '../../web/custom.js';
import { ENGLISH, LIST, MORE } from '../list.js';
import { fakeDialog, fakeServer, openPage, t, text, visible } from '../pages.js';

let answers, requests, custom, onCreate, onCancel;
const byId = (id) => document.getElementById(id);
const boxes = (field) => [...document.querySelectorAll(`#grup-${field} input`)];
const labels = (field) =>
  [...document.querySelectorAll(`#grup-${field} label`)].map((label) => label.textContent.trim());
const box = (field, value) => boxes(field).find((one) => one.value === value);
const isOpen = () => byId('personalitzat').open;
const few = () => text('personalitzat-poques');
const canCreate = () => !byId('personalitzat-crea').disabled;
const press = (field, value) =>
  document.querySelector(`#grup-${field} button[value=${value}]`).click();
const count = () => Number(text('personalitzat-obres').match(/\|([\d.]+)\)$/)[1]);
const chosen = () => [...byId('compositors-triats').children].map((li) => li.firstChild.data);
const removeComposer = (n = 0) => byId('compositors-triats').querySelectorAll('button')[n].click();
const compositor = (typed) => {
  byId('compositor').value = typed;
  byId('compositor').dispatchEvent(new Event('input'));
  document.querySelector('#compositor-llista li').click();
};

beforeEach(() => {
  fakeDialog();
  openPage('index.html');
  answers = { 'GET titles': { ...LIST, works: [...LIST.works, ...MORE] } };
  requests = fakeServer(answers);
  onCreate = vi.fn();
  onCancel = vi.fn();
  custom = createCustom({ t, lang: 'ca', english: ENGLISH, onCreate, onCancel });
});
afterEach(() => vi.unstubAllGlobals());

test('starts with everything, and says how many works there are', async () => {
  const opened = custom.open({});
  expect(isOpen()).toBe(true);
  expect(text('personalitzat-obres')).toBe("t(S'està carregant la llista d'obres…)");
  expect(visible('personalitzat-opcions')).toBe(false);
  expect(byId('personalitzat-crea').disabled).toBe(true);
  await opened;
  expect(visible('personalitzat-opcions')).toBe(true);
  expect(text('personalitzat-obres')).toBe('t(Obres que hi poden sortir: {0}|18)');
  expect(byId('personalitzat-crea').disabled).toBe(false);
  expect(byId('grups').disabled).toBe(false);
  expect(few()).toBe('');
  for (const field of ['region', 'period', 'genre'])
    expect(boxes(field).every(({ type, checked }) => type === 'checkbox' && checked)).toBe(true);
  byId('personalitzat-crea').click();
  expect(isOpen()).toBe(false);
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({ pool: ['hard'] });
  expect(onCancel).not.toHaveBeenCalled();
});

test('sorts the values by name, the periods by date, and leaves those without a region last', async () => {
  await custom.open({});
  expect(labels('region')).toEqual([
    't(Alemanya)',
    't(Polònia, Ucraïna i Rússia)',
    't(Sense territori)',
  ]);
  expect(labels('period')).toEqual(['t(Edat mitjana)', 't(Barroc)', 't(Romanticisme tardà)']);
  expect(labels('genre')).toEqual(['t(Cambra)', 't(Simfonia)', 't(Veu)']);
});

test('every box changes the number of works', async () => {
  await custom.open({});
  box('genre', 'Veu').click();
  expect(count()).toBe(15);
  box('region', '').click();
  expect(count()).toBe(15);
  box('period', 'tarda').click();
  expect(count()).toBe(13);
  box('period', 'tarda').click();
  byId('personalitzat-crea').click();
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({
    pool: ['hard'],
    region: ['Alemanya', 'Polònia, Ucraïna i Rússia'],
    genre: ['Cambra', 'Simfonia'],
  });
});

test('the works come from one of the levels', async () => {
  const from = (level) => document.querySelector(`[name=fons][value=${level}]`);
  await custom.open({});
  expect(from('hard').checked).toBe(true);
  from('easy').click();
  expect(count()).toBe(6);
  expect(canCreate()).toBe(false);
  compositor('bach');
  expect(count()).toBe(2);
  from('hard').click();
  expect(count()).toBe(14);
  removeComposer();
  // Enough easy ones, for the next part
  answers['GET titles'] = { ...LIST, works: MORE.map((row) => row.with(-1, 0)) };
  openPage('index.html');
  custom = createCustom({ t, lang: 'ca', english: ENGLISH, onCreate, onCancel });
  await custom.open({ pool: ['medium'] });
  expect(from('medium').checked).toBe(true);
  from('easy').click();
  byId('personalitzat-crea').click();
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({ pool: ['easy'] });
});

test('a game needs 10 works', async () => {
  answers['GET titles'] = { ...LIST, works: [...LIST.works, ...MORE].slice(0, 10) };
  await custom.open({});
  expect(count()).toBe(10);
  expect([few(), canCreate()]).toEqual(['', true]);
  box('genre', 'Cambra').click();
  expect(count()).toBe(9);
  const message = 't(Calen almenys {0} obres per poder fer una partida|10)';
  expect([few(), canCreate()]).toEqual([message, false]);
  press('genre', 'cap');
  expect(count()).toBe(0);
  expect([few(), canCreate()]).toEqual([message, false]);
  press('genre', 'tot');
  expect([few(), canCreate()]).toEqual(['', true]);
});

test.each(['region', 'period', 'genre'])('all the boxes of a group at once: %s', async (field) => {
  await custom.open({});
  const checked = (group) => boxes(group).map((one) => one.checked);
  const others = ['region', 'period', 'genre'].filter((other) => other !== field);
  press(field, 'cap');
  expect(checked(field)).toEqual([false, false, false]);
  for (const other of others) expect(checked(other)).toEqual([true, true, true]);
  expect(count()).toBe(0);
  boxes(field)[1].click();
  expect(checked(field)).toEqual([false, true, false]);
  press(field, 'tot');
  expect(checked(field)).toEqual([true, true, true]);
  expect(count()).toBe(18);
});

test('with a composer, only the genre counts besides', async () => {
  await custom.open({});
  expect(chosen()).toEqual([]);
  box('genre', 'Simfonia').click();
  box('region', 'Alemanya').click();
  box('period', 'barroc').click();
  expect(count()).toBe(2);
  compositor('bach');
  expect(chosen()).toEqual(['t(Bach)']);
  expect(byId('grups').disabled).toBe(true);
  expect(byId('grups').contains(byId('grup-genre'))).toBe(false);
  expect(count()).toBe(2); // the mass and the trio
  box('genre', 'Veu').click();
  expect(count()).toBe(1);
  press('genre', 'tot');
  expect(count()).toBe(14);
  box('genre', 'Veu').click();
  byId('personalitzat-crea').click();
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({
    pool: ['hard'],
    composer: ['Bach'],
    genre: ['Cambra', 'Simfonia'],
  });
});

test('several composers, each with a badge to remove it', async () => {
  await custom.open({});
  compositor('tchaikovsky');
  expect(count()).toBe(2);
  expect(canCreate()).toBe(false);
  compositor('bach');
  expect(chosen()).toEqual(['t(Txaikovski)', 't(Bach)']);
  expect(byId('compositor').value).toBe('');
  expect(count()).toBe(16);
  const [first] = document.querySelectorAll('#compositors-triats button');
  expect([first.type, first.textContent, first.getAttribute('aria-label')]).toEqual([
    'button',
    '×',
    't(Treu {0}|t(Txaikovski))',
  ]);

  // Those already chosen are not offered again
  byId('compositor').click();
  const offered = () =>
    [...document.querySelectorAll('#compositor-llista li')].map((li) => li.textContent);
  expect(offered()).toEqual(['t(Anònim)']);
  removeComposer(0);
  expect(document.activeElement).toBe(byId('compositor'));
  expect(chosen()).toEqual(['t(Bach)']);
  expect(count()).toBe(14);
  removeComposer();
  expect(chosen()).toEqual([]);
  expect(byId('grups').disabled).toBe(false);
  expect(count()).toBe(18);
  compositor('bach');
  compositor('tchaikovsky');
  byId('personalitzat-crea').click();
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({
    pool: ['hard'],
    composer: ['Bach', 'Txaikovski'],
  });
});

test('opens with the last choice, and gets the list only once', async () => {
  await custom.open({ composer: ['Bach', 'Txaikovski'], genre: ['Simfonia'] });
  expect(chosen()).toEqual(['t(Txaikovski)', 't(Bach)']);
  expect(count()).toBe(14);
  byId('personalitzat-cancela').click();
  await custom.open({ region: ['Alemanya', ''], genre: ['Veu'] });
  expect(byId('grups').disabled).toBe(false);
  expect(boxes('region').map(({ checked }) => checked)).toEqual([true, false, true]);
  expect(boxes('genre').map(({ checked }) => checked)).toEqual([false, false, true]);
  expect(boxes('period').every(({ checked }) => checked)).toBe(true);
  expect(count()).toBe(3);
  expect(requests).toHaveLength(1);
});

test('forgets a composer that is no longer in the archive', async () => {
  await custom.open({ composer: ['Ningú', 'Bach'] });
  expect(chosen()).toEqual(['t(Bach)']);
  await custom.open({ composer: ['Ningú'] });
  expect(chosen()).toEqual([]);
  expect(count()).toBe(18);
});

test('cancelling, or the Escape key, creates nothing', async () => {
  await custom.open({});
  byId('personalitzat-crea').click();
  onCreate.mockClear();
  await custom.open({});
  byId('personalitzat-cancela').click();
  expect(isOpen()).toBe(false);
  await custom.open({});
  byId('personalitzat').close(); // what the browser does with Escape
  expect(onCancel).toHaveBeenCalledTimes(2);
  expect(onCreate).not.toHaveBeenCalled();
});

test('says why the list cannot be loaded, and tries again the next time', async () => {
  answers['GET titles'] = 'no_connection';
  await custom.open({});
  expect(text('personalitzat-obres')).toMatch(/pogut connectar/);
  expect(visible('personalitzat-opcions')).toBe(false);
  expect(byId('personalitzat-crea').disabled).toBe(true);
  byId('personalitzat-cancela').click();
  answers['GET titles'] = LIST;
  await custom.open({});
  expect(count()).toBe(6);
});

test('opened twice while the list is loading, it has each value once', async () => {
  const first = custom.open({});
  byId('personalitzat-cancela').click();
  await Promise.all([first, custom.open({})]);
  expect(labels('genre')).toHaveLength(3);
  expect(count()).toBe(18);
});

test('names and numbers are in the language of the laptop', async () => {
  const works = Array.from({ length: 1234 }, (_, n) => [`w${n}`, 1, 'W', '', '', 1, 0, [1], 0]);
  answers['GET titles'] = { ...LIST, works };
  openPage('index.html');
  custom = createCustom({ t, lang: 'en', english: ENGLISH, onCreate, onCancel });
  await custom.open({});
  expect(text('personalitzat-obres')).toContain('|1,234)');
});

describe('treating the two Romantic periods as one', () => {
  const ONE = 't(Romanticisme i Romanticisme tardà)';
  const TWO = ['t(Romanticisme)', 't(Romanticisme tardà)'];
  const theSwitch = () => byId('oneRomantic');
  beforeEach(() => {
    const { periods, works } = LIST;
    const early = ['early', 0, 'Early', '', '', periods.length, 0, [0], 0];
    answers['GET titles'] = {
      ...LIST,
      periods: [...periods, 'romanticisme'],
      works: [...works, early, ...MORE],
    };
  });

  test('is off at the start, and joins their boxes', async () => {
    await custom.open({});
    expect(theSwitch().checked).toBe(false);
    expect(labels('period')).toEqual(['t(Edat mitjana)', 't(Barroc)', ...TWO]);
    box('period', 'medieval').click();
    theSwitch().click();
    expect(labels('period')).toEqual(['t(Edat mitjana)', 't(Barroc)', ONE]);
    expect(boxes('period').map(({ checked }) => checked)).toEqual([false, true, true]);
    expect(count()).toBe(17);
    box('period', 'romantics').click();
    expect(count()).toBe(14);
    theSwitch().click(); // both are as the one was
    expect(boxes('period').map(({ checked }) => checked)).toEqual([false, true, false, false]);
    expect(count()).toBe(14);
    box('period', 'tarda').click();
    expect(count()).toBe(16);
    theSwitch().click(); // one of the two was checked
    expect(box('period', 'romantics').checked).toBe(true);
    expect(count()).toBe(17);
    byId('personalitzat-crea').click();
    expect(onCreate).toHaveBeenCalledExactlyOnceWith({
      pool: ['hard'],
      period: ['barroc', 'romantics'],
      oneRomantic: ['1'],
    });
  });

  test('is remembered, also with a composer', async () => {
    await custom.open({ period: ['romantics'], oneRomantic: ['1'] });
    expect(theSwitch().checked).toBe(true);
    expect(count()).toBe(3);
    compositor('bach');
    byId('personalitzat-crea').click();
    expect(onCreate).toHaveBeenCalledWith({
      pool: ['hard'],
      composer: ['Bach'],
      oneRomantic: ['1'],
    });
    await custom.open({});
    expect(theSwitch().checked).toBe(false);
    expect(labels('period')).toHaveLength(4);
  });
});

describe('fewer genres', () => {
  const FEWER = ['Cambra i instrument sol', 'Música vocal', 'Orquestra, simfonia i ballet'];
  const theSwitch = () => byId('broadGenres');
  beforeEach(() => {
    const ballet = ['ballet', 0, 'Ballet', '', '', 0, LIST.genres.length, [0], 0];
    answers['GET titles'] = {
      ...LIST,
      genres: [...LIST.genres, 'Ballet'],
      works: [...LIST.works, ballet, ...MORE],
    };
  });

  test('is off at the start, and joins their boxes but not the periods', async () => {
    await custom.open({});
    expect(theSwitch().checked).toBe(false);
    expect(labels('genre')).toEqual(['t(Ballet)', 't(Cambra)', 't(Simfonia)', 't(Veu)']);
    box('genre', 'Veu').click();
    box('genre', 'Simfonia').click(); // the ballet is still checked
    theSwitch().click();
    expect(labels('genre')).toEqual(FEWER.map((name) => `t(${name})`));
    expect(boxes('genre').map(({ checked }) => checked)).toEqual([true, false, true]);
    expect(count()).toBe(16);
    expect(byId('oneRomantic').checked).toBe(false);
    byId('personalitzat-crea').click();
    expect(onCreate).toHaveBeenCalledExactlyOnceWith({
      pool: ['hard'],
      genre: [FEWER[0], FEWER[2]],
      broadGenres: ['1'],
    });
  });

  test('is remembered, separately from the other switch', async () => {
    await custom.open({ genre: [FEWER[2]], broadGenres: ['1'] });
    expect([theSwitch().checked, byId('oneRomantic').checked]).toEqual([true, false]);
    expect(count()).toBe(15);
    await custom.open({ oneRomantic: ['1'], broadGenres: ['1'] });
    byId('personalitzat-crea').click();
    expect(onCreate).toHaveBeenCalledWith({
      pool: ['hard'],
      oneRomantic: ['1'],
      broadGenres: ['1'],
    });
    await custom.open({});
    expect(theSwitch().checked).toBe(false);
    expect(labels('genre')).toHaveLength(4);
  });
});

test('fewer regions: joins their boxes, and is remembered on its own', async () => {
  const GERMAN = 'Alemanya/Àustria/Suïssa';
  const EASTERN = "Rússia, i Europa central, de l'est i del sud-est";
  const on = () => ['oneRomantic', 'broadGenres', 'broadRegions'].map((id) => byId(id).checked);
  await custom.open({});
  expect(on()).toEqual([false, false, false]);
  byId('broadRegions').click();
  expect(labels('region')).toEqual([`t(${GERMAN})`, `t(${EASTERN})`, 't(Sense territori)']);
  box('region', EASTERN).click();
  expect(count()).toBe(16);
  byId('personalitzat-crea').click();
  const choice = { pool: ['hard'], region: [GERMAN, ''], broadRegions: ['1'] };
  expect(onCreate).toHaveBeenCalledExactlyOnceWith(choice);
  await custom.open(choice);
  expect(on()).toEqual([false, false, true]);
  expect(count()).toBe(16);
});
