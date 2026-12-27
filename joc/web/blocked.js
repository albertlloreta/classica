// The videos that this computer can't play, because they are gone or not allowed in its country.
// It remembers them for a while, so as not to try them again.
import { load, save } from './store.js';

const STORED = 'joc.bloquejats';
export const REMEMBERED = 30 * 24 * 60 * 60 * 1000;

export function createBlocked(now = Date.now) {
  const recent = Object.entries(load(STORED) ?? {}).filter(([, time]) => now() - time < REMEMBERED);
  const times = new Map(recent);
  return {
    has: (video) => times.has(video),
    add(video) {
      times.set(video, now());
      save(STORED, Object.fromEntries(times));
    },
  };
}
