# "Name That Tune" — Implementation Notes

How the game described in [game_design.md](game_design.md) can be built on the
code and data already in this repository.

**MVP constraints adopted:** single player only; all state in the browser's
`localStorage`; therefore a **pure static site** (HTML + JS + the JSON already in
`dades/`), with no server code. It should live at `/joc/` on the same origin as the
main site so it can fetch `../dades/…` directly, exactly as `/radio/` does today.

---

## 1. Data available per piece (schema)

The archive is split into a light index loaded at startup and per‑composer detail
files loaded on demand. Both are produced by
[scripts/particio.py](../../scripts/particio.py), whose docstring is the
authoritative schema; what follows is a summary oriented to the game.

### 1.1 `dades/index.json` (≈4.5 MB, one request at startup)

```
{
  camps:        ["id","c","titol","cat","any","aprox","genere","ins","af","auto","wd","imp","recull_ordre","v","recull","sencer","atr","e"],
  camps_v:      ["sufix","durada","interp","dor","any","segell","reed","afegit"],
  compositors:  [ {id, nom, curt, neix, mor, lloc, wd, e, t, imp, dona?, nou?}, … ],   // 287
  instruments:  [ 16 names ],
  territoris:   [ 13 names ],
  generes:      [ null, 14 names ],          // index 0 = none
  af:           [ null, "ma","wd","imslp","ed","wp","cat" ],
  segells:      [ null, label names… ],
  interprets:   [ [id, nom, rols?, k?], … ],
  reculls:      [ null, {id, nom, anys, segle, t, e, obres, wd}, … ],  // medieval/renaissance collections
  alias:        { oldWorkId: newWorkId },
  obres:        [ row, … ]                   // 28,996 rows, positional per `camps`; trailing 0s omitted
}
```

**Work row** (positional, per `camps`):

| Field | Meaning | Game use |
|---|---|---|
| `id` | short id; full id = `compositor.id + '-' + id`, or `id` without leading `=` | unique key |
| `c` | index into `compositors` | **Composer** |
| `titol` | title (Catalan; English via `i18n/titols-en.json`) | Work label |
| `cat` | catalogue no. ("BWV 988", "Op. 74") or 0 | Work label, reveal |
| `any`, `aprox` | year, approximate flag | reveal / timeline mode |
| `genere` | index into `generes` | **Genre** |
| `ins` | list of indices into `instruments` (or 0) | **Instrument(s)** |
| `imp` | importance 0–3 | **difficulty pool** |
| `v` | list of **version rows** (recordings) | clip source |
| `recull`, `sencer`, `atr`, `e` | collection data for anonymous works | edge‑case handling |

**Version row** (positional, per `camps_v`):

| Field | Meaning | Game use |
|---|---|---|
| `sufix` | version id suffix; full = `workId + '-' + sufix` | identifies recording |
| `durada` | total duration in seconds | — (track durations are in the detail file) |
| `interp` | indices into `interprets` | reveal |
| `dor` | Diapason d'Or issue (e.g. `"A2010"`) or 0 | reveal, themed pool |
| `any`, `segell` | recording year, label index | reveal |

**Composer object** supplies the attributes the work inherits:

| Field | Meaning |
|---|---|
| `e` | **Period**: `medieval` · `renaixement` · `barroc` · `classicisme` · `romanticisme` · `tarda` · `segle-xx` |
| `t` | **Territory**: index into `territoris` (0 = Països Catalans) |
| `dona` | 1 = woman composer |
| `neix`, `mor`, `lloc`, `wd` | reveal card |

### 1.2 `dades/c/<composer>.json` (detail, one request per composer, on demand)

```
{ "<shortWorkId>": { text, movs:[…], grav:[ recording, … ] }, … }
```

Each **recording** (`grav`):

```
{ font:"yt"|"ia", id, any, interp:[{id,nom,rol}], segell?, dor?, nota, enllac,
  pistes:[ track, … ] }
```

Each **track** (`pistes[i]`):

| `font` | fields | count |
|---|---|---|
| `yt` | `v` = YouTube video id, `s` = seconds, `m` = movement index (−1 = whole work) | 21,908 recordings |
| `ia` | `u` = archive.org MP3 URL, `s`, `m` | 89 recordings |

