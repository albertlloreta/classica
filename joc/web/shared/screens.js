// What the laptop can be doing, as it tells the server, which tells the phones
export const SILENT = 'silent'; // nobody has turned its sound on
export const READY = 'ready'; // it can play, but nothing sounds yet
export const PLAYING = 'playing';
export const MUTED = 'muted'; // the video plays, but without sound
export const HIDDEN = 'hidden'; // the page is behind another one, and YouTube wants it seen
export const FAILED = 'failed'; // this piece can't be played there

export const SCREENS = new Set([SILENT, READY, PLAYING, MUTED, HIDDEN, FAILED]);
