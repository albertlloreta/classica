// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { addSession, KEPT } from '../../web/history.js';

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());
const session = (id, points, time) => ({ id, points, time });
const ids = (list) => list.map(({ id }) => id);

test('keeps the best, and among equals the newest first', () => {
  addSession(session('a', 10, 1));
  addSession(session('b', 30, 2));
  addSession(session('c', 10, 3));
  expect(ids(addSession(session('d', 20, 4)))).toEqual(['b', 'd', 'c', 'a']);
});

test('a session is added only once, with its first time', () => {
  addSession(session('a', 10, 1));
  expect(addSession(session('a', 10, 99))).toEqual([session('a', 10, 1)]);
});

test('keeps 20', () => {
  expect(KEPT).toBe(20);
  for (let i = 1; i <= KEPT; i++) addSession(session(`${i}`, i, i));
  const best = addSession(session('new', 5.5, 0));
  expect(best).toHaveLength(KEPT);
  expect(ids(best)).toContain('new');
  expect(ids(best)).not.toContain('1');
});

test('works without storage', () => {
  vi.stubGlobal('localStorage', undefined);
  expect(addSession(session('a', 10, 1))).toEqual([session('a', 10, 1)]);
});
