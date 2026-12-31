import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createDraw, indexWorks, loadPieces } from '../../server/pieces.js';
import { PERIODS } from '../../web/shared/periods.js';
import { siteRoot } from '../texts.js';

const recording = (...names) => ({
  interp: names.map((name) => [name, 'role']),
  segell: `Label ${names[0]}`,
  any: 1990,
});
const FILES = {
  'radio/cataleg.json': {
    np: 2,
    obres: [
      [0, 0, [1], 60, 0, 1911],
      [0, 1, [], 60, 0, null],
      [1, 1, [0, 1], 60, 0, null, 0, 1, 5],
      [2, 1, [0], 60, 0, null],
      [1, 1, [0], 60, 0, null, 0, null, 5],
    ],
    compositors: [
      ['stravinsky', 'Igor Stravinski', 'Stravinski', 1882, 1971, 'segle-xx', 0, 0],
      ['anonim', 'Anònim', 'Anònim', '', '', '', null, 0],
      ['lully', 'Lully', 'Lully', 1632, 1687, 'barroc', 1, 0],
    ],
    generes: ['Ballet', 'Veu'],
    instruments: ['Veu', 'Orquestra'],
    etapes: ['medieval', 'barroc'],
    territoris: ['Polònia, Ucraïna i Rússia', 'França'],
  },
  'dades/index.json': {
    camps: ['id', 'c', 'auto', 'imp'],
    compositors: [{ id: 'igor', imp: 3 }, { id: 'anonim' }],
    obres: [
      ['=petruixka', 0, 1, 3],
      ['=cant', 1],
      ['=duo', 0, 1, 0],
      ['=eco', 1, 1, 1],
      ['=gregoria', 1, 1],
    ],
  },
  'radio/p/00.json': {
    obres: {
      0: {
        id: 'petruixka',
        titol: 'Petruixka',
        cat: 'K 12',
        movs: ['Fira', '', 'Final'],
        v: { x: recording('A', 'NULL', 'B'), y: recording('C') },
      },
      2: { id: 'cant', titol: 'Cant', cat: '', movs: ['Cant'], v: { z: recording('D') } },
      4: { id: 'gregoria', titol: 'Kyrie', cat: '', movs: [], v: { z: recording('F') } },
    },
    pistes: {
      0: {
        x: [
          ['v1', 9, 2, 'part 1'],
          ['v2', 9, 1, 'part 2'],
          ['v3', 9, 1, ''],
        ],
        y: [
          ['v4', 9, 0, ''],
          ['v5', 9, 7, 'part 5'],
        ],
      },
      2: { z: [['v6', 9, 0, '']] },
      4: { z: [['v8', 9, 0, '']] },
    },
  },
  'radio/p/01.json': {
    obres: {
      1: { id: 'duo', titol: 'Duo', cat: '', movs: [], v: { z: recording('G') } },
      3: { id: 'eco', titol: 'Eco', cat: '', movs: [], v: { z: recording('E') } },
    },
    pistes: { 1: { z: [['v9', 9, 0, '']] }, 3: { z: [['v7', 9, 0, '']] } },
  },
  'i18n/titols-en.json': { petruixka: 'Petrushka' },
  'i18n/movs-en.json': { petruixka: ['Fair', '', 'End'] },
};

describe('the catalogue', () => {
  let root, pieces;
  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'classica-pieces-'));
    for (const [file, content] of Object.entries(FILES)) {
      await mkdir(path.dirname(path.join(root, file)), { recursive: true });
      await writeFile(path.join(root, file), JSON.stringify(content));
    }
    pieces = loadPieces(root);
  });
  afterAll(() => rm(root, { recursive: true }));

  test('has every work, also those with no instruments', () => {
    const ids = ['petruixka', 'duo', 'cant', 'eco', 'gregoria'];
    expect(pieces.map(({ id }) => id)).toEqual(ids);
    expect(pieces[1].recordings[0].answer.instruments).toEqual([]);
  });

  test('a ballet, with its names in both languages', () => {
    const common = {
      id: 'petruixka',
      title: { ca: 'Petruixka', en: 'Petrushka' },
      catalogue: 'K 12',
      composer: 'Igor Stravinski',
      born: 1882,
      died: 1971,
      region: ['Polònia, Ucraïna i Rússia'],
      period: 'segle-xx',
      genre: 'Ballet',
      instruments: ['Orquestra'],
    };
    expect(pieces[0].recordings).toEqual([
      {
        videos: ['v1', 'v2', 'v3'],
        answer: {
          ...common,
          label: 'Label A',
          year: 1990,
          performers: ['A', 'B'],
          movements: { ca: ['Final', 'part 2'], en: ['End', 'part 2'] },
        },
      },
      {
        videos: ['v4', 'v5'],
        answer: {
          ...common,
          label: 'Label C',
          year: 1990,
          performers: ['C'],
          movements: { ca: ['Fira', 'part 5'], en: ['Fair', 'part 5'] },
        },
      },
    ]);
  });

  test('an anonymous work has a period of its own, and may have no English title', () => {
    expect(pieces[2].recordings).toEqual([
      {
        videos: ['v6'],
        answer: {
          id: 'cant',
          title: { ca: 'Cant', en: 'Cant' },
          catalogue: '',
          composer: 'Anònim',
          born: '',
          died: '',
          region: ['França'],
          label: 'Label D',
          year: 1990,
          period: 'medieval',
          genre: 'Veu',
          instruments: ['Veu', 'Orquestra'],
          performers: ['D'],
          movements: { ca: [], en: [] },
        },
      },
    ]);
  });

  test("the region is the composer's, and chant has none", () => {
    const regions = pieces.slice(3).map(({ recordings }) => recordings[0].answer.region);
    expect(regions).toEqual([['França'], []]);
  });

  test('each work has a level', () => {
    expect(pieces.map(({ level }) => level)).toEqual(['easy', 'hard', 'easy', 'medium', 'hard']);
  });

  test('works by their id', () => {
    const works = indexWorks(pieces);
    expect([...works.keys()]).toEqual(['petruixka', 'duo', 'cant', 'eco', 'gregoria']);
    expect(works.get('cant')).toMatchObject({
      level: 'easy',
      composer: 'Anònim',
      title: { ca: 'Cant' },
    });
  });

  test('movements without English names keep their own', async () => {
    await writeFile(path.join(root, 'i18n/movs-en.json'), '{}');
    expect(loadPieces(root)[0].recordings[1].answer.movements.en).toEqual(['Fira', 'part 5']);
  });
});

