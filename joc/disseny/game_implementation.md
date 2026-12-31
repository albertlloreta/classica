# "Endevina l'obra" / "Guess the Piece": implementation notes

How to build the game described in [game_design.md](game_design.md).

## 1. Parts

| Part | Where | Job |
|---|---|---|
| Server | `joc/server/` | Serves the site, `/en/` and `/api/`. Chooses pieces, checks guesses, keeps score |
| Laptop page | `joc/web/` → `/joc/`, `/en/joc/` | Shows the code, plays the music |
| Phone page | `joc/web/jugar/` → `/joc/jugar/`, `/en/joc/jugar/` | Joins, controls the game, guesses |
| Shared rules | `joc/web/shared/` | Checking, narrowing and scoring, used by both the server and the phone |

Everything is inside `joc/`, so the original site and radio stay as they are. It runs as one Node app that needs no packages at run time, with a `Dockerfile` for Dokku. The Cloudflare setup isn't affected, but the game doesn't run there.

## 2. Languages

- `/joc/` is Catalan and `/en/joc/` is English, using the site's [i18n.js](../../i18n.js). The Catalan text is the key: `t('Endevina')`.
- English text goes in `joc/web/en-joc.js`, in the same change as the Catalan.
- **The server never sends text for display.** It sends codes and ids, such as `room_not_found`, a composer id or a genre name, and each page shows them in its own language. This is what lets devices in different languages share a game.
- Periods already have translations in `i18n/en-vistes.js`, and genres, instruments and composers in `i18n/en-vocab.js`. Both pages load these files. English titles are in `i18n/titols-en.json`, by work id, and movements in `i18n/movs-en.json`.
- The QR code opens the phone page in the laptop's language. The phone can switch without leaving the game.
- A test checks that every text used by the game has an English entry, and that no entry is unused.

## 3. Choosing a piece

The server reads `radio/cataleg.json` and the 64 `radio/p/NN.json` files when it starts. Row *n* of the catalogue is in file `n % 64`.

A catalogue row is `[composer, genre, instruments[], seconds, award, year, period?, territory?, collection?]`. Things to watch for:

- **Genre 0 is `Ballet`**, not "none". That is different from `dades/index.json`, where 0 means none.
- Leave out rows with an empty instruments list.
- The period and the region are the composer's, unless the row has its own (`row[6]` and `row[7]`, for anonymous works).
- Every composer has a region. This fork added those of Dunstable and Sweelinck, in `scripts/compositors.json` and the files made from it. A test fails if an update from the original site loses them.
- The archive calls some performers `NULL`, and some movements have no name. Both are left out.
- The level comes from `auto` and `imp` in `dades/index.json` (`joc/server/levels.js`).
- Row numbers change with every build. Use the stable key `k` or the work id for anything saved.

The server picks a work not yet used in the room, then one of its recordings, and sends the laptop the list of video ids and lengths.

## 4. API

JSON over HTTP. Pages ask for the current state about once a second, which is plenty for this game and needs no extra library.

| Request | From | Purpose |
|---|---|---|
| `POST /api/rooms?level=…` | Laptop | Create a room, with a level: `easy` (if none is given), `medium`, `hard` or `custom`. A custom game can also have `pool` (the level that its works come from, `hard` if none is given), `composer`, `region`, `period` and `genre`, each as many times as needed, and the switches `oneRomantic=1`, `broadGenres=1` and `broadRegions=1` (`joc/web/shared/custom.js`). Returns the code and a private key |
| `POST /api/rooms/:code/level/:level` | Laptop | Change the level, with the same options for a custom game. A game in progress keeps its own until it ends |
| `POST /api/rooms/:code/players?name=…` | Phone | Join, with a name or without. Returns a private key |
| `POST /api/rooms/:code/name?name=…` | Phone | Change the player's name |
| `DELETE /api/rooms/:code/players` | Phone | Leave the game |
| `GET /api/rooms/:code` | Both | Current state, limited to what that device may see. The laptop adds `?page=…`, a random id for each tab |
| `POST /api/rooms/:code/next/:round` | Phone | Start, or go on to the next piece |
| `POST /api/rooms/:code/replay/:round` | Phone | Play the piece from the beginning |
| `POST /api/rooms/:code/give_up/:round` | Phone | End this player's round. The points so far are kept |
| `POST /api/rooms/:code/hint/:round/:field` | Phone | Ask for a hint: `region`, `genre`, `composer`, or `few` to leave only 12 works |
| `POST /api/rooms/:code/guess/:round/:before?…` | Phone | Guess, with the clues in the query, such as `composer=…&genre=…&work=…`. `:before` is how many guesses there were already |
| `POST /api/rooms/:code/screen/:status?page=…` | Laptop | Report `silent`, `ready`, `playing`, `muted`, `hidden` or `failed` |
| `GET /api/network` | Laptop | The computer's address in the local network, when its page was opened as `localhost`. The QR code needs one that a phone can reach |
| `GET /api/titles` | Phone | Titles in both languages, for the search, with the most recorded works first. Browsers keep it |

