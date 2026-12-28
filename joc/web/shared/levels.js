// How well known the pieces of a game are. Each level has the works of the ones before it too.
// The last one is for custom games, which have a filter as well (custom.js).
export const CUSTOM = 'custom';
export const LEVELS = {
  easy: 'Fàcil',
  medium: 'Mitjà',
  hard: 'Difícil',
  [CUSTOM]: 'Personalitzat',
}; // with their names
const ORDER = Object.keys(LEVELS);

/** Whether a game of some level has the works of another */
export const hasLevel = (level, other) => ORDER.indexOf(other) <= ORDER.indexOf(level);
