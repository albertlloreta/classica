// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createPlayer } from '../../web/player.js';
import { fakeYouTube } from '../youtube.js';

let youtube, statuses, player;
beforeEach(async () => {
  youtube = fakeYouTube();
  statuses = [];
  const promise = createPlayer('here', (status) => statuses.push(status));
  expect(youtube.scripts().map((s) => s.src)).toEqual(['https://www.youtube.com/iframe_api']);
  youtube.load();
  player = await promise;
});
afterEach(() => vi.unstubAllGlobals());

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
});

test('says how it is going', () => {
  expect(statuses).toEqual([]);
  player.play(['a']);
  expect(statuses).toEqual(['ready']);
  youtube.state(3); // loading
  expect(statuses).toEqual(['ready']);
  youtube.state(1);
  expect(statuses).toEqual(['ready', 'playing']);
  expect(youtube.played).toEqual(['a']);
  youtube.fail();
  expect(statuses).toEqual(['ready', 'playing', 'failed']);
});

test('there is no player if YouTube cannot be loaded', async () => {
  const promise = createPlayer('here', () => {});
  youtube.scripts().at(-1).onerror();
  expect(await promise).toBeNull();
});
