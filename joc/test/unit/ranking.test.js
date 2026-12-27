// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest';
import { nameOf, showRanking } from '../../web/ranking.js';
import { t } from '../pages.js';

let section;
beforeEach(() => {
  document.body.innerHTML = '<section><ol></ol></section>';
  section = document.querySelector('section');
});
const player = (number, total, more) => ({
  number,
  name: `P${number}`,
  total,
  over: true,
  contact: true,
  ...more,
});
const items = () => [...section.querySelectorAll('li')];
const show = (players, round = 1) => showRanking(section, { round, players }, { t, own: 2 });

test('a player without a name has a number', () => {
  expect(nameOf(t, { name: 'Anna', number: 3 })).toBe('Anna');
  expect(nameOf(t, { name: '', number: 3 })).toBe('t(Mòbil {0}|3)');
});

test('the most points first, ties with the same place, and this phone marked', () => {
  show([player(1, 5), player(2, 9), player(3, 9), player(4, 1)]);
  expect(section.hidden).toBe(false);
  expect(items().map((item) => [item.value, item.textContent])).toEqual([
    [1, 'P2 · t(Punts: {0}|9)'],
    [1, 'P3 · t(Punts: {0}|9)'],
    [3, 'P1 · t(Punts: {0}|5)'],
    [4, 'P4 · t(Punts: {0}|1)'],
  ]);
  expect(items().map((item) => item.getAttribute('aria-current'))).toEqual([
    'true',
    null,
    null,
    null,
  ]);
});

test('says who is still playing, and who has lost contact', () => {
  const players = [player(1, 3, { over: false }), player(2, 2, { over: false, contact: false })];
  show(players);
  expect(items().map((item) => item.textContent)).toEqual([
    'P1 · t(Punts: {0}|3) · t(encara juga)',
    'P2 · t(Punts: {0}|2) · t(sense contacte)',
  ]);
  show(players, 0); // before the first piece nobody is playing
  expect(items()[0].textContent).toBe('P1 · t(Punts: {0}|3)');
});

test('is hidden with only one player', () => {
  show([player(2, 9)]);
  expect(section.hidden).toBe(true);
});
