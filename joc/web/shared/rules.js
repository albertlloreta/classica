// The rules of the game, for the server and the phone
import { hasLevel } from './levels.js';
import { plain } from './titles.js';

export const GUESSES = 10;
export const PIECES = 10; // in a session

/** 10 points on the first guess, and 1 on the tenth */
export const pointsFor = (guess) => GUESSES + 1 - guess;

/**
 * Whether two works can't be told apart in one of the languages: the same composer, catalogue
 * number and title. Choosing any of them is right.
 */
export function looksSame(a, b) {
  const same = (one, other) => plain(one) === plain(other);
  return (
    a.composer === b.composer &&
    same(a.catalogue, b.catalogue) &&
    (same(a.title.ca, b.title.ca) || same(a.title.en, b.title.en))
  );
}

/**
 * A guess is a list of clues, each with a field and a value: a work, by its id, or a composer,
 * region, period, genre or instrument, by its Catalan name (a period, by its id). The region is
 * where the composer was from.
 */
export const FACTS = ['composer', 'region', 'period', 'genre', 'instruments']; // every field but the work

/** Whether a clue is true of a work. works has all of them, by id */
export const isTrue = (work, { field, value }, works) =>
  field === 'work' ? looksSame(work, works.get(value)) : [work[field]].flat().includes(value);

/** The works of a level that fit what is known. Each clue also says if it was right */
export const stillPossible = (works, clues, level) =>
  [...works.values()].filter(
    (work) =>
      hasLevel(level, work.level) &&
      clues.every((clue) => isTrue(work, clue, works) === clue.right),
  );

/** The values of a field in some works: those that all of them have, and those that only some do */
export function valuesOf(works, field) {
  const counts = new Map();
  for (const work of works)
    for (const value of [work[field]].flat()) counts.set(value, (counts.get(value) ?? 0) + 1);
  const values = [...counts.keys()];
  const inAll = (value) => counts.get(value) === works.length;
  return { known: values.filter(inAll), open: values.filter((value) => !inAll(value)) };
}

/** What gives a point each once it is certain, even if the work is never named */
const SCORED = ['composer', 'period', 'genre', 'instruments'];

/** All of them, and the work on the first guess */
export const MOST_POINTS = SCORED.length + pointsFor(1);

/**
 * The points of a round. A fact is certain when all the works that are still possible share it,
 * and the phone no longer asks for it then. Whoever names the work knows everything about it.
 */
export function pointsOf(possible, guesses, named) {
  if (named) return SCORED.length + pointsFor(guesses);
  return SCORED.filter((field) => !valuesOf(possible, field).open.length).length;
}
