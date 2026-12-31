// The games in progress, in memory. A room has one laptop and some phones, called players.
import { randomBytes, randomInt } from 'node:crypto';
import { LENGTH, LETTERS } from '../web/shared/code.js';
import { asInGame, switchesFrom } from '../web/shared/custom.js';
import { CUSTOM, LEVELS } from '../web/shared/levels.js';
import {
  certainFacts,
  FACTS,
  FEW,
  GUESSES,
  HINTS,
  isTrue,
  PIECES,
  pointsOf,
  stillPossible,
} from '../web/shared/rules.js';
import { MOST } from '../web/shared/titles.js';
import { pickFew } from './few.js';
import { FAILED, PLAYING, READY, SCREENS, SILENT } from '../web/shared/screens.js';

export const LIMITS = {
  rooms: 500,
  players: 20,
  idle: 3 * 60 * 60 * 1000, // a room that nobody has used for this long is deleted
  page: 4000, // another tab of the laptop can take the place of one that has not asked for this long
  contact: 10_000, // a device that has not asked for this long has lost contact
};

/** An error with one of the codes of web/shared/errors.js */
export class GameError extends Error {}

const LAPTOP = 0; // players are 1, 2, 3…
const LONGEST_NAME = 20;
const MOST_CLUES = 1 + FACTS.length; // the work, and one of each
export const MOST_FAILURES = 5; // pieces in a row that the laptop can't play before it gives up
const NO_PIECE = { videos: [], answer: null };

const tidyName = (name) => [...name.trim()].slice(0, LONGEST_NAME).join('');

const randomCode = () =>
  Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join('');

