import { expect, test } from 'vitest';
import { createLimiter } from '../../server/limiter.js';

test('each visitor has a number of turns per minute', () => {
  let time = 60_000;
  const limiter = createLimiter({ now: () => time, perMinute: 2 });
  limiter.spend('a');
  expect(limiter.spent('a')).toBe(false);
  limiter.spend('a');
  expect(limiter.spent('a')).toBe(true);
  expect(limiter.spent('b')).toBe(false);

  time = 119_999;
  expect(limiter.spent('a')).toBe(true);
  time = 120_000;
  expect(limiter.spent('a')).toBe(false);
});
