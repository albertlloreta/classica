# Endevina l'obra / Guess the piece

[Català](#català) · [English](#english)

## Català

Un petit servidor de Node per al joc «Endevina l'obra». Serveix la web, també la versió anglesa a `/en/`, i acollirà l'API del joc. No té dependències. La configuració de Cloudflare (`src/worker.js`, `wrangler.jsonc`) no canvia.

```sh
cd joc
npm start     # http://localhost:5000/ i http://localhost:5000/en/
npm test
```

Cal Node 22 o posterior. Les comprovacions s'expliquen a la secció en anglès, i GitHub les passa a cada «pull request». La cobertura de les proves i la de mutacions han de ser sempre del 100 %. Per desplegar-lo a Dokku, vegeu les ordres de la secció en anglès. Només hi pot haver un procés web, perquè les partides es desaran a la memòria.

En servir les pàgines, aquesta còpia no envia visites a les estadístiques de la web original, enllaça amb el codi font d'aquesta bifurcació i demana als cercadors que no la indexin.

## English

A small Node server for the "Guess the Piece" game. It serves the site, including the English version at `/en/`, and will host the game's API. It has no dependencies.

The Cloudflare setup (`src/worker.js`, `wrangler.jsonc`) is unchanged.

### Run it locally

Needs Node 22 or later.

```sh
cd joc
npm start     # http://localhost:5000/ and http://localhost:5000/en/
npm test
```

Use `PORT=8080 npm start` for another port. On a Mac, AirPlay Receiver may already be using port 5000.

### Check your changes

```sh
npm ci                                  # once, installs the development tools
npx playwright install chromium         # once, for the browser tests

npm run coverage        # unit tests (Vitest); every line and branch must be covered
npm run mutation        # mutation testing (Stryker); every mutant must be caught
npm run test:browser    # opens the site in a browser, in Catalan and English (Playwright)
npm run format          # fixes the formatting (Prettier)
npm run lint            # finds likely mistakes (ESLint)
```

Test coverage and mutation coverage must both stay at 100%. If a mutant changes nothing that a test could notice, first try to simplify the code. If that isn't possible, use a `// Stryker disable next-line` comment that says why.

GitHub runs the same checks on every pull request. The workflows in `.github/workflows` are modelled on [ucsb-cs156/workflows](https://github.com/ucsb-cs156/workflows) and keep its numbers. The coverage and mutation reports can be downloaded from each run.

### Run it with Docker

From the top folder of the repository:

```sh
docker build -t classica-game .
docker run --rm -e PORT=5000 -p 8080:5000 classica-game     # http://localhost:8080/
```

### Deploy to Dokku

On the server, using your own app name and domain:

```sh
dokku apps:create classica
dokku domains:set classica classica.example.org
```

On your computer:

```sh
git remote add dokku dokku@your-server:classica
git push dokku main
```

The first branch pushed becomes the app's deploy branch. For HTTPS, install the [dokku-letsencrypt](https://github.com/dokku/dokku-letsencrypt) plugin and follow its instructions.

**Run only one web process.** Games will be kept in memory, so two processes would not see each other's games, and a deploy or restart will end any game in progress. `app.json` sets this.

### What differs from the original site

These changes are made as pages are served. The site's files stay as they are.

- Visits are not reported to the original site's statistics.
- Links to the source code point to this fork. Set `SOURCE_URL` to change that.
- Search engines are asked not to index this copy.

Link previews for `/en/` pages are in Catalan, because the translated titles and descriptions are added by the Cloudflare Worker.
