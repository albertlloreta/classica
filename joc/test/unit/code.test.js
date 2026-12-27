import { expect, test } from 'vitest';
import { LENGTH, LETTERS, tidy } from '../../web/shared/code.js';

test('codes avoid vowels and letters that are easily confused', () => {
  expect(LETTERS).toMatch(/^[A-Z]{16}$/);
  expect(LETTERS).not.toMatch(/[AEIOUBLSVZ]/);
  expect(new Set(LETTERS).size).toBe(16);
  expect(LENGTH).toBe(4);
});

test.each([
  ['cdfg', 'CDFG'],
  ['#CDFG', 'CDFG'],
  [' cd-fg ', 'CDFG'],
  ['#', ''],
])('%j is read as %j', (typed, code) => expect(tidy(typed)).toBe(code));
