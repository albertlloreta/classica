// The phone's page: joins the game whose code is after the # of the address
import { call, ENDED, every } from './call.js';
import { message } from './messages.js';
import { tidy } from './shared/code.js';
import { forget, load, save } from './store.js';

const STORED = 'joc.mobil';

export function startPhone({ t }) {
  const element = (id) => document.getElementById(id);
  let room = null;
  let wanted = null; // the code of the game that this phone is in, or is joining

  function show(error) {
    element('entrada').hidden = room !== null;
    element('partida').hidden = room === null;
    element('problema').textContent = error ? message(t, error) : '';
    element('qui').textContent = '';
    element('ordinador').textContent = '';
  }

  async function enter() {
    const code = tidy(location.hash);
    if (code === wanted) return;
    wanted = code;
    room = null;
    element('codi').value = code;
    show();
    if (!code) return;

    const saved = load(STORED);
    if (saved?.code === code) {
      room = saved;
    } else {
      const { data, error } = await call('POST', `rooms/${code}/players`);
      if (wanted !== code) return; // another code was entered meanwhile
      if (error) {
        wanted = null;
        show(error);
        return;
      }
      room = data;
      save(STORED, room);
    }
    show();
  }

  function goOut(error) {
    forget(STORED);
    room = null;
    wanted = '';
    location.replace('#');
    show(error);
  }

  element('entrada').addEventListener('submit', (event) => {
    event.preventDefault();
    location.replace(`#${tidy(element('codi').value)}`);
    enter();
  });
  element('surt').addEventListener('click', () => {
    call('DELETE', `rooms/${room.code}/players`, room.key);
    goOut();
  });
  addEventListener('hashchange', enter);

  const saved = load(STORED);
  if (saved && !tidy(location.hash)) location.replace(`#${saved.code}`);
  enter();

  every(async () => {
    if (!room) return;
    const asked = room;
    const { data, error } = await call('GET', `rooms/${room.code}`, room.key);
    if (room !== asked) return; // it has left meanwhile
    if (ENDED.has(error)) {
      goOut(error);
      return;
    }
    element('problema').textContent = error ? message(t, error) : '';
    if (error) return;
    element('qui').textContent = t('Partida {0} · Mòbil {1}', room.code, data.number);
    element('ordinador').textContent = data.laptop
      ? t("L'ordinador està connectat.")
      : t("S'ha perdut el contacte amb l'ordinador. Comprova que tingui la pàgina oberta.");
  });
}
