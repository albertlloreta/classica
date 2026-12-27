// The rules of the game, for the server and the phone
import { hasLevel } from './levels.js';
import { plain } from './titles.js';

export const GUESSES = 10;
export const PIECES = 10; // in a session

/** What naming the work is worth: 10 points, less one for each wrong answer so far, but never under 0 */
export const pointsFor = (guesses) =>
  Math.max(0, 10 - guesses.flat().filter(({ right }) => !right).length);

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
 * region, period or genre, by its Catalan name (a period, by its id). The region is
 * where the composer was from.
 */
export const FACTS = ['composer', 'region', 'period', 'genre']; // every field but the work

/** The field of the hint that leaves only some works. Its value is the list of their ids */
export const FEW = 'few';

/**
 * Whether a clue is true of a work. works has all of them, by id. Only a hint can have FEW, or
 * null, which means that the work has no value: chant, for example, has no region.
 */
export function isTrue(work, { field, value }, works) {
  if (field === 'work') return looksSame(work, works.get(value));
  if (field === FEW) return value.includes(work.id);
  const values = [work[field]].flat();
  return value === null ? !values.length : values.includes(value);
}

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

/** One for each fact, and those of the work without any wrong answer */
export const MOST_POINTS = FACTS.length + pointsFor([]);

/** What each hint costs. Each gives a fact, and FEW leaves only some works */
export const HINTS = { region: 2, genre: 3, composer: 4, [FEW]: 7 };

/** The facts that all the works that are still possible share. The phone no longer asks for them */
export const certainFacts = (possible) =>
  FACTS.filter((field) => !valuesOf(possible, field).open.length);

/**
 * The points of a round: one for each fact that is certain, even if the work is never named, and
 * those of the work. Whoever names the work knows everything about it. Until then, there are none
 * for the facts that were given by a hint.
 */
export function pointsOf({ possible, guesses, named, hints, given }) {
  const cost = hints.reduce((sum, { field }) => sum + HINTS[field], 0);
  if (named) return FACTS.length + pointsFor(guesses) - cost;
  return certainFacts(possible).filter((field) => !given.has(field)).length - cost;
}
