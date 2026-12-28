// Which works are in a game: its level and, if it is a custom one, its filter. The filter says
// which values some fields can have, such as { composer: ['Johann Sebastian Bach'] } or
// { period: ['barroc', 'medieval'], genre: ['Coral'] }. The other fields can have any.
import { hasLevel } from './levels.js';

export const NONE = ''; // the value of a field that a work does not have: chant has no region

/** The values of a field that a work has */
export function valuesIn(work, field) {
  const values = [work[field]].flat();
  return values.length ? values : [NONE];
}

export const isInGame = (work, { level, filter }) =>
  hasLevel(level, work.level) &&
  Object.entries(filter).every(([field, allowed]) =>
    valuesIn(work, field).some((value) => allowed.includes(value)),
  );

/** The part of an address that sends lists of values, by the name of their field */
export const toQuery = (lists) =>
  new URLSearchParams(
    Object.entries(lists).flatMap(([field, values]) => values.map((value) => [field, value])),
  ).toString();
