// The players of a game and their scores, in the language of each device
export const nameOf = (t, { name, number }) => name || t('Mòbil {0}', number);

/** Fills a section, or hides it if there is nobody to compare with. `own` is this phone's number */
export function showRanking(section, { round, players }, { t, own }) {
  section.hidden = players.length < 2;
  const ranking = players.toSorted((a, b) => b.total - a.total);
  section.querySelector('ol').replaceChildren(
    ...ranking.map((player) => {
      const texts = [nameOf(t, player), t('Punts: {0}', player.total)];
      if (!player.contact) texts.push(t('sense contacte'));
      else if (round && !player.over) texts.push(t('encara juga'));
      const item = document.createElement('li');
      item.textContent = texts.join(' · ');
      item.value = 1 + players.filter(({ total }) => total > player.total).length; // ties share it
      if (player.number === own) item.setAttribute('aria-current', 'true');
      return item;
    }),
  );
}
