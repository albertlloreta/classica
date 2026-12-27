import { afterEach, describe, expect, test, vi } from 'vitest';
import { call, ENDED, every } from '../../web/call.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const answer = (status, body) => {
  const fetch = vi.fn(async () => new Response(body, { status }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

describe('call', () => {
  test('sends the private key, if there is one', async () => {
    const fetch = answer(200, '{"a":1}');
    expect(await call('GET', 'rooms/CDFG', 'k')).toEqual({ data: { a: 1 } });
    expect(fetch).toHaveBeenLastCalledWith('/api/rooms/CDFG', {
      method: 'GET',
      headers: { Authorization: 'Bearer k' },
    });
    await call('POST', 'rooms');
    expect(fetch).toHaveBeenLastCalledWith('/api/rooms', { method: 'POST', headers: {} });
  });

  test('gives the code of an error', async () => {
    answer(404, '{"error":"room_not_found"}');
    expect(await call('GET', 'x')).toEqual({ error: 'room_not_found' });
  });

  test('has no connection when there is no answer, or it is not from the game', async () => {
    answer(502, '<html>');
    expect(await call('GET', 'x')).toEqual({ error: 'no_connection' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError()));
    expect(await call('GET', 'x')).toEqual({ error: 'no_connection' });
  });
});

test('errors that end the game for this device', () => {
  expect([...ENDED]).toEqual(['room_not_found', 'wrong_key']);
});

test('every waits a second after each turn has finished', async () => {
  vi.useFakeTimers();
  const task = vi.fn(() => new Promise((done) => setTimeout(done, 500)));
  every(task);
  expect(task).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1499);
  expect(task).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(task).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1500);
  expect(task).toHaveBeenCalledTimes(3);
});
