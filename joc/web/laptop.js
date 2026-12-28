// The laptop's page: creates a game, shows how to join it and who has, and plays the music
import { showAnswer } from './answer.js';
import { keepAwake } from './awake.js';
import { createBlocked } from './blocked.js';
import { call, ENDED, every } from './call.js';
import { message } from './messages.js';
import { createCustom } from './custom.js';
import { createPlayer } from './player.js';
import { nameOf, showRanking } from './ranking.js';
import { toQuery } from './shared/custom.js';
import { CUSTOM } from './shared/levels.js';
import { SILENT } from './shared/screens.js';
import { load, save } from './store.js';
import qrcode from './vendor/qrcode.js';

const STORED = 'joc.ordinador';
const LEVEL = 'joc.nivell';
const FILTER = 'joc.personalitzat';

function drawQr(address) {
  const qr = qrcode(0, 'M'); // 0: as small as the address allows
  qr.addData(address);
  qr.make();
  return qr.createSvgTag({ scalable: true });
}

/** page tells apart the tabs that have the same game open. Only the last one with sound plays */
export async function startLaptop({ t, lang, english, page, reload }) {
  const element = (id) => document.getElementById(id);
  let room = load(STORED);
  let shown;
  let player = null;
  let inCharge; // whether this is the tab that plays, and the server knows it
  let played; // what the player was last told to play

  // Browsers allow sound only after a click
  element('activa').addEventListener('click', async () => {
    element('activa').hidden = true;
    element('problema').textContent = '';
    player = await createPlayer('reproductor', createBlocked());
    if (player) return keepAwake();
    element('activa').hidden = false;
    element('problema').textContent = t(
      "No s'ha pogut carregar YouTube. Comprova la connexió i torna-ho a provar.",
    );
  });

  const network = await call('GET', 'network');

  function showRoom() {
    if (shown === room.code) return;
    shown = room.code;
    const phonePage = new URL(`jugar/#${room.code}`, location.href);
    if (network.data?.address) phonePage.hostname = network.data.address;
    element('codi').textContent = room.code;
    element('adreca').textContent = phonePage.href;
    element('qr').innerHTML = drawQr(phonePage.href);
    element('partida').hidden = false;
    element('so').hidden = false;
  }

  function showPlayers(data) {
    const { players } = data;
    const lost = players.filter((player) => !player.contact).map((player) => nameOf(t, player));
    element('mobils').textContent = t('Mòbils connectats: {0}', players.length - lost.length);
    element('perduts').textContent = lost.length
      ? t("S'ha perdut el contacte amb aquests mòbils: {0}", lost.join(', '))
      : '';
    showRanking(element('classificacio'), data, { t });
  }

  function follow({ play, videos }) {
    const wanted = `${room.code} ${play}`;
    if (!player || played === wanted) return;
    played = wanted;
    player.play(videos);
  }

  let failing; // whether the last request failed
  let level; // the last one that the server has said

  function showLevel(data) {
    element('nivell-avis').hidden = data.piece === 0;
    if (data.level === level) return; // it may be older than what has just been chosen here
    level = data.level;
    radio(level).checked = true;
  }
  const radio = (value) => document.querySelector(`[name='nivell'][value='${value}']`);

  /** filter is only for custom games (custom.js has what is in it) */
  async function choose(chosen, filter = {}) {
    save(LEVEL, chosen);
    const path = [`rooms/${room.code}/level/${chosen}`, toQuery(filter)].filter(Boolean).join('?');
    const { error } = await call('POST', path, room.key);
    if (!error) return;
    element('problema').textContent = message(t, error);
    failing = true;
    level = undefined; // the next turn shows again the one that the server has
  }
  const custom = createCustom({
    t,
    lang,
    english,
    onCreate(filter) {
      save(FILTER, filter);
      return choose(CUSTOM, filter);
    },
    onCancel() {
      radio('easy').checked = true;
      return choose('easy');
    },
  });
  element('nivells').addEventListener('change', ({ target }) => {
    if (target.value !== CUSTOM) choose(target.value);
  });
  // A click, because it can also be to change the custom game that is already chosen
  radio(CUSTOM).addEventListener('click', () => custom.open(load(FILTER) ?? {}));

  every(async () => {
    if (!room) {
      const last = load(LEVEL) ?? 'easy';
      const filter = last === CUSTOM ? load(FILTER) : {};
      const created = await call('POST', `rooms?${toQuery({ level: [last], ...filter })}`);
      if (created.error) {
        // The archive may no longer have those works
        if (created.error === 'not_found') save(LEVEL, 'easy');
        element('problema').textContent = message(t, created.error);
        failing = true;
        return;
      }
      room = created.data;
      save(STORED, room);
    }
    const { data, error } = await call('GET', `rooms/${room.code}?page=${page}`, room.key);
    if (ENDED.has(error)) {
      inCharge = false;
      room = null; // the server has restarted, or the game was too old: the next turn creates another
      return;
    }
    if (error || failing) element('problema').textContent = error ? message(t, error) : '';
    failing = Boolean(error);
    if (error) return;
    const known = data.page === page;
    if (inCharge && !known) return reload(); // the sound was turned on in another tab: this one stops
    inCharge = known && player !== null;
    showRoom();
    showPlayers(data);
    showLevel(data);
    showAnswer(element('resposta'), data.answer, { t, lang });
    follow(data);
    const screen = player ? player.status() : SILENT;
    if (screen !== data.screen || (player && !known))
      await call('POST', `rooms/${room.code}/screen/${screen}?page=${page}`, room.key);
  });
}
