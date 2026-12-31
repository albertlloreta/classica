// Which works are in a game: its level and, if it is a custom one, its filter. The filter says
// which values some fields can have, such as { composer: ['Johann Sebastian Bach'] } or
// { period: ['barroc', 'medieval'], genre: ['Coral'] }. The other fields can have any.
// A custom game takes its works from those of another level, its pool. It can also have
// oneRomantic: the two Romantic periods are then the same one.
import { hasLevel } from './levels.js';
import { ROMANTICS } from './periods.js';

const TOGETHER = { romanticisme: ROMANTICS, tarda: ROMANTICS };

export const periodIn = (period, { oneRomantic }) => (oneRomantic && TOGETHER[period]) || period;

/** A work with the period that it has in a game */
export const asInGame = (work, game) =>
  game.oneRomantic ? { ...work, period: periodIn(work.period, game) } : work;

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
