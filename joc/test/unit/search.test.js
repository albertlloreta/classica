// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createSearch } from '../../web/search.js';
import { fakeServer, openPage, t, text, visible } from '../pages.js';

const LIST = {
  composers: ['Bach', 'Anònim'],
  works: [
    ['a', 0, 'Missa', 'Mass', 'BWV 232'],
    ['b', 1, 'Missa breu', '', ''],
    ['c', 0, 'Missa curta', '', ''],
  ],
};
let answers, requests, search, onChoose;
const input = () => document.getElementById('obra');
const options = () => [...document.querySelectorAll('#resultats [role=option]')];
const type = (value) => {
  input().value = value;
  input().dispatchEvent(new Event('input'));
};
/** @returns whether the page dealt with the key */
const press = (key) =>
  !input().dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
const active = () => {
  const selected = options().filter((o) => o.getAttribute('aria-selected') === 'true');
  expect(selected.map((o) => o.id)).toEqual(
    input().hasAttribute('aria-activedescendant')
      ? [input().getAttribute('aria-activedescendant')]
      : [],
  );
  return options().indexOf(selected[0]);
};

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn(); // jsdom has none
  openPage('jugar/index.html');
  answers = { 'GET titles': LIST };
  requests = fakeServer(answers);
  onChoose = vi.fn();
  search = createSearch({ t, lang: 'en', english: {}, onChoose });
});
afterEach(() => {
  delete Element.prototype.scrollIntoView;
  vi.unstubAllGlobals();
});

test('shows the results in the language of the phone', async () => {
  await search.prepare();
  expect(visible('resultats')).toBe(false);
  expect(text('recompte')).toBe('');
  type('missa');
  expect(visible('resultats')).toBe(true);
  expect(options().map((o) => o.textContent)).toEqual([
    'Mass t(Bach) · BWV 232',
    'Missa breu t(Anònim)',
    'Missa curta t(Bach)',
  ]);
  expect(options().map((o) => o.id)).toEqual(['resultat-0', 'resultat-1', 'resultat-2']);
  expect(input().getAttribute('aria-expanded')).toBe('true');
  expect(active()).toBe(-1);
  expect(options()[0].getAttribute('aria-selected')).toBe('false');
  expect(text('recompte')).toBe('t(Obres trobades: {0}|3)');
});

test('says when there are none, or too many', async () => {
  answers['GET titles'] = {
    composers: ['X'],
    works: Array.from({ length: 9 }, (_, i) => [`${i}`, 0, `Cant ${i}`, '', '']),
  };
  await search.prepare();
  type('missa');
  expect(text('recompte')).toBe('t(Cap obra amb aquestes paraules.)');
  expect(visible('resultats')).toBe(false);
  expect(input().getAttribute('aria-expanded')).toBe('false');
  type('cant');
  expect(text('recompte')).toMatch(/^t\(Hi ha més obres/);
  type('  ');
  expect(text('recompte')).toBe('');
  expect(options()).toEqual([]);
});

test('the arrows go round the results, and Enter chooses', async () => {
  await search.prepare();
  type('missa');
  expect(press('ArrowDown')).toBe(true);
  expect(active()).toBe(0);
  expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  press('ArrowDown');
  expect(active()).toBe(1);
  press('ArrowUp');
  expect(active()).toBe(0);
  press('ArrowUp');
  expect(active()).toBe(2);
  press('ArrowDown');
  expect(active()).toBe(0);
  press('ArrowUp');
  expect(press('Enter')).toBe(true);
  expect(text('triada')).toBe('t(Has triat: {0}|Missa curta (t(Bach)))');
  expect(input().value).toBe('');
  expect(visible('resultats')).toBe(false);
  expect(text('recompte')).toBe('');
});

test('the arrow up starts from the last one, and Enter alone chooses the first', async () => {
  await search.prepare();
  type('missa');
  press('ArrowUp');
  expect(active()).toBe(2);
  type('miss');
  expect(active()).toBe(-1);
  press('Enter');
  expect(text('triada')).toMatch(/\|Mass \(/);
});

test('a tap chooses', async () => {
  await search.prepare();
  type('missa');
  options()[1].click();
  expect(text('triada')).toMatch(/\|Missa breu \(/);
  expect(onChoose.mock.calls).toEqual([[expect.objectContaining({ id: 'b' })]]);
});

test('Escape closes the results, and other keys are left alone', async () => {
  await search.prepare();
  expect(press('Enter')).toBe(false);
  type('missa');
  expect(press('a')).toBe(false);
  expect(press('Escape')).toBe(true);
  expect(visible('resultats')).toBe(false);
  expect(input().value).toBe('missa');
  expect(press('ArrowDown')).toBe(false);
});

test('clearing forgets what was typed and chosen', async () => {
  await search.prepare();
  type('missa');
  press('Enter');
  type('missa');
  search.clear();
  expect(onChoose).toHaveBeenLastCalledWith(null);
  expect(text('triada')).toBe('');
  expect(input().value).toBe('');
  expect(options()).toEqual([]);
});

test('knows the names of the works, once it has the list', async () => {
  expect(search.name('a')).toBe('');
  await search.prepare();
  expect(search.name('a')).toBe('Mass (t(Bach) · BWV 232)');
  expect(search.name('other')).toBe('');
});

test('says that it is loading, and then shows the results', async () => {
  expect(press('Enter')).toBe(false);
  const ready = search.prepare();
  search.prepare();
  type('missa');
  expect(text('recompte')).toMatch(/^t\(S'està carregant/);
  expect(options()).toEqual([]);
  await ready;
  expect(options()).toHaveLength(3);
  await search.prepare();
  expect(requests).toHaveLength(1);
});

test('can try again if the list does not arrive', async () => {
  answers['GET titles'] = 'no_connection';
  await search.prepare();
  type('missa');
  expect(text('recompte')).toMatch(/^t\(S'està carregant/);
  answers['GET titles'] = LIST;
  await search.prepare();
  expect(options()).toHaveLength(3);
});
