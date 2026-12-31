/* Anglès del joc. Claus = text català exacte. Vegeu i18n.js.
   Every text needs its English here, in the same change: test/unit/texts.test.js checks it. */
Object.assign(EN, {
  // Both pages
  "Endevina l'obra": 'Guess the piece',
  'Codi font': 'Source code',
  'Codi de la partida': 'Game code',
  'No hi ha cap partida amb aquest codi.': 'There is no game with this code.',
  "La partida s'ha acabat, o el servidor s'ha reiniciat. A l'ordinador hi trobaràs un codi nou.":
    "The game has ended, or the server has restarted. You'll find a new code on the computer.",
  'Ja no ets en aquesta partida.': 'You are no longer in this game.',
  'Aquesta partida ja és plena.': 'This game is full.',
  'Massa intents. Espera un minut i torna-ho a provar.':
    'Too many tries. Wait a minute and try again.',
  'Ara mateix hi ha massa partides. Torna-ho a provar més tard.':
    'There are too many games right now. Try again later.',
  "No s'ha pogut connectar amb el servidor.": "Can't reach the server.",
  'Alguna cosa ha anat malament.': 'Something went wrong.',

  // The level
  Dificultat: 'Difficulty',
  'Dificultat: {0}': 'Difficulty: {0}',
  Fàcil: 'Easy',
  Mitjà: 'Medium',
  Difícil: 'Hard',
  'Les obres més conegudes': 'The best-known pieces',
  'També altres obres destacades': 'Other notable pieces too',
  "Tot l'arxiu": 'The whole archive',
  Personalitzat: 'Custom',
  'Tria quines obres hi surten': 'Choose which pieces can come up',
  'Partida personalitzada': 'Custom game',
  'Tracta «Romanticisme» i «Romanticisme tardà» com una sola categoria':
    'Treat “Romantic” and “Late Romantic” as one category',
  'Romanticisme i Romanticisme tardà': 'Romantic and Late Romantic',
  'Fes servir menys gèneres, més amplis': 'Use fewer, broader genres',
  'Orquestra, simfonia i ballet': 'Orchestra, symphony and ballet',
  'Teclat i orgue': 'Keyboard and organ',
  'Música vocal': 'Vocal music',
  'Cambra i instrument sol': 'Chamber and solo instrument',
  'Fes servir menys territoris, més amplis': 'Use fewer, broader regions',
  'Alemanya/Àustria/Suïssa': 'Germany/Austria/Switzerland',
  "Rússia, i Europa central, de l'est i del sud-est": 'Russia, plus Central, Eastern and SE Europe',
  'Si no en tries cap, hi surten tots.': "If you don't choose one, you get all of them.",
  'Obres que hi poden sortir: {0}': 'Pieces that can come up: {0}',
  'Calen almenys {0} obres per poder fer una partida':
    'You need at least {0} pieces to have a viable game',
  'Crea la partida personalitzada': 'Create Custom Game',
  'Cancel·la': 'Cancel',
  'Si la canvies ara, valdrà per a la partida següent.':
    'If you change it now, it will apply to the next game.',

  // The players
  'Mòbil {0}': 'Phone {0}',
  Classificació: 'Scores',
  'Punts: {0}': 'Points: {0}',
  'sense contacte': 'no contact',
  'encara juga': 'still playing',

  // The answer. The site has no English for this instrument yet
  Guitarra: 'Guitar',
  'Intèrprets: {0}': 'Performers: {0}',

  // Laptop
  "Endevina l'obra · Cecília": 'Guess the piece · Cecília',
  "En aquest ordinador sona una obra, i tothom prova d'endevinar-la des del mòbil.":
    'A piece plays on this computer, and everyone tries to name it on their phones.',
  'Uneix-te a la partida amb el mòbil.': 'Join the game on your phone.',
  "Gira la pantalla perquè no la vegi ningú. La portada del disc sol delatar l'obra.":
    'Turn the screen so that nobody can see it. The album cover usually gives the piece away.',
  'Activa el so': 'Turn on the sound',
  'Clica «Activa el so» en aquest ordinador.': 'Click “Turn on the sound” on this computer.',
  'Escolta i endevina.': 'Listen and guess.',
  "No s'ha pogut carregar YouTube. Comprova la connexió i torna-ho a provar.":
    "Can't load YouTube. Check the connection and try again.",
  'Codi QR per unir-se a la partida': 'QR code to join the game',
  'Escaneja el codi QR amb el mòbil, o obre aquesta adreça:':
    'Scan the QR code with your phone, or open this address:',
  'Mòbils connectats: {0}': 'Phones connected: {0}',
  "S'ha perdut el contacte amb aquests mòbils: {0}": 'Lost contact with these phones: {0}',

  // Phone
  "Juga des del mòbil · Endevina l'obra": 'Play on your phone · Guess the piece',
  "Escolta l'obra que sona a l'ordinador i digues quina és.":
    'Listen to the piece playing on the computer, and name it.',
  "Uneix-m'hi": 'Join',
  'Surt de la partida': 'Leave the game',
  'Partida {0} · {1}': 'Game {0} · {1}',
  'El teu nom, si hi jugueu uns quants': 'Your name, if several of you are playing',
  'Desa el nom': 'Save the name',
  "Clica «Activa el so» a l'ordinador.": 'Click “Turn on the sound” on the computer.',
  "L'ordinador està a punt.": 'The computer is ready.',
  "L'obra encara no sona. Si no comença, clica el vídeo de l'ordinador.":
    "The piece isn't playing yet. If it doesn't start, click the video on the computer.",
  'Sona una obra. Quina és?': 'A piece is playing. What is it?',
  "La pàgina del joc no es veu a l'ordinador. Posa-la davant de les altres.":
    "The game's page can't be seen on the computer. Bring it to the front.",
  "El vídeo de l'ordinador no té el so activat.": "The computer's video is muted.",
  "L'ordinador no ha pogut reproduir les últimes obres. Comprova'n la connexió i passa a la següent.":
    "The computer couldn't play the last few pieces. Check its connection, and go on to the next one.",
  "Aquella obra no es pot reproduir aquí. N'hi ha una altra en camí.":
    "That piece can't be played here. Another one is on its way.",
  "Busca l'obra: títol, compositor o número de catàleg":
    'Search for the piece: title, composer or catalogue number',
  Obres: 'Pieces',
  "S'està carregant la llista d'obres…": 'Loading the list of pieces…',
  'Has triat: {0}': 'You chose: {0}',
  'Trobats: {0}': 'Found: {0}',
  "N'hi ha més. Escriu més paraules.": 'There are more. Type more words.',
  'No hi ha res amb aquestes paraules.': 'Nothing has these words.',
  'Treu-ho': 'Remove it',
  'Treu {0}': 'Remove {0}',
  'Compositors triats': 'Chosen composers',
  "No la saps? Prova el compositor, d'on era, l'època o el gènere.":
    "Don't know it? Try the composer, where they were from, the period or the genre.",
  "1 punt cadascun: compositor, d'on era, època i gènere.":
    '1 point each: composer, where they were from, period and genre.',
  "Compten encara que no endevinis l'obra.": 'They count even if you never name the piece.',
  "Pista: d'on era el compositor (−{0} punts)": 'Hint: where the composer was from (−{0} points)',
  'Pista: el gènere (−{0} punts)': 'Hint: the genre (−{0} points)',
  'Pista: el compositor (−{0} punts)': 'Hint: the composer (−{0} points)',
  'Pista: deixa només {1} obres (−{0} punts)': 'Hint: leave only {1} pieces (−{0} points)',
  'queden {0} obres': '{0} pieces left',
  'Pista: {0} (−{1} punts)': 'Hint: {0} (−{1} points)',
  'Sense territori': 'No region',
  Compositor: 'Composer',
  Compositors: 'Composers',
  "D'on era el compositor": 'Where the composer was from',
  Època: 'Period',
  Gènere: 'Genre',
  'No ho sé': "I don't know",
  'Intents anteriors': 'Earlier guesses',
  'Encertat: {0}': 'Right: {0}',
  'Equivocat: {0}': 'Wrong: {0}',
  'Ja saps: {0}': 'You know: {0}',
  'Obres possibles: {0}': 'Possible pieces: {0}',
  'Compositors possibles: {0}': 'Possible composers: {0}',
  'Següent, sense esperar els altres': 'Next, without waiting for the others',
  'Obra {0} de {1} · Punts: {2}': 'Piece {0} of {1} · Points: {2}',
  'Partida acabada. Punts: {0} de {1}': 'Game over. Points: {0} of {1}',
  'Les teves millors partides en aquest mòbil': 'Your best games on this phone',
  'Una altra partida': 'Another game',
  Comença: 'Start',
  Endevina: 'Guess',
  'Em rendeixo': 'Give up',
  'Punts per aquesta obra si la dius ara: {0} ({1} per rapidesa)':
    'Points for this piece if you name it now: {0} ({1} for speed)',
  'Intent {0} de {1}': 'Guess {0} of {1}',
  "L'has encertada! Punts: {0}": 'You got it! Points: {0}',
  'Aquesta vegada no. Punts: {0}. La resposta era:': 'Not this time. Points: {0}. The answer was:',
  'Aquesta vegada no. La resposta era:': 'Not this time. The answer was:',
  'Torna-la a posar': 'Play it again',
  Següent: 'Next',
  "S'ha perdut el contacte amb l'ordinador. Comprova que tingui la pàgina oberta.":
    'Lost contact with the computer. Check that its page is open.',
  "No miris la pantalla de l'ordinador!": "Don't look at the computer screen!",

  // How to play
  "Com s'hi juga": 'How to play',
  'Com funciona': 'How it works',
  "Sona una obra a l'ordinador, i tens {0} intents per dir quina és des del mòbil.":
    'A piece plays on the computer, and you have {0} guesses to name it on your phone.',
  "Una partida té {0} obres. La dificultat es tria a l'ordinador abans de començar.":
    'A game has {0} pieces. The difficulty is chosen on the computer before it starts.',
  "A «Fàcil» i «Mitjà», les èpoques, els gèneres i els territoris que s'assemblen compten com un de sol.":
    'In Easy and Medium, similar periods, genres and regions count as one.',
  "No miris la pantalla de l'ordinador: la portada del disc sol delatar l'obra.":
    "Don't look at the computer screen: the album cover usually gives the piece away.",
  "Si no saps l'obra, prova el compositor, d'on era, l'època o el gènere.":
    "If you don't know the piece, try the composer, where they were from, the period or the genre.",
  'Cada intent, encertat o no, descarta obres. El mòbil només ofereix les que queden.':
    'Every guess, right or wrong, rules out pieces. Your phone offers only those that are left.',
  'Quan en queden {0} o menys, toca el quadre de cerca per veure-les totes.':
    'When {0} or fewer are left, tap the search box to see them all.',
  "Amb «Personalitzat» tries la dificultat, el gènere i els compositors, o bé d'on eren i l'època.":
    'With “Custom” you choose the difficulty, the genre and the composers, or else where they were from and the period.',
  Puntuació: 'Scoring',
  "Dir l'obra: {0} punts, menys 1 per cada intent que ja hagis gastat":
    'Naming the piece: {0} points, minus 1 for each guess you have already used',
  'Dir-la al primer intent i sense cap pista: {0} punts més':
    'Naming it on your first guess, without any hints: {0} more points',
  'Dir-la de pressa: fins a {0} punts més, i 1 menys cada {1} segons des que comença a sonar':
    'Naming it quickly: up to {0} more points, 1 fewer every {1} seconds from when it starts playing',
  "Cada resposta equivocada: −1 punt, encara que no arribis a dir l'obra":
    'Each wrong answer: −1 point, even if you never name the piece',
  "El compositor, d'on era, l'època i el gènere: 1 punt cadascun quan ja són segurs.":
    'The composer, where they were from, the period and the genre: 1 point each, once certain.',
  "Aquests punts compten encara que els hagis deduït, o que no arribis a dir l'obra.":
    'These points count even if you worked them out, or never name the piece.',
  "El que tenen en comú totes les obres de la partida no dona punts fins que dius l'obra.":
    'What all the pieces of the game have in common earns no points until you name the piece.',
  "Si dius l'obra, també te'ls emportes tots {0}.":
    'If you name the piece, you get all {0} of these too.',
  "Si dius l'obra, sempre en treus com a mínim 1 punt.":
    'If you name the piece, you always get at least 1 point for it.',
  'El màxim és de {0} punts per obra i {1} per partida.':
    'The most you can score is {0} points for a piece and {1} for a game.',
  "Només hi arriba qui diu totes les obres a l'instant, al primer intent i sense pistes ni errors.":
    'You only get there by naming every piece at once, on your first guess, without hints or mistakes.',
  'Si et rendeixes o acabes els intents, conserves els punts que tenies.':
    'If you give up or run out of guesses, you keep the points you had.',
  Pistes: 'Hints',
  "D'on era el compositor: −{0} punts": 'Where the composer was from: −{0} points',
  'El gènere: −{0} punts': 'The genre: −{0} points',
  'El compositor: −{0} punts': 'The composer: −{0} points',
  'Deixar només {1} obres, amb la bona entre elles: −{0} punts':
    'Leave only {1} pieces, with the right one among them: −{0} points',
  'Una pista no gasta cap intent, i només la veus tu.':
    "A hint doesn't use up a guess, and only you see it.",
  "El que revela no dona punts fins que dius l'obra.":
    'What it reveals earns no points until you name the piece.',
  'Una obra mai no et deixa per sota de 0, encara que no la diguis.':
    'A piece never leaves you below 0, even if you never name it.',
  Consells: 'Tips',
  'Omple tot el que tinguis força clar: diverses respostes alhora gasten un sol intent.':
    "Fill in everything you're fairly sure of: several answers at once use up only a single guess.",
  "Si reconeixes l'obra, digues-la abans de provar res més: és quan val més punts.":
    'If you recognize the piece, name it before you try anything else: that is when it is worth the most.',
  "No responguis a l'atzar: cada resposta equivocada resta 1 punt.":
    "Don't answer at random: each wrong answer takes away 1 point.",
  "Comença pel que se sent: l'època i el gènere descarten moltes obres.":
    'Start with what you can hear: the period and the genre rule out many pieces.',
  "El compositor sol donar també d'on era i l'època: fins a 3 punts de cop.":
    'The composer usually gives you where they were from and the period too: up to 3 points at once.',
  "Una pista val la pena si t'estalvia perdre més punts, en intents i errors, dels que costa.":
    'A hint is worth it if it saves you more points, in guesses and mistakes, than it costs.',
  "Deixar només {0} obres va bé si reconeixeries l'obra en una llista.":
    "Leaving only {0} pieces works well if you'd recognize the piece in a list.",
  "Si no creus que arribis a dir l'obra, no demanis pistes: gairebé sempre hi perdràs.":
    "If you don't expect to name the piece, don't ask for hints: you'll almost always lose by it.",
});
