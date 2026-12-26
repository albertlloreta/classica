// Talks to the server. It never throws: the answer has either data or the code of an error.
export async function call(method, path, key) {
  try {
    const headers = key ? { Authorization: `Bearer ${key}` } : {};
    const response = await fetch(`/api/${path}`, { method, headers });
    const body = await response.json();
    return response.ok ? { data: body } : { error: body.error };
  } catch {
    return { error: 'no_connection' };
  }
}

/** Errors that mean that this device is no longer in a game */
export const ENDED = new Set(['room_not_found', 'wrong_key']);

/** Repeats a task for as long as the page is open, one second after it last finished */
export async function every(task) {
  await task();
  setTimeout(every, 1000, task);
}
