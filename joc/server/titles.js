/**
 * What a phone needs to search for a work, in few bytes. The works with most recordings go first,
 * because they are the best known, and the search shows them in this order.
 */
export function listTitles(pieces) {
  const composers = [...new Set(pieces.map(({ recordings }) => recordings[0].answer.composer))];
  const works = pieces
    .toSorted((a, b) => b.recordings.length - a.recordings.length)
    .map(({ id, recordings: [{ answer }] }) => {
      const { composer, title, catalogue } = answer;
      const english = title.en === title.ca ? '' : title.en;
      return [id, composers.indexOf(composer), title.ca, english, catalogue];
    });
  return { composers, works };
}
