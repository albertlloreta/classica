import { beforeEach, describe, expect, test } from 'vitest';
import { createApi, NEW_ROOMS_PER_MINUTE, WRONG_TRIES_PER_MINUTE } from '../../server/api.js';

const WORK = {
  id: 'w',
  composer: 'X',
  region: ['r'],
  period: 'p',
  genre: 'g',
  instruments: ['i', 'j'],
  catalogue: '',
  title: { ca: 'Obra', en: 'Work' },
};
let api, time;
beforeEach(() => {
  time = 0;
  api = createApi({
    now: () => time,
    draw: () => ({ videos: ['v'], answer: WORK }),
    works: new Map([
      ['w', WORK],
      ['x', { ...WORK, composer: 'Y' }],
      // Enough for a custom game
      ...Array.from({ length: 9 }, (_, n) => [`y${n}`, { ...WORK, composer: 'Y' }]),
    ]),
    networkInterfaces: () => ({ en0: [{ family: 'IPv4', internal: false, address: '10.0.0.2' }] }),
  });
});

function ask(method, path, { key, from = '1.1.1.1', headers } = {}) {
  const all = {
    host: 'localhost:8080',
    ...(key && { authorization: `Bearer ${key}` }),
    ...headers,
  };
  return api(
    { method, headers: all, socket: { remoteAddress: from } },
    new URL(`http://x/api${path}`),
  );
}
const error = (status, code) => ({ status, data: { error: code } });

test('a laptop and a phone share a game', () => {
  const laptop = ask('POST', '/rooms').data;
  const joined = ask('POST', `/rooms/${laptop.code}/players`);
  expect(joined.status).toBe(200);
  const phone = joined.data;
  const room = `/rooms/${laptop.code}`;
  expect(ask('GET', room, laptop)).toMatchObject({
    status: 200,
    data: { players: [{ number: 1, contact: true }] },
  });
  expect(ask('GET', room, phone)).toMatchObject({ status: 200, data: { number: 1, laptop: true } });
  const named = ask('POST', `${room}/players?name=Anna%20B`).data;
  expect(ask('GET', room, laptop).data).toMatchObject({
    players: [{ name: '' }, { name: 'Anna B' }],
  });
  expect(ask('POST', `${room}/name?name=Pau`, named)).toMatchObject({
    status: 200,
    data: { number: 2, players: [{ name: '' }, { name: 'Pau' }] },
  });
  expect(ask('POST', `${room}/name`, named).data).toMatchObject({ players: [{}, { name: '' }] });
  expect(ask('DELETE', `${room}/players`, phone)).toEqual({ status: 200, data: {} });
  expect(ask('GET', room, phone)).toEqual(error(403, 'wrong_key'));
  expect(ask('GET', room)).toEqual(error(403, 'wrong_key'));
});

test('orders and reports', () => {
  const laptop = ask('POST', '/rooms').data;
  const room = `/rooms/${laptop.code}`;
  const phone = ask('POST', `${room}/players`).data;
  expect(ask('POST', `${room}/screen/ready?page=one`, laptop)).toEqual({ status: 200, data: {} });
  expect(ask('GET', `${room}?page=one`, laptop).data.page).toBe('one');
  expect(ask('POST', `${room}/next/0`, phone).data).toMatchObject({ round: 1, screen: 'ready' });
  expect(ask('POST', `${room}/replay/1`, phone).data).toMatchObject({ round: 1, answer: null });
  expect(ask('GET', room, laptop).data).toMatchObject({ play: 2, videos: ['v'] });
  const first = `${room}/guess/1/0?composer=Y&genre=g`;
  expect(ask('POST', first, phone).data).toMatchObject({
    guesses: [
      [
        { field: 'composer', value: 'Y', right: false },
        { field: 'genre', value: 'g', right: true },
      ],
    ],
  });
  expect(ask('POST', `${room}/guess/1/1?work=w`, phone).data).toMatchObject({
    points: 22,
    answer: WORK,
  });
  ask('POST', `${room}/next/1`, phone);
  expect(ask('POST', `${room}/give_up/2`, phone).data).toMatchObject({ answer: WORK });
  expect(ask('POST', `${room}/guess/2/0/1?work=w`, phone)).toEqual(error(404, 'not_found'));
  expect(ask('POST', `${room}/next/1/2`, phone)).toEqual(error(404, 'not_found'));
  expect(ask('POST', `${room}/screen/other`, laptop)).toEqual(error(404, 'not_found'));
});

