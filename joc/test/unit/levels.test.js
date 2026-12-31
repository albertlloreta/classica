import { describe, expect, test } from 'vitest';
import { levelsOf } from '../../server/levels.js';
import {
  asInGame,
  isInGame,
  NONE,
  switchesFrom,
  toQuery,
  valueIn,
} from '../../web/shared/custom.js';
import { BROAD } from '../../web/shared/genres.js';
import { BROAD_REGIONS } from '../../web/shared/regions.js';
import { hasLevel, LEVELS } from '../../web/shared/levels.js';

test('each level has the works of the ones before', () => {
  const names = Object.keys(LEVELS);
  expect(names).toEqual(['easy', 'medium', 'hard', 'custom']);
  const has = (level) => names.filter((other) => hasLevel(level, other));
  expect(has('easy')).toEqual(['easy']);
  expect(has('medium')).toEqual(['easy', 'medium']);
  expect(has('hard')).toEqual(['easy', 'medium', 'hard']);
  expect(has('custom')).toEqual(names);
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

describe('the works of a game', () => {
  const song = { level: 'medium', composer: 'X', region: ['A', 'B'], genre: 'Veu' };
  const chant = { level: 'hard', composer: 'Anònim', region: [], genre: 'Veu' };
  const has = (level, filter) => [song, chant].map((work) => isInGame(work, { level, filter }));

  test.each([
    ['easy', {}, [false, false]],
    ['medium', {}, [true, false]],
    ['custom', {}, [true, true]],
    ['custom', { composer: ['X'] }, [true, false]],
    ['custom', { region: ['C', 'B'] }, [true, false]],
    ['custom', { region: ['C'] }, [false, false]],
    ['custom', { region: [NONE] }, [false, true]],
    ['custom', { region: ['A', NONE], genre: ['Veu', 'Coral'] }, [true, true]],
    ['custom', { region: ['A', NONE], genre: ['Coral'] }, [false, false]],
    ['medium', { region: ['A', NONE] }, [true, false]],
  ])('%s, with %j', (level, filter, expected) => {
    expect(has(level, filter)).toEqual(expected);
  });

  test('a custom game can have only those of a level', () => {
    const has = (pool) =>
      [song, chant].map((work) => isInGame(work, { level: 'custom', pool, filter: {} }));
    expect([has('easy'), has('medium'), has('hard')]).toEqual([
      [false, false],
      [true, false],
      [true, true],
    ]);
  });

  test('the two Romantic periods can be one', () => {
    const work = { ...song, period: 'tarda' };
    const has = (period, oneRomantic) =>
      isInGame(work, { level: 'custom', filter: { period: [period] }, oneRomantic });
    expect([has('romantics', true), has('tarda', true), has('romanticisme', true)]).toEqual([
      true,
      false,
      false,
    ]);
    expect([has('romantics', false), has('tarda', false)]).toEqual([false, true]);
    expect(valueIn('period', 'romanticisme', { oneRomantic: true })).toBe('romantics');
    expect(valueIn('period', 'barroc', { oneRomantic: true })).toBe('barroc');
    expect(asInGame(work, { oneRomantic: true })).toEqual({ ...work, period: 'romantics' });
    expect(asInGame(work, { oneRomantic: false })).toEqual(work);
  });

  test('some genres can be one', () => {
    const game = { broadGenres: true };
    const work = { ...song, period: 'tarda' };
    expect(asInGame(work, game)).toEqual({ ...work, genre: 'Música vocal' });
    expect(asInGame({ ...work, genre: 'Concert' }, game).genre).toBe('Concert');
    expect(asInGame(work, { oneRomantic: true }).genre).toBe('Veu');
    expect(valueIn('composer', 'Veu', game)).toBe('Veu');
    const groups = Object.groupBy(Object.keys(BROAD), (genre) => BROAD[genre]);
    expect(groups).toEqual({
      'Orquestra, simfonia i ballet': ['Orquestra', 'Simfonia', 'Ballet'],
      'Teclat i orgue': ['Teclat', 'Orgue'],
      'Música vocal': ['Veu', 'Coral', 'Cantata', 'Veu i piano', 'Veu i orquestra'],
      'Cambra i instrument sol': ['Cambra', 'Instrument sol', 'Guitarra'],
    });
  });

  test('some regions can be one, which a work has only once', () => {
    const game = { broadRegions: true };
    const region = ['Alemanya', 'França', 'Àustria i Suïssa'];
    const work = { ...song, region };
    expect(asInGame(work, game)).toEqual({
      ...work,
      region: ['Alemanya/Àustria/Suïssa', 'França'],
    });
    expect(asInGame(chant, game)).toEqual(chant);
    expect(asInGame(work, { broadGenres: true }).region).toEqual(region);
    const groups = Object.groupBy(Object.keys(BROAD_REGIONS), (name) => BROAD_REGIONS[name]);
    expect(groups).toEqual({
      'Alemanya/Àustria/Suïssa': ['Alemanya', 'Àustria i Suïssa'],
      "Rússia, i Europa central, de l'est i del sud-est": [
        "Centre i sud-est d'Europa",
        'Polònia, Ucraïna i Rússia',
      ],
    });
  });

  test('the switches of a game', () => {
    expect(switchesFrom((name) => name === 'broadGenres')).toEqual({
      oneRomantic: false,
      broadGenres: true,
      broadRegions: false,
    });
  });

  test('the lists of a filter go in an address', () => {
    expect(toQuery({})).toBe('');
    expect(toQuery({ region: ['Àustria i Suïssa', ''], genre: ['Veu'] })).toBe(
      'region=%C3%80ustria+i+Su%C3%AFssa&region=&genre=Veu',
    );
  });
});
