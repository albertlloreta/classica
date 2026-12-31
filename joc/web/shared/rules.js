// The rules of the game, for the server and the phone
import { asInGame, isInGame } from './custom.js';
import { plain } from './titles.js';

export const GUESSES = 10;
export const PIECES = 10; // in a session

export const NAMING = 10; // points for naming the work, less one for each guess already used
export const FIRST_TRY = 6; // more points for naming it in the first guess, without hints
export const SPEED = 10; // more points for naming it at once
export const SPEED_STEP = 10; // seconds until there is one less of these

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

/** The works of a game (custom.js) that fit what is known. Each clue also says if it was right */
export const stillPossible = (works, clues, game) =>
  [...works.values()]
    .filter((work) => isInGame(work, game))
    .map((work) => asInGame(work, game))
    .filter((work) => clues.every((clue) => isTrue(work, clue, works) === clue.right));

/** The values of a field in some works: those that all of them have, and those that only some do */
export function valuesOf(works, field) {
  const counts = new Map();
  for (const work of works)
    for (const value of [work[field]].flat()) counts.set(value, (counts.get(value) ?? 0) + 1);
  const values = [...counts.keys()];
  const inAll = (value) => counts.get(value) === works.length;
  return { known: values.filter(inAll), open: values.filter((value) => !inAll(value)) };
}

/** What each hint costs. Each gives a fact, and FEW leaves only some works */
export const HINTS = { region: 2, genre: 3, composer: 4, [FEW]: 7 };

/** What a round has cost: one point for each wrong answer, and the price of the hints */
const costOf = ({ guesses, hints }) =>
  guesses.flat().filter(({ right }) => !right).length +
  hints.reduce((sum, { field }) => sum + HINTS[field], 0);

/**
 * More points for naming the work soon: 10 in the first 10 seconds since it started to play, and
 * one less every 10 seconds
 */
export const pointsForSpeed = (seconds) => Math.max(0, SPEED - Math.floor(seconds / SPEED_STEP));

/**
 * The points of a round whose last guess names the work: never less than 1. Whoever names it knows
 * every fact about it.
 */
export function pointsNaming({ guesses, hints, seconds }) {
  const bonus = guesses.length === 1 && !hints.length ? FIRST_TRY : 0;
  const forWork = NAMING - (guesses.length - 1) + bonus + pointsForSpeed(seconds);
  return Math.max(1, FACTS.length + forWork - costOf({ guesses, hints }));
}

/** Those of naming the work in the first guess, at once and with nothing wrong in it */
export const MOST_POINTS = pointsNaming({ guesses: [[]], hints: [], seconds: 0 });

/** The facts that all the works that are still possible share. The phone no longer asks for them */
export const certainFacts = (possible) =>
  FACTS.filter((field) => !valuesOf(possible, field).open.length);

/**
 * The points of a round. Until the work is named, there is one for each fact that is certain,
 * except for those in given: a hint told them, or every work of the game has them. What the round
 * has cost is taken away, but never below 0.
 */
export function pointsOf({ possible, named, given, ...round }) {
  if (named) return pointsNaming(round);
  const facts = certainFacts(possible).filter((field) => !given.has(field)).length;
  return Math.max(0, facts - costOf(round));
}
