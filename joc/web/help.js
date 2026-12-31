// How to play, the same on the laptop and the phone. The numbers come from the rules.
import {
  FACTS,
  FEW,
  FIRST_TRY,
  GUESSES,
  HINTS,
  MOST_POINTS,
  NAMING,
  PIECES,
  SPEED,
  SPEED_STEP,
} from './shared/rules.js';
import { MOST } from './shared/titles.js';

/** @returns for each section, its title and its points */
const sections = (t) => [
  [
    t('Com funciona'),
    t("Sona una obra a l'ordinador, i tens {0} intents per dir quina és des del mòbil.", GUESSES),
    t("Una partida té {0} obres. La dificultat es tria a l'ordinador abans de començar.", PIECES),
    t(
      "Amb «Personalitzat» tries la dificultat, el gènere i els compositors, o bé d'on eren i l'època.",
    ),
    t(
      "A «Fàcil» i «Mitjà», les èpoques, els gèneres i els territoris que s'assemblen compten com un de sol.",
    ),
    t("No miris la pantalla de l'ordinador: la portada del disc sol delatar l'obra."),
    t("Si no saps l'obra, prova el compositor, d'on era, l'època o el gènere."),
    t('Cada intent, encertat o no, descarta obres. El mòbil només ofereix les que queden.'),
    t('Quan en queden {0} o menys, toca el quadre de cerca per veure-les totes.', MOST),
  ],
  [
    t('Puntuació'),
    t("Dir l'obra: {0} punts, menys 1 per cada intent que ja hagis gastat", NAMING),
    t('Dir-la al primer intent i sense cap pista: {0} punts més', FIRST_TRY),
    t(
      'Dir-la de pressa: fins a {0} punts més, i 1 menys cada {1} segons des que comença a sonar',
      SPEED,
      SPEED_STEP,
    ),
    t("Cada resposta equivocada: −1 punt, encara que no arribis a dir l'obra"),
    t("El compositor, d'on era, l'època i el gènere: 1 punt cadascun quan ja són segurs."),
    t("Aquests punts compten encara que els hagis deduït, o que no arribis a dir l'obra."),
    t("El que tenen en comú totes les obres de la partida no dona punts fins que dius l'obra."),
    t("Si dius l'obra, també te'ls emportes tots {0}.", FACTS.length),
    t("Si dius l'obra, sempre en treus com a mínim 1 punt."),
    t('El màxim és de {0} punts per obra i {1} per partida.', MOST_POINTS, MOST_POINTS * PIECES),
    t(
      "Només hi arriba qui diu totes les obres a l'instant, al primer intent i sense pistes ni errors.",
    ),
    t('Si et rendeixes o acabes els intents, conserves els punts que tenies.'),
  ],
  [
    t('Pistes'),
    t("D'on era el compositor: −{0} punts", HINTS.region),
    t('El gènere: −{0} punts', HINTS.genre),
    t('El compositor: −{0} punts', HINTS.composer),
    t('Deixar només {1} obres, amb la bona entre elles: −{0} punts', HINTS[FEW], MOST),
    t('Una pista no gasta cap intent, i només la veus tu.'),
    t("El que revela no dona punts fins que dius l'obra."),
    t('Una obra mai no et deixa per sota de 0, encara que no la diguis.'),
  ],
  [
    t('Consells'),
    t('Omple tot el que tinguis força clar: diverses respostes alhora gasten un sol intent.'),
    t("Si reconeixes l'obra, digues-la abans de provar res més: és quan val més punts."),
    t("No responguis a l'atzar: cada resposta equivocada resta 1 punt."),
    t("Comença pel que se sent: l'època i el gènere descarten moltes obres."),
    t("El compositor sol donar també d'on era i l'època: fins a 3 punts de cop."),
    t("Una pista val la pena si t'estalvia perdre més punts, en intents i errors, dels que costa."),
    t("Deixar només {0} obres va bé si reconeixeries l'obra en una llista.", MOST),
    t("Si no creus que arribis a dir l'obra, no demanis pistes: gairebé sempre hi perdràs."),
  ],
];

/** Fills in the page's section, which is closed until someone opens it */
export function showHelp({ t }) {
  const add = (parent, tag, text) => {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  };
  const help = document.getElementById('ajuda');
  for (const [title, ...points] of sections(t)) {
    add(help, 'h2', title);
    const list = add(help, 'ul', '');
    for (const point of points) add(list, 'li', point);
  }
}
