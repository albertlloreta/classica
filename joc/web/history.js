// The best sessions played on this phone. If the browser stores nothing, only the last one is known
import { load, save } from './store.js';

const STORED = 'joc.partides';
export const KEPT = 20;

/**
 * Adds a session, { id, points, time, level }, unless it is already there, as after a reload.
 * @returns the best ones, first the one with most points, and among equals the newest
 */
export function addSession(session) {
  const stored = load(STORED) ?? [];
  const known = stored.some(({ id }) => id === session.id);
  const best = (known ? stored : [...stored, session])
    .sort((a, b) => b.points - a.points || b.time - a.time)
    .slice(0, KEPT);
  save(STORED, best);
  return best;
}
