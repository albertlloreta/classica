/**
 * What a phone needs to search for a work and to narrow the choices, in few bytes. The works with
 * most recordings go first, because they are the best known, and the search keeps this order.
 */
export function listTitles(pieces) {
  const lists = {
    composers: [],
    regions: [],
    levels: [],
    periods: [],
    genres: [],
    instruments: [],
  };
  /** The position of a name in its list, where it is added if it is new */
  const place = (list) => (name) => {
    if (!list.includes(name)) list.push(name);
    return list.indexOf(name);
  };
  const works = pieces
    .toSorted((a, b) => b.recordings.length - a.recordings.length)
    .map(({ id, level, recordings: [{ answer }] }) => [
      id,
      place(lists.composers)(answer.composer),
      answer.title.ca,
      answer.title.en === answer.title.ca ? '' : answer.title.en,
      answer.catalogue,
      place(lists.periods)(answer.period),
      place(lists.genres)(answer.genre),
      answer.instruments.map(place(lists.instruments)),
      answer.region.map(place(lists.regions)),
      place(lists.levels)(level),
    ]);
  return { ...lists, works };
}
