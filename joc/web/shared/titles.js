// Searching for a work by its title, composer or catalogue number, in either language

export const MOST = 8; // results shown at once

/** Without accents, and in capitals, where ß is SS: «Sibil·la» is SIBILLA */
export const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f·]/g, '')
    .toUpperCase();

// Letters and digits are separate words, so that BWV988 is BWV 988
const words = (text) => Array.from(plain(text).matchAll(/\p{L}+|\d+/gu), ([word]) => word);

/** From the server's list (server/titles.js) and the English names of the composers */
export function createIndex({ composers, works }, english) {
  return works.map(([id, c, ca, en, catalogue]) => {
    const composer = composers[c];
    const all = words([ca, en, catalogue, composer, english[composer]].join(' '));
    return {
      id,
      composer,
      title: { ca, en: en || ca },
      catalogue,
      words: ` ${all.join(' ')} `,
    };
  });
}

/**
 * The works that have every word typed. A word can be incomplete, but not a number, because 5 is
 * not 51. Works that look the same in that language appear only once.
 */
export function search(index, typed, lang) {
  const wanted = words(typed).map((word) => (/\d/.test(word) ? ` ${word} ` : ` ${word}`));
  const found = new Map();
  if (!wanted.length) return { works: [], more: false };
  for (const work of index) {
    if (!wanted.every((word) => work.words.includes(word))) continue;
    const looks = plain([work.composer, work.title[lang], work.catalogue].join('|'));
    if (found.has(looks)) continue;
    if (found.size === MOST) return { works: [...found.values()], more: true };
    found.set(looks, work);
  }
  return { works: [...found.values()], more: false };
}
