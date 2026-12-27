// @vitest-environment jsdom
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { startPage } from '../../web/page.js';

describe('startPage', () => {
  let link;
  beforeEach(() => {
    document.title = 'Títol';
    document.body.innerHTML = '<a id="other">x</a><a id="idioma" href="#">?</a>';
    link = document.querySelector('#idioma');
  });
  const start = (lang, otherAddress = () => '/x') =>
    startPage({ t: (text) => `t(${text})`, lang, otherAddress });

  test('translates the title', () => {
    start('en');
    expect(document.title).toBe('t(Títol)');
  });

  test.each([
    ['ca', 'en', 'English'],
    ['en', 'ca', 'Català'],
  ])('a page in %s links to the one in %s', (lang, other, name) => {
    start(lang);
    expect(link.textContent).toBe(name);
    expect(link.lang).toBe(other);
    expect(link.hreflang).toBe(other);
  });

  test("the link follows the game's code in the address", () => {
    const otherAddress = vi
      .fn()
      .mockReturnValueOnce('/en/joc/#ABCD')
      .mockReturnValueOnce('/en/joc/#WXYZ');
    start('ca', otherAddress);
    expect(link.getAttribute('href')).toBe('/en/joc/#ABCD');
    dispatchEvent(new Event('hashchange'));
    expect(link.getAttribute('href')).toBe('/en/joc/#WXYZ');
  });
});
