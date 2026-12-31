import { describe, expect, test } from 'vitest';
import {
  certainFacts,
  FACTS,
  GUESSES,
  HINTS,
  isTrue,
  looksSame,
  MOST_POINTS,
  PIECES,
  pointsForSpeed,
  pointsOf,
  stillPossible,
  valuesOf,
} from '../../web/shared/rules.js';
import { createIndex } from '../../web/shared/titles.js';
import { LIST } from '../list.js';

const EASY = { level: 'easy', filter: {} };

test('a perfect game is worth 300 points', () => {
  expect([GUESSES, PIECES, MOST_POINTS]).toEqual([10, 10, 30]);
  expect(PIECES * MOST_POINTS).toBe(300);
});

const WORK = { composer: 'Bach', catalogue: 'BWV 1', title: { ca: 'Missa', en: 'Mass' } };
test.each([
  [{}, true],
  [{ catalogue: 'bwv 1' }, true],
  [{ title: { ca: 'Míssa', en: 'Other' } }, true],
  [{ title: { ca: 'Una altra', en: 'mass' } }, true],
  [{ title: { ca: 'Una altra', en: 'Other' } }, false],
  [{ composer: 'Haydn' }, false],
  [{ catalogue: 'BWV 2' }, false],
])('a work with %j looks the same: %j', (change, expected) => {
  expect(looksSame(WORK, { ...WORK, ...change })).toBe(expected);
});

describe('clues', () => {
  const works = createIndex(LIST, {});
  const mass = works.get('missa');

  test.each([
    ['work', 'missa', true],
    ['work', 'trio', false],
    ['composer', 'Bach', true],
    ['composer', 'Anònim', false],
    ['period', 'barroc', true],
    ['region', 'Alemanya', true],
    ['region', 'França', false],
    ['genre', 'Cambra', false],
  ])('%s %s: %j', (field, value, expected) => {
    expect(isTrue(mass, { field, value }, works)).toBe(expected);
  });

  const possible = (...clues) =>
    stillPossible(
      works,
      clues.map(([field, value, right]) => ({ field, value, right })),
      EASY,
    ).map(({ id }) => id);

  test('leave only the works that fit all of them', () => {
    expect(possible()).toEqual([...works.keys()]);
    expect(possible(['composer', 'Bach', true])).toEqual(['missa', 'trio']);
    expect(possible(['composer', 'Bach', false], ['period', 'tarda', false])).toEqual([
      'cant',
      'cant2',
    ]);
    expect(possible(['work', 't5', false], ['genre', 'Simfonia', true])).toEqual(['t51']);
  });

  test('works without a region fit only wrong ones', () => {
    expect(possible(['region', 'Alemanya', true])).toEqual(['missa', 'trio']);
    expect(possible(['region', 'Alemanya', false])).toEqual(['t5', 't51', 'cant', 'cant2']);
  });

  test('a hint can say that the work has no region', () => {
    expect(possible(['region', null, true])).toEqual(['cant', 'cant2']);
  });

  test('a hint can leave only some works', () => {
    expect(possible(['few', ['t5', 'missa', 'cant'], true], ['genre', 'Veu', true])).toEqual([
      'missa',
      'cant',
    ]);
  });

  test('a wrong work takes with it those that look the same', () => {
    expect(possible(['work', 'cant', false], ['composer', 'Anònim', true])).toEqual([]);
  });

  test('the right work always remains possible, whatever is guessed', () => {
    const values = ['work', ...FACTS].flatMap((field) =>
      field === 'work'
        ? [...works.keys()].map((value) => ({ field, value }))
        : [...works.values()].flatMap((work) =>
            [work[field]].flat().map((value) => ({ field, value })),
          ),
    );
    for (const answer of works.values()) {
      const clues = values.map((clue) => ({ ...clue, right: isTrue(answer, clue, works) }));
      expect(stillPossible(works, clues, EASY)).toContainEqual(answer);
    }
  });

  test('tell what all the works have, and what only some do', () => {
    const some = (...ids) => ids.map((id) => works.get(id));
    expect(valuesOf(some('missa', 'trio'), 'composer')).toEqual({ known: ['Bach'], open: [] });
    expect(valuesOf(some('missa', 'trio'), 'genre')).toEqual({
      known: [],
      open: ['Veu', 'Cambra'],
    });
    expect(valuesOf(some('missa', 'cant'), 'region')).toEqual({ known: [], open: ['Alemanya'] });
  });
});

