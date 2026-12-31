// The form to guess on the phone. It offers only what is still possible after the wrong guesses.
import { call } from './call.js';
import { createCombobox } from './combobox.js';
import { PERIODS } from './shared/periods.js';
import {
  FACTS,
  FEW,
  GUESSES,
  HINTS,
  pointsForSpeed,
  pointsNaming,
  stillPossible,
  valuesOf,
} from './shared/rules.js';
import { createIndex, findComposers, findWorks, MOST } from './shared/titles.js';

const PERIOD_ORDER = Object.keys(PERIODS);

/** onSend gets the part of the address that sends the guess */
export function createGuess({ t, lang, english, onSend }) {
  const element = (id) => document.getElementById(id);
  const number = new Intl.NumberFormat(lang);
  let works = null; // all of them, by id
  let loading = false;
  let possible; // the works, and among them the composers, that fit the guesses so far
  let composers;
  let turn; // the round and the number of the guess that the form is for
  let shown; // the same, and the number of hints

  function nameOf({ field, value }) {
    if (value === null) return t('Sense territori');
    if (field === FEW) return t('queden {0} obres', value.length);
    return t(field === 'period' ? PERIODS[value] : value);
  }
  function describeWork({ title, composer, catalogue }) {
    const details = [t(composer), catalogue].filter(Boolean).join(' · ');
    return { title: title[lang], details: ` (${details})` };
  }
  function textOf(clue) {
    if (clue.field !== 'work') return nameOf(clue);
    const { title, details } = describeWork(works.get(clue.value));
    return title + details;
  }

  /** What the player has filled in, as clues (web/shared/rules.js) */
  function clues() {
    return [
      { field: 'work', value: work.chosen()?.id },
      { field: 'composer', value: composer.chosen() },
      { field: 'region', value: element('regio').value },
      { field: 'period', value: element('epoca').value },
      { field: 'genre', value: element('genere').value },
    ].filter(({ value }) => value);
  }
  const refresh = () => {
    element('endevina').disabled = !clues().length;
  };
  /** Someone who has just chosen is likely to send it. It also puts the phone's keyboard away */
  const onChange = (item) => {
    refresh();
    if (item) element('endevina').focus({ preventScroll: true });
  };
  const work = createCombobox({
    t,
    id: 'obra',
    find: (typed) => findWorks(possible, typed, lang),
    describe: describeWork,
    onChange,
  });
  const composer = createCombobox({
    t,
    id: 'compositor',
    find: (typed) => findComposers(composers, typed, english),
    describe: (name) => ({ title: t(name), details: '' }),
    onChange,
  });
  element('pistes').addEventListener('change', refresh);
  element('endevina').addEventListener('click', () => {
    const query = new URLSearchParams(clues().map(({ field, value }) => [field, value]));
    onSend(`/guess/${turn}?${query}`);
  });

  const hintTexts = {
    region: t("Pista: d'on era el compositor (−{0} punts)", HINTS.region),
    genre: t('Pista: el gènere (−{0} punts)', HINTS.genre),
    composer: t('Pista: el compositor (−{0} punts)', HINTS.composer),
    [FEW]: t('Pista: deixa només {1} obres (−{0} punts)', HINTS[FEW], MOST),
  };
  for (const field in HINTS) {
    const button = element(`pista-${field}`);
    button.textContent = hintTexts[field];
    button.addEventListener('click', () => onSend(`/hint/${turn.split('/')[0]}/${field}`));
  }

  const items = (texts) =>
    texts.map((text) => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    });

  /** What naming the work is worth. It changes with time, even if nothing else does */
  function showWorth({ guesses, hints, seconds }) {
    element('valor').textContent = t(
      'Punts per aquesta obra si la dius ara: {0} ({1} per rapidesa)',
      pointsNaming({ guesses: [...guesses, []], hints, seconds }),
      pointsForSpeed(seconds),
    );
  }

  function showGuesses(guesses, hints) {
    element('intent').textContent = t('Intent {0} de {1}', guesses.length + 1, GUESSES);
    const listed = (guess, right) =>
      guess
        .filter((clue) => clue.right === right)
        .map(textOf)
        .join(', ');
    element('anteriors').replaceChildren(
      ...items(
        guesses.map((guess) => {
          const right = listed(guess, true);
          const wrong = listed(guess, false);
          return [right && t('Encertat: {0}', right), wrong && t('Equivocat: {0}', wrong)]
            .filter(Boolean)
            .join('. ');
        }),
      ),
      ...items(hints.map((hint) => t('Pista: {0} (−{1} punts)', nameOf(hint), HINTS[hint.field]))),
    );
  }

  const byName = (a, b) => t(a).localeCompare(t(b), lang);

  function fillSelect(id, values, text) {
    element(`${id}-camp`).hidden = !values.length;
    element(id).replaceChildren(
      new Option(t('No ho sé'), ''),
      ...values.map((value) => new Option(text(value), value)),
    );
  }

  function showChoices() {
    const [composerValues, region, period, genre] = FACTS.map((field) => valuesOf(possible, field));
    element('possibles').textContent = t('Obres possibles: {0}', number.format(possible.length));
    element('compositors-possibles').textContent = t(
      'Compositors possibles: {0}',
      number.format(composerValues.known.length + composerValues.open.length),
    );
    const known = [composerValues, region, period, genre].flatMap((values, i) =>
      values.known.map((value) => nameOf({ field: FACTS[i], value })),
    );
    element('sabut').textContent = known.length ? t('Ja saps: {0}', known.join(', ')) : '';

    composers = composerValues.open;
    element('pista-composer').hidden = !composers.length;
    element('pista-region').hidden = !region.open.length;
    // Only when there are too many to show without typing
    element('pista-few').hidden = findWorks(possible, '', lang).found.length > 0;
    element('pista-genre').hidden = !genre.open.length;
    element('compositor-camp').hidden = !composers.length;
    fillSelect('regio', region.open.sort(byName), t);
    fillSelect(
      'epoca',
      PERIOD_ORDER.filter((value) => period.open.includes(value)),
      (value) => t(PERIODS[value]),
    );
    fillSelect('genere', genre.open.sort(byName), t);
  }

  /** Gets the list of works. If that fails, the next call tries again */
  async function load() {
    if (loading) return;
    loading = true;
    const { data } = await call('GET', 'titles');
    loading = false;
    if (data) works = createIndex(data, english);
  }

  return {
    /**
     * Shows the form for a round, given the player's state: the guesses and hints so far, and
     * which works the game has. It keeps what is filled in until one of them changes.
     */
    show({ round, guesses, hints, level, filter, oneRomantic, broadGenres, pool, seconds }) {
      showWorth({ guesses, hints, seconds });
      element('carregant').hidden = works !== null;
      element('formulari').hidden = works === null;
      if (!works) return load();
      const now = `${round}/${guesses.length}`;
      if (shown === `${now}/${hints.length}`) return;
      turn = now;
      shown = `${now}/${hints.length}`;
      possible = stillPossible(works, [...guesses.flat(), ...hints], {
        level,
        filter,
        oneRomantic,
        broadGenres,
        pool,
      });
      showGuesses(guesses, hints);
      showChoices();
      work.clear();
      composer.clear();
    },
    /** Another game can have the same round number */
    forget() {
      shown = undefined;
    },
  };
}
