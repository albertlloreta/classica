import { expect, test } from 'vitest';
import { levelsOf } from '../../server/levels.js';
import { hasLevel, LEVELS } from '../../web/shared/levels.js';

test('each level has the works of the ones before', () => {
  const names = Object.keys(LEVELS);
  expect(names).toEqual(['easy', 'medium', 'hard']);
  const has = (level) => names.filter((other) => hasLevel(level, other));
  expect(has('easy')).toEqual(['easy']);
  expect(has('medium')).toEqual(['easy', 'medium']);
  expect(has('hard')).toEqual(names);
});

test.each([
  ['chosen by hand', [0, 0], 0, 'easy'],
  ['chosen by hand, with nothing else in its row', [], 0, 'easy'],
  ['important, by an important composer', [1, 2], 2, 'easy'],
  ['important, by another composer', [1, 3], 1, 'medium'],
  ['less important, by an important composer', [1, 1], 3, 'medium'],
  ['the rest', [1, 0], 3, 'hard'],
  ['the rest, with nothing else in its row', [1], 3, 'hard'],
])('a work %s', (_, fields, imp, expected) => {
  const index = {
    camps: ['id', 'c', 'titol', 'auto', 'imp'],
    compositors: [
      { id: 'other', imp: 0 },
      { id: 'bach', imp },
    ],
    obres: [
      ['missa', 1, 'Missa', ...fields],
      ['=own-id', 1, 'Missa', ...fields],
    ],
  };
  expect([...levelsOf(index)]).toEqual([
    ['bach-missa', expected],
    ['own-id', expected],
  ]);
});
