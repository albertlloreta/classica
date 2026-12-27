// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest';
import { createBlocked, REMEMBERED } from '../../web/blocked.js';

let time;
const now = () => time;
beforeEach(() => {
  localStorage.clear();
  time = 1_000_000_000_000;
});

test('remembers the videos for 30 days, also in another visit', () => {
  expect(REMEMBERED).toBe(2_592_000_000);
  const blocked = createBlocked(now);
  expect(blocked.has('a')).toBe(false);
  blocked.add('a');
  expect(blocked.has('a')).toBe(true);
  time += 1;
  blocked.add('b');
  time += REMEMBERED - 2;
  expect(createBlocked(now).has('a')).toBe(true);
  time += 1;
  expect(createBlocked(now).has('a')).toBe(false);
  expect(createBlocked(now).has('b')).toBe(true);
});

test('uses the real time', () => {
  createBlocked().add('a');
  expect(JSON.parse(localStorage.getItem('joc.bloquejats')).a).toBeCloseTo(Date.now(), -4);
});
