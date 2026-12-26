// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startLaptop } from '../../web/laptop.js';
import { fakeServer, openPage, t, text, visible } from '../pages.js';

const ROOM = { code: 'CDFG', key: 'k1' };
const player = (number, contact) => ({ number, contact });
let answers, requests;

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  openPage('index.html');
  answers = {
    'GET network': { address: null },
    'POST rooms': ROOM,
    'GET rooms/CDFG': { players: [] },
  };
  requests = fakeServer(answers);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const start = async () => {
  startLaptop({ t });
  await vi.advanceTimersByTimeAsync(0);
};
const nextTurn = () => vi.advanceTimersByTimeAsync(1000);

test('creates a game and shows how to join it', async () => {
  expect(visible('partida')).toBe(false);
  await start();
  expect(visible('partida')).toBe(true);
  expect(text('codi')).toBe('CDFG');
  expect(text('adreca')).toBe('http://localhost:3000/jugar/#CDFG');
  // Without a size of its own, so that the page decides it
  expect(document.querySelectorAll('#qr svg:not([width])')).toHaveLength(1);
  expect(text('problema')).toBe('');
  expect(JSON.parse(localStorage.getItem('joc.ordinador'))).toEqual(ROOM);
  expect(requests).toEqual([
    ['GET network', undefined],
    ['POST rooms', undefined],
    ['GET rooms/CDFG', 'k1'],
  ]);
});

test('the address is one that a phone can reach, and the QR code has the same one', async () => {
  await start();
  const local = document.querySelector('#qr path').getAttribute('d');
  document.body.innerHTML = '';
  openPage('index.html');
  answers['GET network'] = { address: '192.168.1.20' };
  await start();
  expect(text('adreca')).toBe('http://192.168.1.20:3000/jugar/#CDFG');
  expect(document.querySelector('#qr path').getAttribute('d')).not.toBe(local);
});

test('works without knowing the address in the local network', async () => {
  answers['GET network'] = 'not_found';
  await start();
  expect(text('adreca')).toBe('http://localhost:3000/jugar/#CDFG');
});

test('returns to the same game after a reload', async () => {
  localStorage.setItem('joc.ordinador', JSON.stringify({ code: 'WXYT', key: 'k9' }));
  answers['GET rooms/WXYT'] = { players: [] };
  await start();
  expect(text('codi')).toBe('WXYT');
  expect(requests.map(([request]) => request)).not.toContain('POST rooms');
});

test('shows how many phones there are, and which have lost contact', async () => {
  await start();
  expect(text('mobils')).toBe('t(Mòbils connectats: {0}|0)');
  expect(text('perduts')).toBe('');
  answers['GET rooms/CDFG'] = { players: [1, 2, 3].map((n) => player(n, n === 2)) };
  await nextTurn();
  expect(text('mobils')).toBe('t(Mòbils connectats: {0}|1)');
  expect(text('perduts')).toBe("t(S'ha perdut el contacte amb aquests mòbils: {0}|1, 3)");
});

test('draws the QR code only once for each game', async () => {
  await start();
  const drawn = document.querySelector('#qr svg');
  await nextTurn();
  expect(document.querySelector('#qr svg')).toBe(drawn);
});

test('says when there is no connection, and goes on when it is back', async () => {
  await start();
  answers['GET rooms/CDFG'] = 'no_connection';
  await nextTurn();
  expect(text('problema')).toBe("t(No s'ha pogut connectar amb el servidor.)");
  expect(text('codi')).toBe('CDFG');
  answers['GET rooms/CDFG'] = { players: [player(1, true)] };
  await nextTurn();
  expect(text('problema')).toBe('');
  expect(text('mobils')).toBe('t(Mòbils connectats: {0}|1)');
});

test('says why it cannot create a game, and tries again', async () => {
  answers['POST rooms'] = 'too_many_rooms';
  await start();
  expect(text('problema')).toMatch(/massa partides/);
  expect(visible('partida')).toBe(false);
  expect(requests).toHaveLength(2);
  answers['POST rooms'] = ROOM;
  await nextTurn();
  expect(text('problema')).toBe('');
  expect(text('codi')).toBe('CDFG');
});

test('creates another game when the server no longer has it', async () => {
  await start();
  answers['GET rooms/CDFG'] = 'room_not_found';
  answers['POST rooms'] = { code: 'WXYT', key: 'k2' };
  answers['GET rooms/WXYT'] = { players: [] };
  await nextTurn();
  expect(text('problema')).toBe('');
  await nextTurn();
  expect(text('codi')).toBe('WXYT');
  expect(text('adreca')).toMatch(/#WXYT$/);
});
