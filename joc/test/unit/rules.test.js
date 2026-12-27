import { describe, expect, test } from 'vitest';
import {
  certainFacts,
  FACTS,
  GUESSES,
  HINTS,
  isTrue,
  looksSame,
  MOST_POINTS,
  pointsFor,
  pointsOf,
  stillPossible,
  valuesOf,
} from '../../web/shared/rules.js';
import { createIndex } from '../../web/shared/titles.js';
import { LIST } from '../list.js';

test('naming the work is worth 10 points, less one for each wrong answer', () => {
  const guess = (...answers) => answers.map((right) => ({ right }));
  expect(GUESSES).toBe(10);
  expect(pointsFor([])).toBe(10);
  expect(pointsFor([guess(true)])).toBe(10);
  expect(pointsFor([guess(false)])).toBe(9);
  expect(pointsFor([guess(true, false), guess(false, false), guess(true)])).toBe(7);
  expect(pointsFor(Array(5).fill(guess(false, false)))).toBe(0);
  expect(pointsFor(Array(6).fill(guess(false, false)))).toBe(0);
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
      'easy',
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
      expect(stillPossible(works, clues, 'easy')).toContain(answer);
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
      hints: [],
      given: new Set(),
      ...more,
    });

  test('naming the work gives those of everything else too', () => {
    expect(MOST_POINTS).toBe(14);
    expect(points(['t5', 'missa'], 0, { named: true })).toBe(MOST_POINTS);
    expect(points(['t5', 'missa'], 9, { named: true })).toBe(5);
  });

  test.each([
    ['nothing in common', ['t5', 'missa'], 0],
    ['the composer, the region and the period', ['missa', 'trio'], 3],
    ['the genre', ['missa', 'cant'], 1],
    ['everything', ['t5', 't51'], 4],
    ['everything, without a region', ['cant', 'cant2'], 4],
  ])('works that share %s', (_, ids, expected) => {
    expect(points(ids, 3)).toBe(expected);
  });

  test('hints cost points, and what they give has none until the work is named', () => {
    expect(HINTS).toEqual({ region: 2, genre: 3, composer: 4, few: 7 });
    const hints = [{ field: 'region' }, { field: 'composer' }];
    const given = new Set(['region', 'composer', 'period']);
    expect(certainFacts(some('missa', 'trio'))).toEqual(['composer', 'region', 'period']);
    expect(points(['missa', 'trio'], 1, { hints, given })).toBe(-6);
    expect(points(['missa'], 1, { hints, given })).toBe(-5); // the genre
    expect(points(['missa'], 0, { hints, given, named: true })).toBe(MOST_POINTS - 6);
  });

  test('only the works of the level count', () => {
    const hard = new Map(works).set('missa', { ...works.get('missa'), level: 'hard' });
    const ids = (level) => stillPossible(hard, [], level).map(({ id }) => id);
    expect(ids('easy')).not.toContain('missa');
    expect(ids('hard')).toContain('missa');
  });
});
