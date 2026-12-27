// The rules of the game, for the server and the phone
import { plain } from './titles.js';

export const GUESSES = 10;

/** 10 points on the first guess, and 1 on the tenth */
export const pointsFor = (guess) => GUESSES + 1 - guess;

/**
 * Whether two works can't be told apart in one of the languages: the same composer, catalogue
 * number and title. Choosing any of them is right.
 */
export function looksSame(a, b) {
  const same = (one, other) => plain(one) === plain(other);
  return (
    same(a.composer, b.composer) &&
    same(a.catalogue, b.catalogue) &&
    (same(a.title.ca, b.title.ca) || same(a.title.en, b.title.en))
  );
}
