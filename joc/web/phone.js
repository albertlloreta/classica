// The phone's page: joins the game whose code is after the # of the address
import { showAnswer } from './answer.js';
import { call, ENDED, every } from './call.js';
import { message } from './messages.js';
import { createSearch } from './search.js';
import { tidy } from './shared/code.js';
import { FAILED, PLAYING, SILENT } from './shared/screens.js';
import { forget, load, save } from './store.js';

const STORED = 'joc.mobil';

export function startPhone({ t, lang, english }) {
  const element = (id) => document.getElementById(id);
  const search = createSearch({ t, lang, english });
  let room = null;
  let wanted = null; // the code of the game that this phone is in, or is joining
  let round; // the one that this phone is showing

  function show(error) {
    round = undefined;
    element('entrada').hidden = room !== null;
    element('partida').hidden = room === null;
    element('problema').textContent = error ? message(t, error) : '';
    element('qui').textContent = '';
    element('ordinador').textContent = '';
    element('ordres').hidden = true;
    element('busca').hidden = true;
    showAnswer(element('resposta'), null);
  }

  function laptopText({ laptop, screen, round, answer }) {
    if (!laptop)
      return t("S'ha perdut el contacte amb l'ordinador. Comprova que tingui la pàgina oberta.");
    if (screen === SILENT) return t("Clica «Activa el so» a l'ordinador.");
    if (!round) return t("L'ordinador està a punt.");
    if (screen === FAILED) return t('Aquesta obra no es pot reproduir. Passa a la següent.');
    if (answer) return '';
    if (screen === PLAYING) return t('Sona una obra. Quina és?');
    return t("L'obra encara no sona. Si no comença, clica el vídeo de l'ordinador.");
  }

  function showGame(data) {
    if (round !== data.round) search.clear();
    round = data.round;
    const canPlay = data.laptop && data.screen !== SILENT;
    const guessing = canPlay && round > 0 && !data.answer;
    element('qui').textContent = t('Partida {0} · Mòbil {1}', room.code, data.number);
    element('ordinador').textContent = laptopText(data);
    element('ordres').hidden = !canPlay;
    element('busca').hidden = !guessing;
    if (guessing) search.prepare();
    element('comenca').hidden = round > 0;
    element('mostra').hidden = !round || data.answer !== null;
    element('torna').hidden = !round;
    element('seguent').hidden = !round;
    showAnswer(element('resposta'), data.answer, { t, lang });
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

  async function ask(method, path) {
    const asked = room;
    const { data, error } = await call(method, `rooms/${room.code}${path}`, room.key);
    if (room !== asked) return; // it has left meanwhile
    if (ENDED.has(error)) {
      goOut(error);
      return;
    }
    element('problema').textContent = error ? message(t, error) : '';
    if (data) showGame(data);
  }
  const order = (button, command) =>
    element(button).addEventListener('click', () => ask('POST', `/${command}/${round}`));
  order('comenca', 'next');
  order('seguent', 'next');
  order('torna', 'replay');
  order('mostra', 'reveal');

  every(async () => {
    if (room) await ask('GET', '');
  });
}
