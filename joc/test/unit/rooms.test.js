import { beforeEach, describe, expect, test } from 'vitest';
import { createRooms, LIMITS, MOST_FAILURES } from '../../server/rooms.js';
import { PIECES as SESSION } from '../../web/shared/rules.js';
import { LETTERS } from '../../web/shared/code.js';

const BROAD = { oneRomantic: true, broadGenres: true, broadRegions: true };
const EXACT = { oneRomantic: false, broadGenres: false, broadRegions: false };
const HOUR = 60 * 60 * 1000;
let time, rooms;
// Every period, region and genre but those of unlike is the same in all the games
const work = (n, title = n) => ({
  id: `work${n}`,
  composer: 'X',
  catalogue: '',
  region: ['França'],
  period: 'barroc',
  genre: n % 2 ? 'Concert' : 'Instrumental',
  title: { ca: `Obra ${title}`, en: `Work ${title}` },
});
const PIECES = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ videos: [`video${n}`], answer: work(n) }));
// twin looks like the first piece
const works = new Map([['worktwin', work('twin', 1)]]);
for (let n = 1; n <= 20; n++) works.set(`work${n}`, work(n));
// Has nothing in common with the rest, so that nothing is known before guessing
works.set('unlike', {
  ...work(0),
  id: 'unlike',
  composer: 'Z',
  region: ['Itàlia'],
  period: 'tarda',
  genre: 'Cambra',
});
const draw = (used) => {
  used.add(used.size);
  return PIECES[(used.size - 1) % PIECES.length];
};
const now = () => time;
beforeEach(() => {
  time = 1_000_000;
  rooms = createRooms({ now, draw, works });
});

test('the limits', () => {
  expect(LIMITS).toEqual({ rooms: 500, players: 20, idle: 3 * HOUR, page: 4000, contact: 10_000 });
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
    rooms = createRooms({ now, draw, works, newCode: () => codes.shift() });
    expect(rooms.create().code).toBe('CCCC');
    expect(rooms.create().code).toBe('DDDD');
  });

  test('stops at the limit, until an old game is deleted', () => {
    rooms = createRooms({ now, draw, works, limits: { ...LIMITS, rooms: 2 } });
    rooms.create();
    time += 1;
    const second = rooms.create();
    expect(() => rooms.create()).toThrow('too_many_rooms');
    time += LIMITS.idle;
    rooms.create();
    expect(rooms.state(second.code, second.key)).toMatchObject({ players: [] });
    expect(() => rooms.create()).toThrow('too_many_rooms');
  });
});

describe('joining', () => {
  test('numbers the players, each with their own key', () => {
    const { code } = rooms.create();
    const a = rooms.join(code, '');
    const b = rooms.join(code, '');
    expect(a.code).toBe(code);
    expect(a.key).not.toBe(b.key);
    expect(rooms.state(code, a.key)).toMatchObject({ number: 1, laptop: true });
    expect(rooms.state(code, b.key)).toMatchObject({ number: 2, laptop: true });
  });

  test('needs an existing game', () => {
    expect(() => rooms.join('XXXX', '')).toThrow('room_not_found');
  });

  test('stops when the game is full', () => {
    rooms = createRooms({ now, draw, works, limits: { ...LIMITS, players: 2 } });
    const { code } = rooms.create();
    rooms.join(code, '');
    rooms.join(code, '');
    expect(() => rooms.join(code, '')).toThrow('room_full');
  });
});

describe('leaving', () => {
  test('makes room, and the number is not used again', () => {
    const { code, key } = rooms.create();
    const a = rooms.join(code, '');
    expect(rooms.leave(code, a.key)).toEqual({});
    expect(() => rooms.state(code, a.key)).toThrow('wrong_key');
    rooms.join(code, '');
    expect(rooms.state(code, key)).toMatchObject({ players: [{ number: 2, contact: true }] });
  });

  test('is not for the laptop', () => {
    const { code, key } = rooms.create();
    expect(() => rooms.leave(code, key)).toThrow('wrong_key');
    expect(rooms.state(code, key)).toMatchObject({ players: [] });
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
    const player = rooms.join(code, '');
    time += LIMITS.contact;
    expect(rooms.state(code, key)).toMatchObject({ players: [{ number: 1, contact: true }] });
    time += 1;
    expect(rooms.state(code, key)).toMatchObject({ players: [{ number: 1, contact: false }] });
    expect(rooms.state(code, player.key)).toMatchObject({ number: 1, laptop: true });
    expect(rooms.state(code, key)).toMatchObject({ players: [{ number: 1, contact: true }] });
    time += LIMITS.contact + 1;
    expect(rooms.state(code, player.key)).toMatchObject({ number: 1, laptop: false });
  });

  test('a game ends when nobody has used it for a long time', () => {
    const { code, key } = rooms.create();
    time += LIMITS.idle;
    rooms.state(code, key);
    time += LIMITS.idle;
    const player = rooms.join(code, '');
    time += LIMITS.idle;
    rooms.state(code, player.key);
    time += LIMITS.idle + 1;
    expect(() => rooms.state(code, key)).toThrow('room_not_found');
    expect(() => rooms.join(code, '')).toThrow('room_not_found');
  });
});