export function createRooms({
  now,
  draw,
  works,
  limits = LIMITS,
  newCode = randomCode,
  random = randomInt,
}) {
  const rooms = new Map();

  const isIdle = (room) => now() - room.used > limits.idle;
  const inContact = (device) => now() - device.seen <= limits.contact;

  /** Whether a clue has a value that some work has, in a game */
  const exists = (clue, game) =>
    clue.field === 'work'
      ? works.has(clue.value)
      : FACTS.includes(clue.field) &&
        [...works.values()].some((work) => isTrue(asInGame(work, game), clue));

  function find(code) {
    const room = rooms.get(code);
    if (!room || isIdle(room)) throw new GameError('room_not_found');
    return room;
  }

  /**
   * Which works a game has, and how it joins their values (web/shared/custom.js). A custom one
   * needs enough works for a whole game. The rest have every switch on, but for the hard one.
   */
  function gameOf(level, { filter = {}, pool = 'hard', ...switches }) {
    const game =
      level === CUSTOM
        ? { level, pool, filter, ...switchesFrom((name) => Boolean(switches[name])) }
        : { level, pool: level, filter: {}, ...switchesFrom(() => level !== 'hard') };
    const tooFew = level === CUSTOM && stillPossible(works, [], game).length < PIECES;
    if (!Object.hasOwn(LEVELS, level) || tooFew) throw new GameError('not_found');
    return game;
  }

  const newRound = ({ game }) => ({
    guesses: [],
    hints: [],
    given: new Set(certainFacts(stillPossible(works, [], game))), // facts that give no points
    points: 0,
    named: false,
    over: false,
  });

  function add(room, number, name) {
    const key = randomBytes(16).toString('base64url');
    room.used = now();
    room.devices.set(key, { number, name, seen: now(), total: 0, ...newRound(room) });
    return key;
  }

  /** Whether the answer can be seen by all. Nobody waits for a phone that has lost contact */
  function isFinished(room) {
    const [, ...players] = room.devices.values();
    return (
      players.some(({ over }) => over) &&
      players.every((player) => player.over || !inContact(player))
    );
  }

  /** The device with that private key, which is now in contact */
  function identify(code, key) {
    const room = find(code);
    const device = room.devices.get(key);
    if (!device) throw new GameError('wrong_key');
    room.used = now();
    device.seen = now();
    return { room, device };
  }

  function identifyPlayer(code, key) {
    const { room, device } = identify(code, key);
    if (device.number === LAPTOP) throw new GameError('wrong_key');
    return { room, player: device };
  }

  /**
   * The game as one device may see it. A phone never gets the videos, nor the answer until its own
   * round is over. The laptop, which everyone may see, waits for all of the phones in contact. The
   * names and scores are for everyone.
   */
  function state(code, key, page) {
    const { room, device } = identify(code, key);
    if (page === room.page) room.pageSeen = now();
    const [laptop, ...others] = room.devices.values();
    const players = others.map((player) => ({
      number: player.number,
      name: player.name, // empty if the player has not chosen one
      total: player.total,
      over: player.over,
      contact: inContact(player),
    }));
    const { round, screen, failures, piece, game } = room;
    const { videos, answer } = room.playing;
    if (device !== laptop) {
      const { number, guesses, hints, points, named, total, over } = device;
      return {
        round,
        screen,
        number,
        laptop: inContact(laptop),
        players,
        failures,
        ...game,
        seconds: secondsOf(room),
        piece,
        guesses,
        hints,
        points,
        named,
        total,
        answer: over ? answer : null,
      };
    }
    return {
      round,
      screen,
      answer: isFinished(room) ? answer : null,
      piece,
      level: room.nextGame.level,
      page: room.page,
      play: room.play,
      videos,
      players,
    };
  }

  /** The seconds since the piece started to play. Playing it again does not start them again */
  const secondsOf = ({ started }) => (started === null ? 0 : Math.floor((now() - started) / 1000));

  /** The works that fit what a player knows */
  const possibleFor = (room, { guesses, hints }) =>
    stillPossible(works, [...guesses.flat(), ...hints], room.game);

  function updatePoints(room, player) {
    const points = pointsOf({
      ...player,
      possible: possibleFor(room, player),
      seconds: secondsOf(room),
    });
    player.total += points - player.points;
    player.points = points;
  }

  /**
   * An order from a phone. It names the round that the phone was seeing, so that a repeated one,
   * or two players at once, do not skip a piece.
   */
  const command =
    (act) =>
    (code, key, round, ...rest) => {
      const { room, player } = identifyPlayer(code, key);
      if (round === room.round) act(room, player, ...rest);
      return state(code, key);
    };

  function startRound(room) {
    room.round += 1;
    room.play += 1;
    room.playing = draw(room.drawn, room.game);
    room.started = null;
    // What the laptop said was about the piece before
    if (room.screen === PLAYING) room.screen = READY;
    for (const device of room.devices.values()) Object.assign(device, newRound(room));
  }

  /**
   * The laptop can't play the piece: another one takes its place, unless the round is finished.
   * What the players had won or lost with it doesn't count.
   */
  function skip(room) {
    room.failures += 1;
    if (room.failures === MOST_FAILURES || isFinished(room)) return;
    for (const device of room.devices.values()) device.total -= device.points;
    startRound(room);
    room.screen = READY;
  }

  return {
    /** custom is only for custom games: what they have besides the level (web/shared/custom.js) */
    create(level = 'easy', custom = {}) {
      const game = gameOf(level, custom);
      for (const [code, room] of rooms) if (isIdle(room)) rooms.delete(code);
      if (rooms.size >= limits.rooms) throw new GameError('too_many_rooms');
      let code = newCode();
      while (rooms.has(code)) code = newCode();
      const room = {
        devices: new Map(),
        joined: 0,
        screen: SILENT,
        round: 0, // 0 until the first piece
        game, // the one in progress
        nextGame: game, // the one that the laptop has chosen
        piece: 0, // which one of the session it is. A piece that is skipped does not count
        failures: 0, // pieces in a row that the laptop could not play
        page: '', // the laptop can have the game open in several tabs: the one in charge
        pageSeen: 0,
        play: 0, // changes whenever the laptop has to play from the beginning
        playing: NO_PIECE,
        started: null, // when the piece started to play
        drawn: new Set(), // works that have already been played
      };
      rooms.set(code, room);
      return { code, key: add(room, LAPTOP) };
    },

    /** A player can join at any moment, and starts without points */
    join(code, name) {
      const room = find(code);
      if (room.devices.size > limits.players) throw new GameError('room_full');
      room.joined += 1;
      return { code, key: add(room, room.joined, tidyName(name)) };
    },

    rename(code, key, name) {
      identifyPlayer(code, key).player.name = tidyName(name);
      return state(code, key);
    },

    /** A player leaves. The laptop cannot, because the game would have no music */
    leave(code, key) {
      identifyPlayer(code, key).room.devices.delete(key);
      return {};
    },

    state,

    /** The laptop chooses a level. A game in progress keeps its own until it ends */
    setLevel(code, key, level, custom = {}) {
      const { room, device } = identify(code, key);
      if (device.number !== LAPTOP) throw new GameError('wrong_key');
      room.nextGame = gameOf(level, custom);
      if (!room.piece) room.game = room.nextGame;
      return {};
    },

    /**
     * A tab of the laptop says what it is doing, and takes charge. One without sound does not
     * take it from another that is still there.
     */
    report(code, key, screen, page) {
      const { room, device } = identify(code, key);
      if (device.number !== LAPTOP) throw new GameError('wrong_key');
      if (!SCREENS.has(screen)) throw new GameError('not_found');
      const taken = page !== room.page && now() - room.pageSeen <= limits.page;
      if (taken && screen === SILENT) return {};
      room.page = page;
      room.pageSeen = now();
      room.screen = screen;
      if (screen === PLAYING) {
        room.failures = 0;
        room.started ??= now();
      }
      if (screen === FAILED) skip(room);
      return {};
    },

    /** Goes on to the next piece. After the last one, it starts another session */
    next: command((room) => {
      room.failures = 0;
      room.piece = (room.piece % PIECES) + 1;
      if (room.piece === 1) {
        room.game = room.nextGame;
        for (const device of room.devices.values()) device.total = 0;
      }
      startRound(room);
    }),

    replay: command((room) => {
      room.play += 1;
    }),

    giveUp: command((room, player) => {
      player.over = true;
    }),

    /**
     * Tells the player a fact in exchange for points, unless it is already certain, or leaves only
     * a few works, unless there are no more.
     */
    hint: command((room, player, field) => {
      if (!room.round || !Object.hasOwn(HINTS, field)) throw new GameError('not_found');
      const answer = asInGame(room.playing.answer, room.game);
      const possible = possibleFor(room, player);
      const known = certainFacts(possible);
      const needless = field === FEW ? possible.length <= MOST : known.includes(field);
      if (player.over || needless) return;
      const [fact = null] = [answer[field]].flat();
      const value = field === FEW ? pickFew(possible, answer, random) : fact;
      player.hints.push({ field, value, right: true });
      for (const fact of certainFacts(possibleFor(room, player)))
        if (!known.includes(fact)) player.given.add(fact);
      updatePoints(room, player);
    }),

    /**
     * A guess has some clues (web/shared/rules.js). It also says how many guesses there were
     * before it, so that one sent twice counts once.
     */
    guess: command((room, player, before, clues) => {
      if (
        !room.round ||
        !clues.length ||
        clues.length > MOST_CLUES ||
        !clues.every((clue) => exists(clue, room.game))
      )
        throw new GameError('not_found');
      if (player.over || before !== player.guesses.length) return;
      const answer = asInGame(room.playing.answer, room.game);
      const guess = clues.map((clue) => ({ ...clue, right: isTrue(answer, clue, works) }));
      player.guesses.push(guess);
      player.named = guess.some((clue) => clue.field === 'work' && clue.right);
      updatePoints(room, player);
      player.over = player.named || player.guesses.length === GUESSES;
    }),
  };
}
