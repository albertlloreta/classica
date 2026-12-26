# "Name That Tune" — Classical Music Quiz Game

## Game Design Document (working draft)

This document describes the game concept for a *name‑that‑tune* style quiz built on
top of the Classica archive (≈29,000 works, ≈22,000 recordings, 287 composers). The
companion document [game_implementation.md](game_implementation.md) explains how
the game maps onto the existing data and code in this repository.

---

## 1. Concept

A clip of a randomly chosen piece of classical music plays. The player tries to
identify it. The more precisely and the more quickly the player identifies the piece,
the more points they earn. Wrong guesses cost points and reveal partial feedback
(e.g. "right period, wrong composer"). After a limited number of guesses or a time
limit, the round ends and the correct answer is shown.

The game can be played solo (for a leaderboard high score) or hot‑seat multiplayer
(players take turns on the same device).

---

## 2. What a player can be asked to identify

Each piece in the archive carries a small, fixed set of attributes that make good
quiz targets. They form a natural hierarchy from easiest/broadest to hardest/most
specific:

| Level | Attribute | Cardinality | Example |
|------:|-----------|-------------|---------|
| 1 | **Period** | 7 fixed values | Baroque |
| 2 | **Genre** | 14 fixed values | Keyboard |
| 3 | **Instrument(s)** | 16 fixed values (a piece may have several) | Piano and other keyboards |
| 4 | **Composer** | ≈290 | Johann Sebastian Bach |
| 5 | **Work** | ≈29,000 | Goldberg Variations, BWV 988 |

Period vocabulary: *Middle Ages · Renaissance · Baroque · Classical · Romantic ·
Late Romantic · 20th–21st centuries.*

Genre vocabulary: *Keyboard · Solo instrument · Concerto · Symphony · Chamber ·
Choral · Orchestral · Opera · Organ · Voice and piano · Ballet · Voice and
orchestra · Voice · Cantata.*

Instrument vocabulary: *Piano and other keyboards · Organ · Violin · Viola · Cello ·
Guitar, lute and mandolin · Harp · Flute · Oboe · Clarinet · Bassoon · Horn ·
Trumpet and trombone · Voice · Choir · Orchestra.*

Additional attributes that can be used for optional modes or flavour text, but are
**not** part of the core answer:

- Composer's **territory** (13 regions, e.g. "Catalan Countries", "Germany")
- **Women composers** flag (8 composers)
- Composer's **dates** (birth/death) and **work year** (where known)
- **Catalogue number** (BWV, K., Op. …) — shown in the answer reveal
- **Recording**: performers, year, label, *Diapason d'Or* award — shown in the answer reveal
- **Importance** rank of the work (0–3) — used for difficulty tiers, not asked

> Note: Period and Territory are properties of the *composer*, and every work
> inherits them from its composer. This means a player who guesses the correct
> composer has automatically got the correct period as well.

---

## 3. The answer form

The player fills in a single answer form with up to four fields. All fields are
*optional*; the player submits whatever they are confident about.

```
┌──────────────────────────────────────────────────────────┐
│  Period      [ Baroque                        ▾ ]         │
│  Genre       [ Keyboard                       ▾ ]         │
│  Composer    [ Ba|                            ▾ ]         │
│                Johann Sebastian Bach                      │
│                Carl Philipp Emanuel Bach                  │
│                Samuel Barber                              │
│                Béla Bartók …                              │
│  Work        [                                 ▾ ]        │
│                                                           │
│              [ Guess ]        ⏱ 0:42     Guess 1 of 3     │
└──────────────────────────────────────────────────────────┘
```

### 3.1 Combo boxes with type‑ahead

Every field is a combo box: the player can type to filter, or open a dropdown. Typing
"Mo" in the composer field shows *Wolfgang Amadeus Mozart*, *Claudio Monteverdi*,
*Modest Mussorgsky*, *Federico Mompou* …

Matching is **accent‑ and case‑insensitive** and matches any word in the name
("gould" and "glenn" both match Glenn Gould; "bach" matches J. S., C. P. E. and
W. F. Bach). This matches the behaviour of the site's existing search box.

### 3.2 Cross‑filtering between fields

Choosing a value in one field narrows the options in the others:

| Set this… | …narrows these |
|-----------|----------------|
| Period | Composers of that period; works by those composers |
| Genre | Works of that genre; composers who have at least one such work; instruments that appear with that genre |
| Instrument | Works using that instrument; composers who wrote for it |
| Composer | Works by that composer only; period becomes fixed (read‑only) |
| Work | Everything else is implied and locked |