describe('the points of a round', () => {
  const works = createIndex(LIST, {});
  const some = (...ids) => ids.map((id) => works.get(id));
  const points = (ids, guesses, more) =>
    pointsOf({
      possible: some(...ids),
      guesses: Array(guesses).fill([{ right: false }]),
      named: false,
      seconds: 100, // too late for more points
      hints: [],
      given: new Set(),
      ...more,
    });

  const guess = (...answers) => answers.map((right) => ({ right }));

  test.each([
    ['the first guess', [guess(true)], [], 20],
    ['the first guess, with a mistake in it', [guess(true, false)], [], 19],
    ['the first guess, after a hint', [guess(true)], [{ field: 'region' }], 12],
    ['the second guess, after a right one', [guess(true), guess(true)], [], 13],
    ['the second guess, after a wrong one', [guess(false), guess(true)], [], 12],
    [
      'the third guess, after 3 mistakes',
      [guess(true, false), guess(false, false), guess(true)],
      [],
      9,
    ],
    [
      'the last guess, after 18 mistakes',
      [...Array(9).fill(guess(false, false)), guess(true)],
      [],
      1,
    ],
  ])('naming the work in %s', (_, guesses, hints, expected) => {
    expect(points(['t5', 'missa'], 0, { named: true, guesses, hints })).toBe(expected);
  });

  test.each([
    [0, 10],
    [9, 10],
    [10, 9],
    [19, 9],
    [20, 8],
    [99, 1],
    [100, 0],
    [1000, 0],
  ])('naming it after %i seconds gives %i more', (seconds, more) => {
    expect(pointsForSpeed(seconds)).toBe(more);
    const guesses = [guess(true)];
    expect(points(['missa'], 0, { named: true, guesses, seconds })).toBe(20 + more);
    expect(points(['missa'], 0, { seconds })).toBe(4); // only for naming it
  });

  test('naming the work always gives a point at least', () => {
    const all = Object.keys(HINTS).map((field) => ({ field })); // they cost 16
    const naming = (wrong, hints) =>
      points(['missa'], 0, {
        named: true,
        guesses: [...Array(wrong).fill(guess(false)), guess(true)],
        hints,
      });
    expect([5, 6, 7, 9].map((wrong) => naming(wrong, []))).toEqual([4, 2, 1, 1]);
    expect(naming(0, all)).toBe(1);
    expect(naming(9, all)).toBe(1);
  });

  test('every wrong answer costs a point, until there are none left', () => {
    for (let wrong = 0; wrong <= 50; wrong += 1) {
      const guesses = [guess(true, ...Array(wrong).fill(false))];
      expect(points(['t5', 'missa'], 0, { guesses })).toBe(0);
      expect(points(['missa'], 0, { guesses })).toBe(Math.max(0, 4 - wrong));
      const least = Math.max(1, 20 - wrong);
      expect(points(['missa'], 0, { guesses, named: true })).toBe(least);
    }
  });

  test.each([
    ['nothing in common', ['t5', 'missa'], 0],
    ['the composer, the region and the period', ['missa', 'trio'], 3],
    ['the genre', ['missa', 'cant'], 1],
    ['everything', ['t5', 't51'], 4],
    ['everything, without a region', ['cant', 'cant2'], 4],
  ])('works that share %s', (_, ids, expected) => {
    expect(points(ids, 0)).toBe(expected);
    expect(points(ids, 3)).toBe(Math.max(0, expected - 3));
  });

  test('hints cost points, and what they give has none until the work is named', () => {
    expect(HINTS).toEqual({ region: 2, genre: 3, composer: 4, few: 7 });
    const hints = [{ field: 'region' }, { field: 'composer' }];
    const given = new Set(['region', 'composer', 'period']);
    expect(certainFacts(some('missa', 'trio'))).toEqual(['composer', 'region', 'period']);
    expect(points(['missa', 'trio'], 1, { hints, given })).toBe(0);
    const [region] = hints;
    const one = { hints: [region], given: new Set(['region']) };
    expect(points(['missa'], 0, one)).toBe(3 - 2);
    const guesses = [guess(true)];
    expect(points(['missa'], 0, { hints, given, guesses, named: true })).toBe(4 + 10 - 6);
  });

  test('only the works of the level count', () => {
    const hard = new Map(works).set('missa', { ...works.get('missa'), level: 'hard' });
    const ids = (level) => stillPossible(hard, [], { level, filter: {} }).map(({ id }) => id);
    expect(ids('easy')).not.toContain('missa');
    expect(ids('hard')).toContain('missa');
  });
});