### 1.3 Versioning / caching

`dades/versio.json` = `{ index: hash, c: { composer: hash } }`. The site requests
`index.json?v=<hash>` and `c/<id>.json?v=<hash>` so the browser can cache them
indefinitely. The game should do the same (see `app.js` ≈ line 539 and `detall()`).

### 1.4 A flattened "quiz item" view

For the game it is convenient to normalise a chosen work into one object:

```js
{
  workId: 'bach-goldberg', title, cat, year,
  composer: { id:'bach', nom, curt, e:'barroc', t:5, dona:0, neix, mor },
  genre: 'Teclat', genreIdx: 1,
  instruments: [0],               // indices
  imp: 3,
  recording: { id, font:'yt', any, segell, interp:[…], dor },
  track:     { v:'3D5YyA-U-Cs', s:187, m:0, movName:'Ària' }
}
```

The `desplega()` function in [app.js](../../app.js) (≈ line 507) already performs
most of this reconstruction from the positional rows; the game can reuse it
verbatim or copy the ~15 lines.

---

## 2. Selecting a random piece and retrieving its metadata

### 2.1 Build the eligible pool (once, after loading `index.json`)

```js
const ix = await (await fetch(`../dades/index.json?v=${ver.index}`)).json();
const D  = desplega(ix);                       // from app.js
const pool = D.obres.filter(o =>
  o.grav.length > 0 &&                         // has at least one recording
  (o.imp ?? 0) >= minImp &&                    // difficulty tier
  !o.recull                                    // MVP: skip anonymous collections
);
```

