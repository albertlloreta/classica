// The laptop's dialog to choose which pieces a custom game has
import { call } from './call.js';
import { createCombobox } from './combobox.js';
import { message } from './messages.js';
import { asInGame, isInGame, NONE, valueIn, valuesIn } from './shared/custom.js';
import { CUSTOM } from './shared/levels.js';
import { PERIODS } from './shared/periods.js';
import { PIECES } from './shared/rules.js';
import { createIndex, findComposers } from './shared/titles.js';

const GROUPS = ['region', 'period', 'genre']; // those with checkboxes
// Each joins some values of a group, by its name in a game
const SWITCHES = {
  oneRomantic: { id: 'un-romanticisme', field: 'period' },
  broadGenres: { id: 'menys-generes', field: 'genre' },
};
const ALL_ON = { oneRomantic: true, broadGenres: true };

/**
 * When the dialog closes, it calls onCreate with the choice, or onCancel. A choice is a filter
 * (shared/custom.js) that also has the pool and the switches that are on, as lists like the rest.
 */
export function createCustom({ t, lang, english, onCreate, onCancel }) {
  const element = (id) => document.getElementById(id);
  const dialog = element('personalitzat');
  const status = element('personalitzat-obres');
  const switches = Object.entries(SWITCHES).map(([name, { id, field }]) => {
    return { name, field, input: element(id) };
  });
  const switched = () =>
    Object.fromEntries(switches.map(({ name, input }) => [name, input.checked]));
  const pool = () => dialog.querySelector('[name=fons]:checked').value;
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
    const game = {
      level: CUSTOM,
      pool: pool(),
      filter: filter(),
      ...switched(),
    };
    const count = works.filter((work) => isInGame(work, game)).length;
    status.textContent = t('Obres que hi poden sortir: {0}', number.format(count));
    const few = count < PIECES;
    element('personalitzat-poques').textContent = few
      ? t('Calen almenys {0} obres per poder fer una partida', PIECES)
      : '';
    element('personalitzat-crea').disabled = few;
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

  /** Shows the boxes of a group. Values that are joined or split stay checked if they were */
  function showBoxes(field) {
    const game = switched();
    const joined = (value) => valueIn(field, value, ALL_ON);
    const checked = new Set(
      boxes(field)
        .filter((box) => box.checked)
        .map(({ value }) => joined(value)),
    );
    const found = new Set(works.flatMap((work) => valuesIn(asInGame(work, game), field)));
    const last = found.delete(NONE) ? [NONE] : [];
    const byName = (a, b) => nameOf(field, a).localeCompare(nameOf(field, b), lang);
    const values =
      field === 'period'
        ? Object.keys(PERIODS).filter((period) => found.has(period))
        : [...found].sort(byName).concat(last);
    const group = element(`grup-${field}`);
    group.replaceChildren(
      group.firstElementChild, // its name
      ...values.map((value) => {
        const box = document.createElement('input');
        Object.assign(box, { type: 'checkbox', value, checked: checked.has(joined(value)) });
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
    works = [...createIndex(data, english).values()];
    composers = data.composers;
    element('personalitzat-opcions').hidden = false;
    return true;
  }

  element('grups').addEventListener('change', update);
  element('fons').addEventListener('change', update);
  for (const field of GROUPS)
    for (const button of element(`grup-${field}`).querySelectorAll('button'))
      button.addEventListener('click', () => {
        for (const box of boxes(field)) box.checked = button.value === 'tot';
        update();
      });
  for (const { field, input } of switches)
    input.addEventListener('change', () => {
      showBoxes(field);
      update();
    });
  element('personalitzat-crea').addEventListener('click', () => {
    created = true;
    dialog.close();
  });
  element('personalitzat-cancela').addEventListener('click', () => dialog.close());
  // Also with the Escape key
  dialog.addEventListener('close', () => {
    if (!created) return onCancel();
    const on = switches.filter(({ input }) => input.checked).map(({ name }) => [name, ['1']]);
    onCreate({ pool: [pool()], ...filter(), ...Object.fromEntries(on) });
  });

  return {
    /** Opens it with what was chosen the last time */
    async open(last) {
      created = false;
      dialog.showModal();
      if (!(await load())) return;
      for (const { name, input } of switches) input.checked = name in last;
      const [from] = last.pool ?? ['hard'];
      dialog.querySelector(`[name=fons][value=${from}]`).checked = true;
      for (const field of GROUPS) {
        showBoxes(field);
        for (const box of boxes(field))
          box.checked = !(field in last) || last[field].includes(box.value);
      }
      const name = last.composer?.[0];
      composer.choose(composers.includes(name) ? name : null);
    },
  };
}
