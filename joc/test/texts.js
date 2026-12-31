// Finds the texts that the game shows, to check that each one exists in Catalan and English.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { BROAD } from '../web/shared/genres.js';
import { LEVELS } from '../web/shared/levels.js';
import { PERIODS } from '../web/shared/periods.js';
import { BROAD_REGIONS } from '../web/shared/regions.js';

export const GAME = path.resolve(import.meta.dirname, '..');

// Stryker runs the tests in a copy of joc/ some folders deeper, so the site is looked for upwards
export function siteRoot(from = GAME) {
  return existsSync(path.join(from, 'i18n.js')) ? from : siteRoot(path.dirname(from));
}

/** The translations that the given scripts add to EN */
export function translations(...files) {
  const context = vm.createContext({ EN: {} });
  context.window = context;
  for (const file of files) vm.runInContext(readFileSync(file, 'utf8'), context);
  return { ...context.EN };
}

const SPOKEN = ['aria-label', 'title', 'alt', 'placeholder'];

/** Texts of a page: title, visible text and attributes. translate="no" marks names, which stay the same */
export function pageTexts(html) {
  const { document } = new JSDOM(html).window;
  document.querySelectorAll('script, style, [translate="no"]').forEach((e) => e.remove());
  const texts = [document.title];
  const walk = (node) => {
    if (node.nodeType === 3) texts.push(node.nodeValue.trim());
    node.childNodes.forEach(walk);
  };
  walk(document.body);
  document
    .querySelectorAll('*')
    .forEach((e) => SPOKEN.forEach((a) => texts.push(e.getAttribute(a))));
  return texts.filter(Boolean);
}

/** Texts in code: the first argument of t('…'), with any kind of quotes */
export function codeTexts(js) {
  return [...js.matchAll(/\bt\(\s*(['"`])((?:\\.|(?!\1).)*)\1/gs)].map(([, , text]) =>
    text.replace(/\\(.)/g, '$1'),
  );
}

/** All the texts of the pages and scripts in joc/web. Stryker's copy has altered code, which can't be searched */
export function gameTexts() {
  const web = path.join(siteRoot(), 'joc/web');
  const read = (extension) =>
    readdirSync(web, { recursive: true })
      .filter((file) => file.endsWith(extension))
      .map((file) => readFileSync(path.join(web, file), 'utf8'));
  return new Set([
    ...read('.html').flatMap(pageTexts),
    ...read('.js').flatMap(codeTexts),
    ...Object.values(LEVELS),
    ...Object.values(PERIODS),
    ...Object.values(BROAD),
    ...Object.values(BROAD_REGIONS),
  ]);
}

/** The site's own translation files that a page of the game loads, such as i18n/en-vocab.js */
export function siteScripts(page) {
  const html = readFileSync(path.join(GAME, 'web', page), 'utf8');
  return [...html.matchAll(/<script src="[./]*(i18n\/en-[\w-]+\.js)"/g)].map(([, file]) => file);
}

export function compare(used, game, site) {
  return {
    missing: [...used].filter((text) => !(text in game) && !(text in site)),
    unused: Object.keys(game).filter((text) => !used.has(text)),
  };
}
