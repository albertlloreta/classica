import { describe, expect, test } from 'vitest';
import { locate } from '../../server/locate.js';

describe('locate', () => {
  test.each([
    ['/', 'index.html', false],
    ['/radio/', 'radio/index.html', false],
    ['/app.js', 'app.js', false],
    ['/legal.html', 'legal.html', false],
    ['/en/', 'index.html', true],
    ['/en/radio/', 'radio/index.html', true],
    ['/en/legal.html', 'legal-en.html', true],
    ['/en/dades/c/bach.json', 'dades/c/bach.json', true],
    ['/enllac.html', 'enllac.html', false],
    ['/radio/en/x.js', 'radio/en/x.js', false],
    // Names that only resemble private ones
    ['/a.b.json', 'a.b.json', false],
    ['/les-propostes.html', 'les-propostes.html', false],
    ['/la-maqueta.html', 'la-maqueta.html', false],
    ['/scripts.js', 'scripts.js', false],
    ['/hubs/app.json', 'hubs/app.json', false],
    // Of the game's folder, only what is in joc/web/
    ['/joc/', 'joc/web/index.html', false],
    ['/en/joc/jugar/', 'joc/web/jugar/index.html', true],
    ['/joc/server/app.js', 'joc/web/server/app.js', false],
    ['/radio/joc/x.js', 'radio/joc/x.js', false],
    // Small copies of pictures, which only the original site has
    ['/img/m/bach.webp', 'img/bach.jpg', false],
    ['/en/img/p/bach.webp', 'img/bach.jpg', true],
    ['/img/epoques/m/barroc.webp', 'img/epoques/barroc.webp', false],
    ['/img/m/bach.webp.js', 'img/m/bach.webp.js', false],
    ['/img/i/karajan.webp', 'img/i/karajan.webp', false],
    ['/radio/img/m/x.webp', 'radio/img/m/x.webp', false],
    ['/radio/img/epoques/m/x.webp', 'radio/img/epoques/m/x.webp', false],
  ])('%s is %s', (pathname, file, english) => {
    expect(locate(pathname)).toEqual({ file, english });
  });

  test.each([
    '/.git/config',
    '/en/.git/config',
    '/../etc/passwd',
    '/radio/../../x.js',
    '/./app.js',
    '//app.js',
    '/radio//x.js',
    '/a\\b.js',
    '/a\0.js',
    '/scripts/build.js',
    '/dist/app.js',
    '/src/worker.js',
    '/eines/imatges.py',
    '/radio/node_modules/x.js',
    '/dades-anonim/x.json',
    '/radio-anonim/x.json',
    '/propostes.html',
    '/propostes-disseny/x.js',
    '/maqueta-web.html',
    '/app.json',
    '/dades.json',
    '/en/dades.json',
    '/radio/graella.json',
    '/radio/pistes.json',
  ])('%j is not public', (pathname) => {
    expect(locate(pathname)).toBeNull();
  });
});
