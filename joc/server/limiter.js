// Counts what each visitor does in the current minute
const MINUTE = 60_000;

export function createLimiter({ now, perMinute }) {
  const counts = new Map();
  let minute;

  function count(visitor) {
    const current = Math.floor(now() / MINUTE);
    if (current !== minute) {
      minute = current;
      counts.clear();
    }
    return counts.get(visitor) ?? 0;
  }

  return {
    spent: (visitor) => count(visitor) >= perMinute,
    spend: (visitor) => counts.set(visitor, count(visitor) + 1),
  };
}