- **The answer is never sent to a phone** until that player's round is over.
- The laptop gets the answer when every phone in contact has finished, because anyone may look at its screen.
- Every device gets the names, the scores, who is still guessing and who has lost contact. A name is optional and has 20 characters at most. Without one, the player is "Phone 1", "Phone 2"…
- The next piece starts when someone asks for it, never by itself, so that nobody misses the answer. While others are still guessing, the button says that it won't wait for them.
- Players can join during a piece and guess it. They start without points.
- The same guess sent twice counts once.
- A phone sees which clues of its guesses were right and wrong.
- Orders name the round that the phone was seeing. One for another round does nothing, so a double tap, or two players at once, can't skip a piece.
- Each device sends its private key as `Authorization: Bearer <key>`.
- Errors are codes with a suitable HTTP status, never sentences.

### Limits

The server will be on the public internet, so it must limit the size of requests, the number of rooms and players, and how fast codes can be tried. Codes avoid characters that are easily confused.

| Limit | Value |
|---|---|
| Request body | 1 KB |
| Rooms at once | 500 |
| Players in a room | 20 |
| New rooms per visitor per minute | 10 |
| Wrong codes or keys per visitor per minute | 60 |
| A room without use is deleted after | 3 hours |
| A device has lost contact after | 10 seconds |

A visitor is an internet address, so people on the same network share these limits. Behind Dokku's proxy it is the last address in `X-Forwarded-For`.

Rooms are kept in memory. A restart ends games in progress, and only one web process can run.

## 5. The laptop

- One YouTube player, at least 200×200, with nothing in front of it. No second hidden player.
- The first click turns on the sound and tells the server the laptop is ready. YouTube is not contacted before it.
- The player is near the top of the page, so that more than half of it is seen on a small laptop.
- Keep the page in front and the screen awake (the browser's Wake Lock, where available). YouTube requires the player to be visible when a piece starts automatically.
- Hide our own text about the piece until the round is over. This helps against glances, but the video still shows the cover.
- When a part can't be played (`onError`), the player goes on with the others. If the piece has none left, the laptop reports `failed` and the server starts another one, without using up a guess. After 5 pieces in a row it stops, and the phone says so.
- The laptop remembers for 30 days the videos that are gone or not allowed, and doesn't try them again. Other errors may be passing ones, so they aren't remembered.
- The phone also says when the laptop's page is hidden or its video is muted. The page can't know the computer's own volume.
- If the game is open in several tabs of the laptop, only one is in charge: the last one whose sound was turned on. The others stop, and a tab without sound can't overwrite what the one in charge reports, unless that one has been gone for 4 seconds.
- If the laptop stops reporting, the phone says it has lost contact.

## 6. The phone

- Gets every work's composer, region, period and genre from `/api/titles`, to work out which are still possible. Asking for them says nothing about the answer.
- **Search:** ignores accents and case, every word must match, and looks in titles and composers in both languages and in catalogue numbers. Words can be incomplete, but not numbers. Up to 12 results are shown, in the phone's language, with the most recorded works first. If no more than that are possible, a click in the empty box shows them all.
- **Narrowing:** a work stays possible if every clue so far is as right or wrong for it as it was for the answer (`stillPossible` in `web/shared/rules.js`). The server checks guesses with the same function, `isTrue`, so the right work can't be ruled out. What all the possible works share is shown as known, and what none has is no longer offered.
- Has a "How to play" section, the same as on the laptop (`web/help.js`). Its numbers come from the shared rules, but a change of rules can need a change in its text.
- Keeps its key in `localStorage`, so a reload returns to the same round. The guesses and the score are on the server, so they aren't lost either.
- Keeps its 20 best sessions, also in `localStorage`. Without storage, the game still works, but forgets them.

## 7. Shared rules

Checking, narrowing, scoring and finding works that can't be told apart go in functions with no page or network code. The server and phone use the same files, in `joc/web/shared/`.

## 8. Tests

Both are required from the first change, and GitHub checks them on every pull request:

- **Test coverage: 100%** of lines and branches (Vitest)
- **Mutation coverage: 100%**, so every change Stryker makes to the code must be caught by a test

This works best with small functions that do one thing, and page code that only connects them. Browser tests (Playwright) then check that the pages work, always in Catalan and English, with a stand-in for YouTube's player so that results don't depend on the network.

## 9. Order of work

1. Server, Dockerfile and automatic checks
2. Text in both languages
3. Rooms: connect a laptop and a phone
4. Laptop page and playback
5. Titles and search
6. Guess, reveal, next: **first playable version, solo**
7. Narrowing, skipping blocked videos, session score
8. Several phones
9. Put it online

## Appendix: the archive's data files

The game uses the radio's files (section 3). This describes the full archive, for the difficulty levels and later ideas.

### A.1 `dades/index.json` (≈4.5 MB, one request at startup)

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

### A.2 `dades/c/<composer>.json` (detail, one request per composer, on demand)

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

### A.3 Versioning / caching

`dades/versio.json` = `{ index: hash, c: { composer: hash } }`. The site requests
`index.json?v=<hash>` and `c/<id>.json?v=<hash>` so the browser can cache them
indefinitely. A game feature using them should do the same (see `app.js` ≈ line 539 and `detall()`).
