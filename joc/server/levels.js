/**
 * The level of each work, by its id, from the archive's index (scripts/particio.py has its format).
 * The easy ones are those that the archive's author chose by hand, and the most important ones of
 * the most important composers. In the medium level, the archive gives them some importance.
 */
export function levelsOf({ camps, compositors, obres }) {
  const [ID, COMPOSER, AUTOMATIC, IMPORTANCE] = ['id', 'c', 'auto', 'imp'].map((name) =>
    camps.indexOf(name),
  );
  // The zeros at the end of a row are left out
  const levelOf = ({ [AUTOMATIC]: automatic, [IMPORTANCE]: importance = 0 }, composer) => {
    if (!automatic || (importance >= 2 && composer.imp >= 2)) return 'easy';
    return importance ? 'medium' : 'hard';
  };
  return new Map(
    obres.map((row) => {
      const composer = compositors[row[COMPOSER]];
      const id = row[ID].startsWith('=') ? row[ID].slice(1) : `${composer.id}-${row[ID]}`;
      return [id, levelOf(row, composer)];
    }),
  );
}
