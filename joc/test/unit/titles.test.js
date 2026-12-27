import { expect, test } from 'vitest';
import { listTitles } from '../../server/titles.js';
import { createIndex, findComposers, findWorks, MOST } from '../../web/shared/titles.js';
import { ENGLISH, LIST } from '../list.js';

const index = createIndex(LIST, ENGLISH);
const search = (typed, lang) => findWorks(index.values(), typed, lang);
const ids = (typed, lang = 'ca') => search(typed, lang).found.map(({ id }) => id);

test('the list has the best-known works first, and does not repeat what it can', () => {
  const piece = (id, count, answer) => ({
    id,
    level: id === 'b' ? 'hard' : 'easy',
    recordings: Array(count).fill({ answer }),
  });
  const answer = (composer, ca, en, catalogue, period, genre, region) => ({
    composer,
    title: { ca, en },
    catalogue,
    period,
    genre,
    region,
  });
  expect(
    listTitles([
      piece('a', 1, answer('X', 'Cant', 'Song', '', 'barroc', 'Veu', ['França'])),
      piece('b', 3, answer('Y', 'Kyrie', 'Kyrie', 'Op. 1', 'medieval', 'Veu', [])),
      piece('c', 1, answer('X', 'Missa', 'Mass', '', 'barroc', 'Coral', ['França'])),
    ]),
  ).toEqual({
    composers: ['Y', 'X'],
    regions: ['França'],
    levels: ['hard', 'easy'],
    periods: ['medieval', 'barroc'],
    genres: ['Veu', 'Coral'],
    works: [
      ['b', 0, 'Kyrie', '', 'Op. 1', 0, 0, [], 0],
      ['a', 1, 'Cant', 'Song', '', 1, 0, [0], 1],
      ['c', 1, 'Missa', 'Mass', '', 1, 1, [0], 1],
    ],
  });
});

test('the index has all that is known of each work', () => {
  expect([...index.keys()]).toEqual(['t5', 't51', 'missa', 'trio', 'cant', 'cant2']);
  expect(index.get('missa')).toEqual({
    id: 'missa',
    composer: 'Bach',
    title: { ca: 'Missa', en: 'Mass' },
    catalogue: 'BWV 232',
    level: 'easy',
    region: ['Alemanya'],
    period: 'barroc',
    genre: 'Veu',
    words: expect.any(String),
  });
  expect(index.get('trio').title).toEqual({ ca: 'Trio', en: 'Trio' });
});

test.each([
  ['simfonia 5', ['t5']],
  ['SYMPHONY 5', ['t5']],
  ['5 simf', ['t5']],
  ['fonia', []],
  ['mass', ['missa']],
  ['mass symphony', []],
  ['txaikovski', ['t5', 't51']],
  ['tchaik', ['t5', 't51']],
  ['another', ['cant2']],
  ['bwv 232', ['missa']],
  ['bwv232', ['missa']],
  ['op64', ['t5']],
  ['23', []],
  ['undefined', []],
])('%j finds %j', (typed, expected) => {
  expect(ids(typed)).toEqual(expected);
  expect(ids(typed, 'en')).toEqual(expected);
  expect(search(typed, 'ca').more).toBe(false);
});

test('accents, capitals and ß do not matter', () => {
  const works = [['g', 0, 'Große Fuge', '', '', 0, 0, [], 0]];
  const german = createIndex({ ...LIST, composers: ['Händel'], works }, {});
  for (const typed of ['grosse', 'große', 'GROSSE', 'handel', 'Händel'])
    expect(findWorks(german.values(), typed, 'ca').found).toHaveLength(1);
  expect(ids('sibilla')).toEqual(['cant']);
  expect(ids('SIBIL·LA')).toEqual(['cant']);
});

test('works that look the same appear once, in the language where they do', () => {
  expect(ids('cant sibil', 'ca')).toEqual(['cant']);
  expect(ids('cant sibil', 'en')).toEqual(['cant', 'cant2']);
});

test('works that differ in the catalogue number, or in the composer, do not look the same', () => {
  const works = [
    ['a', 0, 'Missa', '1'],
    ['b', 0, 'Missa', '2'],
    ['c', 1, 'Missa', '1'],
    ['d', 0, 'Missa 1', '2'],
    ['e', 0, 'Missa ', '1|2'],
    ['f', 0, 'Missa ', '12'],
  ].map(([id, c, title, catalogue]) => [id, c, title, '', catalogue, 0, 0, [], 0]);
  const all = createIndex({ ...LIST, works }, {});
  const { found } = findWorks(all.values(), 'missa', 'ca');
  expect(found.map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
});

test('says when there are more than it shows', () => {
  expect(MOST).toBe(12);
  const names = (n) => Array.from({ length: n }, (_, i) => `Bach ${i}`);
  expect(findComposers(names(MOST), 'bach', {})).toEqual({ found: names(MOST), more: false });
  expect(findComposers(names(MOST + 1), 'bach', {})).toEqual({ found: names(MOST), more: true });
});

test.each(['', ' .,'])('%j finds all of them, unless they are too many to show', (typed) => {
  expect(ids(typed)).toEqual(['t5', 't51', 'missa', 'trio', 'cant']);
  expect(ids(typed, 'en')).toEqual(['t5', 't51', 'missa', 'trio', 'cant', 'cant2']);
  const names = (n) => Array.from({ length: n }, (_, i) => `Bach ${i}`);
  expect(findComposers(names(12), typed, {})).toEqual({ found: names(12), more: false });
  expect(findComposers(names(13), typed, {})).toEqual({ found: [], more: false });
});

test('composers are found in both languages, among those given', () => {
  const names = ['Txaikovski', 'Bach'];
  expect(findComposers(names, 'tchai', ENGLISH).found).toEqual(['Txaikovski']);
  expect(findComposers(names, 'txai', ENGLISH).found).toEqual(['Txaikovski']);
  expect(findComposers(names, 'undefined', ENGLISH).found).toEqual([]);
  expect(findComposers(['Bach'], 'txai', ENGLISH).found).toEqual([]);
});
