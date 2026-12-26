// The laptop's page: creates a game, and shows how to join it and who has
import { call, ENDED, every } from './call.js';
import { message } from './messages.js';
import { load, save } from './store.js';
import qrcode from './vendor/qrcode.js';

const STORED = 'joc.ordinador';

function drawQr(address) {
  const qr = qrcode(0, 'M'); // 0: as small as the address allows
  qr.addData(address);
  qr.make();
  return qr.createSvgTag({ scalable: true });
}

export async function startLaptop({ t }) {
  const element = (id) => document.getElementById(id);
  let room = load(STORED);
  let shown;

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
  }

  function showPlayers(players) {
    const lost = players.filter((player) => !player.contact).map((player) => player.number);
    element('mobils').textContent = t('Mòbils connectats: {0}', players.length - lost.length);
    element('perduts').textContent = lost.length
      ? t("S'ha perdut el contacte amb aquests mòbils: {0}", lost.join(', '))
      : '';
  }

  every(async () => {
    if (!room) {
      const created = await call('POST', 'rooms');
      if (created.error) {
        element('problema').textContent = message(t, created.error);
        return;
      }
      room = created.data;
      save(STORED, room);
    }
    const { data, error } = await call('GET', `rooms/${room.code}`, room.key);
    if (ENDED.has(error)) {
      room = null; // the server has restarted, or the game was too old: the next turn creates another
      return;
    }
    element('problema').textContent = error ? message(t, error) : '';
    if (error) return;
    showRoom();
    showPlayers(data.players);
  });
}
