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

test('10 guesses, worth from 10 points to 1', () => {
  expect(GUESSES).toBe(10);
  expect(pointsFor(1)).toBe(10);
  expect(pointsFor(GUESSES)).toBe(1);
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
    ['instruments', 'Cor', true],
    ['instruments', 'Violí', false],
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
    expect(possible(['instruments', 'Veu', true], ['instruments', 'Cor', true])).toEqual(['missa']);
    expect(possible(['work', 't5', false], ['genre', 'Simfonia', true])).toEqual(['t51']);
  });

  test('works without a region fit only wrong ones', () => {
    expect(possible(['region', 'Alemanya', true])).toEqual(['missa', 'trio']);
    expect(possible(['region', 'Alemanya', false])).toEqual(['t5', 't51', 'cant', 'cant2']);
  });

  test('a hint can say that the work has no region', () => {
    expect(possible(['region', null, true])).toEqual(['cant', 'cant2']);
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
    expect(valuesOf(some('missa', 'cant'), 'instruments')).toEqual({
      known: ['Veu'],
      open: ['Orquestra', 'Cor'],
    });
  });
});

describe('the points of a round', () => {
  const works = createIndex(LIST, {});
  const some = (...ids) => ids.map((id) => works.get(id));
  const points = (ids, guesses, more) =>
    pointsOf({
      possible: some(...ids),
      guesses: Array(guesses).fill([]),
      named: false,
      hints: [],
      given: [],
      ...more,
    });

  test('naming the work gives those of everything else too', () => {
    expect(MOST_POINTS).toBe(15);
    expect(points(['t5', 'missa'], 1, { named: true })).toBe(MOST_POINTS);
    expect(points(['t5', 'missa'], 10, { named: true })).toBe(6);
  });

  test.each([
    ['nothing in common', ['t5', 'missa'], 0],
    ['the composer, the region and the period', ['missa', 'trio'], 3],
    ['the genre', ['missa', 'cant'], 1],
    ['everything', ['t5', 't51'], 5],
    ['everything, without a region', ['cant', 'cant2'], 5],
  ])('works that share %s', (_, ids, expected) => {
    expect(points(ids, 3)).toBe(expected);
  });

  test('hints cost points, and what they give has none until the work is named', () => {
    expect(HINTS).toEqual({ region: 2, composer: 4 });
    const hints = [{ field: 'region' }, { field: 'composer' }];
    const given = ['region', 'composer', 'period'];
    expect(certainFacts(some('missa', 'trio'))).toEqual(['composer', 'region', 'period']);
    expect(points(['missa', 'trio'], 1, { hints, given })).toBe(-6);
    expect(points(['missa'], 1, { hints, given })).toBe(-4); // the genre and the instruments
    expect(points(['missa'], 1, { hints, given, named: true })).toBe(MOST_POINTS - 6);
  });

  test('only the works of the level count', () => {
    const hard = new Map(works).set('missa', { ...works.get('missa'), level: 'hard' });
    const ids = (level) => stillPossible(hard, [], level).map(({ id }) => id);
    expect(ids('easy')).not.toContain('missa');
    expect(ids('hard')).toContain('missa');
  });
});
