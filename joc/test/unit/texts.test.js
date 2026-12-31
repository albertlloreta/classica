import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { beforeAll, describe, expect, test } from 'vitest';
import {
  codeTexts,
  compare,
  GAME,
  gameTexts,
  pageTexts,
  siteRoot,
  siteScripts,
  translations,
} from '../texts.js';

const SITE = siteRoot();
const PAGES = ['index.html', 'jugar/index.html'];
const vocabularies = PAGES.map((page) =>
  translations(...siteScripts(page).map((file) => path.join(SITE, file))),
);
const [vocabulary] = vocabularies;

// The archive's names that a game can show. Those that are the same in English need nothing
const SAME = new Set(['Instrumental']);
const { generes, instruments, etapes, territoris } = JSON.parse(
  readFileSync(path.join(SITE, 'radio/cataleg.json'), 'utf8'),
);
const periods = vm.runInNewContext(
  readFileSync(path.join(SITE, 'linia.js'), 'utf8').match(/const ETAPES=(\[.*?\n?\]);/s)[1],
  { t: (text) => text },
);
const PERIOD_NAMES = etapes.map((id) => periods.find((period) => period.id === id).nom);
const NAMES = [...generes, ...instruments, ...territoris, ...PERIOD_NAMES].filter(
  (name) => !SAME.has(name),
);

describe('every text of the game is in Catalan and English', () => {
  let game;
  beforeAll(async () => {
    globalThis.EN = {};
    await import('../../web/en-joc.js');
    game = globalThis.EN;
  });

  test('no text lacks its English, and no translation is left over', () => {
    const used = new Set([...gameTexts(), ...NAMES]);
    for (const site of vocabularies)
      expect(compare(used, game, site)).toEqual({ missing: [], unused: [] });
  });

  test('no translation is empty, or still in Catalan', () => {
    for (const [catalan, english] of Object.entries(game)) {
      expect(english.trim(), catalan).not.toBe('');
      expect(english).not.toBe(catalan);
    }
  });

  test('both use the same {0} markers', () => {
    const markers = (text) => (text.match(/\{\d\}/g) ?? []).sort();
    for (const [catalan, english] of Object.entries(game))
      expect(markers(english), catalan).toEqual(markers(catalan));
  });
});

test('every page loads the translations of composers and periods', () => {
  for (const known of vocabularies) {
    const names = [...PERIOD_NAMES, 'Serguei Prokófiev'];
    expect(names.filter((name) => !(name in known))).toEqual([]);
  }
});

describe('the check itself', () => {
  test('finds the texts of a page', () => {
    const html = `<title>Títol</title><style>p{}</style><script>const a = 'no';</script>
      <p>Hola <b>món</b></p><a translate="no" title="English">English</a>
      <img alt="Foto"><input placeholder="Nom"><i title="Ajuda" aria-label="Més"></i>`;
    expect(pageTexts(html).sort()).toEqual(
      ['Ajuda', 'Foto', 'Hola', 'Més', 'Nom', 'Títol', 'món'].sort(),
    );
  });

  test('finds the texts in code', () => {
    const js = `t('Un'); t("L'altre", 2); x = t( \`Tres\`); t('L\\'obra'); start('no'); t(variable);`;
    expect(codeTexts(js)).toEqual(['Un', "L'altre", 'Tres', "L'obra"]);
  });

  test('reports a text in one language only, and a translation left over', () => {
    expect(
      compare(new Set(['Nou', 'Bé', 'Violí']), { Bé: 'Fine', Vell: 'Old' }, vocabulary),
    ).toEqual({ missing: ['Nou'], unused: ['Vell'] });
  });

  test('works from a deeper folder', () => {
    expect(siteRoot(path.join(GAME, 'web/jugar'))).toBe(SITE);
  });
});
