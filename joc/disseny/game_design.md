# "Endevina l'obra" / "Guess the Piece": game design

A laptop plays a piece of classical music. Players try to name it on their phones, in Catalan or English.

[game_implementation.md](game_implementation.md) explains how to build it.

## 1. How it works

- **The laptop** plays the music through YouTube's own player, which stays fully visible.
- **Each phone** is a player's controller. It never shows the answer before the round ends, and never loads YouTube.
- **A small server** connects them, checks guesses and keeps score.

Players must not see the laptop: its picture is usually the album cover, which nearly always names the composer. Turn the screen away.

| Way to play | Setup |
|---|---|
| **Solo** (built first) | One laptop, one phone. The player doesn't look at the laptop |
| **Group** | One laptop, several phones. Nobody looks at the laptop |
| **With a host** | Someone who isn't playing sits at the laptop |

All three are the same game. A phone can control everything, so a host is never needed.

### Why two devices

YouTube doesn't allow anything to be placed in front of its player, and requires it to be at least 200×200 pixels. A one-screen game would have to break those rules or give the answer away. In a random sample of 40 pieces, the composer could be read from the cover in 39, even at the smallest size allowed. See issue #3.

## 2. Two languages from the start

The site is in Catalan first, with a full English version. The game follows the same rule **at every step**, not as a translation pass at the end.

- Every text is added in Catalan and English in the same change.
- Each device has its own language. A laptop in Catalan and phones in English can share a game.
- Work titles can be searched in either language, whichever language the phone is using.
- Nothing is finished until it works in both languages.
- Catalan text needs review by a Catalan speaker before the game is published.

| | Catalan | English |
|---|---|---|
| Name | Endevina l'obra | Guess the piece |
| Guess button | Endevina | Guess |
| Next piece | Següent | Next |
| Give up | Em rendeixo | Give up |
| Guess counter | Intent 3 de 10 | Guess 3 of 10 |
| Score | Punts: 23 | Points: 23 |

## 3. A game, step by step

1. Open the game on the laptop. It shows a short code and a QR code.
2. Scan the QR code or type the code on a phone.
3. Click once on the laptop to turn the sound on. Browsers require this.
4. Turn the laptop away and press "Comença" / "Start" on the phone.
5. Listen, guess, see the answer on the phone, and press "Següent" / "Next".

## 4. The round

- The piece plays from the beginning, and starts again if it ends. There is no time limit, but naming it soon gives more points.
- Each player has **10 guesses**.
- A guess can include a composer, the region the composer was from, a period, a genre and a work. All are optional, but an empty guess can't be sent.
- Every guess counts, even if part of it is right.
- Giving up, or using all 10 guesses, ends the round. The points so far are kept.

When a player's round is over, their phone shows the answer: composer with dates, region and period, title and catalogue number, movement, genre, instruments, performers, label and year.

### Points

This is the complete list. The numbers are in `joc/web/shared/rules.js`.

| What | Points |
|---|---|
| Naming the work | +10 in the first guess, +9 in the second, and so on down to +1 in the tenth |
| Naming it in the first guess, without any hint | +6 more |
| Naming it within 10 seconds of the start of the music | +10 more |
| Naming it within 20 seconds, 30 seconds… 100 seconds | +9 more, +8… +1 |
| The composer, the region, the period and the genre | +1 each |
| Each wrong answer: a work, composer, region, period or genre | −1 |
| Hint: where the composer was from | −2 |
| Hint: the genre | −3 |
| Hint: the composer | −4 |
| Hint: leave only 12 pieces | −7 |
| Right answers, giving up, playing the piece again | 0 |

- **Every guess that doesn't name the work makes naming it worth 1 point less**, whether its answers are right or wrong. This costs nothing if the work is never named.
- **Every wrong answer costs a point** as well, however many there are, and whether or not the work is named in the end. One guess can have up to 5 wrong answers.
- **Nothing goes below 0.** Naming the work always gives at least 1 point for the piece, and a piece that is never named gives at least 0, whatever the wrong answers, used guesses and hints add up to.
- What all the pieces of a game have in common, such as the composer in a custom game with only one, gives no points until the work is named.
- The four facts score as soon as they are certain, whether guessed or worked out from other guesses. They count even if the work is never named. So a wrong answer that leaves only one possibility costs its point, and can also earn one.
- Whoever names the work gets all four facts too.
- What a hint reveals gives no points until the work is named.
- The first guess is the first one sent, whatever is in it. After a guess with only a period, for example, the 6 extra points are gone, even if the period was right.
- **The most is 30 points for a piece** (10 + 6 + 10 + 4) **and 300 for a game**. The only way to get there is to name every piece within 10 seconds, in the first guess, without hints or wrong answers. Naming a piece in the second guess gives 23 at most, and after a hint, 22.
- For example, someone who names a wrong work, and then the right one, gets 12 and the points for speed: 9 for the work, 4 for the facts, less 1 for the wrong answer.
- If the laptop can't go on playing a piece, another one takes its place, and everyone loses what they had won or lost with it. If everyone had already finished, the points are kept.
- **The server keeps the time**, which starts when the laptop first says that the piece is playing, so it is the same for all players. Playing the piece again doesn't start it again. The laptop tells the server once a second, so the time can start a second or so after the music.
- The phone shows how many points the piece would give if the player named it at that moment, and how many of them are for speed. It counts down.

### Hints

| Hint | Cost |
|---|---|
| Where the composer was from | 2 points |
| The genre | 3 points |
| The composer | 4 points |
| Leave only 12 pieces | 7 points |

