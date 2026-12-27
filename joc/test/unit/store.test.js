// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { forget, load, save } from '../../web/store.js';

afterEach(() => vi.unstubAllGlobals());

test('remembers, and forgets', () => {
  expect(load('a')).toBeNull();
  save('a', { code: 'CDFG' });
  expect(load('a')).toEqual({ code: 'CDFG' });
  forget('a');
  expect(load('a')).toBeNull();
});

test('works without storage', () => {
  vi.stubGlobal('localStorage', undefined);
  expect(save('a', 1)).toBeNull();
  expect(load('a')).toBeNull();
  expect(forget('a')).toBeNull();
});
