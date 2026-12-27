// Entry point: `node joc/server/index.js`. Kept free of logic, because the unit tests do not load it:
// the browser tests and the Docker check start the server through this file.
import path from 'node:path';
import { createApp } from './app.js';
import { createDraw, indexWorks, loadPieces } from './pieces.js';
import { listTitles } from './titles.js';

const port = Number(process.env.PORT) || 5000; // Dokku sets PORT; 5000 is its own default
const root = path.resolve(import.meta.dirname, '../..');
const sourceUrl = process.env.SOURCE_URL || 'https://github.com/pconrad/classica';

const pieces = loadPieces(root);
const server = createApp({
  root,
  sourceUrl,
  draw: createDraw(pieces),
  works: indexWorks(pieces),
  titles: JSON.stringify(listTitles(pieces)),
});
server.listen(port, () => console.log(`Listening on http://localhost:${port}/`));

// Dokku stops the old container with SIGTERM on every deploy
process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
  server.closeAllConnections();
});
