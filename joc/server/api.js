// /api/. It answers with data and codes, never with sentences, because each device has its language.
import os from 'node:os';
import { ERRORS } from '../web/shared/errors.js';
import { createLimiter } from './limiter.js';
import { lanAddress } from './network.js';
import { createRooms, GameError } from './rooms.js';

export const NEW_ROOMS_PER_MINUTE = 10;
export const WRONG_TRIES_PER_MINUTE = 60;
const MAX_BODY = 1024;

// Whoever tries codes or keys at random gets these
const WRONG = new Set(['room_not_found', 'wrong_key']);

// Dokku's nginx sits in front and says who is asking. The last address is the one it added.
const visitorOf = (req) =>
  String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress)
    .split(',')
    .at(-1)
    .trim();

const keyOf = (req) => req.headers.authorization?.replace('Bearer ', '');

const isTooLarge = ({ headers }) =>
  'transfer-encoding' in headers || Number(headers['content-length'] ?? 0) > MAX_BODY;

export function createApi({ now, networkInterfaces = os.networkInterfaces }) {
  const rooms = createRooms({ now });
  const creations = createLimiter({ now, perMinute: NEW_ROOMS_PER_MINUTE });
  const mistakes = createLimiter({ now, perMinute: WRONG_TRIES_PER_MINUTE });

  const actions = {
    'GET /health': () => ({ ok: true }),
    'GET /network': (req) => ({ address: lanAddress(req.headers.host, networkInterfaces()) }),
    'POST /rooms': (req) => {
      const visitor = visitorOf(req);
      if (creations.spent(visitor)) throw new GameError('too_many_tries');
      creations.spend(visitor);
      return rooms.create();
    },
    'GET /rooms/:code': (req, code) => rooms.state(code, keyOf(req)),
    'POST /rooms/:code/players': (req, code) => rooms.join(code),
    'DELETE /rooms/:code/players': (req, code) => rooms.leave(code, keyOf(req)),
  };

  function run(req, pathname) {
    if (isTooLarge(req)) throw new GameError('too_large');
    const code = pathname.split('/')[3]; // /api/rooms/:code/…
    const route = pathname.slice('/api'.length).replace(`/rooms/${code}`, '/rooms/:code');
    const action = actions[`${req.method} ${route}`];
    if (!action) throw new GameError('not_found');

    const visitor = visitorOf(req);
    if (mistakes.spent(visitor)) throw new GameError('too_many_tries');
    try {
      return action(req, code);
    } catch (error) {
      if (WRONG.has(error.message)) mistakes.spend(visitor);
      throw error;
    }
  }

  /** @returns {{status: number, data: object}} */
  return function answer(req, pathname) {
    try {
      return { status: 200, data: run(req, pathname) };
    } catch (error) {
      if (!(error instanceof GameError)) throw error;
      return { status: ERRORS[error.message], data: { error: error.message } };
    }
  };
}