test('the real catalogue can be played whole', () => {
  const pieces = loadPieces(siteRoot());
  expect(pieces.length).toBeGreaterThan(15_500);
  expect(new Set(pieces.map(({ id }) => id)).size).toBe(pieces.length);
  const wrong = pieces.filter(
    ({ recordings }) =>
      !recordings.length ||
      recordings.some(
        ({ videos, answer }) =>
          !videos.length ||
          !videos.every((video) => /^[\w-]{11}$/.test(video)) ||
          !answer.title.ca ||
          !answer.composer ||
          !answer.genre ||
          !answer.instruments.every(Boolean) ||
          !PERIODS[answer.period],
      ),
  );
  expect(wrong).toEqual([]);

  // Every composer has a region. Of the anonymous works, chant and a few others have none
  const without = pieces.filter(({ recordings }) => !recordings[0].answer.region.length);
  expect(new Set(without.map(({ recordings }) => recordings[0].answer.composer))).toEqual(
    new Set(['Anònim']),
  );

  const count = (...levels) => pieces.filter(({ level }) => levels.includes(level)).length;
  expect(count('easy', 'medium', 'hard')).toBe(pieces.length);
  expect(count('easy')).toBeGreaterThan(150);
  expect(count('easy')).toBeLessThan(400);
  expect(count('medium')).toBeGreaterThan(500);
  expect(count('medium')).toBeLessThan(1500);
  const levelOf = (title) =>
    pieces.find(({ recordings }) => recordings[0].answer.title.ca === title).level;
  expect(levelOf('Les quatre estacions')).toBe('easy');
  expect(levelOf('Rhapsody in Blue')).toBe('easy');
  expect(levelOf('Carmina Burana')).toBe('medium');
});

describe('drawing', () => {
  const pieces = ['a', 'b', 'c'].map((id) => ({
    id,
    level: id === 'c' ? 'medium' : 'easy',
    recordings: [1, 2].map((n) => ({ name: `${id}${n}`, answer: { composer: id, region: [] } })),
  }));
  const game = (level, filter = {}) => ({ level, filter });

  test('chooses the work, and then one of its recordings', () => {
    const asked = [];
    const draw = createDraw(pieces, (n) => {
      asked.push(n);
      return n - 1;
    });
    const used = new Set(['c']);
    expect(draw(used, game('hard')).name).toBe('b2');
    expect(asked).toEqual([2, 2]);
    expect([...used]).toEqual(['c', 'b']);
  });

  test('is random unless told otherwise', () => {
    expect(createDraw(pieces)(new Set(), game('hard')).name).toMatch(/^[abc][12]$/);
  });

  test('repeats no work until all have been played', () => {
    // Always the first one left: by chance, random ones could look right when they are not
    const draw = createDraw(pieces, () => 0);
    const used = new Set();
    const works = () => [1, 2, 3].map(() => draw(used, game('medium')).name[0]).sort();
    expect(works()).toEqual(['a', 'b', 'c']);
    expect(works()).toEqual(['a', 'b', 'c']);
    expect(used.size).toBe(3);
  });

  test('chooses only works of the level, also when all have been played', () => {
    const draw = createDraw(pieces, () => 0);
    const used = new Set();
    expect([1, 2, 3, 4].map(() => draw(used, game('easy')).name[0])).toEqual(['a', 'b', 'a', 'b']);
    const last = createDraw(pieces, (n) => n - 1);
    expect([1, 2, 3].map(() => last(new Set(['b']), game('easy')).name)).toEqual([
      'a2',
      'a2',
      'a2',
    ]);
    expect(last(new Set(['a', 'b']), game('easy')).name).toBe('b2');
  });

  test('chooses only works that a custom game can have', () => {
    const draw = createDraw(pieces, () => 0);
    const custom = game('custom', { composer: ['b', 'c'] });
    const used = new Set();
    expect([1, 2, 3].map(() => draw(used, custom).name)).toEqual(['b1', 'c1', 'b1']);
  });
});
