// What can go wrong, and its HTTP status. The server sends only the code: each page shows it in
// its own language (web/messages.js).
export const ERRORS = {
  not_found: 404,
  room_not_found: 404,
  wrong_key: 403,
  room_full: 409,
  too_large: 413,
  too_many_tries: 429,
  too_many_rooms: 503,
};
