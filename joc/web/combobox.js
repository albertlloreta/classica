// A search box with results. It follows the ARIA pattern for a combobox with a list: the focus
// stays in the box, and the arrows move through the results. A click in the box, or the arrow down,
// shows what there is before anything is typed, if find() gives it.

/**
 * The page has the elements: id, id-llista and id-recompte. With id-triat and id-treu it also shows
 * the item that is chosen, and can remove it.
 * find(typed) gives { found, more }; describe(item) gives { title, details }.
 */
export function createCombobox({ t, id, find, describe, onChange }) {
  const input = document.getElementById(id);
  const [list, count, choice, remove] = ['llista', 'recompte', 'triat', 'treu'].map((part) =>
    document.getElementById(`${id}-${part}`),
  );
  let items = [];
  let active; // position in items, or -1
  let chosen;

  function activate(n) {
    active = n;
    [...list.children].forEach((option, i) => option.setAttribute('aria-selected', i === n));
    const option = list.children[n];
    if (!option) return input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-activedescendant', option.id);
    option.scrollIntoView({ block: 'nearest' });
  }

  function showChosen() {
    const { title, details } = chosen === null ? {} : describe(chosen);
    choice.textContent = chosen === null ? '' : t('Has triat: {0}', title + details);
    remove.hidden = chosen === null;
  }

  function set(item) {
    chosen = item;
    if (choice) showChosen();
    input.value = '';
    count.textContent = '';
    draw([]);
    onChange(item);
  }

  function draw(found) {
    items = found;
    list.replaceChildren(
      ...items.map((item, n) => {
        const option = document.createElement('li');
        option.id = `${id}-${n}`;
        option.role = 'option';
        const { title, details } = describe(item);
        const strong = document.createElement('strong');
        strong.textContent = title;
        option.append(strong, details);
        option.addEventListener('click', () => set(item));
        return option;
      }),
    );
    list.hidden = !items.length;
    input.setAttribute('aria-expanded', items.length > 0);
    activate(-1);
  }

  function countText({ found, more }) {
    if (more) return t("N'hi ha més. Escriu més paraules.");
    if (found.length) return t('Trobats: {0}', found.length);
    return input.value.trim() ? t('No hi ha res amb aquestes paraules.') : '';
  }

  function update() {
    const result = find(input.value);
    count.textContent = countText(result);
    draw(result.found);
  }

  const KEYS = {
    ArrowDown: () => activate((active + 1) % items.length),
    ArrowUp: () => activate(active > 0 ? active - 1 : items.length - 1),
    Enter: () => set(items[Math.max(active, 0)]),
    Escape: () => draw([]),
  };
  input.addEventListener('input', update);
  input.addEventListener('click', update);
  input.addEventListener('keydown', (event) => {
    if (!items.length && event.key === 'ArrowDown') update();
    if (!items.length || !(event.key in KEYS)) return;
    event.preventDefault();
    KEYS[event.key]();
  });
  remove?.addEventListener('click', () => {
    set(null);
    input.focus();
    update();
  });

  return { clear: () => set(null), chosen: () => chosen };
}