Filters are *soft*: the player can clear any field at any time, which re‑widens the
others.

### 3.3 The Work field

The Work field lists works in a stable, scannable order: by composer surname, then
by importance (most important first), then title. Each entry shows title and
catalogue number ("Goldberg Variations · BWV 988"). With ≈29,000 works the field is
not usable without a composer, genre or typed text filter, so the UI should
display a hint ("choose a composer or type part of the title") until at least one
filter is active.

---

## 4. Scoring

### 4.1 Per‑round structure

A round = one piece. The player has:

- **G guesses** (default 3)
- **T seconds** (default 90) counted from the moment the clip begins

A guess is *final* when the player presses **Guess**. The round ends when the
player identifies the **work**, runs out of guesses, or runs out of time.

### 4.2 Points for a guess

Each field is scored independently; the guess total is the sum.

| Field | Base points | Notes |
|-------|------------:|-------|
| Period | 10 | |
| Genre | 10 | |
| Instrument | 10 | Awarded if the chosen instrument is among the work's instruments |
| Composer | 30 | Implies period, but period points are still awarded separately only if the player filled it in |
| Work | 100 | Identifying the work ends the round immediately |

Points are only ever awarded **once** per field per round. If the player got
*Baroque* right on guess 1, a later guess doesn't re‑award those 10 points.

### 4.3 Multipliers

**Speed multiplier.** Points for a correct field are multiplied by a factor that
decays linearly with elapsed time:

$$
m_{\text{time}} = 1 + \left(1 - \frac{t}{T}\right) \qquad (2.0 \text{ at } t=0,\ 1.0 \text{ at } t=T)
$$

**Guess multiplier.** Each wrong guess lowers the ceiling for what's left:

| Guess # | Multiplier |
|--------:|-----------:|
| 1 | 1.0 |
| 2 | 0.6 |
| 3 | 0.3 |

Final points for a field correctly identified on guess $g$ at time $t$:

$$
\text{points} = \text{base} \times m_{\text{time}}(t) \times m_{\text{guess}}(g)
$$

Example: identifying the work on the first guess at 10 s of a 90 s round yields
$100 \times 1.89 \times 1.0 \approx 189$ points; on the third guess at 70 s,
$100 \times 1.22 \times 0.3 \approx 37$ points.

### 4.4 Penalties

A field filled in *incorrectly* costs a flat penalty (default **–5**), capped so a
round can never go below 0. This discourages spraying guesses but keeps the risk
low enough that guessing is fun. Leaving a field empty costs nothing.

### 4.5 Feedback after a wrong guess

After each non‑winning guess the form shows per‑field feedback:

- ✅ correct — the field locks, turns green, and the other fields re‑filter to be
  consistent with it (e.g. only Baroque composers remain)
- ❌ wrong — the field clears and turns red; the wrong value is removed from that
  field's dropdown for the rest of the round
- ◻️ empty — no feedback

Correct fields therefore act as **earned clues**, which is why the per‑field
breakdown matters more than a simple right/wrong.

### 4.6 Round end

When the round ends the game reveals the answer card:

> **Johann Sebastian Bach** (1685–1750) · Baroque · Germany
> **Goldberg Variations**, BWV 988 (1741) · Keyboard
> *Variation 7* — Glenn Gould, 1982 · Sony Classical
> [Open in Classica ↗] [Open on YouTube ↗]

and the clip continues playing (with a visible player) until the player clicks
**Next**.

---

## 5. Game modes

### 5.1 Single player — "Score attack"

- Fixed number of rounds (default 10).
- Running total shown at the top.
- At the end, the total is submitted to a **leaderboard** with a nickname.
  (Leaderboard storage is a backend concern; see the implementation document.)

### 5.2 Hot‑seat multiplayer — "Pass the device"

- 2–6 players enter names at the start.
- Players take turns; each turn is one round as above.
- A fixed number of rounds per player (default 5).
- Scoreboard shown between turns; winner announced at the end.
- To keep it fair, all players in a game draw from the same difficulty pool.

### 5.3 Difficulty tiers (both modes)

Difficulty mainly controls *which works can be drawn*:

| Tier | Works eligible | Rationale |
|------|----------------|-----------|
| Easy | importance ≥ 2 (a few hundred "greatest hits") | recognisable |
| Normal | importance ≥ 1 (≈1,000 works) | |
| Hard | all works with a recording | ≈29,000 |

Difficulty can also shorten the time limit or reduce the number of guesses.

### 5.4 Themed pools (optional)