describe('playing', () => {
  let code, laptop, phone;
  const send = (before, clues, round = 1) =>
    rooms.guess(
      code,
      phone,
      round,
      before,
      clues.map(([field, value]) => ({ field, value })),
    );
  /** Guesses only a work, after all the guesses so far */
  const guess = (id, round) => send(rooms.state(code, phone).guesses.length, [['work', id]], round);
  const work = (id, right) => [{ field: 'work', value: id, right }];
  const start = () => rooms.next(code, phone, 0);
  beforeEach(() => {
    const room = rooms.create();
    code = room.code;
    laptop = room.key;
    phone = rooms.join(code, '').key;
  });

  test('before the first piece', () => {
    expect(rooms.state(code, laptop)).toEqual({
      round: 0,
      play: 0,
      piece: 0,
      level: 'easy',
      page: '',
      screen: 'silent',
      videos: [],
      answer: null,
      players: [{ number: 1, name: '', total: 0, over: false, contact: true }],
    });
    expect(rooms.state(code, phone)).toEqual({
      round: 0,
      screen: 'silent',
      answer: null,
      guesses: [],
      hints: [],
      points: 0,
      named: false,
      piece: 0,
      total: 0,
      number: 1,
      laptop: true,
      level: 'easy',
      pool: 'easy',
      filter: {},
      ...BROAD,
      seconds: 0,
      players: [{ number: 1, name: '', total: 0, over: false, contact: true }],
      failures: 0,
    });
    expect(rooms.giveUp(code, phone, 0).answer).toBeNull();
    expect(() => guess('work1', 0)).toThrow('not_found');
  });

  test('only the laptop gets the videos', () => {
    expect(start()).toEqual({
      round: 1,
      screen: 'silent',
      answer: null,
      guesses: [],
      hints: [],
      points: 0,
      named: false,
      piece: 1,
      total: 0,
      number: 1,
      laptop: true,
      level: 'easy',
      pool: 'easy',
      filter: {},
      ...BROAD,
      seconds: 0,
      players: [{ number: 1, name: '', total: 0, over: false, contact: true }],
      failures: 0,
    });
    expect(rooms.state(code, laptop)).toMatchObject({
      round: 1,
      play: 1,
      videos: ['video1'],
      answer: null,
    });
  });

  test('giving up shows the answer, without points', () => {
    start();
    const answer = { id: 'work1' };
    expect(rooms.giveUp(code, phone, 1)).toMatchObject({ round: 1, points: 0, answer });
    expect(rooms.state(code, laptop)).toMatchObject({ play: 1, answer });
    expect(guess('work1')).toMatchObject({ guesses: [], points: 0 });
  });

  test('the right work ends the round, with fewer points for each guess used and each wrong answer', () => {
    start();
    expect(guess('work2')).toMatchObject({
      guesses: [work('work2', false)],
      points: 0,
      answer: null,
    });
    expect(guess('work1')).toMatchObject({
      guesses: [work('work2', false), work('work1', true)],
      points: 22,
      named: true,
      answer: { id: 'work1' },
    });
    expect(guess('work3')).toMatchObject({ points: 22 });
    expect(rooms.state(code, phone).guesses).toHaveLength(2);
  });

  test('a work that looks the same is right too', () => {
    start();
    expect(guess('worktwin')).toMatchObject({ points: 30, answer: { id: 'work1' } });
  });

  test('a guess that is sent twice counts once', () => {
    start();
    send(0, [['work', 'work2']]);
    expect(send(0, [['work', 'work2']]).guesses).toEqual([work('work2', false)]);
    expect(send(2, [['work', 'work2']]).guesses).toHaveLength(1);
  });

  test('the round ends after 10 wrong guesses, but the tenth can be right', () => {
    start();
    for (let n = 2; n <= 10; n++) expect(guess(`work${n}`).answer).toBeNull();
    expect(guess('work11')).toMatchObject({ points: 0, answer: { id: 'work1' } });
    rooms.next(code, phone, 1);
    for (let n = 3; n <= 11; n++) guess(`work${n}`, 2);
    expect(guess('work2', 2)).toMatchObject({ points: 6, answer: { id: 'work2' } });
  });

  test('every clue is checked, and what becomes certain gives points', () => {
    start();
    const clues = [
      ['composer', 'X'],
      ['period', 'barroc'],
      ['genre', 'Instrumental'],
    ];
    const { guesses, points, answer } = send(0, clues);
    expect(guesses).toEqual([
      [
        { field: 'composer', value: 'X', right: true },
        { field: 'period', value: 'barroc', right: true },
        { field: 'genre', value: 'Instrumental', right: false },
      ],
    ]);
    expect([points, answer]).toEqual([3, null]);
    expect(send(1, [...clues, ['work', 'work1']])).toMatchObject({ points: 21, total: 21 });
  });

  test('a wrong work costs a point, also when the rest of the guess is right', () => {
    start();
    send(0, [
      ['composer', 'X'],
      ['work', 'work2'],
    ]);
    expect(guess('work1')).toMatchObject({ points: 22 });
  });

  test('without naming the work, what is certain gives points once, and what is wrong costs them', () => {
    start();
    expect(send(0, [['composer', 'X']])).toMatchObject({ points: 3, total: 3, named: false });
    expect(send(1, [['work', 'work2']])).toMatchObject({ points: 2, total: 2 });
    expect(send(2, [['genre', 'Concert']])).toMatchObject({ points: 3, total: 3 });
    expect(rooms.giveUp(code, phone, 1)).toMatchObject({ points: 3, total: 3, named: false });
    expect(rooms.next(code, phone, 1)).toMatchObject({ points: 0, total: 3 });
  });

  test('only values that exist can be guessed, and not too many', () => {
    start();
    expect(() => guess('other')).toThrow('not_found');
    expect(() => send(0, [])).toThrow('not_found');
    expect(() => send(0, [['composer', 'other']])).toThrow('not_found');
    expect(() => send(0, [['id', 'work1']])).toThrow('not_found');
    expect(() =>
      send(0, [
        ['composer', 'X'],
        ['genre', 'other'],
      ]),
    ).toThrow('not_found');
    expect(() => send(0, Array(6).fill(['composer', 'X']))).toThrow('not_found');
    expect(rooms.state(code, phone).guesses).toEqual([]);
    expect(send(0, Array(5).fill(['composer', 'X'])).guesses).toHaveLength(1);
  });

  test('each player has a round of their own, and the laptop waits for all', () => {
    const second = rooms.join(code, '').key;
    start();
    guess('work1');
    expect(rooms.state(code, second)).toMatchObject({ guesses: [], points: 0, answer: null });
    expect(rooms.state(code, laptop).answer).toBeNull();
    rooms.giveUp(code, second, 1);
    expect(rooms.state(code, laptop).answer).toMatchObject({ id: 'work1' });
  });

  test('the round stays over for the laptop when the phone that ended it loses contact', () => {
    rooms.join(code, '');
    start();
    guess('work1');
    expect(rooms.state(code, laptop).answer).toBeNull();
    time += LIMITS.contact + 1;
    expect(rooms.state(code, laptop).answer).toMatchObject({ id: 'work1' });
  });

  test('the next piece is another one, and everything starts again', () => {
    start();
    guess('work1');
    expect(rooms.next(code, phone, 1)).toMatchObject({
      round: 2,
      guesses: [],
      points: 0,
      answer: null,
    });
    expect(rooms.state(code, laptop)).toMatchObject({ play: 2, videos: ['video2'] });
  });

  test('playing again changes only what the laptop has to do', () => {
    start();
    guess('work2');
    expect(rooms.replay(code, phone, 1)).toMatchObject({ round: 1, guesses: [[{}]] });
    expect(rooms.state(code, laptop)).toMatchObject({ round: 1, play: 2, videos: ['video1'] });
  });

  const ORDERS = ['next', 'replay', 'giveUp', 'guess'];
  test('orders for another round do nothing', () => {
    start();
    const before = rooms.state(code, laptop);
    for (const order of ORDERS)
      expect(rooms[order](code, phone, 0, 0, [{ field: 'work', value: 'work1' }])).toMatchObject({
        round: 1,
        answer: null,
      });
    expect(rooms.state(code, laptop)).toEqual(before);
  });

  test('orders come only from phones', () => {
    for (const order of ORDERS) {
      expect(() => rooms[order](code, laptop, 0)).toThrow('wrong_key');
      expect(() => rooms[order](code, 'x', 0)).toThrow('wrong_key');
    }
  });

  test('phones see what the laptop says that it is doing', () => {
    expect(rooms.report(code, laptop, 'playing')).toEqual({});
    expect(rooms.state(code, phone).screen).toBe('playing');
    expect(rooms.state(code, laptop)).toMatchObject({ round: 0, screen: 'playing' });
    expect(() => rooms.report(code, phone, 'failed')).toThrow('wrong_key');
    expect(() => rooms.report(code, laptop, 'other')).toThrow('not_found');
    expect(rooms.state(code, phone).screen).toBe('playing');
  });
});

