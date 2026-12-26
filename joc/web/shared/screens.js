// What the laptop can be doing, as it tells the server, which tells the phones
export const SILENT = 'silent'; // nobody has turned its sound on
export const READY = 'ready'; // it can play, but nothing sounds yet
export const PLAYING = 'playing';
export const FAILED = 'failed'; // this piece can't be played there

export const SCREENS = new Set([SILENT, READY, PLAYING, FAILED]);
