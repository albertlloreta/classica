// How well known the pieces of a game are. Each level has the works of the ones before it too.
export const LEVELS = { easy: 'Fàcil', medium: 'Mitjà', hard: 'Difícil' }; // with their names
const ORDER = Object.keys(LEVELS);

/** Whether a game of some level has the works of another */
export const hasLevel = (level, other) => ORDER.indexOf(other) <= ORDER.indexOf(level);