describe('pieces that the laptop cannot play', () => {
  let code, laptop, phone;
  beforeEach(() => {
    const room = rooms.create();
    code = room.code;
    laptop = room.key;
    phone = rooms.join(code, '').key;
    rooms.next(code, phone, 0);
  });
  const fail = () => {
    rooms.report(code, laptop, 'failed');
    return rooms.state(code, phone);
  };

  test('are skipped, without using up a guess', () => {
    rooms.guess(code, phone, 1, 0, [{ field: 'work', value: 'work2' }]);
    expect(fail()).toMatchObject({ round: 2, failures: 1, screen: 'ready', guesses: [] });
    expect(rooms.state(code, laptop)).toMatchObject({ play: 2, videos: ['video2'] });
  });

  test('stop the game after several in a row, until a phone goes on', () => {
    expect(MOST_FAILURES).toBe(5);
    for (let n = 1; n < MOST_FAILURES; n++) expect(fail().round).toBe(n + 1);
    expect(fail()).toMatchObject({ round: 5, failures: 5, screen: 'failed' });
    expect(rooms.next(code, phone, 5)).toMatchObject({ round: 6, failures: 0 });
    expect(fail()).toMatchObject({ round: 7, failures: 1 });
  });

  test('are counted again from the start once one plays', () => {
    fail();
    rooms.report(code, laptop, 'ready');
    expect(rooms.state(code, phone).failures).toBe(1);
    rooms.report(code, laptop, 'playing');
    expect(rooms.state(code, phone).failures).toBe(0);
  });

  test('do not take away an answer that everyone is looking at', () => {
    const second = rooms.join(code, '').key;
    rooms.giveUp(code, phone, 1);
    rooms.giveUp(code, second, 1);
    expect(fail()).toMatchObject({ round: 1, screen: 'failed', answer: { id: 'work1' } });
    rooms.next(code, phone, 1);
    rooms.giveUp(code, phone, 2);
    expect(fail()).toMatchObject({ round: 3, answer: null });
  });
});