- A hint doesn't use up a guess, and only the player who asked for it sees it.
- It costs exactly that. What it reveals gives no points of its own, until the work is named: then all the usual points count, less the cost of the hints.
- The composer also settles the region and the period, so there is no region hint after it.
- The 12 pieces are the right one and 11 others, chosen at random from those that fit everything the player knows. The hint is offered only while there are too many pieces for the phone to list.
- A player can take a hint without having enough points. The score doesn't go below 0.

### After a wrong guess

- **Right values** are confirmed and locked.
- **Wrong values** are removed from the choices for that round.
- **Every field** then offers only values that fit what has been confirmed. Confirming *Barroc* leaves only Baroque composers, for example.
- **A counter** shows how many works are still possible.

Players don't guess the instruments: the panel took up too much space on a phone. The answer still shows them.

Confirming the composer also confirms the region and the period.

The region is one of the archive's 13, such as "Alemanya" / "Germany" or "Illes Britàniques" / "British Isles". It is where the composer was from, not where they worked: Handel is from Germany and Lully from Italy. Gregorian chant and two other anonymous works have none.

Right and wrong are never shown by colour alone.

### Difficulty

The host chooses the level on the laptop. It starts at Easy, and the laptop remembers the last choice. A change during a game applies to the next one.

| Level | Català | Works, in December 2026 | Which ones |
|---|---|---|---|
| Easy | Fàcil | 227 | Those that the archive's author chose by hand, and those with an importance of 2 or 3 by a composer with an importance of 2 or 3 |
| Medium | Mitjà | 991 | Also every work with an importance of 1 or more |
| Hard | Difícil | 16,091 | All of them |
| Custom | Personalitzat | The host decides | See below |

- The phones show the level, and offer only its works and composers. On Easy, a player starts from 227 possible works.
- Easy and Medium games join the periods, genres and regions that are alike, as if the three switches of a custom game were on (see below). Hard ones keep those of the archive.
- Points are the same at every level. The best scores on the phone show the level of each game.

### Custom games

Choosing Custom opens a panel at the right of the laptop's window, so that it doesn't cover YouTube's player. That needs a window at least 800 pixels wide.

- **A switch** for the periods treats the Romantic and Late Romantic periods as one. It is off at first. When it is on, they are one checkbox in the panel and one period on the phones, and it is right for the works of both. The answer still shows the work's own period.
- **Another switch**, "Fes servir menys gèneres, més amplis" / "Use fewer, broader genres", joins genres that are hard to tell apart or that overlap in the archive. It is independent of the first and works in the same way:

  | In the game | In the archive |
  |---|---|
  | Orchestra, symphony and ballet | Orchestra, Symphony, Ballet |
  | Keyboard and organ | Keyboard, Organ |
  | Vocal music | Voice, Choral, Cantata, Voice and piano, Voice and orchestra |
  | Chamber and solo instrument | Chamber, Solo instrument, Guitar |

  Concerto and Instrumental stay as they are.
- **A third switch**, "Fes servir menys territoris, més amplis" / "Use fewer, broader regions", does the same with the regions, on its own too. The rest stay as they are:

  | In the game | In the archive |
  |---|---|
  | Germany/Austria/Switzerland | Germany; Austria and Switzerland |
  | Russia, plus Central, Eastern and SE Europe | Central and South-Eastern Europe; Poland, Ukraine and Russia |

- **Easy, Medium or Hard.** The game takes its works from that level, and the other choices restrict them further. It starts at Hard, which is the whole archive.
- **Composers.** Each one chosen in the search box gets a badge with an × that removes it. With one or more, the game has only their works, in the chosen level. The region and the period are then disabled, because the composers already decide them. The genres still count: for example, only the symphonies of Schumann, Schubert and Brahms.
- **Checkboxes** for the region, the period and the genre, all checked at first. Works without a region have a box of their own, "Sense territori" / "No region". Beside the name of each group, **All** and **None** check or uncheck all of its boxes.
- The panel always shows how many works fit. With fewer than 10, which is a whole game, the button is disabled and a message in red says why. The server refuses such games too.
- **Create Custom Game** applies the choice: at once if no game has started, and otherwise to the next game. **Cancel**, or the Escape key, goes back to Easy.
- The laptop remembers the last custom game. Clicking Custom again opens the panel to change it.

### Works that can't be told apart

133 of these works share their composer, title and catalogue number with another, such as 19 Tartini entries all called "Concert per a violí en la major". They appear once in the search, and choosing it is correct for any of them. Works that look the same in either language are treated this way.

## 5. Which pieces are used

All **16,091 works** in the custom radio's catalogue. The archive lists no instruments for 713 of them, and then the answer doesn't show any. All of them have a genre. The 76 with genre number 0 in `radio/cataleg.json` are ballets.

Anonymous works are included. Their composer is "Anònim" / "Anonymous", and their period comes from the work itself.

Some videos can't be played in some countries. The laptop skips them by itself, without using up a guess, and the phone says what is happening.

## 6. Sessions

A session is 10 pieces. The final score appears at the end, with the option to start again. Reloading the laptop or phone doesn't lose the game.

In a group, everyone hears the same piece and guesses separately. The answer stays hidden from each player until their own round is over, and the next piece starts when everyone has finished or someone chooses to move on.

## 7. Before publishing

- Check that YouTube's terms allow the intended use. The design assumes private, non-commercial play at home. Classrooms and public events need checking first.
- Have a Catalan speaker review the Catalan text.

## 8. Later ideas

- Random starting point within the piece
- Themed games: one period, women composers, Catalan composers, Diapason d'Or recordings
- Extra points for naming the movement
- Daily challenge
- Online leaderboard
