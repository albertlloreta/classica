// The laptop's dialog to choose which pieces a custom game has
import { call } from './call.js';
import { createCombobox } from './combobox.js';
import { message } from './messages.js';
import { isInGame, NONE, valuesIn } from './shared/custom.js';
import { CUSTOM } from './shared/levels.js';
import { PERIODS } from './shared/periods.js';
import { PIECES } from './shared/rules.js';
import { createIndex, findComposers } from './shared/titles.js';

const GROUPS = ['region', 'period', 'genre']; // those with checkboxes

/** When the dialog closes, it calls onCreate with the filter (shared/custom.js), or onCancel */
export function createCustom({ t, lang, english, onCreate, onCancel }) {
  const element = (id) => document.getElementById(id);
  const dialog = element('personalitzat');
  const status = element('personalitzat-obres');
  const number = new Intl.NumberFormat(lang);
  const boxes = (field) => [...element(`grup-${field}`).querySelectorAll('input')];
  let works = null;
  let composers;
  let created; // whether the dialog closes to create the game

  function filter() {
    const name = composer.chosen();
    if (name) return { composer: [name] };
    const chosen = GROUPS.map((field) => [field, boxes(field).filter(({ checked }) => checked)]);
    return Object.fromEntries(
      chosen
        .filter(([field, checked]) => checked.length < boxes(field).length)
        .map(([field, checked]) => [field, checked.map(({ value }) => value)]),
    );
  }

  function update() {
    const game = { level: CUSTOM, filter: filter() };
    const count = works.filter((work) => isInGame(work, game)).length;
    status.textContent = t('Obres que hi poden sortir: {0}', number.format(count));
    element('personalitzat-poques').hidden = count === 0 || count >= PIECES;
    element('personalitzat-crea').disabled = count === 0;
    element('grups').disabled = Boolean(composer.chosen()); // all of the composer's works
  }

  const composer = createCombobox({
    t,
    id: 'compositor',
    find: (typed) => findComposers(composers, typed, english),
    describe: (name) => ({ title: t(name), details: '' }),
    onChange: update,
  });

  function nameOf(field, value) {
    if (value === NONE) return t('Sense territori');
    return t(field === 'period' ? PERIODS[value] : value);
  }

  function addBoxes(field) {
    const found = new Set(works.flatMap((work) => valuesIn(work, field)));
    const byName = (a, b) =>
      (a === NONE) - (b === NONE) || nameOf(field, a).localeCompare(nameOf(field, b), lang);
    const values =
      field === 'period'
        ? Object.keys(PERIODS).filter((period) => found.has(period))
        : [...found].sort(byName);
    element(`grup-${field}`).append(
      ...values.map((value) => {
        const box = Object.assign(document.createElement('input'), { type: 'checkbox', value });
        const label = document.createElement('label');
        label.append(box, ` ${nameOf(field, value)}`);
        return label;
      }),
    );
  }

  /** Whether there is a list of works. If it can't be loaded, it says why */
  async function load() {
    if (works) return true;
    status.textContent = t("S'està carregant la llista d'obres…");
    const { data, error } = await call('GET', 'titles');
    if (error) {
      status.textContent = message(t, error);
      return false;
    }
    if (works) return true; // the dialog was closed and opened again meanwhile
    works = [...createIndex(data, english).values()];
    composers = data.composers;
    GROUPS.forEach(addBoxes);
    element('personalitzat-opcions').hidden = false;
    return true;
  }

  element('grups').addEventListener('change', update);
  element('personalitzat-crea').addEventListener('click', () => {
    created = true;
    dialog.close();
  });
  element('personalitzat-cancela').addEventListener('click', () => dialog.close());
  // Also with the Escape key
  dialog.addEventListener('close', () => (created ? onCreate(filter()) : onCancel()));

  return {
    /** Opens it with what was chosen the last time */
    async open(last) {
      created = false;
      dialog.showModal();
      if (!(await load())) return;
      for (const field of GROUPS)
        for (const box of boxes(field))
          box.checked = !(field in last) || last[field].includes(box.value);
      const [name] = last.composer ?? [];
      composer.choose(composers.includes(name) ? name : null);
    },
  };
}
