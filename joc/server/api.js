// /api/. It answers with data and codes, never with sentences, because each device has its language.
import os from 'node:os';
import { ERRORS } from '../web/shared/errors.js';
import { switchesFrom } from '../web/shared/custom.js';
import { FACTS } from '../web/shared/rules.js';
import { createLimiter } from './limiter.js';
import { lanAddress } from './network.js';
import { createRooms, GameError } from './rooms.js';

export const NEW_ROOMS_PER_MINUTE = 10;
export const WRONG_TRIES_PER_MINUTE = 60;
const MAX_BODY = 1024;
const NAMES = { 1: ':code', 3: ':value', 4: ':before' }; // the parts of an address that vary

// Whoever tries codes or keys at random gets these
const WRONG = new Set(['room_not_found', 'wrong_key']);

// Dokku's nginx sits in front and says who is asking. The last address is the one it added.
const visitorOf = (req) =>
  String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress)
    .split(',')
    .at(-1)
    .trim();

const keyOf = (req) => req.headers.authorization?.replace('Bearer ', '');

const nameIn = (query) => query.get('name') ?? '';

/** What a custom game has (web/shared/custom.js), from ?pool=easy&period=barroc&period=medieval… */
const customIn = (query) => ({
  pool: query.get('pool') ?? undefined,
  ...switchesFrom((name) => query.has(name)),
  filter: Object.fromEntries(
    FACTS.map((field) => [field, query.getAll(field)]).filter(([, values]) => values.length),
  ),
});

const isTooLarge = ({ headers }) =>
  'transfer-encoding' in headers || Number(headers['content-length'] ?? 0) > MAX_BODY;

export function createApi({ now, draw, works, networkInterfaces = os.networkInterfaces }) {
  const rooms = createRooms({ now, draw, works });
  const creations = createLimiter({ now, perMinute: NEW_ROOMS_PER_MINUTE });
  const mistakes = createLimiter({ now, perMinute: WRONG_TRIES_PER_MINUTE });

  const actions = {
    'GET health': () => ({ ok: true }),
    'GET network': (req) => ({ address: lanAddress(req.headers.host, networkInterfaces()) }),
    'POST rooms': (req, code, value, before, query) => {
      const visitor = visitorOf(req);
      if (creations.spent(visitor)) throw new GameError('too_many_tries');
      creations.spend(visitor);
      return rooms.create(query.get('level') ?? undefined, customIn(query));
    },
    'GET rooms/:code': (req, code, value, before, query) =>
      rooms.state(code, keyOf(req), query.get('page')),
    'POST rooms/:code/players': (req, code, value, before, query) =>
      rooms.join(code, nameIn(query)),
    'POST rooms/:code/name': (req, code, value, before, query) =>
      rooms.rename(code, keyOf(req), nameIn(query)),
    'DELETE rooms/:code/players': (req, code) => rooms.leave(code, keyOf(req)),
    'POST rooms/:code/screen/:value': (req, code, value, before, query) =>
      rooms.report(code, keyOf(req), value, query.get('page')),
    'POST rooms/:code/level/:value': (req, code, value, before, query) =>
      rooms.setLevel(code, keyOf(req), value, customIn(query)),
    'POST rooms/:code/next/:value': (req, code, value) =>
      rooms.next(code, keyOf(req), Number(value)),
    'POST rooms/:code/replay/:value': (req, code, value) =>
      rooms.replay(code, keyOf(req), Number(value)),
    'POST rooms/:code/give_up/:value': (req, code, value) =>
      rooms.giveUp(code, keyOf(req), Number(value)),
    'POST rooms/:code/hint/:value/:before': (req, code, value, field) =>
      rooms.hint(code, keyOf(req), Number(value), field),
    'POST rooms/:code/guess/:value/:before': (req, code, value, before, query) =>
      rooms.guess(
        code,
        keyOf(req),
        Number(value),
        Number(before),
        Array.from(query, ([field, value]) => ({ field, value })),
      ),
  };

  function run(req, { pathname, searchParams }) {
    if (isTooLarge(req)) throw new GameError('too_large');
    const parts = pathname.split('/').slice(2); // without /api/
    const route = parts.map((part, i) => NAMES[i] ?? part).join('/');
    const action = actions[`${req.method} ${route}`];
    if (!action) throw new GameError('not_found');

    const visitor = visitorOf(req);
    if (mistakes.spent(visitor)) throw new GameError('too_many_tries');
    try {
      return action(req, parts[1], parts[3], parts[4], searchParams);
    } catch (error) {
      if (WRONG.has(error.message)) mistakes.spend(visitor);
      throw error;
    }
  }

  /** @returns {{status: number, data: object}} */
  return function answer(req, url) {
    try {
      return { status: 200, data: run(req, url) };
    } catch (error) {
      if (!(error instanceof GameError)) throw error;
      return { status: ERRORS[error.message], data: { error: error.message } };
    }
  };
}