Optional themed pools are just extra predicates on `o` or `comp(o.c)`:
`comp(o.c).t === 0` (Catalan), `comp(o.c).dona`, `comp(o.c).e === 'barroc'`,
`o.ins.includes(0)` (piano), `o.grav.some(g => g.dor)` (Diapason d'Or).

### 2.2 Draw one

```js
const o = pool[Math.floor(Math.random() * pool.length)];
```

For a reproducible "daily challenge" later, replace `Math.random` with a seeded
PRNG (e.g. mulberry32 seeded from the date string).

Avoid repeats within a session by keeping a `Set` of used `workId`s in state.

### 2.3 Load the detail and pick a recording + track

```js
const det = await (await fetch(`../dades/c/${o.c}.json?v=${ver.c[o.c]}`)).json();
const x   = det[o.id.startsWith(o.c + '-') ? o.id.slice(o.c.length + 1) : o.id];
// x.grav[i].id matches o.grav[i].id — same logic as detall() in app.js
const recs  = x.grav.filter(g => g.pistes?.length);
const rec   = recs[Math.floor(Math.random() * recs.length)];
const track = rec.pistes[Math.floor(Math.random() * rec.pistes.length)];
```

Reasons to filter tracks: skip very short tracks (`s < 20`) and, for Easy mode,
prefer `m === 0` or `m === -1` (the opening).

### 2.4 Unique identifiers

- **Work**: `o.id` (e.g. `bach-goldberg`). Links back to the site as `/#/obra/<id>`.
- **Recording**: `rec.id` (e.g. `goldberg-glenn-gould`); the site's player links
  as `#<g.k>` but the stable id is `rec.id`.
- **Track**: `(rec.id, trackIndex)` — or just the YouTube `v` / archive `u`.

Store `{workId, recId, trackIndex, startSeconds}` in the round state so a round
can be reconstructed (for a "replay this round" or a shareable result).

---

## 3. Playing the clip

### 3.1 Sources

| `font` | player | how the site does it |
|---|---|---|
| `yt` (99.6 %) | YouTube IFrame API, hidden/tiny iframe, `host: youtube-nocookie.com` | `tocaYT()` in app.js ≈ line 428; `radio/radio.js` ≈ line 62 |
| `ia` (0.4 %) | `<audio>` element with `src = track.u` | `toca()` in app.js ≈ line 417 |

For the MVP it is acceptable to **drop `ia` tracks entirely** (89 recordings) and
support only YouTube. That removes a whole code path. Alternatively keep both: the
`ara.g.font === 'ia' ? au : yt` switch in app.js is small.

### 3.2 From the beginning vs. a random start

The YouTube API takes a start offset directly:

```js
yt.loadVideoById({ videoId: track.v, startSeconds: start });
```

This is exactly what [radio/radio.js](../../radio/radio.js) line 62 and
[radio/mini.js](../../radio/mini.js) line 62 do to join the radio stream mid‑track.
For `<audio>` set `au.currentTime = start` after `loadedmetadata`.

Random start, leaving at least 5 s of playback:

```js
const start = randomStart
  ? Math.floor(Math.random() * Math.max(0, track.s - 5))
  : 0;
```

`track.s` is the stored duration; `yt.getDuration()` can refine it after load (the
site uses `|| p.s` as a fallback — see `durada()` in app.js ≈ line 456).

### 3.3 Hiding the answer

The YouTube iframe shows the video title/thumbnail, which would reveal the answer.
Mitigations, cheapest first:

1. Make the iframe 1×1 px or `visibility:hidden` and keep `controls:0` (the site
   already uses 200×200 with `controls:0`). Note: YouTube's terms require the
   player to be visible — a tiny but visible player is the usual compromise; the
   site's radio does this already.
2. Cover it with an opaque overlay (the game's own stopwatch/progress UI).
3. On reveal, show the player at normal size with a link "Open on YouTube".

### 3.4 Round timing and the player lifecycle

- Start the round timer on `onStateChange(e.data === 1)` (PLAYING), not on
  `loadVideoById`, so buffering time isn't charged to the player.
- `onError` → draw a different track/recording and restart the round (the site's
  `falla()` does a similar "try the next part" fallback, ≈ line 436).
- Preload: create the `YT.Player` once at game start (requires a user gesture
  on mobile — "Start game" button), then call `loadVideoById` per round. This is
  the `ytLlest`/`API` promise pattern in app.js lines 401–435.

### 3.5 Reuse vs. copy

[app.js](../../app.js) is a single large file with page routing, so importing it
wholesale would bring the whole site. Recommended approach: copy the following
into `joc/joc.js` (they are small and self‑contained):

- `net()` (accent‑/case‑insensitive normaliser, app.js line 4) — for the type‑ahead
- `desplega()` and `idSencer()` (≈ lines 505–517)
- the YouTube bootstrap: `API`, `carregaAPI()`, `tocaYT()` (≈ lines 401–435)

And reference **as‑is**:

- [i18n.js](../../i18n.js) — `LANG`, `t()`, `titolsEn()`, `enObra()`, `enComp()` for
  English titles/names
- `i18n/titols-en.json`, `i18n/movs-en.json`

---

## 4. The answer form (type‑ahead + cross‑filtering)

The site's search box (app.js ≈ line 483) already implements the matching rule
the game needs: split the query into words with `net()`, keep entries where every
word is a substring of the normalised name, show the first 12.

For the game, hold four candidate lists in memory and derive the visible options
from the current constraints:

```js
const C = { period:null, genre:null, instrument:null, composer:null };
const worksVisible = D.obres.filter(o =>
  (!C.composer   || o.c === C.composer) &&
  (!C.period     || comp(o.c).e === C.period) &&
  (!C.genre      || o.genere === C.genre) &&
  (!C.instrument || o.ins.includes(C.instrument)));
const composersVisible = new Set(worksVisible.map(o => o.c));
const periodsVisible   = new Set([...composersVisible].map(c => comp(c).e));
// genres/instruments likewise from worksVisible
```

With 29 k works this filter runs in well under a millisecond, so it can be
recomputed on every keystroke; no index structure is needed.

Order of the Work list: by `comp(o.c).curt`, then `-(o.imp ?? 0)`, then `o.titol`.
Each option renders `titol` + (`cat` ? ` · ${cat}` : '').

---

## 5. Scoring and round logic

Pure functions, no DOM:

```js
const BASE = { period:10, genre:10, instrument:10, composer:30, work:100 };
const GUESS_MULT = [1.0, 0.6, 0.3];
const timeMult = (t, T) => 1 + Math.max(0, 1 - t / T);
const PENALTY = 5;

function scoreGuess(answer, guess, round) {           // round = {t, g, awarded:Set}
  let pts = 0, fb = {};
  for (const f of Object.keys(BASE)) {
    if (guess[f] == null) { fb[f] = 'empty'; continue; }
    const ok = f === 'instrument' ? answer.instruments.includes(guess[f]) : answer[f] === guess[f];
    fb[f] = ok ? 'ok' : 'wrong';
    if (ok && !round.awarded.has(f)) { round.awarded.add(f); pts += BASE[f] * timeMult(round.t, round.T) * GUESS_MULT[round.g]; }
    if (!ok) pts -= PENALTY;
  }
  return { pts: Math.max(0, Math.round(pts)), fb, done: fb.work === 'ok' };
}
```

Keep this in its own file (`joc/puntuacio.js`) so it can be unit‑tested in Node
without a browser.

---

## 6. State and persistence (`localStorage`)

Everything is client‑side; a single JSON blob under one key is enough:

```js
const KEY = 'joc.v1';
state = {
  settings: { difficulty:'normal', randomStart:true, rounds:10, guesses:3, seconds:90, lang },
  game:     { rounds:[ {workId, recId, track, start, guesses:[…], pts} ], current:0, total }  // in progress
  history:  [ {date, total, difficulty, nick} ],   // local high‑score table, keep top 50
  seen:     [ workId, … ]                          // avoid repeats across sessions (cap ~500)
};
```

- Save after every guess so a page reload resumes the game.
- `localStorage` is ~5 MB per origin; the state above is a few KB.
- Do **not** cache `index.json` in `localStorage` (4.5 MB) — the HTTP cache with
  `?v=hash` already handles it.

The existing site uses `localStorage.nivell` for a UI preference (app.js ≈ line
478); the game should namespace its key (`joc.*`) to avoid collisions.

---

## 7. File layout and deployment

```
joc/
  index.html          — game shell; <script src="../i18n.js">, <script src="../i18n/en-joc.js">, <script src="joc.js">
  joc.js              — data load, round flow, player, answer form
  puntuacio.js        — scoring (pure)
  joc.css
  disseny/            — these documents
```

Deployment needs no changes: [desplega.sh](../../desplega.sh) rsyncs the tree into
`dist/` and the Worker serves static assets, so `/joc/` is picked up
automatically (it excludes only `wrangler.jsonc`, dotfiles and a few data files).
The English version is reachable at `/en/joc/` via the existing `LANG` detection
in [i18n.js](../../i18n.js). For local development, `python3 -m http.server` from
the repo root and open `http://localhost:8000/joc/` (needed because `fetch` and
the YouTube API don't work from `file://`).

---

## 8. Build order for the MVP (standalone `/joc/` variant)

1. `index.html` + `joc.js`: load `versio.json` → `index.json`, build pool, draw a
   work, load composer detail, play a random track from the start. Reveal button
   shows the answer card. *(Proves data + player.)*
2. Add the Composer and Work combo boxes with `net()`‑based filtering and the
   composer→work cross‑filter. Guess button + `scoreGuess` with guess multiplier
   only. *(Playable.)*
3. Stopwatch, time multiplier, guess limit, time limit, random start toggle.
4. 10‑round game loop, running total, local high‑score table in `localStorage`,
   resume after reload.
5. Period / Genre / Instrument fields and full cross‑filtering; difficulty tiers.
6. Catalan/English strings via `t()`; English work titles via `titolsEn()`.

Hot‑seat multiplayer, server leaderboard, daily challenge and the other
variations in the design document all layer on top without changing the data
or player code.

---

## 9. "Guess the piece" as a third radio tab (chosen first build)

Design §9 puts the game inside `/radio/` next to *Emissió comuna* and *A mida*.
This section maps that onto the radio code. The short version: **the custom radio
(`MidaNucli`) already does 80 % of the work** — catalogue, filter panel, composer
type‑ahead, random draw with no‑repeat, and playback — and the game is a second
consumer of it with different semantics for the same controls.

### 9.1 Files involved

| File | Role today | Change for the game |
|---|---|---|
| [radio/index.html](../../radio/index.html) | tabs, now‑playing block, player | add 3rd tab button `data-m="joc"`, a `<section id="joc" hidden>` for the guess panel, and `<script src="joc.js">` |
| [radio/radio.js](../../radio/radio.js) | clock, `pinta()`, `toca()`, YouTube player, `MODE` | add `MODE==='joc'` branches where `MODE==='mida'` is tested (`espera`, `toca`, `sintonitza`, `seguent`, `para`, `batec`) — about six one‑line additions |
| [radio/mida-nucli.js](../../radio/mida-nucli.js) | `MidaNucli(base)`: catalogue, `tria()`, `pinta()`, `lliga()`, `propera()` | reused unchanged; the game instantiates its own `MidaNucli('')` so its filter set `F` is independent of the custom radio's |
| [radio/mida.js](../../radio/mida.js) | the *A mida* tab controller | template for a new `radio/joc.js` (same shape: `mode()`, `comença()`, `obre()`, `seguent()`, `atura()`, `batec()`) |
| [radio/cataleg.json](../../radio/cataleg.json) (517 KB) | playable works, positional rows | **needs titles** — see 9.3 |
| [radio/p/NN.json](../../radio/p/) (64 × ~145 KB) | titles, movements, versions, tracks for row `n` (`NN = n % 64`) | unchanged |
| [scripts/radio-graella.py](../../scripts/radio-graella.py) | builds the above | emit a titles file (9.3) |
| [i18n/en-radio.js](../../i18n/en-radio.js) | English strings for the radio | add `i18n/en-joc.js` with the new keys (Catalan key → English) |
| [radio/radio.css](../../radio/radio.css) | | a few rules: masked state, locked/struck chips, score line |

The `joc/` folder keeps the design docs; game code lives beside the radio code
it depends on (`radio/joc.js`, `radio/joc.css`).

### 9.2 Data the game needs per round

`MidaNucli.propera()` already returns everything the player and reveal need:

```js
{ i:'m:3', o:{titol,cat,any,movs,c,id,k,v}, g:{interp,segell,any,dor}, c:[id,nom,curt,neix,mor,etapa,territori,dona], P:[[videoId,secs,movIdx,movName],…], tot }
```

Genre and instruments are **not** in that object (the radio never shows them) but
are in the catalogue row: `CAT.obres[n]` = `[compositor, genere, ins[], durada,
dor, any, etapa?, territori?, recull?]`. `propera()` returns `n` only inside
`i`; the game needs the row index, so either extend `propera()` to include `n` in
its result (one‑word change, backwards compatible) or look up `CAT.k.indexOf(o.k)`.

The **answer** for grading is then:

```js
answer = { n, work:o.id, composer:c[0], period:c[5] /* or CAT.etapes[row[6]] for Anònim */,
           genre:row[1], instruments:new Set(row[2]) }
```

### 9.3 Work titles for the *Obra* search box

`cataleg.json` has no titles — they live in the 64 `p/NN.json` files, partitioned
by `n % 64`, so a composer's works are spread across all 64 files. A title
type‑ahead over the whole catalogue therefore needs a new, small file:

```
radio/titols.json  = [[titol, cat], …]   // parallel to cataleg.obres; ~14,800 rows, ≈ 500 KB
```

Generated by `radio-graella.py` next to `cataleg.json` (the data is already in
hand there: `fitxa(i)` gives `titol` and `cat`). For English, titles are mapped
through `titolsEn()` → `i18n/titols-en.json` as the radio already does for the
now‑playing card.

The search is the same algorithm as the composer type‑ahead in `MidaNucli.lliga()`
(`net()`‑normalised words, every word must match), restricted to rows that pass
the current confirmed filters, showing ~8 results with composer short name and
catalogue number.

Alternative without a build change: load `dades/index.json` (4.5 MB) for titles.
Works, but defeats the point of the light radio catalogue.

### 9.4 Grading and narrowing with `tria()`

The custom radio's `tria()` computes the set of catalogue rows matching the
filter set `F` (`ep`, `c`, `ins`, `gen` as Sets). The game drives the *same*
function with its own `F`:

1. On **Endevina**, read the player's current `F` into a guess
   `{period, composer, instruments[], genre, work}`.
2. Grade each field against `answer`. Correct → add to `confirmed`; wrong → add
   to `struck[field]` and remove from `F`.
3. Rebuild `F` from `confirmed` only, call `tria()` → the set of still‑possible
   rows. Its size is the "N obres" counter.
4. Re‑render the panel with:
   - period buttons: locked if confirmed; `disabled` if struck or if no row in the
     possible set has that period;
   - composer type‑ahead: candidates = composers appearing in the possible set,
     minus `struck.c`;
   - instrument/genre selects: options = values appearing in the possible set,
     minus struck;
   - *Obra* search: rows in the possible set, minus `struck.work`.

Period is implied by composer: when the composer is confirmed, set
`confirmed.period = c[5]` as well (for Anònim works use the row's own `etapa`).

### 9.5 Masking the answer while the clip plays

`pinta(e)` in radio.js writes the answer into the DOM in several places, all of
which leak. In `MODE==='joc'` the game must **not** call `pinta()` until the
reveal, and must neutralise:

| Leak | Where | Mask |
|---|---|---|
| composer, dates, period | `#comp` | "?" |
| title, movement | `#tit`, `#mov` | "?" (movement count "Part 2 of 4" is fine to show) |
| performers, label, year | `#int` | hidden |
| Diapason d'Or badge | `#dor` | hidden |
| link to work page | `#r-fitxa` | hidden |
| **page colour theme** | `document.body.className = 'rd-pag e-<etapa>'` — [etapes.css](../../etapes.css) colours the page by period | keep `rd-pag` only |
| **browser tab title** | `document.title = '<title> · Ràdio · Cecília'` | "Endevina l'obra · Cecília" |
| **lock‑screen / media keys** | `navigator.mediaSession.metadata` | title "Endevina l'obra", artist "Cecília" |
| **YouTube iframe** shows the video title and thumbnail | `#yt`, 320×320 visible | cover with an opaque overlay (a "?" card) in `.rd-video`; shrink is also possible but YouTube's terms expect a visible player, and the radio already relies on it being visible |

On reveal, call the normal `pinta(e)` + `pintaMov(k)` and remove the overlay.

### 9.6 Round flow in `radio/joc.js`

```
mode('joc')      → show #joc panel; load catalogue (M.carrega()); render masked block
comença()        → e = await propera(); answer = …; actual = e; MODE='joc'; toca(0,0) [or random (k,off)]
                   (do NOT pinta(e)); render guess panel with empty F; guesses = 0
endevina()       → guess = readF(); guesses++; grade → confirmed/struck
                   if guess.work === answer.work → reveal(points = 11 - guesses)
                   else if guesses === 10 → reveal(0)
                   else narrow + re-render
reveal(points)   → pinta(actual); pintaMov(kAra); remove overlay; total += points; save; show «Següent»
seguent()        → comença()
atura()/batec()  → same as Mida (keep progress bar and sleep timer behaviour; or hide the sleep timer in this mode)
```

Random start (design §6): `toca(k, off)` already accepts a track index and an
offset, so `k = randomInt(P.length)`, `off = randomInt(max(0, P[k][1] - 5))`.

### 9.7 Choosing a piece that will actually play

Observed in the shared broadcast: *"This work cannot be played here. The radio
resumes at 13:38."* — the YouTube IFrame API raised `onError` for a track.

**Why it happens.** The build checks embeddability from the build machine
(yt‑dlp's `playable_in_embed` and YouTube's oEmbed endpoint, see
[scripts/busca-obres.py](../../scripts/busca-obres.py#L84-L88) and
[scripts/comprova.py](../../scripts/comprova.py)). Those checks are made from one
country. Label recordings on YouTube are frequently **geo‑restricted**: a video
embeddable in Spain may be blocked in the US, or vice versa. The IFrame API
reports this at play time as error **150** (sometimes 101); removed/private
videos give **100**. So the catalogue is correct for the build location and
wrong for some listeners elsewhere — this cannot be fixed at build time.

**What can be done client‑side.** The user's guess (licensing by location) is
right, and the only authoritative test is the viewer's own browser asking
YouTube. Three layers, cheapest first:

1. **Remember failures.** radio.js already keeps `falla = new Set` of video ids
   that errored this session. Persist it in `localStorage` (`radioFalla`, with a
   timestamp, expire after ~30 days) and have the game's `propera()` loop skip
   works whose chosen version contains a known‑bad video. Costs nothing; each
   video fails at most once per browser.

2. **oEmbed probe (fast, partial).** `https://www.youtube.com/oembed?format=json&url=…`
   sends `Access-Control-Allow-Origin` for this site's origin (verified with
   curl), so the page can `fetch()` it: 200 = exists and embeddable, 400/401/404 =
   not. ~100–300 ms. It catches removed, private and embed‑disabled videos, but
   **not** geo‑blocks — oEmbed answers the same everywhere. Useful as a filter,
   not sufficient alone.

3. **Hidden probe player (authoritative).** Create a second `YT.Player` in a 1×1
   hidden div, muted. For the next candidate, `loadVideoById(videoId)` and wait
   for `onStateChange` to reach PLAYING (1) or `onError`; then `stopVideo()`.
   Typically 0.5–2 s. Because the game controls the order (unlike the shared
   broadcast, which cannot skip), it can **pre‑draw the next round while the
   current one plays** and have a verified piece ready before the player presses
   *Següent*. Notes:
   - muted autoplay is allowed without a user gesture, so the probe can run in
     the background;
   - a geo‑blocked video fails on the probe exactly as it would in the real
     player, which is the point;
   - verify every track of the chosen version if the whole work should be
     playable (the custom radio's rule), or just the track that will be heard
     first if the game plays a single excerpt;
   - keep the probe sequential (one video at a time) to avoid hammering YouTube.

Proposed pipeline for `propera()` in game mode:

```
draw n  → skip if any track in falla (layer 1)
        → oEmbed check on the first track (layer 2); on failure add to falla, redraw
        → probe player load (layer 3); on error add to falla, redraw
        → return e  (ready; buffer one round ahead)
```

With the probe in place the game should essentially never show the "cannot be
played here" message; the first round of a session is the only one the user may
have to wait for (show "Preparant la primera obra…").

**Optional, longer term.** The failures collected by layer 1 could be POSTed to
the existing Cloudflare Worker ([src/worker.js](../../src/worker.js)) with the
visitor's country (Cloudflare provides `request.cf.country`), building a
per‑country block list that the build could later consult. Out of scope for a
static MVP, but the data would be cheap to gather.

### 9.8 Scoring and persistence

Points: `11 - guesses` on a correct work guess, else 0 (design §9.3).

```js
localStorage.joc = JSON.stringify({ total, rondes:[{work, punts, intents}], millors:[…top 20…] })
```

Also persist `confirmed`/`struck`/`guesses` of the current round so a reload
resumes mid‑round (same `desa()`/`recupera()` idea as `radioMidaTria`).

### 9.9 Strings (Catalan keys, English values in `i18n/en-joc.js`)

```
'Endevina l\'obra':'Guess the piece',  'Endevina':'Guess',  'Següent':'Next',
'Intent {0} de {1}':'Guess {0} of {1}',  'Punts: {0}':'Points: {0}',
'Obra':'Work',  'Cerca el títol de l\'obra':'Search the work title',
'Preparant la primera obra…':'Preparing the first piece…',
'{0} obres possibles':'{0} possible works',  'Encertat!':'Correct!',
'Era: {0}':'It was: {0}',  'Encara no':'Not yet',
```

Vocabulary (periods, genres, instruments) is already translated via
[i18n/en-vocab.js](../../i18n/en-vocab.js) and [linia.js](../../linia.js) `ETAPES`.

### 9.10 Build order

1. Tab + empty panel + masked now‑playing block; a *Següent* button that draws and
   plays a verified piece (9.6 + 9.7 layers 1–3). *(Proves masking and
   playability.)*
2. `radio/titols.json` from `radio-graella.py`; *Obra* type‑ahead; *Endevina*
   grading on work only; reveal with the two extra lines (genre, instruments).
   *(Playable.)*
3. Period / composer / instrument / genre grading, confirmed/struck rendering,
   narrowing via `tria()`.
4. Score, `localStorage`, resume, local high scores.
5. `i18n/en-joc.js`; English pass.