describe('a session', () => {
  let code, laptop, phone;
  beforeEach(() => {
    const room = rooms.create();
    code = room.code;
    laptop = room.key;
    phone = rooms.join(code, '').key;
  });
  const next = (round) => rooms.next(code, phone, round);
  const guess = (round, before, value) =>
    rooms.guess(code, phone, round, before, [{ field: 'work', value }]);

  test('adds up the points of its pieces', () => {
    next(0);
    expect(guess(1, 0, 'work1')).toMatchObject({ points: 30, total: 30 });
    expect(next(1)).toMatchObject({ piece: 2, points: 0, total: 30 });
    expect(guess(2, 0, 'work9')).toMatchObject({ points: 0, total: 30 });
    expect(guess(2, 1, 'work2')).toMatchObject({ points: 22, total: 52 });
  });

  test('has 10 pieces, and then another one starts from 0', () => {
    expect(SESSION).toBe(10);
    next(0);
    guess(1, 0, 'work1');
    for (let round = 1; round < SESSION; round++)
      expect(next(round)).toMatchObject({ piece: round + 1, total: 30 });
    expect(next(SESSION)).toMatchObject({ round: 11, piece: 1, total: 0 });
  });

  test('does not count the pieces that are skipped', () => {
    next(0);
    rooms.report(code, laptop, 'failed');
    expect(rooms.state(code, phone)).toMatchObject({ round: 2, piece: 1 });
    expect(next(2)).toMatchObject({ round: 3, piece: 2 });
  });

  describe('naming a piece soon gives more points', () => {
    const says = (screen) => rooms.report(code, laptop, screen, 'one');
    const seconds = () => rooms.state(code, phone).seconds;

    test('counting from when the laptop starts to play it', () => {
      next(0);
      time += 30_000;
      says('ready');
      expect(seconds()).toBe(0);
      says('playing');
      time += 24_999;
      expect(seconds()).toBe(24);
      expect(guess(1, 0, 'work1')).toMatchObject({ points: 20 + 8, total: 20 + 8 });
      time += 60_000;
      expect(rooms.state(code, phone)).toMatchObject({ points: 28, total: 28 });
    });

    test('playing it again, or after a break, does not start the time again', () => {
      next(0);
      says('playing');
      time += 15_000;
      rooms.replay(code, phone, 1);
      says('ready');
      says('playing');
      time += 10_000;
      expect(seconds()).toBe(25);
    });

    test('and each piece has its own time', () => {
      next(0);
      says('playing');
      time += 50_000;
      // The laptop has not said yet that the new one plays
      expect(next(1)).toMatchObject({ screen: 'ready', seconds: 0 });
      time += 5000;
      expect(seconds()).toBe(0);
      says('playing');
      time += 5000;
      expect(seconds()).toBe(5);
      says('muted');
      expect(next(2)).toMatchObject({ screen: 'muted', seconds: 0 });
    });
  });

  test('takes back the points of a piece that is skipped, and only those', () => {
    const other = rooms.join(code, '').key;
    next(0);
    expect(guess(1, 0, 'work1')).toMatchObject({ total: 30 });
    next(1);
    expect(guess(2, 0, 'work2')).toMatchObject({ points: 30, total: 60 });
    const wrong = [{ field: 'work', value: 'work9' }];
    expect(rooms.guess(code, other, 2, 0, wrong)).toMatchObject({ points: 0, total: 0 });
    rooms.report(code, laptop, 'failed');
    expect(rooms.state(code, phone)).toMatchObject({ round: 3, piece: 2, points: 0, total: 30 });
    expect(rooms.state(code, other)).toMatchObject({ round: 3, points: 0, total: 0 });
  });

  test('keeps the points of a piece that fails once everyone has finished', () => {
    next(0);
    guess(1, 0, 'work1');
    rooms.report(code, laptop, 'failed');
    expect(rooms.state(code, phone)).toMatchObject({ round: 1, points: 30, total: 30 });
  });
});

