// The code that players type to join a game. No vowels, so that it never spells a word, and no
// letters that are easily confused with each other or with a digit.
export const LETTERS = 'CDFGHJKMNPQRTWXY';
export const LENGTH = 4;

/** What somebody typed, as the server writes it */
export const tidy = (typed) => typed.replace(/[^a-z]/gi, '').toUpperCase();
