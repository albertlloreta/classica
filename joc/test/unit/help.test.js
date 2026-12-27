// @vitest-environment jsdom
import { beforeAll, expect, test } from 'vitest';
import { showHelp } from '../../web/help.js';
import { openPage } from '../pages.js';

let english;
beforeAll(async () => {
  globalThis.EN = {};
  await import('../../web/en-joc.js');
  english = globalThis.EN;
});

test.each(['index.html', 'jugar/index.html'])('%s explains how to play', (page) => {
  openPage(page);
  const help = document.getElementById('ajuda');
  expect(help.open).toBe(false);
  expect(help.textContent.trim()).toBe("Com s'hi juga");
  const t = (text, ...values) => english[text].replace(/\{(\d)\}/g, (_, i) => values[i]);
  showHelp({ t });

  const [summary, ...parts] = [...help.children];
  expect(summary.tagName).toBe('SUMMARY');
  expect(parts.map((part) => part.tagName)).toEqual(Array(4).fill(['H2', 'UL']).flat());
  const titles = [...help.querySelectorAll('h2')].map((title) => title.textContent);
  expect(titles).toEqual(['How it works', 'Scoring', 'Hints', 'Tips']);
  for (const list of help.querySelectorAll('ul')) expect(list.firstChild.tagName).toBe('LI');

  const points = [...help.querySelectorAll('li')].map((point) => point.textContent);
  expect(points).toHaveLength(25);
  expect(points.filter((point) => /\d/.test(point))).toEqual([
    'A piece plays on the computer, and you have 10 guesses to name it on your phone.',
    'A game has 10 pieces. The difficulty is chosen on the computer before it starts.',
    'When 12 or fewer are left, tap the search box to see them all.',
    'Naming the piece: 10 points on the first guess, and one fewer on each guess after that.',
    'The composer, where they were from, the period and the genre: 1 point each, once certain.',
    'If you name the piece, you get all 4 of these too.',
    'The most you can score is 14 points for a piece and 140 for a game.',
    'Where the composer was from: −2 points',
    'The genre: −3 points',
    'The composer: −4 points',
    'Leave only 12 pieces, with the right one among them: −7 points',
    'What it reveals earns no points until you name the piece. Your score can go below 0.',
    'The composer usually gives you where they were from and the period too: up to 3 points at once.',
    'A wrong guess costs only 1 point, so a hint is worth it if it saves you more guesses than the points it costs.',
    "Leaving only 12 pieces works well if you'd recognize the piece in a list.",
  ]);
});