The same filters that power Classica's radio can define a quiz pool:
"Catalan composers", "Women composers", "Baroque only", "Piano only",
"Diapason d'Or recordings". This is cheap to add once the pool filter exists.

---

## 6. The clip

- **What plays**: one track of one recording of the selected work. A recording may
  be split into movements/tracks; the clip picks one track.
- **Start position**: either the beginning of the track or a random point between
  0 and (track length − 5 s). Random start is the default for Normal/Hard;
  Easy uses the beginning (openings are more recognisable).
- **Clip length**: the clip plays continuously until the round ends; the time
  limit, not the clip, bounds the round.
- **No visuals**: the video element is hidden (or shown as a tiny audio‑only
  player) so the YouTube thumbnail does not give away the answer.
- **Replay**: a "restart clip" button is allowed without penalty.

---

## 7. Minimum Viable Product

The smallest version that is still fun:

1. Single player, 10 rounds, Normal difficulty.
2. Answer form with **Composer** and **Work** only (Period/Genre/Instrument can
   come later — composer already implies period).
3. Scoring: base points × guess multiplier only (skip the time multiplier at first,
   but show a stopwatch so players feel the pressure).
4. Local high score stored in the browser (`localStorage`); no server leaderboard.
5. Clip starts at the beginning of a random track; random start position as a
   toggle.
6. Answer reveal card with links back to Classica.

Everything in sections 3.2, 4.3 (time multiplier), 5.2, 5.4 and the server
leaderboard is a planned increment on top of the MVP.

---

## 8. Variations for later

- **Movement bonus**: identify *which movement* is playing (+20).
- **Performer round**: identify the performer or conductor (harder; needs the
  recording data).
- **Timeline mode**: no composer field — guess the decade; points by distance.
- **Daily challenge**: a seeded random sequence so everyone gets the same 10 pieces
  each day; shareable result grid.
- **Listening only**: a "listen & learn" mode with no scoring — reveals after 30 s.
- **Head‑to‑head online**: real‑time multiplayer via a small WebSocket relay.

---

## 9. Mode "Guess the Piece" — a third tab on the radio page

This is the mode chosen for the **first build**. Rather than a separate page with a
new form, the game is a third tab on `/radio/`, after *Shared broadcast* and
*Custom*, and reuses the custom‑radio interface almost unchanged. The key idea:
**the same controls the listener uses to *choose* a custom station are used by the
player to *state* a guess.**

Catalan is the primary language (as on the whole site); English labels come from
the existing translation mechanism.

| | Catalan | English |
|---|---|---|
| Tab | Endevina l'obra | Guess the piece |
| Button | Endevina | Guess |
| Score line | Punts: 23 · Intent 3 de 10 | Points: 23 · Guess 3 of 10 |

### 9.1 Layout

```
[ Emissió comuna ] [ A mida ] [ Endevina l'obra ]          ← tabs (3rd is new)

  Èpoques      [Medieval] [Renaixement] [Barroc] [Classicisme] [Romanticisme] [Tardà] [S. XX–XXI]
  Compositor   [ Mo|                                  ]  ← type‑ahead, one chip
  Instruments  [ Afegeix… ▾ ]  (chips)
  Gènere       [ Afegeix… ▾ ]  (chip)
  Obra         [ cerca el títol…                      ]  ← NEW, replaces the PC/Dona/Dor row
                                     [ Endevina ]   Intent 1 de 10 · Punts: 0

  ┌──────────┐   ?????                       ← composer line hidden
  │    ?     │   ?????                       ← title hidden
  │ (video)  │   ?????                       ← movement / performers hidden
  └──────────┘   ▶ ━━━━━━━━━━━━━━━  3:12 / 7:40
                 [ ▶ Escolta ]  🔊 ────   (sleep timer removed in this mode)
```

Everything in the "now playing" block (composer, dates, period, title, movement,
performers, label, year, Diapason d'Or badge, link to the work page, page colour
theme) is masked until the round ends. The player, progress bar and volume work
exactly as in the custom radio.

### 9.2 Differences from the *Custom* panel

| Custom radio | Guess the piece |
|---|---|
| Period buttons are **multi‑select** (OR) | **Single‑select**: one period is a guess |
| Several composer chips | **One** composer chip |
| Several genre chips | **One** genre chip |
| Several instrument chips, "only these" toggle | Several chips allowed (a piece can have several instruments); no "only these" |
| Row: *Països Catalans · Compositores · Diapason d'Or* | **Removed**; replaced by the *Obra* (work title) search box |
| *Escolta* button starts the station | **Endevina** button submits the guess; *Escolta/Atura* controls the clip |
| Filters pick what plays | Filters **are the answer**; what plays is drawn from the whole catalogue |

