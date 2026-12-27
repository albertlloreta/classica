// The phone's page: joins the game whose code is after the # of the address
import { showAnswer } from './answer.js';
import { call, ENDED, every } from './call.js';
import { createGuess } from './guess.js';
import { addSession } from './history.js';
import { message } from './messages.js';
import { nameOf, showRanking } from './ranking.js';
import { tidy } from './shared/code.js';
import { LEVELS } from './shared/levels.js';
import { MOST_POINTS, PIECES } from './shared/rules.js';
import { FAILED, HIDDEN, MUTED, PLAYING, SILENT } from './shared/screens.js';
import { forget, load, save } from './store.js';

const STORED = 'joc.mobil';
const NAME = 'joc.nom';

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

  function laptopText({ laptop, screen, round, answer, points, named, failures }) {
    if (!laptop)
      return t("S'ha perdut el contacte amb l'ordinador. Comprova que tingui la pàgina oberta.");
    if (screen === SILENT) return t("Clica «Activa el so» a l'ordinador.");
    if (screen === HIDDEN)
      return t("La pàgina del joc no es veu a l'ordinador. Posa-la davant de les altres.");
    if (!round) return t("L'ordinador està a punt.");
    if (named) return t("L'has encertada! Punts: {0}", points);
    if (answer && points)
      return t('Aquesta vegada no, però tens punts: {0}. La resposta era:', points);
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
    const own = data.players.find(({ number }) => number === data.number);
    element('qui').textContent = t('Partida {0} · {1}', room.code, nameOf(t, own));
    // Until the first piece, and later for whoever needs a name to be told apart
    element('nom-entrada').hidden = round > 0 && (own.name !== '' || data.players.length === 1);
    element('ordinador').textContent = laptopText(data);
    element('ordres').hidden = !canPlay;
    element('intents').hidden = !guessing;
    if (guessing) guess.show(round, data.guesses, data.level);
    element('comenca').hidden = round > 0;
    element('rendicio').hidden = !round || data.answer !== null;
    element('torna').hidden = !round;
    element('seguent').hidden = !round;
    showSession(data);
    showAnswer(element('resposta'), data.answer, { t, lang });
  }

  /** The score, and at the end of the session the best ones on this phone */
  function showSession(data) {
    const { number, players, piece, total, answer, level } = data;
    element('nivell').textContent = t('Dificultat: {0}', t(LEVELS[level]));
    element('marcador').textContent = piece
      ? t('Obra {0} de {1} · Punts: {2}', piece, PIECES, total)
      : '';
    const ended = piece === PIECES && answer !== null;
    const waiting = players.some(
      (other) => other.number !== number && other.contact && !other.over,
    );
    if (waiting) element('seguent').textContent = t('Següent, sense esperar els altres');
    else element('seguent').textContent = ended ? t('Una altra partida') : t('Següent');
    const ranking = element('classificacio');
    showRanking(ranking, data, { t, own: number });
    if (!answer) ranking.hidden = true;
    element('final').hidden = !ended;
    if (!ended) return;
    element('total').textContent = t(
      'Partida acabada. Punts: {0} de {1}',
      total,
      PIECES * MOST_POINTS,
    );
    const id = `${room.code}/${round}`;
    const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' });
    element('millors').replaceChildren(
      ...addSession({ id, points: total, time: Date.now(), level }).map((session) => {
        const item = document.createElement('li');
        const level = LEVELS[session.level ?? 'hard']; // the first version had no levels
        const texts = [t('Punts: {0}', session.points), t(level), date.format(session.time)];
        item.textContent = texts.join(' · ');
        if (session.id === id) item.setAttribute('aria-current', 'true');
        return item;
      }),
    );
  }

  function nameQuery() {
    const name = load(NAME);
    return name ? `?name=${encodeURIComponent(name)}` : '';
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
      const { data, error } = await call('POST', `rooms/${code}/players${nameQuery()}`);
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
  element('nom').value = load(NAME);
  element('nom-entrada').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = element('nom').value;
    save(NAME, name);
    ask('POST', `/name?name=${encodeURIComponent(name)}`);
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
