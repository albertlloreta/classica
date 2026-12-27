// The phone's page: joins the game whose code is after the # of the address
import { showAnswer } from './answer.js';
import { call, ENDED, every } from './call.js';
import { createGuess } from './guess.js';
import { addSession } from './history.js';
import { message } from './messages.js';
import { tidy } from './shared/code.js';
import { PIECES } from './shared/rules.js';
import { FAILED, HIDDEN, MUTED, PLAYING, SILENT } from './shared/screens.js';
import { forget, load, save } from './store.js';

const STORED = 'joc.mobil';

export function startPhone({ t, lang, english }) {
  const element = (id) => document.getElementById(id);
  const guess = createGuess({ t, lang, english, onSend: (path) => ask('POST', path) });
  let room = null;
  let wanted = null; // the code of the game that this phone is in, or is joining
  let round; // the one that this phone is showing
  let latest; // the last request that was sent

  function show(error) {
    guess.forget();
    element('entrada').hidden = room !== null;
    element('partida').hidden = room === null;
    element('problema').textContent = error ? message(t, error) : '';
    element('qui').textContent = '';
    element('ordinador').textContent = '';
    element('ordres').hidden = true;
    element('intents').hidden = true;
    showAnswer(element('resposta'), null);
  }

  function laptopText({ laptop, screen, round, answer, points, failures }) {
    if (!laptop)
      return t("S'ha perdut el contacte amb l'ordinador. Comprova que tingui la pàgina oberta.");
    if (screen === SILENT) return t("Clica «Activa el so» a l'ordinador.");
    if (screen === HIDDEN)
      return t("La pàgina del joc no es veu a l'ordinador. Posa-la davant de les altres.");
    if (!round) return t("L'ordinador està a punt.");
    if (points) return t("L'has encertada! Punts: {0}", points);
    if (answer) return t('Aquesta vegada no. La resposta era:');
    if (screen === PLAYING) return t('Sona una obra. Quina és?');
    if (screen === MUTED) return t("El vídeo de l'ordinador no té el so activat.");
    if (screen === FAILED)
      return t(
        "L'ordinador no ha pogut reproduir les últimes obres. Comprova'n la connexió i passa a la següent.",
      );
    if (failures) return t("Aquella obra no es pot reproduir aquí. N'hi ha una altra en camí.");
    return t("L'obra encara no sona. Si no comença, clica el vídeo de l'ordinador.");
  }

  function showGame(data) {
    round = data.round;
    const canPlay = data.laptop && data.screen !== SILENT;
    const guessing = canPlay && round > 0 && !data.answer;
    element('qui').textContent = t('Partida {0} · Mòbil {1}', room.code, data.number);
    element('ordinador').textContent = laptopText(data);
    element('ordres').hidden = !canPlay;
    element('intents').hidden = !guessing;
    if (guessing) guess.show(round, data.guesses);
    element('comenca').hidden = round > 0;
    element('rendicio').hidden = !round || data.answer !== null;
    element('torna').hidden = !round;
    element('seguent').hidden = !round;
    showSession(data);
    showAnswer(element('resposta'), data.answer, { t, lang });
  }

  /** The score, and at the end of the session the best ones on this phone */
  function showSession({ piece, total, answer }) {
    element('marcador').textContent = piece
      ? t('Obra {0} de {1} · Punts: {2}', piece, PIECES, total)
      : '';
    const ended = piece === PIECES && answer !== null;
    element('seguent').textContent = ended ? t('Una altra partida') : t('Següent');
    element('final').hidden = !ended;
    if (!ended) return;
    element('total').textContent = t('Partida acabada. Punts: {0} de {1}', total, PIECES * 10);
    const id = `${room.code}/${round}`;
    const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' });
    element('millors').replaceChildren(
      ...addSession({ id, points: total, time: Date.now() }).map((session) => {
        const item = document.createElement('li');
        item.textContent = `${t('Punts: {0}', session.points)} · ${date.format(session.time)}`;
        if (session.id === id) item.setAttribute('aria-current', 'true');
        return item;
      }),
    );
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
    const mine = (latest = {});
    const { data, error } = await call(method, `rooms/${room.code}${path}`, room.key);
    // It has left meanwhile, or a later request has fresher news
    if (room !== asked || latest !== mine) return;
    if (ENDED.has(error)) {
      goOut(error === 'room_not_found' ? 'room_ended' : error);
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
  order('rendicio', 'give_up');

  every(async () => {
    if (room) await ask('GET', '');
  });
}
