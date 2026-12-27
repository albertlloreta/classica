# Endevina l'obra / Guess the piece

[Català](#català) · [English](#english)

## Català

Un petit servidor de Node per al joc «Endevina l'obra». Serveix la web, també la versió anglesa a `/en/`, i també l'API del joc. No té dependències. La configuració de Cloudflare (`construeix.sh`, `wrangler.jsonc`) només deixa fora el joc.

### Executar-lo en local

Cal Node 22 o posterior. No cal instal·lar res més. Des de la carpeta principal del repositori:

```sh
cd joc && PORT=8080 npm start
```

| Pàgina | Català | Anglès |
|---|---|---|
| Joc, a l'ordinador | http://localhost:8080/joc/ | http://localhost:8080/en/joc/ |
| Joc, al mòbil | http://localhost:8080/joc/jugar/ | http://localhost:8080/en/joc/jugar/ |
| Web | http://localhost:8080/ | http://localhost:8080/en/ |

Per aturar-lo, premeu Ctrl+C. Sense `PORT`, fa servir el port 5000, que al Mac sol estar ocupat pel receptor d'AirPlay.

**Des del mòbil:** obriu el joc a l'ordinador i escanegeu el codi QR, que ja porta l'adreça de l'ordinador a la xarxa. Si no funciona, busqueu l'adreça Wi-Fi de l'ordinador en una altra finestra del terminal, amb el servidor en marxa. Al Mac:

```sh
ipconfig getifaddr en0
```

Si surt `192.168.1.20`, per exemple, obriu `http://192.168.1.20:8080/joc/jugar/` al mòbil. Si no surt res, proveu `en1` en lloc d'`en0`. El mòbil ha de ser a la mateixa xarxa Wi-Fi. Les xarxes de campus o de convidats sovint no deixen que els aparells es connectin entre ells.

Hi podeu jugar sols o en grup, amb un ordinador i un mòbil per persona, cadascú en el seu idioma. Uniu-vos-hi amb el codi QR o escrivint el codi, escolteu l'obra i proveu d'endevinar-la en 10 intents. Una partida té 10 obres. A l'ordinador es tria la dificultat: fàcil (unes 225 obres molt conegudes), mitjà (unes 970) o difícil (més de 14.000).

### Comprovacions i desplegament

Les comprovacions s'expliquen a la secció en anglès, i GitHub les passa a cada «pull request». La cobertura de les proves i la de mutacions han de ser sempre del 100 %. Per desplegar-lo a Dokku, vegeu les ordres de la secció en anglès. Només hi pot haver un procés web, perquè les partides es desen a la memòria.

En servir les pàgines, aquesta còpia no envia visites a les estadístiques de la web original, enllaça amb el codi font d'aquesta bifurcació i demana als cercadors que no la indexin.

## English

A small Node server for the "Guess the Piece" game. It serves the site, including the English version at `/en/`, and the game's API. It has no dependencies.

The Cloudflare setup (`construeix.sh`, `wrangler.jsonc`) only leaves the game out.

### Run it locally

You need Node 22 or later, and nothing else. From the top folder of the repository:

```sh
cd joc && PORT=8080 npm start
```

| Page | Catalan | English |
|---|---|---|
| Game, on the laptop | http://localhost:8080/joc/ | http://localhost:8080/en/joc/ |
| Game, on the phone | http://localhost:8080/joc/jugar/ | http://localhost:8080/en/joc/jugar/ |
| Site | http://localhost:8080/ | http://localhost:8080/en/ |

Press Ctrl+C to stop it. Without `PORT` it uses port 5000, which AirPlay Receiver usually occupies on a Mac.

While changing the server's code, use `PORT=8080 npm run dev`, which restarts it whenever you save.

**On your phone:** open the game on the laptop and scan the QR code, which already has the laptop's network address. If that doesn't work, find your laptop's Wi-Fi address in a second terminal window, with the server running. On a Mac:

```sh
ipconfig getifaddr en0
```

If that prints `192.168.1.20`, for example, open `http://192.168.1.20:8080/en/joc/jugar/` on your phone. If it prints nothing, try `en1` instead of `en0`. The phone has to be on the same Wi-Fi network, and campus or guest networks often block devices from reaching each other.

Play alone or in a group, with one laptop and a phone for each person, each in their own language. Join by scanning the QR code or typing the code, listen, and try to name the piece in 10 guesses. A game has 10 pieces. Choose the difficulty on the laptop: easy (about 225 well-known pieces), medium (about 970) or hard (more than 14,000).

### Add or change text

Every text is written in Catalan, with its English in `web/en-joc.js`, in the same change. The unit tests fail if either language is missing or a translation is left over. Mark names that stay the same in both with `translate="no"`.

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

### Other people's code

The QR codes are drawn by [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 (MIT licence), copied unchanged to `web/vendor/`.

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

**Run only one web process.** Games are kept in memory, so two processes would not see each other's games, and a deploy or restart ends any game in progress. `app.json` sets this.

### What differs from the original site

These changes are made as pages are served. The site's files stay as they are.

- Visits are not reported to the original site's statistics.
- Links to the source code point to this fork. Set `SOURCE_URL` to change that.
- Search engines are asked not to index this copy.

Link previews for `/en/` pages are in Catalan, because the translated titles and descriptions are added by the Cloudflare Worker.
