// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createPlayer } from '../../web/player.js';
import { fakeYouTube } from '../youtube.js';

let youtube, blocked, player;
beforeEach(async () => {
  youtube = fakeYouTube();
  blocked = new Set();
  const promise = createPlayer('here', blocked);
  expect(youtube.scripts().map((s) => s.src)).toEqual(['https://www.youtube.com/iframe_api']);
  youtube.load();
  player = await promise;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("follows YouTube's rules: 200×200 or more, and it says which site it is in", () => {
  const { width, height, host, playerVars } = youtube.options;
  expect(youtube.element).toBe('here');
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(200);
  expect(host).toBe('https://www.youtube-nocookie.com');
  expect(playerVars).toEqual({ playsinline: 1, rel: 0, origin: location.origin });
});

test('plays all the parts in order, and starts again', () => {
  player.play(['a', 'b']);
  expect(youtube.played).toEqual(['a']);
  youtube.state(0);
  youtube.state(0);
  expect(youtube.played).toEqual(['a', 'b', 'a']);
  youtube.state(0);
  player.play(['c']);
  youtube.state(0);
  expect(youtube.played).toEqual(['a', 'b', 'a', 'b', 'c', 'c']);
  expect(youtube.stopped).toBe(0);
});

test('stops when there is nothing to play', () => {
  player.play([]);
  expect(youtube.played).toEqual([]);
  expect(youtube.stopped).toBe(1);
  expect(player.status()).toBe('ready');
});

test('says how it is going', () => {
  expect(player.status()).toBe('ready');
  player.play(['a']);
  youtube.state(3); // loading
  expect(player.status()).toBe('ready');
  youtube.state(1);
  expect(player.status()).toBe('playing');
  expect(youtube.played).toEqual(['a']);
  player.play(['b']);
  expect(player.status()).toBe('ready');
});

test('says what needs attention', () => {
  youtube.muted = true;
  expect(player.status()).toBe('ready');
  player.play(['a']);
  youtube.state(1);
  expect(player.status()).toBe('muted');
  youtube.muted = false;
  expect(player.status()).toBe('playing');
  youtube.volume = 0;
  expect(player.status()).toBe('muted');
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  expect(player.status()).toBe('hidden');
});

test('leaves out a part that fails, and goes on with the others', () => {
  player.play(['a', 'b', 'c']);
  youtube.state(0);
  youtube.fail();
  expect(youtube.played).toEqual(['a', 'b', 'c']);
  youtube.fail();
  expect(youtube.played).toEqual(['a', 'b', 'c', 'a']);
  youtube.state(0);
  expect(youtube.played).toEqual(['a', 'b', 'c', 'a', 'a']);
  expect(player.status()).toBe('ready');
  youtube.fail();
  expect(player.status()).toBe('failed');
  expect(youtube.played).toHaveLength(5);
});

test.each([
  [100, true],
  [101, true],
  [150, true],
  [5, false],
])('error %d is remembered: %j', (error, remembered) => {
  player.play(['a', 'b']);
  youtube.fail(error);
  expect([...blocked]).toEqual(remembered ? ['a'] : []);
});

test('does not try again the parts that are known to fail', () => {
  blocked.add('a').add('c');
  player.play(['a', 'b', 'c']);
  youtube.state(0);
  expect(youtube.played).toEqual(['b', 'b']);
  player.play(['a']);
  expect(player.status()).toBe('failed');
  expect(youtube.played).toEqual(['b', 'b']);
  expect(youtube.stopped).toBe(1);
});

test('there is no player if YouTube cannot be loaded', async () => {
  const promise = createPlayer('here', blocked);
  youtube.scripts().at(-1).onerror();
  expect(await promise).toBeNull();
});
