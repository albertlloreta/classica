import { expect, test } from 'vitest';
import { message } from '../../web/messages.js';
import { ERRORS } from '../../web/shared/errors.js';

const t = (text) => `t(${text})`;
const GENERAL = 't(Alguna cosa ha anat malament.)';
// These two mean a mistake in the program, so players have nothing better to be told
const INTERNAL = ['not_found', 'too_large'];

test('every error has its own message', () => {
  const codes = [...Object.keys(ERRORS), 'no_connection', 'room_ended'].filter(
    (c) => !INTERNAL.includes(c),
  );
  const messages = codes.map((code) => message(t, code));
  expect(messages).not.toContain(GENERAL);
  expect(new Set(messages).size).toBe(codes.length);
  for (const text of messages) expect(text).toMatch(/^t\(.+\)$/);
});

test('any other error has a general message', () => {
  for (const code of INTERNAL) expect(message(t, code)).toBe(GENERAL);
});
