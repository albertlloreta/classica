// What a device remembers when its page is reloaded. Some browsers do not allow it: the game
// then works all the same, but a reload leaves it.
function attempt(action) {
  try {
    return action();
  } catch {
    return null;
  }
}

export const load = (name) => attempt(() => JSON.parse(localStorage.getItem(name)));
export const save = (name, value) =>
  attempt(() => localStorage.setItem(name, JSON.stringify(value)));
export const forget = (name) => attempt(() => localStorage.removeItem(name));