test('the address in the local network', () => {
  expect(ask('GET', '/network')).toEqual({ status: 200, data: { address: '10.0.0.2' } });
});

test.each([
  ['GET', '/rooms'],
  ['PUT', '/rooms/CDFG'],
  ['GET', '/rooms/CDFG/other'],
  ['GET', '/rooms/CDFG/players/1'],
  ['GET', '/x/rooms/CDFG'],
  ['GET', '/'],
])('%s %s does not exist', (method, path) => {
  expect(ask(method, path)).toEqual(error(404, 'not_found'));
});

test('a game that does not exist', () => {
  expect(ask('POST', '/rooms/XXXX/players')).toEqual(error(404, 'room_not_found'));
});

test('requests with a large body are refused', () => {
  const size = (headers) => ask('GET', '/health', { headers }).status;
  expect(size({ 'content-length': '1024' })).toBe(200);
  expect(size({ 'content-length': '1025' })).toBe(413);
  expect(size({ 'transfer-encoding': 'chunked' })).toBe(413);
});

describe('limits for each visitor', () => {
  test('new games', () => {
    expect(NEW_ROOMS_PER_MINUTE).toBe(10);
    for (let i = 0; i < NEW_ROOMS_PER_MINUTE; i++) expect(ask('POST', '/rooms').status).toBe(200);
    expect(ask('POST', '/rooms')).toEqual(error(429, 'too_many_tries'));
    expect(ask('POST', '/rooms', { from: '2.2.2.2' }).status).toBe(200);
    time += 60_000;
    expect(ask('POST', '/rooms').status).toBe(200);
  });

  test.each([
    ['codes', (room) => ask('POST', '/rooms/XXXX/players', room)],
    ['keys', (room) => ask('GET', `/rooms/${room.code}`, { key: 'wrong' })],
  ])('wrong %s', (_, tryWrong) => {
    expect(WRONG_TRIES_PER_MINUTE).toBe(60);
    const room = ask('POST', '/rooms').data;
    for (let i = 0; i < WRONG_TRIES_PER_MINUTE; i++) expect(tryWrong(room).status).not.toBe(429);
    expect(ask('GET', `/rooms/${room.code}`, room)).toEqual(error(429, 'too_many_tries'));
    expect(ask('GET', `/rooms/${room.code}`, { ...room, from: '2.2.2.2' }).status).toBe(200);
  });

  test('right requests, and other errors, are not counted as wrong tries', () => {
    const room = ask('POST', '/rooms').data;
    const path = `/rooms/${room.code}`;
    for (let i = 0; i < 20; i++) ask('POST', `${path}/players`);
    for (let i = 0; i <= WRONG_TRIES_PER_MINUTE; i++) {
      expect(ask('GET', path, room).status).toBe(200);
      expect(ask('POST', `${path}/players`)).toEqual(error(409, 'room_full'));
    }
  });

  test('behind a proxy, the visitor is the last address that it passes on', () => {
    const create = (forwarded) =>
      ask('POST', '/rooms', { headers: { 'x-forwarded-for': forwarded } }).status;
    for (let i = 0; i < NEW_ROOMS_PER_MINUTE; i++) create(`${i}.0.0.0, 5.5.5.5`);
    expect(create('5.5.5.5')).toBe(429);
    expect(create('5.5.5.5, 6.6.6.5')).toBe(200);
  });
});

