// The games in progress, in memory. A room has one laptop and some phones, called players.
import { randomBytes, randomInt } from 'node:crypto';
import { LENGTH, LETTERS } from '../web/shared/code.js';

export const LIMITS = {
  rooms: 500,
  players: 20,
  idle: 3 * 60 * 60 * 1000, // a room that nobody has used for this long is deleted
  contact: 10_000, // a device that has not asked for this long has lost contact
};

/** An error with one of the codes of web/shared/errors.js */
export class GameError extends Error {}

const LAPTOP = 0; // players are 1, 2, 3…

const randomCode = () =>
  Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join('');

export function createRooms({ now, limits = LIMITS, newCode = randomCode }) {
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

  return {
    create() {
      for (const [code, room] of rooms) if (isIdle(room)) rooms.delete(code);
      if (rooms.size >= limits.rooms) throw new GameError('too_many_rooms');
      let code = newCode();
      while (rooms.has(code)) code = newCode();
      const room = { devices: new Map(), joined: 0 };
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
      const { room, device } = identify(code, key);
      if (device.number === LAPTOP) throw new GameError('wrong_key');
      room.devices.delete(key);
      return {};
    },

    /** The game as one device may see it */
    state(code, key) {
      const { room, device } = identify(code, key);
      const [laptop, ...players] = [...room.devices.values()];
      if (device !== laptop) return { number: device.number, laptop: inContact(laptop) };
      return {
        players: players.map((player) => ({ number: player.number, contact: inContact(player) })),
      };
    },
  };
}