describe('several players', () => {
  let code, laptop, anna, pau;
  beforeEach(() => {
    const room = rooms.create();
    code = room.code;
    laptop = room.key;
    anna = rooms.join(code, 'Anna').key;
    pau = rooms.join(code, 'Pau').key;
    rooms.next(code, anna, 0);
  });
  const players = () => rooms.state(code, laptop).players;

  test('names are tidied, and can change', () => {
    expect(players().map(({ name }) => name)).toEqual(['Anna', 'Pau']);
    expect(rooms.rename(code, pau, '  Pau  B ').players[1].name).toBe('Pau  B');
    expect(rooms.rename(code, pau, '🎻'.repeat(21)).players[1].name).toBe('🎻'.repeat(20));
    rooms.join(code, ' Mar ');
    expect(players()[2].name).toBe('Mar');
    expect(() => rooms.rename(code, laptop, 'X')).toThrow('wrong_key');
  });

  test('each one has their own round, and the laptop waits for both', () => {
    expect(rooms.giveUp(code, anna, 1)).toMatchObject({
      answer: { id: 'work1' },
      players: [{ over: true }, { over: false }],
    });
    expect(rooms.state(code, pau).answer).toBeNull();
    expect(rooms.state(code, laptop).answer).toBeNull();
    rooms.guess(code, pau, 1, 0, [{ field: 'work', value: 'work1' }]);
    expect(rooms.state(code, laptop)).toMatchObject({
      answer: { id: 'work1' },
      players: [{ total: 0 }, { total: 30 }],
    });
  });

  test('nobody waits for a phone that has lost contact', () => {
    time += LIMITS.contact + 1;
    rooms.giveUp(code, anna, 1);
    expect(rooms.state(code, laptop).answer).toMatchObject({ id: 'work1' });
    rooms.report(code, laptop, 'failed');
    expect(rooms.state(code, anna)).toMatchObject({ round: 1, answer: { id: 'work1' } });
    expect(rooms.state(code, pau).answer).toBeNull();
    expect(rooms.state(code, laptop).answer).toBeNull(); // it is back, and can still guess
  });

  test('a piece that fails is skipped while someone is guessing it', () => {
    rooms.giveUp(code, anna, 1);
    rooms.report(code, laptop, 'failed');
    expect(rooms.state(code, pau).round).toBe(2);
  });

  test('a piece that fails is skipped even if no phone is in contact', () => {
    time += LIMITS.contact + 1;
    rooms.report(code, laptop, 'failed');
    expect(rooms.state(code, laptop)).toMatchObject({ round: 2, answer: null });
  });

  test('nobody waits for a player who leaves', () => {
    rooms.giveUp(code, anna, 1);
    rooms.leave(code, pau);
    expect(rooms.state(code, laptop).answer).toMatchObject({ id: 'work1' });
  });

  test('who joins late can guess the same piece, and starts without points', () => {
    rooms.guess(code, anna, 1, 0, [{ field: 'work', value: 'work1' }]);
    rooms.giveUp(code, pau, 1);
    const late = rooms.join(code, 'Mar').key;
    expect(rooms.state(code, late)).toMatchObject({ round: 1, total: 0, answer: null });
    expect(rooms.state(code, laptop).answer).toBeNull();
  });
});

describe('the same game in two tabs of the laptop', () => {
  let code, laptop, phone;
  const screen = () => rooms.state(code, phone).screen;
  beforeEach(() => {
    const room = rooms.create();
    code = room.code;
    laptop = room.key;
    phone = rooms.join(code, '').key;
    rooms.report(code, laptop, 'playing', 'one');
  });

  test('one without sound does not hide what the other is doing', () => {
    expect(rooms.report(code, laptop, 'silent', 'two')).toEqual({});
    expect(screen()).toBe('playing');
    expect(rooms.state(code, laptop, 'two').page).toBe('one');
  });

  test('the one in charge can say that it has no sound', () => {
    rooms.report(code, laptop, 'silent', 'one');
    expect(screen()).toBe('silent');
  });

  test('the last one with sound takes charge', () => {
    rooms.report(code, laptop, 'ready', 'two');
    expect(screen()).toBe('ready');
    expect(rooms.state(code, laptop, 'one').page).toBe('two');
    rooms.report(code, laptop, 'silent', 'one');
    expect(screen()).toBe('ready');
  });

  test('takes the place of one that has been closed or reloaded', () => {
    time += LIMITS.page;
    rooms.state(code, laptop, 'one'); // still there
    time += LIMITS.page;
    rooms.state(code, laptop, 'two');
    rooms.report(code, laptop, 'silent', 'two');
    expect(screen()).toBe('playing');
    time += 1;
    rooms.report(code, laptop, 'silent', 'two');
    expect(screen()).toBe('silent');
    expect(rooms.state(code, laptop, 'two').page).toBe('two');
  });
});

