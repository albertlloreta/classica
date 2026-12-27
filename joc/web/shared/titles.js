// Searching for works and composers by name, in either language

export const MOST = 12; // results shown at once

/** Without accents, and in capitals, where ß is SS: «Sibil·la» is SIBILLA */
export const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f·]/g, '')
    .toUpperCase();

// Letters and digits are separate words, so that BWV988 is BWV 988
const words = (text) => Array.from(plain(text).matchAll(/\p{L}+|\d+/gu), ([word]) => word);
const joined = (...texts) => ` ${words(texts.join(' ')).join(' ')} `;

/**
 * The works by their id, ready to search, from the server's list (server/titles.js) and the
 * English names of the composers
 */
export function createIndex({ composers, regions, levels, periods, genres, works }, english) {
  return new Map(
    works.map(([id, c, ca, en, catalogue, period, genre, from, level]) => {
      const composer = composers[c];
      return [
        id,
        {
          id,
          composer,
          title: { ca, en: en || ca },
          catalogue,
          level: levels[level],
          region: from.map((i) => regions[i]),
          period: periods[period],
          genre: genres[genre],
          words: joined(ca, en, catalogue, composer, english[composer]),
        },
      ];
    }),
  );
}

/**
 * The entries that have every word typed. A word can be incomplete, but not a number, because 5
 * is not 51. Those that look the same appear only once. If nothing is typed, it finds all of them,
 * or none when they are too many to show.
 */
function find(entries, typed, looks) {
  const wanted = words(typed).map((word) => (/\d/.test(word) ? ` ${word} ` : ` ${word}`));
  const found = new Map();
  for (const entry of entries) {
    if (!wanted.every((word) => entry.words.includes(word))) continue;
    if (found.has(looks(entry))) continue;
    if (found.size === MOST)
      return wanted.length
        ? { found: [...found.values()], more: true }
        : { found: [], more: false };
    found.set(looks(entry), entry);
  }
  return { found: [...found.values()], more: false };
}

export const findWorks = (works, typed, lang) =>
  find(works, typed, (work) => plain([work.composer, work.title[lang], work.catalogue].join('|')));

/** Composers are found by their Catalan or English name */
export function findComposers(names, typed, english) {
  const entries = names.map((name) => ({ name, words: joined(name, english[name]) }));
  const { found, more } = find(entries, typed, ({ name }) => name);
  return { found: found.map(({ name }) => name), more };
}
