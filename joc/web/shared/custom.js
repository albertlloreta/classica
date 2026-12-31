// Which works are in a game: its level and, if it is a custom one, its filter. The filter says
// which values some fields can have, such as { composer: ['Johann Sebastian Bach'] } or
// { period: ['barroc', 'medieval'], genre: ['Coral'] }. The other fields can have any.
// A custom game takes its works from those of another level, its pool. It can also have
// oneRomantic: the two Romantic periods are then the same one. With broadGenres, some genres are
// joined too.
import { BROAD } from './genres.js';
import { hasLevel } from './levels.js';
import { ROMANTICS } from './periods.js';

const TOGETHER = {
  period: { needs: 'oneRomantic', names: { romanticisme: ROMANTICS, tarda: ROMANTICS } },
  genre: { needs: 'broadGenres', names: BROAD },
};

/** The value of a field in a game, where it can be joined with others */
export function valueIn(field, value, game) {
  const { needs, names } = TOGETHER[field] ?? {};
  return (game[needs] && names[value]) || value;
}

/** A work with the period and the genre that it has in a game */
export const asInGame = (work, game) =>
  game.oneRomantic || game.broadGenres
    ? {
        ...work,
        period: valueIn('period', work.period, game),
        genre: valueIn('genre', work.genre, game),
      }
    : work;

export const NONE = ''; // the value of a field that a work does not have: chant has no region

/** The values of a field that a work has */
export function valuesIn(work, field) {
  const values = [work[field]].flat();
  return values.length ? values : [NONE];
}

export const isInGame = (work, game) =>
  hasLevel(game.pool ?? game.level, work.level) &&
  Object.entries(game.filter).every(([field, allowed]) =>
    valuesIn(asInGame(work, game), field).some((value) => allowed.includes(value)),
  );

/** The part of an address that sends lists of values, by the name of their field */
export const toQuery = (lists) =>
  new URLSearchParams(
    Object.entries(lists).flatMap(([field, values]) => values.map((value) => [field, value])),
  ).toString();