All fields are optional in a guess. The *Obra* box is a type‑ahead over work
titles (and catalogue numbers), filtered by whatever else is set or confirmed.

### 9.3 Round rules

- A random piece from the whole playable catalogue (≈14,800 works) starts playing
  from the beginning (option: random start point).
- The player has **10 guesses**. Pressing *Endevina* with any subset of fields
  filled in consumes one guess.
- A guess that names the **correct work** ends the round and scores
  $11 - n$ points, where $n$ is the guess number: 10 on the first guess, 9 on the
  second … 1 on the tenth.
- Only the work scores. Period, composer, instruments and genre do not earn points
  on their own; their reward is **confirmation and narrowing** (next item).
- After the 10th wrong guess (or if the piece finishes playing — optional), the
  round ends with 0 points and the answer is revealed.

### 9.4 Feedback and narrowing after a wrong guess

For each field the player had filled in:

- **Correct** → the field is confirmed: shown as locked (green), cannot be changed
  for the rest of the round.
- **Wrong** → the value is cleared and struck off: it no longer appears in that
  field's options for this round (a wrong period button is disabled; a wrong
  composer vanishes from the type‑ahead; a wrong title vanishes from the list).
- Empty → nothing.

Then every field's options are **narrowed to what is consistent with all confirmed
fields**, using the same filter logic the custom radio uses to count works:

- Confirm *Barroc* → the composer type‑ahead only offers Baroque composers; the
  genre and instrument lists only offer those that occur in Baroque works; the
  *Obra* box only searches Baroque works.
- Confirm *Bach* → period is locked automatically (it is a property of the
  composer); the *Obra* box searches only Bach's works; genre/instrument lists
  shrink to Bach's.
- Confirm *Orgue* + *Barroc* → composers who wrote Baroque organ music, etc.

The counter beside the controls ("1.234 obres" in the custom radio) stays, now
meaning *how many works are still possible* — a direct measure of how close the
player is.

### 9.5 Reveal

When the round ends, the masked block fills in exactly as the custom radio shows
it (composer with dates and period, title with catalogue number, movement,
performers, label, year, Diapason d'Or, "Fitxa de l'obra" link), the page takes the
period colour, and a **Següent** (Next) button starts a new round. The clip keeps
playing so the player can listen with the answer in front of them.

**Two lines the radio card does not have.** The radio never displays genre or
instruments, but both are answer fields, so the reveal must add them — e.g. a line
*Concert · Violí, Orquestra* under the title. The catalogue has these values for
every playable work; only the display is missing.

**Works with no genre or no instruments.** About 4 % of playable works (640 of
14,847) have no instrument assigned and 75 have no genre. A guess in that field
could never be right, so these works are **excluded from the game pool** in the
first build.

### 9.6 Session and score

Single player. Points accumulate for the session; the session total and a small
local high‑score table are kept in the browser. A **10‑round session** is a natural
unit for a "final score", but the mode should also work as an endless loop of
rounds for casual play.

### 9.7 Relation to the earlier sections

Sections 3–5 above describe a richer, standalone design (per‑field points, time
multiplier, hot‑seat multiplayer). The radio‑tab mode is a deliberately simpler
first step that keeps the UI the user already knows; the richer scoring can be
layered on later without changing the controls.

---

## 10. Open questions

- Should a correct **composer** guess also award **period** points automatically,
  or only when the player explicitly fills period in? (Draft: only when filled in,
  to reward players who commit to more.)
- Should a partially correct guess (e.g. right composer, wrong work) consume a
  guess, or should "guesses" only count wholly wrong submissions?
  (Draft: every submission consumes a guess.)
- How to handle **anonymous / collection** works (Gregorian chant, Llibre Vermell
  …)? Composer field would be "Anonymous"; the work field becomes the collection
  name. Possibly exclude from Easy/Normal pools.
- Localisation: Catalan and English, following the existing site. Scoring text and
  UI need translation; the data already has English titles.
- Radio‑tab mode: should instruments be scored as "all chosen are present" or
  per‑chip (each chosen instrument confirmed or struck independently)?
  (Draft: per‑chip, since it gives more information.)
- Radio‑tab mode: should the round also end when the piece finishes playing?
  Long works (an hour‑plus symphony) make the time limit moot; short pieces
  (a 90 s song) would be harsh. (Draft: no time limit in the first build.)
