// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { showAnswer } from '../../web/answer.js';
import { t } from '../pages.js';
import { ANSWER } from '../youtube.js';

const show = (answer, lang, section = document.createElement('section')) => {
  showAnswer(section, answer, { t, lang });
  return section;
};
const parts = (section) => [...section.children].map((e) => `${e.tagName} ${e.textContent}`);

test('has the language of the device', () => {
  const rest = (movements) => [
    'P t(Joseph Haydn) (1732–1809) · Op. 64/5',
    'P t(Àustria i Suïssa) · t(Romanticisme tardà) · t(Cambra)',
    'P t(Violí) · t(Viola)',
    `OL ${movements}`,
    'P t(Intèrprets: {0}|A Quartet, B)',
    'P Discs · 1990',
  ];
  expect(parts(show(ANSWER, 'ca'))).toEqual(['H2 Alosa', ...rest('Alegre<b>Lent</b>')]);
  const english = show(ANSWER, 'en');
  expect(parts(english)).toEqual(['H2 Lark', ...rest('FastSlowFast')]);
  expect(english.querySelectorAll('li')).toHaveLength(3);
});

test('leaves out a missing catalogue number', () => {
  expect(parts(show({ ...ANSWER, catalogue: '' }, 'ca'))[1]).toBe('P t(Joseph Haydn) (1732–1809)');
});

test('an answer without a region', () => {
  expect(parts(show({ ...ANSWER, region: [] }, 'ca'))[2]).toBe(
    'P t(Romanticisme tardà) · t(Cambra)',
  );
});

test('an answer without instruments', () => {
  const section = show({ ...ANSWER, instruments: [] }, 'ca');
  expect(section.childNodes).toHaveLength(6);
  expect(parts(section).slice(2, 4)).toEqual([
    'P t(Àustria i Suïssa) · t(Romanticisme tardà) · t(Cambra)',
    'OL Alegre<b>Lent</b>',
  ]);
});

test('living and anonymous composers', () => {
  const composer = (change) => parts(show({ ...ANSWER, catalogue: '', ...change }, 'ca'))[1];
  expect(composer({ died: '' })).toBe('P t(Joseph Haydn) (1732–)');
  expect(composer({ born: '', died: '' })).toBe('P t(Joseph Haydn)');
});

test('is hidden and empty when there is none', () => {
  const section = show(ANSWER, 'ca');
  expect(section.hidden).toBe(false);
  show(null, 'ca', section);
  expect(section.hidden).toBe(true);
  expect(parts(section)).toEqual([]);
});
