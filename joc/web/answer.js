// The answer, in the language of each device
import { PERIODS } from './shared/periods.js';

/** Shows it in a section, or hides the section if there is none yet */
export function showAnswer(section, answer, { t, lang } = {}) {
  section.hidden = !answer;
  if (!answer) {
    section.replaceChildren();
    return;
  }
  const add = (tag, text) => {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  };
  const line = (...texts) => add('p', texts.filter(Boolean).join(' · '));

  const years = answer.born && ` (${answer.born}–${answer.died})`; // not for anonymous works

  const instruments = answer.instruments.map((name) => t(name)); // some works have none listed

  const movements = document.createElement('ol');
  movements.append(...answer.movements[lang].map((name) => add('li', name)));

  section.replaceChildren(
    add('h2', answer.title[lang]),
    line(`${t(answer.composer)}${years}`, answer.catalogue),
    line(...answer.region.map((name) => t(name)), t(PERIODS[answer.period]), t(answer.genre)),
    ...(instruments.length ? [line(...instruments)] : []),
    movements,
    line(t('Intèrprets: {0}', answer.performers.join(', '))),
    line(answer.label, answer.year),
  );
}
