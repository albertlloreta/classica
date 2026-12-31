// The laptop's dialog to choose which pieces a custom game has
import { call } from './call.js';
import { createCombobox } from './combobox.js';
import { message } from './messages.js';
import {
  asInGame,
  isInGame,
  NONE,
  SWITCHES,
  switchesFrom,
  valueIn,
  valuesIn,
} from './shared/custom.js';
import { CUSTOM } from './shared/levels.js';
import { PERIODS } from './shared/periods.js';
import { PIECES } from './shared/rules.js';
import { createIndex, findComposers } from './shared/titles.js';

const GROUPS = ['region', 'period', 'genre']; // those with checkboxes
const ALL_ON = switchesFrom(() => true);

/**
 * When the dialog closes, it calls onCreate with the choice, or onCancel. A choice is a filter
 * (shared/custom.js) that also has the pool and the switches that are on, as lists like the rest.
 */
export function createCustom({ t, lang, english, onCreate, onCancel }) {
  const element = (id) => document.getElementById(id);
  const dialog = element('personalitzat');
  const status = element('personalitzat-obres');
  const switches = Object.entries(SWITCHES).map(([name, { field }]) => {
    return { name, field, input: element(name) };
  });
  const switched = () =>
    Object.fromEntries(switches.map(({ name, input }) => [name, input.checked]));
  const pool = () => dialog.querySelector('[name=fons]:checked').value;
  const number = new Intl.NumberFormat(lang);
  const boxes = (field) => [...element(`grup-${field}`).querySelectorAll('input')];
  let works = null;
  let composers;
  let chosen; // the composers
  let created; // whether the dialog closes to create the game

  function filter() {
    // The composers already say the region and the period
    const groups = chosen.length ? ['genre'] : GROUPS;
    const lists = groups
      .map((field) => [field, boxes(field).filter(({ checked }) => checked)])
      .filter(([field, checked]) => checked.length < boxes(field).length)
      .map(([field, checked]) => [field, checked.map(({ value }) => value)]);
    return { ...(chosen.length && { composer: chosen }), ...Object.fromEntries(lists) };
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
    element('grups').disabled = chosen.length > 0;
  }

  /** Changes the chosen composers. Each has a badge, with a button to remove it */
  function choose(names) {
    chosen = names;
    element('compositors-triats').replaceChildren(
      ...names.map((name) => {
        const badge = document.createElement('li');
        const remove = document.createElement('button');
        Object.assign(remove, { type: 'button', textContent: '×' });
        remove.setAttribute('aria-label', t('Treu {0}', t(name)));
        remove.addEventListener('click', () => {
          choose(chosen.filter((other) => other !== name));
          element('compositor').focus();
        });
        badge.append(t(name), remove);
        return badge;
      }),
    );
    update();
  }

  createCombobox({
    t,
    id: 'compositor',
    find: (typed) =>
      findComposers(
        composers.filter((name) => !chosen.includes(name)),
        typed,
        english,
      ),
    describe: (name) => ({ title: t(name), details: '' }),
    onChange: (name) => choose([...chosen, name]),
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

  element('fons').addEventListener('change', update);
  for (const field of GROUPS) {
    element(`grup-${field}`).addEventListener('change', update);
    for (const button of element(`grup-${field}`).querySelectorAll('button'))
      button.addEventListener('click', () => {
        for (const box of boxes(field)) box.checked = button.value === 'tot';
        update();
      });
  }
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
      choose(composers.filter((name) => last.composer?.includes(name)));
    },
  };
}