describe('the level', () => {
  let code, laptop, phone, asked;
  const levels = () => [rooms.state(code, laptop).level, rooms.state(code, phone).level];
  const open = (level) => {
    asked = [];
    const drawLevel = (used, wanted) => {
      asked.push(wanted);
      return PIECES[0];
    };
    rooms = createRooms({ now, draw: drawLevel, works });
    const room = rooms.create(level);
    code = room.code;
    laptop = room.key;
    phone = rooms.join(code, '').key;
  };

  test('is easy unless the laptop asks for another', () => {
    open();
    expect(levels()).toEqual(['easy', 'easy']);
    open('hard');
    expect(levels()).toEqual(['hard', 'hard']);
    rooms.next(code, phone, 0);
    expect(asked).toEqual([{ level: 'hard', pool: 'hard', filter: {}, ...EXACT }]);
  });

  test('can change before the first piece, and then only for the next game', () => {
    open('hard');
    expect(rooms.setLevel(code, laptop, 'medium')).toEqual({});
    expect(levels()).toEqual(['medium', 'medium']);
    for (let round = 0; round < SESSION; round++) {
      rooms.next(code, phone, round);
      rooms.setLevel(code, laptop, 'easy');
      expect(levels()).toEqual(['easy', 'medium']);
    }
    expect(asked).toEqual(
      Array(SESSION).fill({
        level: 'medium',
        pool: 'medium',
        filter: {},
        ...BROAD,
      }),
    );
    rooms.next(code, phone, SESSION);
    expect(levels()).toEqual(['easy', 'easy']);
    expect(asked.at(-1).level).toBe('easy');
  });

  test('is only for the laptop, and has to exist', () => {
    open();
    expect(() => rooms.setLevel(code, phone, 'hard')).toThrow('wrong_key');
    expect(() => rooms.setLevel(code, laptop, 'toString')).toThrow('not_found');
    expect(() => rooms.create('other')).toThrow('not_found');
    expect(levels()).toEqual(['easy', 'easy']);
  });
});

