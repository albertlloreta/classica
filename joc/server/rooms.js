// The games in progress, in memory. A room has one laptop and some phones, called players.
import { randomBytes, randomInt } from 'node:crypto';
import { LENGTH, LETTERS } from '../web/shared/code.js';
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

export function createRooms({ now, draw, limits = LIMITS, newCode = randomCode }) {
  const rooms = new Map();

  const isIdle = (room) => now() - room.used > limits.idle;
  const inContact = (device) => now() - device.seen <= limits.contact;

  function find(code) {
    const room = rooms.get(code);
    if (!room || isIdle(room)) throw new GameError('room_not_found');
    return room;
  }

  function add(room, number) {
    const key = randomBytes(16).toString('base64url');
    room.used = now();
    room.devices.set(key, { number, seen: now() });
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
    return room;
  }

  /** The game as one device may see it. A phone never gets the videos, nor the answer too early */
  function state(code, key) {
    const { room, device } = identify(code, key);
    const [laptop, ...players] = [...room.devices.values()];
    const { round, screen } = room;
    const common = { round, screen, answer: room.over ? room.piece.answer : null };
    if (device !== laptop) return { ...common, number: device.number, laptop: inContact(laptop) };
    return {
      ...common,
      play: room.play,
      videos: room.piece.videos,
      players: players.map((player) => ({ number: player.number, contact: inContact(player) })),
    };
  }

  /**
   * An order from a phone. It names the round that the phone was seeing, so that a repeated one,
   * or two players at once, do not skip a piece.
   */
  const command = (act) => (code, key, round) => {
    const room = identifyPlayer(code, key);
    if (round === room.round) act(room);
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
      identifyPlayer(code, key).devices.delete(key);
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
      room.over = false; // whether the answer can be seen
    }),

    replay: command((room) => {
      room.play += 1;
    }),

    reveal: command((room) => {
      room.over = true;
    }),
  };
}
