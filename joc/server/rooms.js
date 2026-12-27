// The games in progress, in memory. A room has one laptop and some phones, called players.
import { randomBytes, randomInt } from 'node:crypto';
import { LENGTH, LETTERS } from '../web/shared/code.js';
import { GUESSES, looksSame, pointsFor } from '../web/shared/rules.js';
import { SCREENS, SILENT } from '../web/shared/screens.js';

export const LIMITS = {
  rooms: 500,
  players: 20,
  idle: 3 * 60 * 60 * 1000, // a room that nobody has used for this long is deleted
  contact: 10_000, // a device that has not asked for this long has lost contact
};

/** An error with one of the codes of web/shared/errors.js */
export class GameError extends Error {}

const LAPTOP = 0; // players are 1, 2, 3…
const NO_PIECE = { videos: [], answer: null };

const randomCode = () =>
  Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join('');

export function createRooms({ now, draw, works, limits = LIMITS, newCode = randomCode }) {
  const rooms = new Map();

  const isIdle = (room) => now() - room.used > limits.idle;
  const inContact = (device) => now() - device.seen <= limits.contact;

  function find(code) {
    const room = rooms.get(code);
    if (!room || isIdle(room)) throw new GameError('room_not_found');
    return room;
  }

  const newRound = () => ({ guesses: [], points: 0, over: false });

  function add(room, number) {
    const key = randomBytes(16).toString('base64url');
    room.used = now();
    room.devices.set(key, { number, seen: now(), ...newRound() });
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
    const { round, screen } = room;
    const { videos, answer } = room.piece;
    if (device !== laptop) {
      const { number, guesses, points, over } = device;
      return {
        round,
        screen,
        number,
        laptop: inContact(laptop),
        guesses,
        points,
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
  const command = (act) => (code, key, round, work) => {
    const { room, player } = identifyPlayer(code, key);
    if (round === room.round) act(room, player, work);
    return state(code, key);
  };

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
        play: 0, // changes whenever the laptop has to play from the beginning
        piece: NO_PIECE,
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
      return {};
    },

    /** Starts the first round, or goes on to the next one */
    next: command((room) => {
      room.round += 1;
      room.play += 1;
      room.piece = draw(room.drawn);
      for (const device of room.devices.values()) Object.assign(device, newRound());
    }),

    replay: command((room) => {
      room.play += 1;
    }),

    giveUp: command((room, player) => {
      player.over = true;
    }),

    /** A guess sent twice counts once */
    guess: command((room, player, id) => {
      const work = works.get(id);
      if (!work || !room.round) throw new GameError('not_found');
      if (player.over || player.guesses.includes(id)) return;
      player.guesses.push(id);
      const used = player.guesses.length;
      const right = looksSame(work, room.piece.answer);
      if (right) player.points = pointsFor(used);
      player.over = right || used === GUESSES;
    }),
  };
}
