// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { startPhone } from '../../web/phone.js';
import { ENGLISH, LIST } from '../list.js';
import { ANSWER } from '../youtube.js';
import { fakeServer, openPage, t, text, visible } from '../pages.js';

const CONNECTED = "t(L'ordinador està a punt.)";
const player = (number, more) => ({
  number,
  name: '',
  total: 0,
  over: false,
  contact: true,
  ...more,
});
const state = (more) => ({
  number: 1,
  players: [player(more?.number ?? 1)],
  laptop: true,
  round: 0,
  screen: 'ready',
  answer: null,
  guesses: [],
  hints: [],
  points: 0,
  named: false,
  failures: 0,
  piece: 0,
  level: 'easy',
  filter: {},
  seconds: 0,
  total: 0,
  ...more,
});
const ENDED = /^t\(La partida s'ha acabat/;
const NOT_FOUND = 't(No hi ha cap partida amb aquest codi.)';
let answers, requests, listeners;

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  history.replaceState(null, '', '/');
  openPage('jugar/index.html');
  answers = {
    'POST rooms/CDFG/players': { code: 'CDFG', key: 'k1' },
    'GET rooms/CDFG': state({ number: 1, laptop: true }),
    'DELETE rooms/CDFG/players': {},
    'GET titles': LIST,
  };
  requests = fakeServer(answers);
  // Pages of earlier tests stay open in the same window: only the newest may listen
  listeners = [];
  const add = window.addEventListener.bind(window);
  vi.stubGlobal('addEventListener', (type, listener) => {
    listeners.push([type, listener]);
    add(type, listener);
  });
});
afterEach(() => {
  for (const [type, listener] of listeners) window.removeEventListener(type, listener);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const settle = (ms = 1000) => vi.advanceTimersByTimeAsync(ms);
const start = async (hash = '') => {
  history.replaceState(null, '', `/${hash}`);
  startPhone({ t, lang: 'ca', english: ENGLISH });
  await settle();
};
const input = () => document.getElementById('codi');
const submit = (code) => {
  input().value = code;
  document.querySelector('#entrada button').click();
};
const sent = () => requests.map(([request]) => request);
const joins = () => sent().filter((request) => request.startsWith('POST'));

describe('without a code', () => {
  test('asks for it', async () => {
    await start();
    expect(visible('entrada')).toBe(true);
    expect(visible('partida')).toBe(false);
    expect(text('problema')).toBe('');
    expect(requests).toEqual([]);
  });

  test('joins with a typed code, only once, and the address has it', async () => {
    await start();
    submit(' cdfg');
    await settle();
    expect(joins()).toEqual(['POST rooms/CDFG/players']);
    expect(location.hash).toBe('#CDFG');
    expect(visible('entrada')).toBe(false);
    expect(visible('partida')).toBe(true);
  });

  test('sending the form does not reload the page', async () => {
    await start();
    const event = new Event('submit', { cancelable: true });
    document.getElementById('entrada').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('with the code of the QR', () => {
  test('joins by itself and says who and where it is', async () => {
    await start('#CDFG');
    expect(text('qui')).toBe('t(Partida {0} · {1}|CDFG|t(Mòbil {0}|1))');
    expect(text('ordinador')).toBe(CONNECTED);
    expect(text('problema')).toBe('');
    expect(JSON.parse(localStorage.getItem('joc.mobil'))).toEqual({ code: 'CDFG', key: 'k1' });
    expect(requests[0]).toEqual(['POST rooms/CDFG/players', undefined]);
    expect(requests[1]).toEqual(['GET rooms/CDFG', 'k1']);
  });

  test('says when the code is wrong, and lets it be corrected or tried again', async () => {
    answers['POST rooms/XXXX/players'] = 'room_not_found';
    await start('#XXXX');
    expect(text('problema')).toBe(NOT_FOUND);
    expect(visible('entrada')).toBe(true);
    expect(input().value).toBe('XXXX');
    submit('XXXX');
    await settle();
    expect(joins()).toHaveLength(2);
    submit('CDFG');
    expect(text('problema')).toBe('');
    await settle();
    expect(visible('partida')).toBe(true);
  });

  test('changes to another game when the address changes', async () => {
    await start('#CDFG');
    answers['POST rooms/WXYT/players'] = { code: 'WXYT', key: 'k2' };
    answers['GET rooms/WXYT'] = state({ number: 4, laptop: true });
    location.hash = '#WXYT';
    await settle();
    await settle();
    expect(text('qui')).toBe('t(Partida {0} · {1}|WXYT|t(Mòbil {0}|4))');
  });

  test('asks for a code again when the address loses it', async () => {
    await start('#CDFG');
    location.hash = '';
    await settle();
    const before = requests.length;
    await settle(3000);
    expect(visible('entrada')).toBe(true);
    expect(visible('partida')).toBe(false);
    expect(text('problema')).toBe('');
    expect(requests).toHaveLength(before);
  });

  test('a late answer about another code is ignored', async () => {
    answers['POST rooms/XXXX/players'] = () =>
      new Promise((done) => setTimeout(done, 3500, 'room_not_found'));
    await start('#XXXX');
    submit('CDFG');
    await settle(2600); // just after the late answer, before the next turn
    expect(visible('partida')).toBe(true);
    expect(text('problema')).toBe('');
    expect(text('qui')).toMatch(/CDFG/);
  });
});

describe('after a reload', () => {
  beforeEach(() => localStorage.setItem('joc.mobil', '{"code":"CDFG","key":"k7"}'));

  test.each(['#CDFG', ''])('returns to the same game (%j)', async (hash) => {
    await start(hash);
    expect(location.hash).toBe('#CDFG');
    expect(visible('partida')).toBe(true);
    expect(joins()).toEqual([]);
    expect(requests[0]).toEqual(['GET rooms/CDFG', 'k7']);
  });

  test('a code in the address is preferred to the remembered game', async () => {
    answers['POST rooms/WXYT/players'] = { code: 'WXYT', key: 'k2' };
    answers['GET rooms/WXYT'] = state({ number: 1, laptop: true });
    await start('#WXYT');
    expect(joins()).toEqual(['POST rooms/WXYT/players']);
  });

  test('says so if the game no longer exists, and forgets it', async () => {
    answers['GET rooms/CDFG'] = 'room_not_found';
    await start();
    expect(text('problema')).toMatch(ENDED);
    expect(visible('entrada')).toBe(true);
    expect(visible('partida')).toBe(false);
    expect(localStorage.getItem('joc.mobil')).toBeNull();
    expect(location.href).toMatch(/\/#$/); // without the #, the page would reload
    const before = requests.length;
    await settle(3000);
    expect(requests).toHaveLength(before);
    expect(text('problema')).toMatch(ENDED);
  });
});

describe('during the game', () => {
  test('says when the laptop has lost contact, and when it is back', async () => {
    await start('#CDFG');
    answers['GET rooms/CDFG'] = state({ number: 1, laptop: false });
    await settle();
    expect(text('ordinador')).toMatch(/perdut el contacte amb l'ordinador/);
    answers['GET rooms/CDFG'] = state({ number: 1, laptop: true });
    await settle();
    expect(text('ordinador')).toBe(CONNECTED);
  });

  test('says when there is no connection, and stays in the game', async () => {
    await start('#CDFG');
    answers['GET rooms/CDFG'] = 'no_connection';
    await settle();
    expect(text('problema')).toBe("t(No s'ha pogut connectar amb el servidor.)");
    expect(visible('partida')).toBe(true);
    answers['GET rooms/CDFG'] = state({ number: 1, laptop: true });
    await settle();
    expect(text('problema')).toBe('');
  });

  test('says so if another device has its place', async () => {
    await start('#CDFG');
    answers['GET rooms/CDFG'] = 'wrong_key';
    await settle();
    expect(text('problema')).toBe('t(Ja no ets en aquesta partida.)');
  });

  test('leaves, and can join again as a new player', async () => {
    await start('#CDFG');
    document.getElementById('surt').click();
    await settle(3000);
    expect(requests.at(-1)).toEqual(['DELETE rooms/CDFG/players', 'k1']);
    expect(visible('entrada')).toBe(true);
    expect(text('problema')).toBe('');
    expect(text('qui')).toBe('');
    expect(text('ordinador')).toBe('');
    expect(input().value).toBe('CDFG');
    expect(localStorage.getItem('joc.mobil')).toBeNull();
    submit('CDFG');
    await settle();
    expect(joins()).toHaveLength(2);
    expect(visible('partida')).toBe(true);
  });

  test('an answer that arrives after leaving is ignored', async () => {
    await start('#CDFG');
    answers['GET rooms/CDFG'] = () =>
      new Promise((done) => setTimeout(done, 500, state({ number: 1, laptop: true })));
    await settle();
    document.getElementById('surt').click();
    await settle(3000);
    expect(text('qui')).toBe('');
  });
});

describe('the orders', () => {
  const BUTTONS = ['comenca', 'rendicio', 'torna', 'seguent'];
  const buttons = () => (visible('ordres') ? BUTTONS.filter(visible) : []);
  const shows = async (more) => {
    answers['GET rooms/CDFG'] = state(more);
    await settle();
  };
  const press = async (button) => {
    document.getElementById(button).click();
    await settle(0);
  };
  beforeEach(() => start('#CDFG'));

  test.each([
    [{ screen: 'silent' }, /Activa el so/, []],
    [{ screen: 'silent', round: 1 }, /Activa el so/, []],
    [{ laptop: false, round: 1 }, /perdut el contacte/, []],
    [{}, /està a punt/, ['comenca']],
    [{ screen: 'hidden' }, /no es veu a l'ordinador/, ['comenca']],
    [{ screen: 'muted', round: 1 }, /no té el so activat/, ['rendicio', 'torna', 'seguent']],
    [{ failures: 1, round: 2 }, /una altra en camí/, ['rendicio', 'torna', 'seguent']],
    [
      { failures: 1, round: 2, screen: 'playing' },
      /Sona una obra/,
      ['rendicio', 'torna', 'seguent'],
    ],
    [{ screen: 'failed' }, /està a punt/, ['comenca']],
    [{ round: 1 }, /encara no sona/, ['rendicio', 'torna', 'seguent']],
    [{ round: 1, screen: 'playing' }, /Sona una obra/, ['rendicio', 'torna', 'seguent']],
    [{ round: 1, screen: 'failed' }, /no ha pogut reproduir/, ['rendicio', 'torna', 'seguent']],
    [{ round: 1, screen: 'playing', answer: ANSWER }, /Aquesta vegada no/, ['torna', 'seguent']],
    [
      { round: 1, answer: ANSWER, points: 9, named: true },
      /encertada! Punts: \{0\}\|9/,
      ['torna', 'seguent'],
    ],
    [{ round: 1, answer: ANSWER, points: 2 }, /vegada no. Punts.*\|2\)/, ['torna', 'seguent']],
    [{ round: 1, screen: 'playing', points: 2 }, /Sona una obra/, ['rendicio', 'torna', 'seguent']],
    [{ round: 1, screen: 'failed', answer: ANSWER }, /Aquesta vegada no/, ['torna', 'seguent']],
  ])('with %j', async (more, says, expected) => {
    await shows(more);
    expect(text('ordinador')).toMatch(says);
    expect(buttons()).toEqual(expected);
  });

  test.each([
    ['comenca', 0, 'next'],
    ['seguent', 3, 'next'],
    ['torna', 3, 'replay'],
    ['rendicio', 3, 'give_up'],
  ])('%s in round %d sends %s, and the result is seen at once', async (button, round, order) => {
    await shows({ round });
    answers[`POST rooms/CDFG/${order}/${round}`] = state({ round: 8, screen: 'playing' });
    await press(button);
    expect(requests).toContainEqual([`POST rooms/CDFG/${order}/${round}`, 'k1']);
    expect(text('ordinador')).toMatch(/Sona una obra/);
  });

  test('the answer is in the language of the phone, and goes away in the next round', async () => {
    await shows({ round: 1 });
    expect(visible('resposta')).toBe(false);
    await shows({ round: 1, answer: ANSWER });
    expect(visible('resposta')).toBe(true);
    expect(text('resposta')).toMatch(/^Alosa/);
    await shows({ round: 2 });
    expect(visible('resposta')).toBe(false);
  });

  test('leaving hides the orders and the answer', async () => {
    await shows({ round: 1, answer: ANSWER });
    document.getElementById('surt').click();
    expect(visible('ordres')).toBe(false);
    expect(visible('resposta')).toBe(false);
  });
});

describe('guessing', () => {
  const shows = async (more) => {
    answers['GET rooms/CDFG'] = state(more);
    await settle();
    await settle();
  };
  const choose = (typed) => {
    const box = document.getElementById('obra');
    box.value = typed;
    box.dispatchEvent(new Event('input'));
    document.querySelector('#obra-llista li').click();
  };
  beforeEach(() => start('#CDFG'));

  test('is possible while a piece is to be guessed', async () => {
    expect(visible('intents')).toBe(false);
    expect(sent()).not.toContain('GET titles');
    await shows({ round: 1, screen: 'playing' });
    expect(visible('intents')).toBe(true);
    await shows({ round: 1, screen: 'silent' });
    expect(visible('intents')).toBe(false);
    await shows({ round: 1, laptop: false });
    expect(visible('intents')).toBe(false);
    await shows({ round: 1 });
    expect(visible('intents')).toBe(true);
    await shows({ round: 1, answer: ANSWER });
    expect(visible('intents')).toBe(false);
    expect(sent().filter((request) => request === 'GET titles')).toHaveLength(1);
  });

  test('sends the guess, and shows the result at once', async () => {
    await shows({ round: 1 });
    choose('missa');
    const wrong = { field: 'work', value: 'missa', right: false };
    answers['POST rooms/CDFG/guess/1/0?work=missa'] = state({ round: 1, guesses: [[wrong]] });
    document.getElementById('endevina').click();
    await settle(0);
    expect(requests).toContainEqual(['POST rooms/CDFG/guess/1/0?work=missa', 'k1']);
    expect(text('intent')).toBe('t(Intent {0} de {1}|2|10)');
    expect(text('anteriors')).toBe('t(Equivocat: {0}|Missa (t(Bach) · BWV 232))');
  });

  test('asks for a hint, and shows it at once', async () => {
    await shows({ round: 1 });
    const region = { field: 'region', value: 'Alemanya', right: true };
    answers['POST rooms/CDFG/hint/1/region'] = state({ round: 1, hints: [region] });
    document.getElementById('pista-region').click();
    await settle(0);
    expect(text('anteriors')).toMatch(/Alemanya/);
  });

  test('a guess that does not arrive can be sent again', async () => {
    await shows({ round: 1 });
    choose('missa');
    answers['POST rooms/CDFG/guess/1/0?work=missa'] = 'no_connection';
    document.getElementById('endevina').click();
    await settle(0);
    expect(text('problema')).toMatch(/pogut connectar/);
    expect(document.getElementById('endevina').disabled).toBe(false);
  });

  test('older news do not replace fresher ones', async () => {
    answers['GET rooms/CDFG'] = () =>
      new Promise((done) => setTimeout(done, 500, state({ round: 1 })));
    await settle(1700);
    answers['GET rooms/CDFG'] = () =>
      new Promise((done) => setTimeout(done, 500, state({ round: 1, number: 5 })));
    await settle(1000); // a request is on its way
    answers['POST rooms/CDFG/next/1'] = state({ round: 2, number: 7 });
    document.getElementById('seguent').click();
    await settle(0);
    expect(text('qui')).toMatch(/\|7\)/);
    await settle(500);
    expect(text('qui')).toMatch(/\|7\)/);
  });

  test('another game does not have the choice of the last one', async () => {
    await shows({ round: 1 });
    choose('missa');
    document.getElementById('surt').click();
    expect(visible('intents')).toBe(false);
    submit('CDFG');
    await settle();
    expect(visible('intents')).toBe(true);
    expect(text('obra-triat')).toBe('');
  });
});

describe('the session', () => {
  const shows = async (more) => {
    answers['GET rooms/CDFG'] = state(more);
    await settle();
  };
  const best = () => [...document.querySelectorAll('#millors li')];
  beforeEach(() => {
    vi.setSystemTime(new Date(2026, 11, 26, 12));
    return start('#CDFG');
  });

  test('says the level', async () => {
    expect(text('nivell')).toBe('t(Dificultat: {0}|t(Fàcil))');
    await shows({ level: 'hard' });
    expect(text('nivell')).toBe('t(Dificultat: {0}|t(Difícil))');
  });

  test('has a running score', async () => {
    expect(text('marcador')).toBe('');
    await shows({ round: 4, piece: 3, total: 17 });
    expect(text('marcador')).toBe('t(Obra {0} de {1} · Punts: {2}|3|10|17)');
    expect(text('seguent')).toBe('t(Següent)');
    await shows({ round: 4, piece: 3, total: 17, answer: ANSWER });
    expect(visible('final')).toBe(false);
  });

  test('ends after the last piece, with the best ones on this phone', async () => {
    localStorage.setItem(
      'joc.partides',
      JSON.stringify([
        { id: 'a', points: 90, time: Date.UTC(2026, 0, 2, 12) },
        { id: 'b', points: 5, time: Date.UTC(2026, 0, 3, 12), level: 'medium' },
      ]),
    );
    await shows({ round: 12, piece: 10, total: 40 });
    expect(visible('final')).toBe(false);
    await shows({ round: 12, piece: 10, total: 48, answer: ANSWER });
    await settle();
    expect(visible('final')).toBe(true);
    expect(text('total')).toBe('t(Partida acabada. Punts: {0} de {1}|48|300)');
    expect(text('seguent')).toBe('t(Una altra partida)');
    expect(best().map((li) => li.textContent)).toEqual([
      't(Punts: {0}|90) · t(Difícil) · 2 de gen. 2026',
      't(Punts: {0}|48) · t(Fàcil) · 26 de des. 2026',
      't(Punts: {0}|5) · t(Mitjà) · 3 de gen. 2026',
    ]);
    expect(best().map((li) => li.getAttribute('aria-current'))).toEqual([null, 'true', null]);
    await shows({ round: 13, piece: 1 });
    expect(visible('final')).toBe(false);
    expect(text('seguent')).toBe('t(Següent)');
  });

  test('two sessions of the same game are different ones', async () => {
    await shows({ round: 10, piece: 10, total: 7, answer: ANSWER });
    await shows({ round: 20, piece: 10, total: 7, answer: ANSWER });
    expect(best()).toHaveLength(2);
  });
});

describe('several players', () => {
  const shows = async (more) => {
    answers['GET rooms/CDFG'] = state(more);
    await settle();
  };
  const saveName = async (name) => {
    document.getElementById('nom').value = name;
    const submitted = new Event('submit', { cancelable: true });
    document.getElementById('nom-entrada').dispatchEvent(submitted);
    expect(submitted.defaultPrevented).toBe(true); // or the page would reload
    await settle(0);
  };

  test('a name is sent, seen at once, and remembered for the next game', async () => {
    await start('#CDFG');
    expect(document.getElementById('nom').value).toBe('');
    answers['POST rooms/CDFG/name?name=Anna%20%26%20Pau'] = state({
      number: 2,
      players: [player(1, { name: 'Mar' }), player(2, { name: 'Anna & Pau' })],
    });
    await saveName('Anna & Pau');
    expect(text('qui')).toBe('t(Partida {0} · {1}|CDFG|Anna & Pau)');
    expect(localStorage.getItem('joc.nom')).toBe('"Anna & Pau"');

    document.getElementById('surt').click();
    openPage('jugar/index.html');
    answers['POST rooms/WXYT/players?name=Anna%20%26%20Pau'] = { code: 'WXYT', key: 'k2' };
    answers['GET rooms/WXYT'] = state();
    await start('#WXYT');
    expect(document.getElementById('nom').value).toBe('Anna & Pau');
    expect(joins()).toContain('POST rooms/WXYT/players?name=Anna%20%26%20Pau');
  });

  test.each([
    ['before the first piece', { round: 0, players: [player(1, { name: 'Anna' })] }, true],
    ['alone', { round: 1 }, false],
    ['with others, without a name', { round: 1, players: [player(1), player(2)] }, true],
    [
      'with others, with a name',
      { round: 1, players: [player(1, { name: 'Anna' }), player(2)] },
      false,
    ],
  ])('the name can be chosen %s: %#', async (_, more, expected) => {
    await start('#CDFG');
    await shows(more);
    expect(visible('nom-entrada')).toBe(expected);
  });

  test('the scores are seen when the round is over for this phone', async () => {
    await start('#CDFG');
    const players = [player(1, { over: true }), player(2, { total: 9 })];
    await shows({ round: 1, piece: 1, players });
    expect(visible('classificacio')).toBe(false);
    await shows({ round: 1, piece: 1, players, answer: ANSWER });
    expect(visible('classificacio')).toBe(true);
    const items = [...document.querySelectorAll('#classificacio li')];
    expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([null, 'true']);
    await shows({ round: 1, piece: 1, answer: ANSWER });
    expect(visible('classificacio')).toBe(false);
  });

  test.each([
    ['still playing', {}, 1, 't(Següent, sense esperar els altres)'],
    ['still playing the last piece', {}, 10, 't(Següent, sense esperar els altres)'],
    ['over', { over: true }, 1, 't(Següent)'],
    ['over in the last piece', { over: true }, 10, 't(Una altra partida)'],
    ['out of contact', { contact: false }, 1, 't(Següent)'],
  ])('the button to go on, with the other player %s', async (_, other, piece, expected) => {
    await start('#CDFG');
    await shows({ round: 1, piece, players: [player(1), player(2, other)], answer: ANSWER });
    expect(text('seguent')).toBe(expected);
  });
});