describe('a custom game', () => {
  const CONCERTS = { period: ['barroc', 'medieval'], genre: ['Concert'] };
  let asked;
  beforeEach(() => {
    asked = [];
    const drawGame = (used, game) => {
      asked.push(game);
      return PIECES[0];
    };
    rooms = createRooms({ now, draw: drawGame, works });
  });
  const join = ({ code, key }) => ({ code, laptop: key, phone: rooms.join(code, '').key });

  test('has only some works, and the phones know which', () => {
    const { code, laptop, phone } = join(rooms.create('custom', { filter: CONCERTS }));
    expect(rooms.state(code, phone)).toMatchObject({ level: 'custom', filter: CONCERTS });
    expect(rooms.state(code, laptop).level).toBe('custom');
    rooms.next(code, phone, 0);
    expect(asked).toEqual([{ level: 'custom', pool: 'hard', filter: CONCERTS, ...EXACT }]);
  });

  test('can have all of them', () => {
    const { code, phone } = join(rooms.create('custom'));
    expect(rooms.state(code, phone)).toMatchObject({ level: 'custom', filter: {} });
  });

  test('can be chosen later, for the next game', () => {
    const { code, laptop, phone } = join(rooms.create());
    rooms.next(code, phone, 0);
    expect(rooms.setLevel(code, laptop, 'custom', { filter: CONCERTS })).toEqual({});
    expect(rooms.state(code, laptop).level).toBe('custom');
    expect(rooms.state(code, phone)).toMatchObject({ level: 'easy', filter: {} });
    for (let round = 1; round <= SESSION; round++) rooms.next(code, phone, round);
    expect(rooms.state(code, phone)).toMatchObject({ level: 'custom', filter: CONCERTS });
  });

  test('the other levels have no filter', () => {
    const { code, laptop, phone } = join(
      rooms.create('hard', { filter: CONCERTS, ...BROAD, pool: 'easy' }),
    );
    expect(rooms.state(code, phone).filter).toEqual({});
    rooms.setLevel(code, laptop, 'medium', { filter: CONCERTS, pool: 'easy' });
    const plain = {
      level: 'medium',
      pool: 'medium',
      filter: {},
      ...BROAD,
    };
    expect(rooms.state(code, phone)).toMatchObject(plain);
  });

  test('can treat the two Romantic periods as one', () => {
    works.set('late', { ...works.get('unlike'), id: 'late' }); // tarda, like the other one
    works.set('romantic', { ...works.get('unlike'), id: 'romantic', period: 'romanticisme' });
    const answer = works.get('late');
    rooms = createRooms({ now, draw: () => ({ videos: [], answer }), works });
    const { code, laptop, phone } = join(rooms.create('custom', { oneRomantic: true }));
    const period = (round, before, value) =>
      rooms.guess(code, phone, round, before, [{ field: 'period', value }]);
    rooms.next(code, phone, 0);
    expect(rooms.state(code, phone).oneRomantic).toBe(true);
    expect(period(1, 0, 'romantics')).toMatchObject({ guesses: [[{ right: true }]], points: 4 });
    expect(() => period(1, 1, 'tarda')).toThrow('not_found');
    expect(rooms.giveUp(code, phone, 1).answer.period).toBe('tarda');

    rooms.setLevel(code, laptop, 'custom', {
      filter: { period: ['romantics', 'barroc'] },
      oneRomantic: true,
    });
    for (let round = 1; round <= SESSION; round++) rooms.next(code, phone, round);
    const next = SESSION + 1;
    expect(rooms.state(code, phone).filter).toEqual({ period: ['romantics', 'barroc'] });
    expect(rooms.hint(code, phone, next, 'composer').hints).toHaveLength(1);

    // Without the switch they are two
    rooms.setLevel(code, laptop, 'custom');
    for (let round = next; round < next + SESSION; round++) rooms.next(code, phone, round);
    expect(rooms.state(code, phone).oneRomantic).toBe(false);
    expect(() => period(next + SESSION, 0, 'romantics')).toThrow('not_found');
    expect(period(next + SESSION, 0, 'romanticisme').guesses).toMatchObject([[{ right: false }]]);
    works.delete('late');
    works.delete('romantic');
  });

  test('can have fewer genres, separately from the periods', () => {
    const answer = works.get('unlike'); // Cambra
    rooms = createRooms({ now, draw: () => ({ videos: [], answer }), works });
    const { code, phone } = join(rooms.create('custom', { broadGenres: true }));
    const genre = (before, value) =>
      rooms.guess(code, phone, 1, before, [{ field: 'genre', value }]);
    rooms.next(code, phone, 0);
    expect(rooms.state(code, phone)).toMatchObject({ ...EXACT, broadGenres: true });
    expect(() => genre(0, 'Cambra')).toThrow('not_found');
    expect(genre(0, 'Concert').guesses).toMatchObject([[{ right: false }]]);
    const { hints } = rooms.hint(code, phone, 1, 'genre');
    expect(hints).toMatchObject([{ value: 'Cambra i instrument sol' }]);
    expect(rooms.giveUp(code, phone, 1).answer.genre).toBe('Cambra');
  });

  test('can have fewer regions, and the answer keeps its own', () => {
    const region = ['Alemanya', 'Àustria i Suïssa'];
    const answer = { ...works.get('unlike'), region };
    const all = new Map(works).set('unlike', answer);
    rooms = createRooms({ now, draw: () => ({ videos: [], answer }), works: all });
    const { code, phone } = join(rooms.create('custom', { broadRegions: true }));
    rooms.next(code, phone, 0);
    expect(rooms.state(code, phone)).toMatchObject({ ...EXACT, broadRegions: true });
    const { hints } = rooms.hint(code, phone, 1, 'region');
    expect(hints).toMatchObject([{ value: 'Alemanya/Àustria/Suïssa' }]);
    expect(rooms.giveUp(code, phone, 1).answer.region).toEqual(region);
  });

  test('takes its works from one of the levels', () => {
    const levels = [...works.keys()].slice(0, SESSION);
    const all = new Map([...works].map(([id, one]) => [id, { ...one, level: 'medium' }]));
    for (const id of levels) all.set(id, { ...works.get(id), level: 'easy' });
    rooms = createRooms({ now, draw, works: all });
    const { code, laptop, phone } = join(rooms.create('custom', { pool: 'easy' }));
    expect(rooms.state(code, phone)).toMatchObject({ level: 'custom', pool: 'easy' });
    all.set(levels[0], { ...works.get(levels[0]), level: 'medium' });
    expect(() => rooms.create('custom', { pool: 'easy' })).toThrow('not_found');
    rooms.setLevel(code, laptop, 'custom', { pool: 'medium' });
    expect(rooms.state(code, phone).pool).toBe('medium');
    expect(() => rooms.create('custom', { pool: 'other' })).toThrow('not_found');
  });

  test('needs enough works for a whole game', () => {
    const filter = { composer: ['Z'] };
    const added = Array.from({ length: SESSION - 1 }, (_, n) => `z${n}`);
    for (const id of added) works.set(id, { ...works.get('unlike'), id });
    const { code, laptop, phone } = join(rooms.create('custom', { filter }));
    rooms.setLevel(code, laptop, 'easy');
    works.delete(added[0]);
    expect(() => rooms.create('custom', { filter })).toThrow('not_found');
    expect(() => rooms.setLevel(code, laptop, 'custom', { filter })).toThrow('not_found');
    expect(rooms.state(code, phone).level).toBe('easy');
    for (const id of added) works.delete(id);
  });

  test('what its works have in common gives no points until the work is named', () => {
    const { code, phone } = join(rooms.create('custom', { filter: { composer: ['X'] } }));
    rooms.next(code, phone, 0);
    const send = (before, value) => rooms.guess(code, phone, 1, before, [{ field: 'work', value }]);
    expect(send(0, 'work2')).toMatchObject({ points: 0 });
    expect(send(1, 'work1')).toMatchObject({ points: 22 });
    rooms.next(code, phone, 1);
    expect(rooms.guess(code, phone, 2, 0, [{ field: 'work', value: 'work1' }]).points).toBe(30);
  });
});

