// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { startLaptop } from '../../web/laptop.js';
import { ANSWER, fakeYouTube } from '../youtube.js';
import { ENGLISH, LIST, MORE } from '../list.js';
import { fakeDialog, fakeServer, openPage, t, text, visible } from '../pages.js';

const ROOM = { code: 'CDFG', key: 'k1' };
const state = (more) => ({
  players: [],
  round: 0,
  play: 0,
  videos: [],
  screen: 'silent',
  answer: null,
  piece: 0,
  level: 'easy',
  page: 'p1',
  ...more,
});
const player = (number, contact) => ({ number, name: '', total: 0, over: false, contact });
let answers, requests, reload;

beforeEach(() => {
  vi.useFakeTimers();
  reload = vi.fn();
  localStorage.clear();
  openPage('index.html');
  answers = {
    'GET network': { address: null },
    'POST rooms?level=easy': ROOM,
    'GET rooms/CDFG?page=p1': state(),
  };
  requests = fakeServer(answers);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const start = async () => {
  startLaptop({ t, lang: 'en', english: ENGLISH, page: 'p1', reload });
  await vi.advanceTimersByTimeAsync(0);
};
const nextTurn = () => vi.advanceTimersByTimeAsync(1000);

test('creates a game and shows how to join it', async () => {
  expect(visible('partida')).toBe(false);
  await start();
  expect(visible('partida')).toBe(true);
  expect(text('codi')).toBe('CDFG');
  expect(text('adreca')).toBe('http://localhost:3000/jugar/#CDFG');
  // Without a size of its own, so that the page decides it
  expect(document.querySelectorAll('#qr svg:not([width])')).toHaveLength(1);
  expect(text('problema')).toBe('');
  expect(JSON.parse(localStorage.getItem('joc.ordinador'))).toEqual(ROOM);
  expect(requests).toEqual([
    ['GET network', undefined],
    ['POST rooms?level=easy', undefined],
    ['GET rooms/CDFG?page=p1', 'k1'],
  ]);
});

test('the address is one that a phone can reach, and the QR code has the same one', async () => {
  await start();
  const local = document.querySelector('#qr path').getAttribute('d');
  document.body.innerHTML = '';
  openPage('index.html');
  answers['GET network'] = { address: '192.168.1.20' };
  await start();
  expect(text('adreca')).toBe('http://192.168.1.20:3000/jugar/#CDFG');
  expect(document.querySelector('#qr path').getAttribute('d')).not.toBe(local);
});

test('works without knowing the address in the local network', async () => {
  answers['GET network'] = 'not_found';
  await start();
  expect(text('adreca')).toBe('http://localhost:3000/jugar/#CDFG');
});

test('returns to the same game after a reload', async () => {
  localStorage.setItem('joc.ordinador', JSON.stringify({ code: 'WXYT', key: 'k9' }));
  answers['GET rooms/WXYT?page=p1'] = state({ players: [] });
  await start();
  expect(text('codi')).toBe('WXYT');
  expect(requests.map(([request]) => request)).not.toContain('POST rooms?level=easy');
});

test('shows how many phones there are, and which have lost contact', async () => {
  await start();
  expect(text('mobils')).toBe('t(Mòbils connectats: {0}|0)');
  expect(text('perduts')).toBe('');
  expect(visible('classificacio')).toBe(false);
  answers['GET rooms/CDFG?page=p1'] = state({ players: [1, 2, 3].map((n) => player(n, n === 2)) });
  await nextTurn();
  expect(text('mobils')).toBe('t(Mòbils connectats: {0}|1)');
  expect(text('perduts')).toBe(
    "t(S'ha perdut el contacte amb aquests mòbils: {0}|t(Mòbil {0}|1), t(Mòbil {0}|3))",
  );
  expect(visible('classificacio')).toBe(true);
  expect(document.querySelectorAll('#classificacio li')).toHaveLength(3);
});

test('draws the QR code only once for each game', async () => {
  await start();
  const drawn = document.querySelector('#qr svg');
  await nextTurn();
  expect(document.querySelector('#qr svg')).toBe(drawn);
});

test('says when there is no connection, and goes on when it is back', async () => {
  await start();
  answers['GET rooms/CDFG?page=p1'] = 'no_connection';
  await nextTurn();
  expect(text('problema')).toBe("t(No s'ha pogut connectar amb el servidor.)");
  expect(text('codi')).toBe('CDFG');
  answers['GET rooms/CDFG?page=p1'] = state({ players: [player(1, true)] });
  await nextTurn();
  expect(text('problema')).toBe('');
  expect(text('mobils')).toBe('t(Mòbils connectats: {0}|1)');
});

test('says why it cannot create a game, and tries again', async () => {
  answers['POST rooms?level=easy'] = 'too_many_rooms';
  await start();
  expect(text('problema')).toMatch(/massa partides/);
  expect(visible('partida')).toBe(false);
  expect(requests).toHaveLength(2);
  answers['POST rooms?level=easy'] = ROOM;
  await nextTurn();
  expect(text('problema')).toBe('');
  expect(text('codi')).toBe('CDFG');
});

test('creates another game when the server no longer has it', async () => {
  await start();
  answers['GET rooms/CDFG?page=p1'] = 'room_not_found';
  answers['POST rooms?level=easy'] = { code: 'WXYT', key: 'k2' };
  answers['GET rooms/WXYT?page=p1'] = state({ players: [] });
  await nextTurn();
  expect(text('problema')).toBe('');
  await nextTurn();
  expect(text('codi')).toBe('WXYT');
  expect(text('adreca')).toMatch(/#WXYT$/);
});

describe('the music', () => {
  let youtube;
  const reports = () =>
    requests
      .map(([request]) => request.replace('?page=p1', ''))
      .filter((request) => request.includes('/screen/'));
  // Like the server, which remembers the last report
  const says = (more) => {
    answers['GET rooms/CDFG?page=p1'] = () =>
      state({ screen: reports().at(-1)?.split('/').at(-1) ?? 'silent', ...more });
  };
  const click = async () => {
    document.getElementById('activa').click();
    await vi.advanceTimersByTimeAsync(0);
  };
  beforeEach(async () => {
    youtube = fakeYouTube();
    for (const screen of ['silent', 'ready', 'playing', 'failed'])
      answers[`POST rooms/CDFG/screen/${screen}?page=p1`] = {};
    says();
    expect(visible('so')).toBe(false);
    await start();
  });

  test('loads YouTube only when the sound is turned on, and then says that it is ready', async () => {
    says({ round: 1, play: 1, videos: ['a'] });
    await nextTurn();
    expect(visible('so')).toBe(true);
    expect(visible('activa')).toBe(true);
    expect(youtube.scripts()).toHaveLength(0);
    expect(reports()).toEqual([]);
    await click();
    expect(youtube.scripts()).toHaveLength(1);
    expect(visible('activa')).toBe(false);
    youtube.load();
    expect(youtube.element).toBe('reproductor');
    says();
    await nextTurn();
    expect(reports()).toEqual(['POST rooms/CDFG/screen/ready']);
    expect(requests.at(-1)[1]).toBe('k1');
    await nextTurn();
    expect(reports()).toHaveLength(1);
  });

  test('plays each piece once, and again when a phone asks for it', async () => {
    await click();
    youtube.load();
    says({ round: 1, play: 1, videos: ['a', 'b'] });
    await nextTurn();
    await nextTurn();
    expect(youtube.played).toEqual(['a']);
    youtube.state(1);
    await nextTurn();
    expect(reports().at(-1)).toMatch(/playing$/);
    says({ round: 1, play: 2, videos: ['a', 'b'] });
    await nextTurn();
    expect(youtube.played).toEqual(['a', 'a']);
    youtube.fail();
    youtube.fail(); // both parts
    await nextTurn();
    expect(reports().at(-1)).toMatch(/failed$/);
  });

  test('a reload says that the sound is off again', async () => {
    answers['GET rooms/CDFG?page=p1'] = state({ screen: 'playing' });
    await nextTurn();
    expect(reports()).toEqual(['POST rooms/CDFG/screen/silent']);
  });

  test('another game starts from its own first piece', async () => {
    await click();
    youtube.load();
    says({ round: 1, play: 1, videos: ['a'] });
    await nextTurn();
    answers['GET rooms/CDFG?page=p1'] = 'room_not_found';
    answers['POST rooms?level=easy'] = { code: 'WXYT', key: 'k2' };
    answers['GET rooms/WXYT?page=p1'] = state({
      round: 1,
      play: 1,
      videos: ['c'],
      screen: 'ready',
      page: '',
    });
    answers['POST rooms/WXYT/screen/ready?page=p1'] = {};
    await nextTurn();
    await nextTurn();
    expect(youtube.played).toEqual(['a', 'c']);
    expect(reload).not.toHaveBeenCalled();
  });

  test('takes charge from another tab, even if it was doing the same', async () => {
    await click();
    youtube.load();
    answers['GET rooms/CDFG?page=p1'] = state({ screen: 'ready', page: 'p2' });
    await nextTurn();
    expect(reports()).toEqual(['POST rooms/CDFG/screen/ready']);
    expect(reload).not.toHaveBeenCalled();
  });

  test('a tab without sound has nothing to add to another one without it', async () => {
    answers['GET rooms/CDFG?page=p1'] = state({ screen: 'silent', page: 'p2' });
    await nextTurn();
    expect(reports()).toEqual([]);
  });

  test('stops when another tab takes charge', async () => {
    await click();
    youtube.load();
    says();
    await nextTurn();
    const before = reports().length;
    answers['GET rooms/CDFG?page=p1'] = state({ page: 'p2', play: 1, videos: ['a'] });
    await nextTurn();
    expect(reload).toHaveBeenCalledOnce();
    expect(youtube.played).toEqual([]);
    expect(reports()).toHaveLength(before);
  });

  test('keeps the screen on', async () => {
    const request = vi.fn(async () => {});
    navigator.wakeLock = { request };
    await click();
    expect(request).not.toHaveBeenCalled();
    youtube.load();
    await vi.advanceTimersByTimeAsync(0);
    expect(request).toHaveBeenCalledWith('screen');
    delete navigator.wakeLock;
  });

  test('says when YouTube cannot be loaded, and lets it be tried again', async () => {
    await click();
    youtube.scripts()[0].onerror();
    await nextTurn();
    expect(text('problema')).toMatch(/^t\(No s'ha pogut carregar YouTube/);
    expect(visible('activa')).toBe(true);
    expect(reports()).toEqual([]);
    await click();
    expect(text('problema')).toBe('');
    youtube.load();
    await nextTurn();
    expect(reports()).toEqual(['POST rooms/CDFG/screen/ready']);
  });

  test('shows the answer when the round is over, and hides it in the next one', async () => {
    expect(visible('resposta')).toBe(false);
    says({ round: 1, answer: ANSWER });
    await nextTurn();
    expect(visible('resposta')).toBe(true);
    expect(text('resposta')).toMatch(/^Lark/);
    says({ round: 2 });
    await nextTurn();
    expect(visible('resposta')).toBe(false);
  });
});

describe('the level', () => {
  const chosen = () => document.querySelector('[name=nivell]:checked').value;
  const choose = async (level) => {
    document.querySelector(`[name=nivell][value=${level}]`).click();
    await vi.advanceTimersByTimeAsync(0);
  };
  const levelIs = (level, piece = 0) => {
    answers['GET rooms/CDFG?page=p1'] = state({ level, piece });
  };

  test('is chosen before the first piece, and later for the next game', async () => {
    await start();
    expect(chosen()).toBe('easy');
    expect(visible('nivell-avis')).toBe(false);
    levelIs('easy', 1);
    await nextTurn();
    expect(visible('nivell-avis')).toBe(true);
  });

  test('is sent, and older news do not undo it', async () => {
    await start();
    answers['POST rooms/CDFG/level/hard'] = {};
    await choose('hard');
    expect(requests.at(-1)).toEqual(['POST rooms/CDFG/level/hard', 'k1']);
    await nextTurn(); // still says easy
    expect(chosen()).toBe('hard');
    levelIs('hard');
    await nextTurn();
    expect(chosen()).toBe('hard');
    expect(text('problema')).toBe('');
    levelIs('medium'); // from another tab
    await nextTurn();
    expect(chosen()).toBe('medium');
  });

  test('is remembered for the next time', async () => {
    await start();
    answers['POST rooms/CDFG/level/medium'] = {};
    await choose('medium');
    expect(localStorage.getItem('joc.nivell')).toBe('"medium"');
    localStorage.removeItem('joc.ordinador');
    openPage('index.html');
    answers['POST rooms?level=medium'] = ROOM;
    levelIs('medium');
    await start();
    expect(chosen()).toBe('medium');
  });

  test('goes back if it does not reach the server', async () => {
    await start();
    answers['POST rooms/CDFG/level/hard'] = 'no_connection';
    await choose('hard');
    expect(text('problema')).toMatch(/pogut connectar/);
    await nextTurn();
    expect(chosen()).toBe('easy');
    expect(text('problema')).toBe('');
  });

  describe('of a custom game', () => {
    const CUSTOM = 'level=custom&pool=hard&region=Alemanya';
    const press = async (id) => {
      document.getElementById(id).click();
      await vi.advanceTimersByTimeAsync(0);
    };
    const box = () => document.querySelector('#grup-region input');
    beforeEach(async () => {
      fakeDialog();
      answers['GET titles'] = { ...LIST, works: [...LIST.works, ...MORE] };
      answers['POST rooms/CDFG/level/custom?pool=hard&region=Alemanya'] = {};
      answers['POST rooms/CDFG/level/easy'] = {};
      await start();
      await choose('custom');
      for (const other of document.querySelectorAll('#grup-region input'))
        if (other !== box()) other.click();
    });

    test('is sent once it has been created', async () => {
      expect(document.getElementById('personalitzat').open).toBe(true);
      expect(requests.at(-1)).toEqual(['GET titles', undefined]);
      await press('personalitzat-crea');
      expect(requests.at(-1)).toEqual([
        'POST rooms/CDFG/level/custom?pool=hard&region=Alemanya',
        'k1',
      ]);
      const stored = JSON.parse(localStorage.getItem('joc.personalitzat'));
      expect(stored).toEqual({ pool: ['hard'], region: ['Alemanya'] });
      expect(chosen()).toBe('custom');
    });

    test('goes back to easy if it is cancelled', async () => {
      await press('personalitzat-cancela');
      expect(requests.at(-1)).toEqual(['POST rooms/CDFG/level/easy', 'k1']);
      expect(chosen()).toBe('easy');
      expect(localStorage.getItem('joc.personalitzat')).toBeNull();
    });

    test('can be changed, starting from the last one', async () => {
      await press('personalitzat-crea');
      await choose('custom');
      expect(document.getElementById('personalitzat').open).toBe(true);
      const checked = document.querySelectorAll('#grup-region input:checked');
      expect([...checked]).toEqual([box()]);
    });

    test('is remembered for the next time', async () => {
      await press('personalitzat-crea');
      localStorage.removeItem('joc.ordinador');
      openPage('index.html');
      answers[`POST rooms?${CUSTOM}`] = ROOM;
      levelIs('custom');
      await start();
      expect(chosen()).toBe('custom');
      expect(requests.map(([request]) => request)).toContain(`POST rooms?${CUSTOM}`);
    });

    test('becomes easy if the archive no longer has those works', async () => {
      await press('personalitzat-crea');
      localStorage.removeItem('joc.ordinador');
      openPage('index.html');
      answers[`POST rooms?${CUSTOM}`] = 'too_many_rooms';
      await start();
      expect(localStorage.getItem('joc.nivell')).toBe('"custom"');
      answers[`POST rooms?${CUSTOM}`] = 'not_found';
      await nextTurn();
      expect(localStorage.getItem('joc.nivell')).toBe('"easy"');
      await nextTurn();
      expect(text('codi')).toBe('CDFG');
      expect(chosen()).toBe('easy');
    });
  });
});
