// What differs in this copy of the site, changed as files are served. The files stay as they are.

// Visits to this copy must not be counted in the original site's statistics
const STATS = 'https://visites.albert-lloreta.workers.dev';
// The AGPL requires a link to the source of this copy
const UPSTREAM = 'https://github.com/albertlloreta/classica';

export function adapt(html, { english, sourceUrl }) {
  const page = html.replaceAll(STATS, '').replaceAll(UPSTREAM, sourceUrl);
  return english ? page.replace('<html lang="ca"', '<html lang="en"') : page;
}
