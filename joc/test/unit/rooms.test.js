import { beforeEach, describe, expect, test } from 'vitest';
import { createRooms, LIMITS } from '../../server/rooms.js';
import { LETTERS } from '../../web/shared/code.js';

const HOUR = 60 * 60 * 1000;
let time, rooms;
const now = () => time;
beforeEach(() => {
  time = 1_000_000;
  rooms = createRooms({ now });
});

test('the limits', () => {
  expect(LIMITS).toEqual({ rooms: 500, players: 20, idle: 3 * HOUR, contact: 10_000 });
});

describe('creating', () => {
  test('gives a code that can be typed, and a private key', () => {
    const { code, key } = rooms.create();
    expect(code).toMatch(new RegExp(`^[${LETTERS}]{4}$`));
    expect(key).toMatch(/^[\w-]{22}$/);
    expect(rooms.create().key).not.toBe(key);
  });

  test('never repeats the code of another game', () => {
    const codes = ['CCCC', 'CCCC', 'CCCC', 'DDDD'];
    rooms = createRooms({ now, newCode: () => codes.shift() });
    expect(rooms.create().code).toBe('CCCC');
    expect(rooms.create().code).toBe('DDDD');
  });

  test('stops at the limit, until an old game is deleted', () => {
    rooms = createRooms({ now, limits: { ...LIMITS, rooms: 2 } });
    rooms.create();
    time += 1;
    const second = rooms.create();
    expect(() => rooms.create()).toThrow('too_many_rooms');
    time += LIMITS.idle;
    rooms.create();
    expect(rooms.state(second.code, second.key)).toEqual({ players: [] });
    expect(() => rooms.create()).toThrow('too_many_rooms');
  });
});

describe('joining', () => {
  test('numbers the players, each with their own key', () => {
    const { code } = rooms.create();
    const a = rooms.join(code);
    const b = rooms.join(code);
    expect(a.code).toBe(code);
    expect(a.key).not.toBe(b.key);
    expect(rooms.state(code, a.key)).toEqual({ number: 1, laptop: true });
    expect(rooms.state(code, b.key)).toEqual({ number: 2, laptop: true });
  });

  test('needs an existing game', () => {
    expect(() => rooms.join('XXXX')).toThrow('room_not_found');
  });

  test('stops when the game is full', () => {
    rooms = createRooms({ now, limits: { ...LIMITS, players: 2 } });
    const { code } = rooms.create();
    rooms.join(code);
    rooms.join(code);
    expect(() => rooms.join(code)).toThrow('room_full');
  });
});

describe('leaving', () => {
  test('makes room, and the number is not used again', () => {
    const { code, key } = rooms.create();
    const a = rooms.join(code);
    expect(rooms.leave(code, a.key)).toEqual({});
    expect(() => rooms.state(code, a.key)).toThrow('wrong_key');
    rooms.join(code);
    expect(rooms.state(code, key)).toEqual({ players: [{ number: 2, contact: true }] });
  });

  test('is not for the laptop', () => {
    const { code, key } = rooms.create();
    expect(() => rooms.leave(code, key)).toThrow('wrong_key');
    expect(rooms.state(code, key)).toEqual({ players: [] });
  });
});

describe('the state', () => {
  test('needs a key of that same game', () => {
    const one = rooms.create();
    const two = rooms.create();
    expect(() => rooms.state(one.code, two.key)).toThrow('wrong_key');
    expect(() => rooms.state(one.code, '')).toThrow('wrong_key');
    expect(() => rooms.state('XXXX', one.key)).toThrow('room_not_found');
  });

  test('says which devices have lost contact, and when they are back', () => {
    const { code, key } = rooms.create();
    const player = rooms.join(code);
    time += LIMITS.contact;
    expect(rooms.state(code, key)).toEqual({ players: [{ number: 1, contact: true }] });
    time += 1;
    expect(rooms.state(code, key)).toEqual({ players: [{ number: 1, contact: false }] });
    expect(rooms.state(code, player.key)).toEqual({ number: 1, laptop: true });
    expect(rooms.state(code, key)).toEqual({ players: [{ number: 1, contact: true }] });
    time += LIMITS.contact + 1;
    expect(rooms.state(code, player.key)).toEqual({ number: 1, laptop: false });
  });

  test('a game ends when nobody has used it for a long time', () => {
    const { code, key } = rooms.create();
    time += LIMITS.idle;
    rooms.state(code, key);
    time += LIMITS.idle;
    const player = rooms.join(code);
    time += LIMITS.idle;
    rooms.state(code, player.key);
    time += LIMITS.idle + 1;
    expect(() => rooms.state(code, key)).toThrow('room_not_found');
    expect(() => rooms.join(code)).toThrow('room_not_found');
  });
});
