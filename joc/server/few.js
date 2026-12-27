// The hint that leaves only a few works
import { looksSame } from '../web/shared/rules.js';
import { MOST } from '../web/shared/titles.js';

/**
 * The ids of the answer and of others chosen at random among the possible works: as many as the
 * phone can show at once, and no two that look the same. They are in the order of the possible
 * works, which says nothing about the answer.
 */
export function pickFew(possible, answer, random) {
  const left = [...possible];
  const picked = [answer];
  while (picked.length < MOST && left.length) {
    const [work] = left.splice(random(left.length), 1);
    if (!picked.some((other) => looksSame(other, work))) picked.push(work);
  }
  const ids = new Set(picked.map(({ id }) => id));
  return possible.map(({ id }) => id).filter((id) => ids.has(id));
}