describe('hints', () => {
  let code, laptop, phone;
  const hint = (field, round = 1) => rooms.hint(code, phone, round, field);
  const guess = (before, field, value) =>
    rooms.guess(code, phone, rooms.state(code, phone).round, before, [{ field, value }]);
  const open = (drawPiece = draw) => {
    rooms = createRooms({ now, draw: drawPiece, works });
    const room = rooms.create();
    code = room.code;
    laptop = room.key;
    phone = rooms.join(code, '').key;
  };
  beforeEach(() => {
    open();
    rooms.next(code, phone, 0);
  });

  test('the region costs 2 points, and no guess', () => {
    expect(hint('region')).toMatchObject({
      hints: [{ field: 'region', value: 'França', right: true }],
      guesses: [],
      points: 0,
      total: 0,
      answer: null,
    });
  });

  test('the genre costs 3 points', () => {
    expect(hint('genre')).toMatchObject({
      hints: [{ field: 'genre', value: 'Concert', right: true }],
      points: 0,
      total: 0,
    });
  });

  test('the composer costs 4 points, with all that follows from it', () => {
    expect(hint('composer')).toMatchObject({
      hints: [{ field: 'composer', value: 'X', right: true }],
      points: 0,
      total: 0,
    });
    expect(guess(0, 'genre', 'Concert')).toMatchObject({ points: 0 });
    expect(guess(1, 'work', 'work1')).toMatchObject({ points: 19, total: 19, named: true });
  });

  test('leaving only 12 works costs 7 points', () => {
    const { hints, ...rest } = hint('few');
    expect(rest).toMatchObject({ points: 0, total: 0, guesses: [], answer: null });
    expect(hints).toEqual([{ field: 'few', value: expect.any(Array), right: true }]);
    const [{ value }] = hints;
    expect(value).toHaveLength(12);
    expect(value).toContain('work1');
    expect(value).not.toContain('worktwin');
    expect(hint('few')).toMatchObject({ hints, points: 0 }); // there are no more to leave out
    expect(guess(0, 'work', 'work1')).toMatchObject({ points: 14 - 7 + 10, named: true });
  });

  test('the 12 works fit what is already known, and are chosen at random', () => {
    const chosen = (random) => {
      rooms = createRooms({ now, draw, works, random });
      code = rooms.create().code;
      phone = rooms.join(code, '').key;
      rooms.next(code, phone, 0);
      guess(0, 'composer', 'X');
      return hint('few').hints[0].value;
    };
    const first = chosen(() => 0);
    const last = chosen((n) => n - 1);
    expect([...first, ...last]).not.toContain('unlike');
    expect(first).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `work${n}`));
    // The twin of the answer is left out, also when it is drawn after another work
    expect(chosen((n) => (n === 21 ? 2 : 0))).toEqual(first);
    expect(last).toEqual([1, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((n) => `work${n}`));
  });

  test('with 12 works or fewer, there is nothing to leave out', () => {
    const removed = [...works].slice(12);
    for (const [id] of removed) works.delete(id);
    expect(hint('few')).toMatchObject({ hints: [], points: 0 });
    works.set(...removed[0]);
    expect(hint('few').hints).toHaveLength(1);
    for (const [id, one] of removed) works.set(id, one);
  });

  test('points from before the hint are kept', () => {
    const alike = { ...works.get('unlike'), period: 'barroc', genre: 'Concert' };
    works.set('other', alike);
    works.set('french', { ...alike, composer: 'W', region: ['França'] });
    guess(0, 'period', 'barroc');
    expect(guess(1, 'genre', 'Concert')).toMatchObject({ points: 2 });
    expect(hint('region')).toMatchObject({ points: 0, total: 0 });
    expect(guess(2, 'composer', 'X')).toMatchObject({ points: 3 - 2, total: 3 - 2 });
    works.delete('other');
    works.delete('french');
  });

  test('both can be taken', () => {
    hint('region');
    works.set('same region', { ...works.get('unlike'), region: ['França'] });
    expect(hint('composer')).toMatchObject({ points: 0, total: 0 });
    works.delete('same region');
  });

  test('nothing is told, or paid, when it is already certain', () => {
    const known = guess(0, 'composer', 'X');
    expect(known.points).toBe(3);
    expect(hint('composer')).toEqual(known);
    expect(hint('region')).toEqual(known);
  });

  test('each one is given and paid for once', () => {
    hint('region');
    expect(hint('region')).toMatchObject({ hints: [{ field: 'region' }], points: 0 });
  });

  test('are only for this player and this round', () => {
    const other = rooms.join(code, '').key;
    hint('region');
    expect(rooms.state(code, other)).toMatchObject({ hints: [], points: 0 });
    expect(rooms.next(code, phone, 1)).toMatchObject({ hints: [], points: 0, total: 0 });
    expect(hint('region', 1)).toMatchObject({ round: 2, hints: [] });
    expect(hint('region', 2)).toMatchObject({ points: 0, total: 0 });
  });

  test('there are none when the round is over, or for other things', () => {
    expect(() => hint('period')).toThrow('not_found');
    expect(() => hint('toString')).toThrow('not_found');
    expect(() => rooms.hint(code, laptop, 1, 'region')).toThrow('wrong_key');
    rooms.giveUp(code, phone, 1);
    expect(hint('region')).toMatchObject({ hints: [], points: 0 });
    open();
    expect(() => hint('region', 0)).toThrow('not_found');
  });

  test('a work can have no region', () => {
    const chant = { ...works.get('unlike'), id: 'chant', composer: 'Anònim', region: [] };
    works.set('chant', chant);
    open(() => ({ videos: ['v'], answer: chant }));
    rooms.next(code, phone, 0);
    expect(hint('region').hints).toEqual([{ field: 'region', value: null, right: true }]);
    works.delete('chant');
  });
});
