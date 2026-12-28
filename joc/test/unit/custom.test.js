// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createCustom } from '../../web/custom.js';
import { ENGLISH, LIST } from '../list.js';
import { fakeDialog, fakeServer, openPage, t, text, visible } from '../pages.js';

// 12 more works, all by Bach. The last ones have a period that is out of order
const MORE = Array.from({ length: 12 }, (_, n) => [`b${n}`, 1, `B${n}`, '', '', 1, 0, [1], 1]);
let answers, requests, custom, onCreate, onCancel;
const byId = (id) => document.getElementById(id);
const boxes = (field) => [...document.querySelectorAll(`#grup-${field} input`)];
const labels = (field) =>
  [...document.querySelectorAll(`#grup-${field} label`)].map((label) => label.textContent.trim());
const box = (field, value) => boxes(field).find((one) => one.value === value);
const isOpen = () => byId('personalitzat').open;
const count = () => Number(text('personalitzat-obres').match(/\|([\d.]+)\)$/)[1]);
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
  expect(visible('personalitzat-poques')).toBe(false);
  for (const field of ['region', 'period', 'genre'])
    expect(boxes(field).every(({ type, checked }) => type === 'checkbox' && checked)).toBe(true);
  byId('personalitzat-crea').click();
  expect(isOpen()).toBe(false);
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({});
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
  box('genre', 'Simfonia').click();
  expect(count()).toBe(4);
  expect(visible('personalitzat-poques')).toBe(true);
  box('region', '').click();
  expect(count()).toBe(2);
  box('period', 'barroc').click();
  expect(count()).toBe(0);
  expect(visible('personalitzat-poques')).toBe(false);
  expect(byId('personalitzat-crea').disabled).toBe(true);
  box('period', 'barroc').click();
  expect(byId('personalitzat-crea').disabled).toBe(false);
  byId('personalitzat-crea').click();
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({
    region: ['Alemanya', 'Polònia, Ucraïna i Rússia'],
    genre: ['Cambra', 'Veu'],
  });
});

test('some works will be repeated when there are fewer than in a game', async () => {
  const works = [...LIST.works, ...MORE].slice(0, 10);
  answers['GET titles'] = { ...LIST, works };
  await custom.open({});
  expect(visible('personalitzat-poques')).toBe(false);
  box('region', '').click();
  expect(count()).toBe(8);
  expect(visible('personalitzat-poques')).toBe(true);
});

test('a composer is enough, and the rest does not count until it is removed', async () => {
  await custom.open({});
  box('genre', 'Simfonia').click();
  compositor('tchaikovsky');
  expect(text('compositor-triat')).toBe('t(Has triat: {0}|t(Txaikovski))');
  expect(byId('grups').disabled).toBe(true);
  expect(count()).toBe(2);
  byId('compositor-treu').click();
  expect(byId('grups').disabled).toBe(false);
  expect(count()).toBe(4);
  compositor('bach');
  expect(count()).toBe(14);
  byId('personalitzat-crea').click();
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({ composer: ['Bach'] });
});

test('opens with the last choice, and gets the list only once', async () => {
  await custom.open({ composer: ['Bach'] });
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
  await custom.open({ composer: ['Ningú'] });
  expect(text('compositor-triat')).toBe('');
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
  const theSwitch = () => byId('un-romanticisme');
  beforeEach(() => {
    const { periods, works } = LIST;
    const early = ['early', 0, 'Early', '', '', periods.length, 0, [0], 0];
    answers['GET titles'] = {
      ...LIST,
      periods: [...periods, 'romanticisme'],
      works: [...works, early],
    };
  });

  test('is off at the start, and joins their boxes', async () => {
    await custom.open({});
    expect(theSwitch().checked).toBe(false);
    expect(labels('period')).toEqual(['t(Edat mitjana)', 't(Barroc)', ...TWO]);
    box('period', 'barroc').click();
    theSwitch().click();
    expect(labels('period')).toEqual(['t(Edat mitjana)', 't(Barroc)', ONE]);
    expect(boxes('period').map(({ checked }) => checked)).toEqual([true, false, true]);
    expect(count()).toBe(5);
    box('period', 'romantics').click();
    expect(count()).toBe(2);
    theSwitch().click(); // both are as the one was
    expect(boxes('period').map(({ checked }) => checked)).toEqual([true, false, false, false]);
    expect(count()).toBe(2);
    box('period', 'tarda').click();
    expect(count()).toBe(4);
    theSwitch().click(); // one of the two was checked
    expect(box('period', 'romantics').checked).toBe(true);
    expect(count()).toBe(5);
    byId('personalitzat-crea').click();
    expect(onCreate).toHaveBeenCalledExactlyOnceWith({
      period: ['medieval', 'romantics'],
      oneRomantic: ['1'],
    });
  });

  test('is remembered, also with a composer', async () => {
    await custom.open({ period: ['romantics'], oneRomantic: ['1'] });
    expect(theSwitch().checked).toBe(true);
    expect(count()).toBe(3);
    compositor('bach');
    byId('personalitzat-crea').click();
    expect(onCreate).toHaveBeenCalledWith({ composer: ['Bach'], oneRomantic: ['1'] });
    await custom.open({});
    expect(theSwitch().checked).toBe(false);
    expect(labels('period')).toHaveLength(4);
  });
});
