// The best sessions played on this phone. If the browser stores nothing, only the last one is known
import { load, save } from './store.js';

const STORED = 'joc.partides';
export const KEPT = 20;

/**
 * Adds a session, { id, points, time }, unless it is already there, as after a reload.
 * @returns the best ones, first the one with most points, and among equals the newest
 */
export function addSession(session) {
  const others = (load(STORED) ?? []).filter(({ id }) => id !== session.id);
  const known = (load(STORED) ?? []).find(({ id }) => id === session.id);
  const best = [...others, known ?? session]
    .sort((a, b) => b.points - a.points || b.time - a.time)
    .slice(0, KEPT);
  save(STORED, best);
  return best;
}
