// The pieces of the game, from the radio's files (the format is in scripts/radio-graella.py)
import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { isInGame } from '../web/shared/custom.js';
import { levelsOf } from './levels.js';

/**
 * Every work that has instruments, with its recordings. An answer has the texts that exist in
 * both languages, and otherwise the archive's Catalan names, which each page translates.
 * Some performers are called NULL in the archive, and some movements have no name.
 */
export function loadPieces(root) {
  const read = (file) => JSON.parse(readFileSync(path.join(root, file)));
  const catalogue = read('radio/cataleg.json');
  const files = Array.from({ length: catalogue.np }, (_, i) =>
    read(`radio/p/${String(i).padStart(2, '0')}.json`),
  );
  const levels = levelsOf(read('dades/index.json'));
  const englishTitles = read('i18n/titols-en.json');
  const englishMovements = read('i18n/movs-en.json');

  return catalogue.obres.flatMap((row, n) => {
    const [composerIndex, genre, instruments, , , , ownPeriod, ownRegion] = row;
    if (!instruments.length) return [];
    const { obres, pistes } = files[n % catalogue.np];
    const work = obres[n];
    const composer = catalogue.compositors[composerIndex];
    const region = catalogue.territoris[ownRegion ?? composer[6]];

    const answer = {
      id: work.id,
      title: { ca: work.titol, en: englishTitles[work.id] ?? work.titol },
      catalogue: work.cat,
      composer: composer[1],
      born: composer[3],
      died: composer[4],
      region: region ? [region] : [], // chant, for example, has none
      // Anonymous works have a period of their own
      period: catalogue.etapes[ownPeriod] ?? composer[5],
      genre: catalogue.generes[genre],
      instruments: instruments.map((i) => catalogue.instruments[i]),
    };
    const movements = (parts, names) =>
      parts.length > 1 ? parts.map(([, , m, name]) => names[m] || name).filter(Boolean) : [];

    const recordings = Object.entries(pistes[n]).map(([version, parts]) => ({
      videos: parts.map(([video]) => video),
      answer: {
        ...answer,
        label: work.v[version].segell,
        year: work.v[version].any,
        performers: work.v[version].interp.map(([name]) => name).filter((name) => name !== 'NULL'),
        movements: {
          ca: movements(parts, work.movs),
          en: movements(parts, englishMovements[work.id] ?? work.movs),
        },
      },
    }));
    return [{ id: work.id, level: levels.get(work.id), recordings }];
  });
}

/** What each work is and its level, by its id, to check guesses */
export const indexWorks = (pieces) =>
  new Map(pieces.map(({ id, level, recordings }) => [id, { ...recordings[0].answer, level }]));

/**
 * Chooses a recording of a work of a game (web/shared/custom.js), whose id is not in used, and
 * adds it there. Once all of them are used, they can be repeated.
 */
export function createDraw(pieces, random = randomInt) {
  const any = (list) => list[random(list.length)];
  return (used, game) => {
    const all = pieces.filter(({ level, recordings }) =>
      isInGame({ ...recordings[0].answer, level }, game),
    );
    let left = all.filter(({ id }) => !used.has(id));
    if (!left.length) {
      used.clear();
      left = all;
    }
    const { id, recordings } = any(left);
    used.add(id);
    return any(recordings);
  };
}