test('unexpected errors are not hidden', () => {
  api = createApi({
    now: () => 0,
    networkInterfaces: () => {
      throw new Error('unexpected');
    },
  });
  expect(() => ask('GET', '/network')).toThrow('unexpected');
});

test('a tab of the laptop stays in charge while it asks', () => {
  const laptop = ask('POST', '/rooms').data;
  const room = `/rooms/${laptop.code}`;
  ask('POST', `${room}/screen/playing?page=one`, laptop);
  time += 3000;
  ask('GET', `${room}?page=one`, laptop);
  time += 3000;
  ask('POST', `${room}/screen/silent?page=two`, laptop);
  expect(ask('GET', room, laptop).data).toMatchObject({ screen: 'playing', page: 'one' });
});

test('the laptop chooses the level', () => {
  const laptop = ask('POST', '/rooms?level=hard').data;
  const room = `/rooms/${laptop.code}`;
  expect(ask('GET', room, laptop).data.level).toBe('hard');
  expect(ask('POST', `${room}/level/medium`, laptop)).toEqual({ status: 200, data: {} });
  expect(ask('GET', room, laptop).data.level).toBe('medium');
  expect(ask('POST', '/rooms?level=other')).toEqual(error(404, 'not_found'));
});

test('hints', () => {
  const room = `/rooms/${ask('POST', '/rooms').data.code}`;
  const phone = ask('POST', `${room}/players`).data;
  ask('POST', `${room}/next/0`, phone);
  const { status, data } = ask('POST', `${room}/hint/1/composer`, phone);
  expect(status).toBe(200);
  expect(data.hints).toEqual([{ field: 'composer', value: 'X', right: true }]);
  expect(ask('POST', `${room}/hint/1/period`, phone)).toEqual(error(404, 'not_found'));
});

test('the laptop chooses the works of a custom game', () => {
  const laptop = ask('POST', '/rooms?level=custom&composer=Y&colour=red').data;
  const room = `/rooms/${laptop.code}`;
  const phone = ask('POST', `${room}/players`).data;
  const filter = () => ask('GET', room, phone).data.filter;
  expect(filter()).toEqual({ composer: ['Y'] });
  const oneRomantic = () => ask('GET', room, phone).data.oneRomantic;
  expect(oneRomantic()).toBe(false);
  ask('POST', `${room}/level/custom?oneRomantic=1`, laptop);
  expect(oneRomantic()).toBe(true);
  const broad = () => ask('GET', room, phone).data.broadGenres;
  expect(broad()).toBe(false);
  ask('POST', `${room}/level/custom?broadGenres=1`, laptop);
  expect([broad(), oneRomantic()]).toEqual([true, false]);
  ask('POST', `${room}/level/custom?broadRegions=1`, laptop);
  expect(ask('GET', room, phone).data).toMatchObject({ broadGenres: false, broadRegions: true });
  const several = `${room}/level/custom?genre=g&genre=h&period=p`;
  expect(ask('POST', several, laptop)).toEqual({ status: 200, data: {} });
  expect(filter()).toEqual({ genre: ['g', 'h'], period: ['p'] });
  expect(ask('POST', `${room}/level/custom?genre=h`, laptop)).toEqual(error(404, 'not_found'));
  expect(ask('POST', '/rooms?level=custom&composer=Z')).toEqual(error(404, 'not_found'));
  const pool = () => ask('GET', room, phone).data.pool;
  expect(pool()).toBe('hard');
  ask('POST', `${room}/level/custom?pool=medium`, laptop);
  expect(pool()).toBe('medium');
  const other = ask('POST', '/rooms?level=custom&oneRomantic=1').data;
  const { key } = ask('POST', `/rooms/${other.code}/players`).data;
  expect(ask('GET', `/rooms/${other.code}`, { key }).data.oneRomantic).toBe(true);
});
