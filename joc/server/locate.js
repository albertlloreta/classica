// Which file answers a request. /en/... is the same file without the prefix. The
// original site copies them to dist/en instead (scripts/angles.py).

// Same exclusions as construeix.sh
const PRIVATE_NAMES = new Set([
  'scripts',
  'eines',
  'dist',
  'src',
  'node_modules',
  'dades-anonim',
  'radio-anonim',
]);
const PRIVATE_FILES = new Set([
  'app.json',
  'dades.json',
  'radio/graella.json',
  'radio/pistes.json',
]);

// The original site makes smaller copies of the pictures (eines/imatges.py). Here, without them,
// the pictures themselves take their place.
const fullSize = (file) =>
  file
    .replace(/^img\/[mp]\/(.+)\.webp$/, 'img/$1.jpg')
    .replace(/^img\/epoques\/m\//, 'img/epoques/');

// Names starting with a dot include '..', so nothing outside the site can be reached
const isPrivate = (name) =>
  name === '' ||
  name.startsWith('.') ||
  name.startsWith('propostes') ||
  name.startsWith('maqueta') ||
  name.includes('\\') ||
  name.includes('\0') ||
  PRIVATE_NAMES.has(name);

/** @returns {{file: string, english: boolean} | null} null when the path is not public */
export function locate(pathname) {
  const english = pathname.startsWith('/en/');
  let page = english ? pathname.slice(3) : pathname;
  if (english && page === '/legal.html') page = '/legal-en.html';
  if (page.endsWith('/')) page += 'index.html';

  const names = page.slice(1).split('/');
  if (names.some(isPrivate) || PRIVATE_FILES.has(names.join('/'))) return null;
  // Of the game's folder, only joc/web/ is public: /joc/x is joc/web/x
  if (names[0] === 'joc') names.splice(1, 0, 'web');
  return { file: fullSize(names.join('/')), english };
}
