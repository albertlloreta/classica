/* Anglès, part «radio». Claus = text català exacte. Vegeu i18n.js */
Object.assign(EN,{
  /* radio/index.html (estàtic) */
  'Explora':'Explore','Cronologia':'Timeline','Com funciona':'How it works',
  'Quina ràdio':'Which radio','Emissió comuna':'Shared broadcast','A mida':'Custom','Ràdio a mida':'Custom radio',
  'Ràdio · ara sona':'Radio · now playing','Sintonitzant…':'Tuning in…',
  'Escolta la ràdio':'Listen to the radio','Silencia':'Mute','Volum':'Volume',
  'Temporitzador per dormir':'Sleep timer','Temporitzador':'Timer',
  'Sense temporitzador':'No timer','10 minuts':'10 minutes','20 minuts':'20 minutes','30 minuts':'30 minutes','45 minuts':'45 minutes',
  '1 hora':'1 hour','1 hora i mitja':'1½ hours','2 hores':'2 hours',"Al final de l'obra":'At the end of the work',
  "Fitxa de l'obra":'Work page',
  'Emissió contínua: tothom sent la mateixa obra al mateix moment. Les versions sonen des de YouTube, dels discos publicats pels segells.':
    'Continuous broadcast: everyone hears the same work at the same moment. The recordings play from YouTube, from albums released by the labels.',

  /* radio.js, mini.js */
  'n. {0}':'b. {0}',
  "Fitxa de l'obra ({0})":'Work page ({0})',
  'Ràdio':'Radio','Ràdio de Cecília':'Cecília Radio',
  '{0} de {1}':'{0} of {1}','Part {0} de {1}':'Part {0} of {1}','queden {0}':'{0} left',
  'Aquesta part no es pot reproduir aquí. Passem a la següent.':'This part cannot be played here. Moving on to the next one.',
  'Aquesta obra no es pot reproduir sencera aquí. Passem a una altra.':'This work cannot be played in full here. Moving on to another one.',
  'Aquesta obra no es pot reproduir aquí. Passem a una altra.':'This work cannot be played here. Moving on to another one.',
  'Aquesta obra no es pot reproduir aquí. La ràdio continua a les {0}.':'This work cannot be played here. The radio resumes at {0}.',
  "No s'ha pogut carregar la graella. Tornem a provar-ho.":'The schedule could not be loaded. Trying again.',
  'Atura':'Stop','Atura la ràdio':'Stop the radio',
  "S'atura al final de l'obra":'Stops at the end of the work',
  "S'aturarà al cap de {0} min":'Will stop after {0} min',
  "S'atura d'aquí a {0} min":'Stops in {0} min',
  "S'atura d'aquí a menys d'un minut":'Stops in less than a minute',
  "Fi de l'obra":'End of work',
  "La ràdio s'ha aturat. Bona nit.":'The radio has stopped. Good night.',
  "No s'ha pogut sintonitzar la ràdio.":'The radio could not be tuned in.',
  "Torna-ho a provar d'aquí a una estona.":'Please try again in a while.',
  "No s'ha pogut sintonitzar la ràdio. Torna-ho a provar d'aquí a una estona.":'The radio could not be tuned in. Please try again in a while.',
  'Ara sona: {0}':'Now playing: {0}',
  'Atura la ràdio: emissió contínua, la mateixa per a tothom':'Stop the radio: continuous broadcast, the same for everyone',
  'Escolta la ràdio: emissió contínua, la mateixa per a tothom':'Listen to the radio: continuous broadcast, the same for everyone',
  'Tanca':'Close','Tanca el reproductor':'Close the player',
  'Triant la primera obra…':'Choosing the first work…',
  "No s'ha pogut carregar la propera obra.":'The next work could not be loaded.',
  'Tria èpoques, compositors i compositores, instruments o gèneres. La ràdio sorteja obres senceres i no repeteix les dels últims 14 dies.':
    'Choose periods, composers, instruments or genres. The radio picks whole works at random and does not repeat any from the last 14 days.',
  'Territori':'Region',

  /* mida.js, mida-nucli.js */
  'El reproductor encara es prepara. Torna-ho a provar en un moment.':'The player is still getting ready. Please try again in a moment.',
  'Cap obra amb aquesta tria.':'No works match this selection.',
  'No queden obres amb aquesta tria.':'No works left for this selection.',
  'Carregant el catàleg…':'Loading the catalogue…',
  "No s'ha pogut carregar el catàleg.":'The catalogue could not be loaded.',
  'Èpoques':'Periods','Compositors/es':'Composers',
  'Afegeix un compositor/a':'Add a composer','Afegeix un compositor o compositora':'Add a composer',
  'Instruments':'Instruments','Afegeix un instrument':'Add an instrument','Afegeix…':'Add…',
  'Només aquests':'Only these','Només aquest':'Only this one',
  'Gènere':'Genre','Afegeix un gènere':'Add a genre',
  'Compositores':'Women composers',
  'Escolta':'Listen','Neteja':'Clear',
  'obra':'work','obres':'works',
  'Cap obra amb aquesta tria':'No works match this selection',
  'Treu {0}':'Remove {0}',
  'Cap resultat amb aquest nom':'No results for that name'
});
/* Títol de la pàgina /radio/ (només allà: aquest fitxer també es carrega a la web) */
if(/\/radio\//.test(location.pathname))EN.__titol='Radio · Cecília';
