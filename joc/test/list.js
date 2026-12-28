// A short list of works, as the server sends it, for the unit tests
export const LIST = {
  composers: ['Txaikovski', 'Bach', 'Anònim'],
  regions: ['Polònia, Ucraïna i Rússia', 'Alemanya'],
  levels: ['easy', 'hard'],
  periods: ['tarda', 'barroc', 'medieval'],
  genres: ['Simfonia', 'Veu', 'Cambra'],
  works: [
    ['t5', 0, 'Simfonia núm. 5', 'Symphony No. 5', 'Op. 64', 0, 0, [0], 0],
    ['t51', 0, 'Simfonia núm. 51', 'Symphony No. 51', '', 0, 0, [0], 0],
    ['missa', 1, 'Missa', 'Mass', 'BWV 232', 1, 1, [1], 0],
    ['trio', 1, 'Trio', '', '', 1, 2, [1], 0],
    ['cant', 2, 'Cant de la Sibil·la', 'Song of the Sibyl', '', 2, 1, [], 0],
    ['cant2', 2, 'Cant de la Sibil·la', 'Another song', '', 2, 1, [], 0],
  ],
};
/** 12 more works by Bach, so that a custom game has enough */
export const MORE = Array.from({ length: 12 }, (_, n) => [
  `b${n}`,
  1,
  `B${n}`,
  '',
  '',
  1,
  0,
  [1],
  1,
]);
export const ENGLISH = { Txaikovski: 'Tchaikovsky' };
