// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createCombobox } from '../../web/combobox.js';
import { openPage, t, text, visible } from '../pages.js';

let box, few, onChange, result;
const input = () => document.getElementById('obra');
const options = () => [...document.querySelectorAll('#obra-llista [role=option]')];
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
  for (const id of ['partida', 'intents', 'formulari']) document.getElementById(id).hidden = false;
  onChange = vi.fn();
  result = { found: ['a', 'b', 'c'], more: false };
  few = []; // what there is before typing
  box = createCombobox({
    t,
    id: 'obra',
    find: (typed) => (typed.trim() ? result : { found: few, more: false }),
    describe: (item) => ({ title: item.toUpperCase(), details: ` <${item}>` }),
    onChange,
  });
});
afterEach(() => {
  delete Element.prototype.scrollIntoView;
});

test('does nothing before something is typed', () => {
  expect(press('Enter')).toBe(false);
  expect(visible('obra-llista')).toBe(false);
  expect(onChange).not.toHaveBeenCalled();
});

test('a click shows what there is before typing, if it is not too much', () => {
  input().click();
  expect(visible('obra-llista')).toBe(false);
  expect(text('obra-recompte')).toBe('');
  few = ['d', 'e'];
  expect(visible('obra-llista')).toBe(false);
  input().click();
  expect(options().map((o) => o.textContent)).toEqual(['D <d>', 'E <e>']);
  expect(text('obra-recompte')).toBe('t(Trobats: {0}|2)');
  options()[1].click();
  expect(box.chosen()).toBe('e');
  expect(visible('obra-llista')).toBe(false);
  expect(text('obra-recompte')).toBe('');
  document.getElementById('obra-treu').click(); // to choose another
  expect(options()).toHaveLength(2);
  box.clear();
  expect(visible('obra-llista')).toBe(false);
});

test('so does the arrow down, which goes to the first one', () => {
  few = ['d', 'e'];
  expect(press('ArrowUp')).toBe(false);
  expect(press('Enter')).toBe(false);
  expect(visible('obra-llista')).toBe(false);
  expect(press('ArrowDown')).toBe(true);
  expect(active()).toBe(0);
  press('ArrowDown');
  expect(active()).toBe(1);
  press('Escape');
  press('ArrowDown');
  expect(active()).toBe(0);
});

test('shows the results', () => {
  type('x');
  expect(visible('obra-llista')).toBe(true);
  expect(options().map((o) => o.textContent)).toEqual(['A <a>', 'B <b>', 'C <c>']);
  expect(options()[0].querySelector('strong').textContent).toBe('A');
  expect(options().map((o) => o.id)).toEqual(['obra-0', 'obra-1', 'obra-2']);
  expect(input().getAttribute('aria-expanded')).toBe('true');
  expect(active()).toBe(-1);
  expect(options()[0].getAttribute('aria-selected')).toBe('false');
  expect(text('obra-recompte')).toBe('t(Trobats: {0}|3)');
});

test('says when there are none, or too many', () => {
  result = { found: [], more: false };
  type('x');
  expect(text('obra-recompte')).toBe('t(No hi ha res amb aquestes paraules.)');
  expect(visible('obra-llista')).toBe(false);
  expect(input().getAttribute('aria-expanded')).toBe('false');
  result = { found: ['a'], more: true };
  type('x');
  expect(text('obra-recompte')).toBe("t(N'hi ha més. Escriu més paraules.)");
  type('  ');
  expect(text('obra-recompte')).toBe('');
  expect(options()).toEqual([]);
});

test('the arrows go round the results, and Enter chooses', () => {
  type('x');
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
  expect(text('obra-triat')).toBe('t(Has triat: {0}|C <c>)');
  expect(box.chosen()).toBe('c');
  expect(onChange.mock.calls).toEqual([['c']]);
  expect(input().value).toBe('');
  expect(visible('obra-llista')).toBe(false);
  expect(text('obra-recompte')).toBe('');
});

test('the arrow up starts from the last one, and Enter alone chooses the first', () => {
  type('x');
  press('ArrowUp');
  expect(active()).toBe(2);
  type('xy');
  expect(active()).toBe(-1);
  press('Enter');
  expect(box.chosen()).toBe('a');
});

test('Escape closes the results, and other keys are left alone', () => {
  type('x');
  expect(press('a')).toBe(false);
  expect(press('Escape')).toBe(true);
  expect(visible('obra-llista')).toBe(false);
  expect(input().value).toBe('x');
  expect(press('ArrowDown')).toBe(true);
  expect(options()).toHaveLength(3);
});

test('a choice can be removed, or cleared', () => {
  expect(visible('obra-treu')).toBe(false);
  type('x');
  options()[1].click();
  expect(box.chosen()).toBe('b');
  expect(visible('obra-treu')).toBe(true);
  type('typed');
  document.getElementById('obra-treu').click();
  expect(box.chosen()).toBeNull();
  expect(onChange).toHaveBeenLastCalledWith(null);
  expect(text('obra-triat')).toBe('');
  expect(visible('obra-treu')).toBe(false);
  expect(input().value).toBe('');
  expect(document.activeElement).toBe(input());

  type('x');
  press('Enter');
  box.clear();
  expect(box.chosen()).toBeNull();
});
