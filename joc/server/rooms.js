// The games in progress, in memory. A room has one laptop and some phones, called players.
import { randomBytes, randomInt } from 'node:crypto';
import { LENGTH, LETTERS } from '../web/shared/code.js';
import { FACTS, GUESSES, isTrue, PIECES, pointsFor } from '../web/shared/rules.js';
import { FAILED, PLAYING, READY, SCREENS, SILENT } from '../web/shared/screens.js';

export const LIMITS = {
  rooms: 500,
  players: 20,
  idle: 3 * 60 * 60 * 1000, // a room that nobody has used for this long is deleted
  contact: 10_000, // a device that has not asked for this long has lost contact
};

/** An error with one of the codes of web/shared/errors.js */
export class GameError extends Error {}

const LAPTOP = 0; // players are 1, 2, 3…
const MOST_CLUES = 20; // one of each field, and every instrument
export const MOST_FAILURES = 5; // pieces in a row that the laptop can't play before it gives up
const NO_PIECE = { videos: [], answer: null };

const randomCode = () =>
  Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join('');

export function createRooms({ now, draw, works, limits = LIMITS, newCode = randomCode }) {
  const rooms = new Map();

  const isIdle = (room) => now() - room.used > limits.idle;
  const inContact = (device) => now() - device.seen <= limits.contact;

  /** Whether a clue has a value that some work has */
  const exists = (clue) =>
    clue.field === 'work'
      ? works.has(clue.value)
      : FACTS.includes(clue.field) && [...works.values()].some((work) => isTrue(work, clue));

  function find(code) {
    const room = rooms.get(code);
    if (!room || isIdle(room)) throw new GameError('room_not_found');
    return room;
  }

  const newRound = () => ({ guesses: [], points: 0, over: false });

  function add(room, number) {
    const key = randomBytes(16).toString('base64url');
    room.used = now();
    room.devices.set(key, { number, seen: now(), total: 0, ...newRound() });
    return key;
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
   * round is over. The laptop, which everyone may see, waits for all of the phones in contact.
   */
  function state(code, key) {
    const { room, device } = identify(code, key);
    const [laptop, ...players] = [...room.devices.values()];
    const { round, screen, failures, piece } = room;
    const { videos, answer } = room.playing;
    if (device !== laptop) {
      const { number, guesses, points, total, over } = device;
      return {
        round,
        screen,
        number,
        laptop: inContact(laptop),
        failures,
        piece,
        guesses,
        points,
        total,
        answer: over ? answer : null,
      };
    }
    const playing = players.filter(inContact);
    return {
      round,
      screen,
      answer: playing.length && playing.every(({ over }) => over) ? answer : null,
      play: room.play,
      videos,
      players: players.map((player) => ({ number: player.number, contact: inContact(player) })),
    };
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
    room.playing = draw(room.drawn);
    for (const device of room.devices.values()) Object.assign(device, newRound());
  }

  /** The laptop can't play the piece: another one starts, unless it has already been guessed */
  function skip(room) {
    room.failures += 1;
    const [, ...players] = room.devices.values();
    if (room.failures === MOST_FAILURES || players.every(({ over }) => over)) return;
    startRound(room);
    room.screen = READY;
  }

  return {
    create() {
      for (const [code, room] of rooms) if (isIdle(room)) rooms.delete(code);
      if (rooms.size >= limits.rooms) throw new GameError('too_many_rooms');
      let code = newCode();
      while (rooms.has(code)) code = newCode();
      const room = {
        devices: new Map(),
        joined: 0,
        screen: SILENT,
        round: 0, // 0 until the first piece
        piece: 0, // which one of the session it is. A piece that is skipped does not count
        failures: 0, // pieces in a row that the laptop could not play
        play: 0, // changes whenever the laptop has to play from the beginning
        playing: NO_PIECE,
        drawn: new Set(), // works that have already been played
      };
      rooms.set(code, room);
      return { code, key: add(room, LAPTOP) };
    },

    join(code) {
      const room = find(code);
      if (room.devices.size > limits.players) throw new GameError('room_full');
      room.joined += 1;
      return { code, key: add(room, room.joined) };
    },

    /** A player leaves. The laptop cannot, because the game would have no music */
    leave(code, key) {
      identifyPlayer(code, key).room.devices.delete(key);
      return {};
    },

    state,

    /** The laptop says what it is doing */
    report(code, key, screen) {
      const { room, device } = identify(code, key);
      if (device.number !== LAPTOP) throw new GameError('wrong_key');
      if (!SCREENS.has(screen)) throw new GameError('not_found');
      room.screen = screen;
      if (screen === PLAYING) room.failures = 0;
      if (screen === FAILED) skip(room);
      return {};
    },

    /** Goes on to the next piece. After the last one, it starts another session */
    next: command((room) => {
      room.failures = 0;
      room.piece = (room.piece % PIECES) + 1;
      if (room.piece === 1) for (const device of room.devices.values()) device.total = 0;
      startRound(room);
    }),

    replay: command((room) => {
      room.play += 1;
    }),

    giveUp: command((room, player) => {
      player.over = true;
    }),

    /**
     * A guess has some clues (web/shared/rules.js). It also says how many guesses there were
     * before it, so that one sent twice counts once.
     */
    guess: command((room, player, before, clues) => {
      if (!room.round || !clues.length || clues.length > MOST_CLUES || !clues.every(exists))
        throw new GameError('not_found');
      if (player.over || before !== player.guesses.length) return;
      const { answer } = room.playing;
      const guess = clues.map((clue) => ({ ...clue, right: isTrue(answer, clue, works) }));
      player.guesses.push(guess);
      const used = player.guesses.length;
      const right = guess.some((clue) => clue.field === 'work' && clue.right);
      if (right) player.points = pointsFor(used);
      player.total += player.points;
      player.over = right || used === GUESSES;
    }),
  };
}
