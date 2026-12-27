// The search box of the phone. It follows the ARIA pattern for a combobox with a list: the focus
// stays in the box, and the arrows move through the results.
import { call } from './call.js';
import { createIndex, search } from './shared/titles.js';

/** onChoose gets the work that the player has chosen, or null when there is none */
export function createSearch({ t, lang, english, onChoose }) {
  const input = document.getElementById('obra');
  const list = document.getElementById('resultats');
  const count = document.getElementById('recompte');
  const choice = document.getElementById('triada');
  let index = null;
  let loading = false;
  let works = [];
  let active; // position in works, or -1

  const details = ({ composer, catalogue }) => [t(composer), catalogue].filter(Boolean).join(' · ');

  function activate(n) {
    active = n;
    [...list.children].forEach((option, i) => option.setAttribute('aria-selected', i === n));
    const option = list.children[n];
    if (!option) return input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-activedescendant', option.id);
    option.scrollIntoView({ block: 'nearest' });
  }

  const describe = (work) => `${work.title[lang]} (${details(work)})`;

  function choose(work) {
    choice.textContent = t('Has triat: {0}', describe(work));
    onChoose(work);
    input.value = '';
    update();
  }

  function draw(found) {
    works = found;
    list.replaceChildren(
      ...works.map((work, n) => {
        const option = document.createElement('li');
        option.id = `resultat-${n}`;
        option.role = 'option';
        const title = document.createElement('strong');
        title.textContent = work.title[lang];
        const rest = document.createElement('span');
        rest.textContent = details(work);
        option.append(title, ' ', rest);
        option.addEventListener('click', () => choose(work));
        return option;
      }),
    );
    list.hidden = !works.length;
    input.setAttribute('aria-expanded', works.length > 0);
    activate(-1);
  }

  function countText({ works, more }) {
    if (more) return t('Hi ha més obres. Escriu més paraules per trobar la teva.');
    if (works.length) return t('Obres trobades: {0}', works.length);
    return t('Cap obra amb aquestes paraules.');
  }

  function update() {
    const typed = input.value.trim();
    if (typed && !index) {
      count.textContent = t("S'està carregant la llista d'obres…");
      return;
    }
    const found = typed ? search(index, typed, lang) : { works: [] };
    count.textContent = typed ? countText(found) : '';
    draw(found.works);
  }

  const KEYS = {
    ArrowDown: () => activate((active + 1) % works.length),
    ArrowUp: () => activate(active > 0 ? active - 1 : works.length - 1),
    Enter: () => choose(works[Math.max(active, 0)]),
    Escape: () => draw([]),
  };
  input.addEventListener('input', update);
  input.addEventListener('keydown', (event) => {
    if (!works.length || !(event.key in KEYS)) return;
    event.preventDefault();
    KEYS[event.key]();
  });

  return {
    /** Gets the list of works, unless it already has it. If that fails, it can be called again */
    async prepare() {
      if (index || loading) return;
      loading = true;
      const { data } = await call('GET', 'titles');
      loading = false;
      if (!data) return;
      index = createIndex(data, english);
      update();
    },
    /** The name of a work, if the list has arrived */
    name(id) {
      const work = index?.find((other) => other.id === id);
      return work ? describe(work) : '';
    },
    clear() {
      choice.textContent = '';
      onChoose(null);
      input.value = '';
      update();
    },
  };
}
