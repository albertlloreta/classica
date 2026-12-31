// Which works are in a game: its level and, if it is a custom one, its filter. The filter says
// which values some fields can have, such as { composer: ['Johann Sebastian Bach'] } or
// { period: ['barroc', 'medieval'], genre: ['Coral'] }. The other fields can have any.
// A custom game takes its works from those of another level, its pool. Every game
// says which of the SWITCHES are on. Each joins some values of a field, such as the two Romantic
// periods, and then they are the same one.
import { BROAD } from './genres.js';
import { hasLevel } from './levels.js';
import { ROMANTICS } from './periods.js';
import { BROAD_REGIONS } from './regions.js';

/** Their fields, and the names of the joined values */
export const SWITCHES = {
  oneRomantic: { field: 'period', names: { romanticisme: ROMANTICS, tarda: ROMANTICS } },
  broadGenres: { field: 'genre', names: BROAD },
  broadRegions: { field: 'region', names: BROAD_REGIONS },
};

/** Whether each switch is on, given a function that says it from the name */
export const switchesFrom = (isOn) =>
  Object.fromEntries(Object.keys(SWITCHES).map((name) => [name, isOn(name)]));

/** The value of a field in a game, where it can be joined with others */
export function valueIn(field, value, game) {
  const [name] = Object.keys(SWITCHES).filter((one) => SWITCHES[one].field === field);
  return (game[name] && SWITCHES[name].names[value]) || value;
}

/** A work with the period, the genre and the regions that it has in a game */
export const asInGame = (work, game) => ({
  ...work,
  period: valueIn('period', work.period, game),
  genre: valueIn('genre', work.genre, game),
  region: [...new Set(work.region.map((region) => valueIn('region', region, game)))],
});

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
