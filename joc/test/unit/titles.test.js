import { expect, test } from 'vitest';
import { listTitles } from '../../server/titles.js';
import { createIndex, MOST, search } from '../../web/shared/titles.js';

const LIST = {
  composers: ['Txaikovski', 'Händel', 'Anònim'],
  works: [
    ['t5', 0, 'Simfonia núm. 5', 'Symphony No. 5', 'Op. 64'],
    ['t51', 0, 'Simfonia núm. 51', 'Symphony No. 51', ''],
    ['h', 1, 'Música aquàtica', 'Water Music', 'HWV 348-350'],
    ['s', 2, 'Cant de la Sibil·la', 'Song of the Sibyl', ''],
    ['g', 2, 'Große Fuge', '', 'BWV 988a'],
    ['same1', 2, 'Kyrie', 'Kyrie eleison', ''],
    ['same2', 2, 'Kyrie', 'Lord', ''],
  ],
};
const index = createIndex(LIST, { Txaikovski: 'Tchaikovsky' });
const ids = (typed, lang = 'ca') => search(index, typed, lang).works.map(({ id }) => id);

test('the list has the best-known works first, and does not repeat what it can', () => {
  const piece = (id, count, answer) => ({ id, recordings: Array(count).fill({ answer }) });
  const answer = (composer, ca, en, catalogue) => ({ composer, title: { ca, en }, catalogue });
  expect(
    listTitles([
      piece('a', 1, answer('X', 'Cant', 'Song', '')),
      piece('b', 3, answer('Y', 'Kyrie', 'Kyrie', 'Op. 1')),
      piece('c', 1, answer('X', 'Missa', 'Mass', '')),
    ]),
  ).toEqual({
    composers: ['X', 'Y'],
    works: [
      ['b', 1, 'Kyrie', '', 'Op. 1'],
      ['a', 0, 'Cant', 'Song', ''],
      ['c', 0, 'Missa', 'Mass', ''],
    ],
  });
});

test.each([
  ['simfonia 5', ['t5']],
  ['SYMPHONY 5', ['t5']],
  ['5 simf', ['t5']],
  ['fonia', []],
  ['musica aquatica', ['h']],
  ['Water Music', ['h']],
  ['water symphony', []],
  ['handel', ['h']],
  ['txaikovski', ['t5', 't51']],
  ['tchaik', ['t5', 't51']],
  ['sibilla', ['s']],
  ['sibil·la', ['s']],
  ['grosse', ['g']],
  ['große', ['g']],
  ['bwv 988', ['g']],
  ['bwv988', ['g']],
  ['op64', ['t5']],
  ['98', []],
  ['undefined', []],
  ['', []],
  [' .,', []],
])('%j finds %j', (typed, expected) => {
  expect(ids(typed)).toEqual(expected);
  expect(ids(typed, 'en')).toEqual(expected);
});

test('gives what is needed to show a work in both languages', () => {
  expect(search(index, 'fuge', 'en')).toEqual({
    works: [
      expect.objectContaining({
        id: 'g',
        composer: 'Anònim',
        title: { ca: 'Große Fuge', en: 'Große Fuge' },
        catalogue: 'BWV 988a',
      }),
    ],
    more: false,
  });
  expect(search(index, '', 'en')).toEqual({ works: [], more: false });
  expect(search(index, 'water', 'en').works[0].title.en).toBe('Water Music');
});

test('works that look the same appear once, in the language where they do', () => {
  expect(ids('kyrie', 'ca')).toEqual(['same1']);
  expect(ids('kyrie', 'en')).toEqual(['same1', 'same2']);
});

test('works that differ only in the catalogue number, or in the composer, do not look the same', () => {
  const works = [
    ['a', 0, 'Missa', '', '1'],
    ['b', 0, 'Missa', '', '2'],
    ['c', 1, 'Missa', '', '1'],
    ['d', 0, 'Missa 1', '', '2'],
    ['e', 0, 'Missa ', '', '1|2'],
    ['f', 0, 'Missa ', '', '12'],
  ];
  const found = search(createIndex({ composers: ['X', 'Y'], works }, {}), 'missa', 'ca').works;
  expect(found.map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
});

test('says when there are more works than it shows', () => {
  expect(MOST).toBe(8);
  const many = (n) =>
    search(
      createIndex(
        {
          composers: ['X'],
          works: Array.from({ length: n }, (_, i) => [`${i}`, 0, `Cant ${i}`, '', '']),
        },
        {},
      ),
      'cant',
      'ca',
    );
  expect(many(MOST).works).toHaveLength(MOST);
  expect(many(MOST).more).toBe(false);
  expect(many(MOST + 1).works.map(({ id }) => id)).toEqual([...'01234567']);
  expect(many(MOST + 1).more).toBe(true);
});
