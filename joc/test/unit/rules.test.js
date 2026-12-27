import { expect, test } from 'vitest';
import { GUESSES, looksSame, pointsFor } from '../../web/shared/rules.js';

test('10 guesses, worth from 10 points to 1', () => {
  expect(GUESSES).toBe(10);
  expect(pointsFor(1)).toBe(10);
  expect(pointsFor(GUESSES)).toBe(1);
});

const WORK = { composer: 'Bach', catalogue: 'BWV 1', title: { ca: 'Missa', en: 'Mass' } };
test.each([
  [{}, true],
  [{ composer: 'BACH' }, true],
  [{ title: { ca: 'Míssa', en: 'Other' } }, true],
  [{ title: { ca: 'Una altra', en: 'mass' } }, true],
  [{ title: { ca: 'Una altra', en: 'Other' } }, false],
  [{ composer: 'Haydn' }, false],
  [{ catalogue: 'BWV 2' }, false],
])('a work with %j looks the same: %j', (change, expected) => {
  expect(looksSame(WORK, { ...WORK, ...change })).toBe(expected);
});
