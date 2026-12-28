"""Títols i sobrenoms traduïts a mà (o per regla) al català, per a automatic.py."""
import re
T="""The Four Seasons=Les quatre estacions
Art of the Fugue=L'art de la fuga
Canonic Variations on 'Vom himmel hoch, da komm ich her'=Variacions canòniques sobre «Vom Himmel hoch, da komm ich her»
Capriccio on the Departing of his Most Beloved Brother en si bemoll major=Capritx sobre la partida del seu estimadíssim germà
Chromatic Fantasia and Fugue en re menor=Fantasia cromàtica i fuga en re menor
Passion According to St. John=Passió segons sant Joan
Passion According to St. Matthew=Passió segons sant Mateu
The Musical Offering=Ofrena musical
The Magic Flute=La flauta màgica
Adagio and Rondo for Glass Harmonica=Adagio i rondó per a harmònica de vidre
Concert Rondo en mi bemoll major for Horn and Orchestra=Rondó de concert per a trompa i orquestra en mi bemoll major
Double Horn Concerto en fa major=Concert per a dues trompes en fa major
Double Orchestra Concerto en la major=Concert per a dues orquestres en la major
Double Orchestra Concerto en do major=Concert per a dues orquestres en do major
Double Orchestra Concerto en fa major=Concert per a dues orquestres en fa major
Concerto Viola d'Amore and Lute en re menor=Concert per a viola d'amor i llaüt en re menor
Chaconne with 49 variations en do major=Xacona amb 49 variacions en do major
Alexander's Feast, ode for St. Cecilia's Day=El festí d'Alexandre
Cantata on the Accession of Emperor Leopold II=Cantata per l'entronització de l'emperador Leopold II
Funeral cantata on the Death of the Emperor Joseph II=Cantata fúnebre per la mort de l'emperador Josep II
Birthday Cantata for Prince Lobkowitz=Cantata d'aniversari per al príncep Lobkowitz
Calm Sea and Prosperous Voyage=Mar en calma i viatge feliç
Christ on the Mount of Olives=Crist a la muntanya de les Oliveres
Consecration of the House=La consagració de la casa
The Creatures of Prometheus=Les criatures de Prometeu
The Ruins of Athens=Les ruïnes d'Atenes
To the distant beloved=A l'estimada llunyana
British Folk Songs=Cançons populars britàniques
Irish Songs=Cançons irlandeses
Scottish Songs=Cançons escoceses
Welsh Songs=Cançons gal·leses
Songs of Various Nationalities=Cançons de diversos països
National Airs with Variations=Aires nacionals amb variacions
Variations on God Save the King=Variacions sobre «God Save the King»
Variations on a Waltz by Diabelli=Variacions sobre un vals de Diabelli
Variations on a March by Dressler=Variacions sobre una marxa de Dressler
Variations on a Minuet by Haibel=Variacions sobre un minuet de Haibel
Variations on a Theme from The Magic Flute=Variacions sobre un tema de La flauta màgica
12 Viennese German Dances=12 Danses alemanyes vieneses
12 Valsos, 17 Ländler and 9 Écossaises=12 Valsos, 17 Ländler i 9 Escoceses
16 German Dances and 2 Ecossaises=16 Danses alemanyes i 2 Escoceses
16 Ländler and 2 Écossaises=16 Ländler i 2 Escoceses
8 Galops and Écossaises=8 Galops i Escoceses
2 Minuets with 4 Trios=2 Minuets amb 4 trios
30 Minuets with Trios=30 Minuets amb trios
5 Minuets and Trios for String Quartet=5 Minuets i trios per a quartet de corda
5 German Dances and 7 Trios with Coda for String Quartet=5 Danses alemanyes i 7 trios amb coda per a quartet de corda
9 Landler for Violin=9 Ländler per a violí
The Hebrides: Overture en si menor=Les Hèbrides
Fantasy Pieces=Peces de fantasia
Fantasy pieces=Peces de fantasia
Five pieces in folk tone=Cinc peces en to popular
Scenes from Goethe's Faust=Escenes del Faust de Goethe
The Bride of Messina=La núvia de Messina
Variations on the name Abegg=Variacions Abegg
Obertura, Scherzo and Finale=Obertura, scherzo i finale
Piano Pieces for Young and Older Children=Peces per a piano per a petits i grans
Impromptus on a Theme by Clara Wieck=Impromptus sobre un tema de Clara Wieck
Concert Etudes on Caprices by Paganini=Estudis de concert sobre capritxos de Paganini
Polish Songs=Cançons poloneses
Introduction and Polonaise en do major=Introducció i polonesa en do major
Four Serious Songs=Quatre cançons serioses
German Folk Songs=Cançons populars alemanyes
Songs and Romances=Cançons i romances
Songs and romances=Cançons i romances
Songs and Dances of Death=Cançons i danses de la mort
Dawn on the Moscow River=Trenc d'alba sobre el riu Moscou
Mephistopheles' Song of the Flea=Cançó de la puça
On the Southern Shore of the Crimea=A la costa sud de Crimea
The Destruction of Sennacherib=La destrucció de Sennàquerib
The Seamstress=La cosidora
Children's Album: 24 Easy Pieces=Àlbum per a infants
Concert Fantasia for Piano and Orchestra en sol major=Fantasia de concert per a piano i orquestra en sol major
Liturgy of St. John Chrysostom=Litúrgia de sant Joan Crisòstom
The Liturgy of St. John Chrysostom=Litúrgia de sant Joan Crisòstom
None But the Lonely Heart=Només qui coneix l'enyorança
Romeo and Juliet=Romeu i Julieta
The Maid of Orléans=La donzella d'Orleans
The Seasons=Les estacions
The Sleeping Beauty=La bella dorment
The Snow Maiden=La donzella de neu
The Sorceress=L'encisera
The Storm=La tempesta
The Swan Lake=El llac dels cignes
Swan Lake=El llac dels cignes
The Nutcracker=El trencanous
The Tempest, en fa menor=La tempesta
The Tempest=La tempesta
The Tempest: Suite núm. 1=La tempesta, suite núm. 1
The Tempest: Suite núm. 2=La tempesta, suite núm. 2
1812 Festival Overture, en mi bemoll major=Obertura 1812
4 Romantic Pieces=4 Peces romàntiques
Evening Songs=Cançons del vespre
From the Bohemian Forest=Del bosc de Bohèmia
The Cunning Peasant=El pagès astut
The Devil and Kate=El diable i Caterina
The Golden Spinning Wheel, B.197=La filosa d'or
The Golden Spinning Wheel=La filosa d'or
The Noon Witch=La bruixa del migdia
The Spectre's Bride=La núvia de l'espectre
The Water Goblin=El follet de les aigües
The Wild Dove=El colom salvatge
Scottish Dances=Danses escoceses
Premiere Rhapsodie for Clarinet and Piano=Primera rapsòdia per a clarinet i piano
Tzigane: Concert Rhapsody for Violin and Orchestra=Tzigane, per a violí i orquestra
Rhapsody on a Theme by Paganini=Rapsòdia sobre un tema de Paganini
The Bells, choral symphony=Les campanes
The Isle of the Dead=L'illa dels morts
The Miserly Knight=El cavaller avar
The Spring=La primavera
Night Ride and Sunrise=Cavalcada nocturna i sortida del sol
Lemminkäinen Suite: 4 Legends from the Kalevala=Suite Lemminkäinen
The Oceanides=Les Oceànides
The Maiden in the Tower=La donzella de la torre
The Wood Nymph=La nimfa del bosc
The Water Sprite=L'esperit de l'aigua
The Origin of Fire=L'origen del foc
Pan and Echo=Pan i Eco
March of the Jaegers=Marxa dels Jäger
5 Christmas Songs=5 Cançons de Nadal
10 Little Pieces=10 Peces petites
3 Little Pieces=3 Peces petites
4 Little Pieces for Organ=4 Peces petites per a orgue
5 Little Pieces=5 Peces petites
9 Little Piano Pieces=9 Peces petites per a piano
33 Small Pieces=33 Peces petites
4 Lyric Pieces=4 Peces líriques
Kyllikki: 3 Lyric Pieces=Kyllikki
6 Finnish Folk Songs=6 Cançons populars fineses
6 Children's Songs=6 Cançons infantils
7 Character Pieces=7 Peces de caràcter
15 Hungarian Peasant Songs=15 Cançons camperoles hongareses
2 Romanian Dances=2 Danses romaneses
7 Romanian Folk Dances=Danses populars romaneses
4 Orchestral Pieces=4 Peces per a orquestra
8 Improvisations on Hungarian Peasant Songs=8 Improvisacions sobre cançons camperoles hongareses
For Children : 85 Teaching Pieces in 4 volumes=Per als infants
Hungarian Peasant Songs=Cançons camperoles hongareses
Mikrokosmos: 153 Progressive Piano Pieces in 6 volumes=Mikrokosmos
7 Pieces from Mikrokosmos=7 Peces de Mikrokosmos
Music for Strings, Percussion and Celesta=Música per a corda, percussió i celesta
Out of Doors=A l'aire lliure
Romanian Christmas Carols, 20 pieces in 2 series=Nadales romaneses
The Miraculous Mandarin=El mandarí meravellós
The Wooden Prince=El príncep de fusta
Transylvanian Dances=Danses de Transsilvània
Concertino for String Quartet=Concertino per a quartet de corda
Five Easy Pieces=Cinc peces fàcils
Three Easy Pieces=Tres peces fàcils
Four Russian Peasant Songs=Quatre cançons camperoles russes
Four Russian Songs=Quatre cançons russes
Four Songs=Quatre cançons
Four Pieces=Quatre peces
Movements for Piano and Orchestra=Moviments per a piano i orquestra
Symphonies of Wind Instruments=Simfonies d'instruments de vent
Symphony of Psalms=Simfonia dels salms
Symphony in Three Movements=Simfonia en tres moviments
The Fairy’s Kiss=El petó de la fada
The Firebird=L'ocell de foc
The Flood=El diluvi
The King of the Stars=El rei de les estrelles
The Rake's Progress=La carrera del llibertí
The Rite of Spring=La consagració de la primavera
Three Pieces for Clarinet=Tres peces per a clarinet
Three Pieces for String Quartet=Tres peces per a quartet de corda
Three Songs from William Shakespeare=Tres cançons de William Shakespeare
5 Melodies for Violin and Piano=5 Melodies per a violí i piano
Ivan the Terrible=Ivan el Terrible
Music for Children=Música per a infants
Peter and the Wolf=Pere i el llop
Tales of an Old Grandmother=Contes de l'àvia
The Fiery Angel=L'àngel de foc
The Gambler=El jugador
The Love for Three Oranges=L'amor de les tres taronges
The Prodigal Son=El fill pròdig
The Tale of the Stone Flower=La flor de pedra
The Ugly Duckling=L'aneguet lleig
War and Peace=Guerra i pau
24 Preludes and Fugues=24 Preludis i fugues
From Jewish Folk Poetry=De la poesia popular jueva
Lady Macbeth of the Mtsensk District=Lady Macbeth de Mtsensk
Suite on Verses of Michelangelo=Suite sobre versos de Miquel Àngel
The Age of Gold=L'edat d'or
The Bolt=El cargol
The Gadfly=El tàvec
The Gamblers=Els jugadors
The Limpid Stream=El rierol clar
The Nose=El nas
The Second Waltz=El segon vals
The Fall of Berlin=La caiguda de Berlín
The Golden Hills=Les muntanyes daurades
6 Spanish Songs=6 Cançons espanyoles
Two Pieces by D.Scarlatti=Dues peces de Domenico Scarlatti
Excerpts from Suite Española=Fragments de la Suite espanyola
4 Spanish Pieces=4 Peces espanyoles
7 Popular Spanish Songs=7 Cançons populars espanyoles
Night on Bald Mountain=Una nit a la muntanya pelada
Pictures at an Exhibition=Quadres d'una exposició
Variations on a Rococo Theme=Variacions sobre un tema rococó
Variations on La ci darem la mano=Variacions sobre «Là ci darem la mano»
Variations on Ah vous dirais-je, Maman=Variacions sobre «Ah! vous dirai-je, maman»
A Midsummer Night's Dream=El somni d'una nit d'estiu
St. Paul=Paulus
Bluebeard's Castle=El castell de Barbablava
Cinderella=La Ventafocs
Die Schöpfung=La creació
Die Jahreszeiten=Les estacions
Israel in Egypt=Israel a Egipte"""
TITOL=dict(l.split("=",1) for l in T.splitlines())
SOBRENOM={"Alla turca":"Alla turca","American":"Americà","Archduke":"Arxiduc","Choral":"Coral","Classical":"Clàssica","Clock":"El rellotge","Death and the Maiden":"La mort i la donzella","Dissonance":"Dissonàncies","Drum Roll":"El redoble de timbals","Eine Kleine Nachtmusik":"Eine kleine Nachtmusik","Emperor":"Emperador","Eroica":"Heroica","Farewell":"Els adeus","Fifths":"Les quintes","Fingal's Cave":"La gruta de Fingal","From the New World":"Del Nou Món","Ghost":"Dels esperits","Great":"La gran","Harp":"Les arpes","Heroic":"Heroica","In Memory of a Great Artist":"En memòria d'un gran artista","Italian":"Italiana","Jupiter":"Júpiter","Lark":"L'alosa","Leningrad":"Leningrad","Little Fugue":"Petita fuga","Little Russian":"Petita Rússia","London":"Londres","Military":"Militar","Miracle":"El miracle","Moonlight":"Clar de lluna","Paris":"París","Pastoral":"Pastoral","Pathétique":"Patètica","Posthorn":"Posthorn","Prague":"Praga","Prussian":"Prussià","Razumovsky":"Razumovski","Reformation":"La Reforma","Resurrection":"Resurrecció","Rhenish":"Renana","Romantic":"Romàntica","Scottish":"Escocesa","Spring":"Primavera","Surprise":"La sorpresa","Tempest":"La tempesta","The Creation":"","The Seasons":"","The Cuckoo and the Nightingale":"El cucut i el rossinyol","The Harmonious Blacksmith":"El ferrer harmoniós","The Hunt":"La caça","The Sun":"El sol","The Trout":"La truita","Titan":"Tità","Tragic":"Tràgica","Turkish":"Turc","Unfinished":"Inacabada","Six Little Preludes":"Petits preludis"}
FORA=set('''mahler-das-lied-von-der-erde
mahler-ruckert-lieder
mahler-symphony-no-1-in-d-major-titan
mahler-symphony-no-2-in-c-minor-resurrection
mahler-symphony-no-5-in-c-sharp-minor
mahler-symphony-no-6-in-a-minor
mahler-symphony-no-9-in-d-major
verdi-la-traviata
verdi-otello
verdi-requiem
verdi-rigoletto
mussorgski-pictures-at-an-exhibition
txaikovski-romeo-and-juliet
txaikovski-the-swan-lake-op-20
txaikovski-the-swan-lake-op-20a
stravinski-petrushka
stravinski-symphony-of-psalms
stravinski-the-firebird
stravinski-the-rite-of-spring
ravel-bolero
ravel-daphnis-et-chloe
ravel-gaspard-de-la-nuit
ravel-piano-concerto-for-the-left-hand
ravel-piano-concerto-in-g
ravel-string-quartet-in-f
falla-el-amor-brujo
falla-noches-en-los-jardines-de-espana-for-piano-and-orchestra-g
prokofiev-romeo-and-juliet-op-64
beethoven-missa-solemnis-op-123
beethoven-piano-concerto-no-4-in-g-major-op-58
beethoven-piano-concerto-no-5-in-e-flat-major-op-73-emperor
beethoven-piano-sonata-no-14-in-c-sharp-minor-op-27-no-2-moonlight
beethoven-piano-sonata-no-21-in-c-major-op-53-waldstein
beethoven-piano-sonata-no-23-in-f-minor-op-57-appassionata
beethoven-piano-sonata-no-29-in-b-flat-major-op-106-hammerklavier
beethoven-piano-sonata-no-32-in-c-minor-op-111
beethoven-piano-sonata-no-8-in-c-minor-op-13-pathetique
beethoven-string-quartet-no-14-in-c-sharp-minor-op-131
beethoven-string-quartet-no-15-in-a-minor-op-132
beethoven-symphony-no-3-in-e-flat-major-op-55-eroica
beethoven-symphony-no-4-in-b-flat-major-op-60
beethoven-symphony-no-5-in-c-minor-op-67
beethoven-symphony-no-6-in-f-major-op-68-pastoral
beethoven-symphony-no-7-in-a-major-op-92
beethoven-symphony-no-8-in-f-major-op-93
beethoven-symphony-no-9-in-d-minor-op-125-choral
beethoven-variations-on-a-waltz-by-diabelli-op-120
beethoven-violin-sonata-no-9-in-a-major-op-47-kreutzer
dvorak-cello-concerto-in-b-minor-op-104
dvorak-symphony-no-9-in-e-minor-op-95-from-the-new-world
bartok-concerto-for-orchestra-bb123-sz-116
bartok-concerto-for-orchestra-bb127-sz-116
granados-goyescas-h-63
granados-goyescas-h-64-dlr-2-4
granados-goyescas-opera-h-65
albeniz-iberia-suite-b-47-books-1-4
albeniz-iberia-suite-for-orchestra
rakhmaninov-rhapsody-on-a-theme-by-paganini-op-43
haydn-die-schopfung-hob-xxi-2-the-creation
bach-passion-according-to-st-matthew-bwv-244'''.split())
PAR={"Variations":"Variacions","Variation":"Variació","Prelude":"Preludi","Fugue":"Fuga","Rondo":"Rondó","Minuets":"Minuets","Theme":"Tema","Adagio":"Adagio","Allegro":"Allegro","Andante":"Andante","Introduction":"Introducció","Fantasy":"Fantasia","Fantasia":"Fantasia","Scherzo":"Scherzo","March":"Marxa","Finale":"Finale","Presto agitato":"Presto agitato","Trios":"Trios"}
def per_regla(t):
    """Patrons que es repeteixen: «Variations on a Theme by X», «Adagio and Fugue en do menor»"""
    m=re.match(r"^(\d+ )?(?:Variations|Variacions)( and Fugue)? on an? (?:Original )?Theme (?:by|of) (.+?)( en .+)?$",t)
    if m: return (m[1] or "")+"Variacions"+(" i fuga" if m[2] else "")+" sobre un tema "+("d'" if re.match(r"[AEIOUH]",m[3]) and not m[3].startswith("Ha") else "de ")+m[3]+(m[4] or "")
    m=re.match(r"^([A-Z]\w+(?: \w+)?),? (and|with) ([A-Z]\w+)( [a-z]\w+)?( en (?:do|re|mi|fa|sol|la|si).*)?$",t)
    if m and m[1] in PAR and m[3] in PAR: return PAR[m[1]]+(" i " if m[2]=="and" else " amb ")+(PAR[m[3]][0].lower()+PAR[m[3]][1:])+(m[4] or "")+(m[5] or "")
    return t

# 20-12-2026: títols de la cerca de la nit
TITOL.update({
"French Overture en si menor": "Obertura francesa en si menor",
"Tocata, Adagio and Fugue en do major": "Tocata, adagio i fuga en do major",
"Well-tempered Clavier, Book 2": "El clavecí ben temprat, llibre 2",
"Canon trias harmonica a8, in contrary motion": "Canon trias harmonica a 8",
"English Songs": "Cançons angleses",
"Harpsichord Suite in E": "Suite per a clavecí en mi major",
"Jubilate,for soloists, chorus and orchestra": "Jubilate",
"Sonata with double keys en sol menor": "Sonata per a dos teclats en sol menor",
"24 Minuets and trios": "24 Minuets i trios",
"5 Contredances and quadrille": "5 Contradanses i quadrilla",
"Andantino with Variations en la major": "Andantino amb variacions en la major",
"Trio amb baríton (viola) núm. 52 en re menor and D": "Trio amb baríton (viola) núm. 52 en re menor i re major",
"Ar hyd y nos, folk song": "Ar hyd y nos",
"Die Warnung, part song": "Die Warnung",
"Erddigan Caer y Waun, folk song": "Erddigan Caer y Waun",
"Fee him, father, folk song": "Fee him, father",
"I had a horse, folk song": "I had a horse",
"Maltreath, folk song": "Maltreath",
"Dixit Dominus and Magnificat en do major": "Dixit Dominus i Magnificat en do major",
"Little Masonic Cantata": "Petita cantata maçònica",
"Minuets with Contradanses": "Minuets i contradanses",
"Piano Piece en fa major": "Peça per a piano en fa major",
"Leonore Overture núm. 3": "Obertura Leonora núm. 3",
"2 Marches caractéristiques in C for": "2 Marxes característiques en do major",
"8 Variacions en do on a Theme from Hérold's": "8 Variacions sobre un tema de «Marie» d'Hérold",
"8 Variations on a French Song en mi menor": "8 Variacions sobre una cançó francesa en mi menor",
"8 Variations on an Original Theme en la bemoll major": "8 Variacions sobre un tema original en la bemoll major",
"Allegro moderato and Andante": "Allegro moderato i andante",
"Der Taucher and": "Der Taucher",
"Romances sense paraules, Book 5": "Romances sense paraules, llibre 5",
"Grand Duo on Themes from Robert Le Diable": "Gran duo sobre temes de «Robert le diable»",
"Variations on 'Non più mesta'": "Variacions sobre «Non più mesta»",
"Variations on a German Air": "Variacions sobre un aire alemany",
"2 Episodes from Lenau's Faust": "2 Episodis del Faust de Lenau",
"2 Episodes of Lenaus Faust": "2 Episodis del Faust de Lenau, per a piano a quatre mans",
"2 Pieces from 'Lohengrin' and 'Tännhauser'": "2 Peces de «Lohengrin» i «Tannhäuser»",
"3 Songs from William Tell": "3 Cançons de Guillem Tell",
"5 Hungarian Folk Songs": "5 Cançons populars hongareses",
"6 Melodies of Franz Schubert": "6 Melodies de Franz Schubert",
"6 Organ Preludes and Fugues": "6 Preludis i fugues per a orgue",
"6 Polish Songs": "6 Cançons poloneses",
"Andante finale and March": "Andante final i marxa",
"Ballad from 'The Flying Dutchman'": "Balada de «L'holandès errant»",
"Benedictus and Offertorium aus der ungarischen Krönungsmesse": "Benedictus i ofertori de la Missa de la coronació hongaresa",
"Benedictus and Offertorium": "Benedictus i ofertori",
"Concert Paraphrase of 'Ernani'": "Paràfrasi de concert d'«Ernani»",
"Concert Paraphrase of 'Rigoletto'": "Paràfrasi de concert de «Rigoletto»",
"Elegie: Die Zelle in Nonnenwerth and piano": "Elegie: Die Zelle in Nonnenwerth",
"Fantasia on Hungarian Folk Themes": "Fantasia sobre temes populars hongaresos",
"Fantasy and Fugue on the chorale 'Ad nos, ad salutarem undam'": "Fantasia i fuga sobre el coral «Ad nos, ad salutarem undam»",
"Fantasy and Fugue on the Chorale Ad nos, ad salutarem undam": "Fantasia i fuga sobre el coral «Ad nos, ad salutarem undam»",
"Fantasy and Fugue on the Theme B-A-C-H": "Fantasia i fuga sobre el tema B-A-C-H",
"Grand fantasy on motives of 'Soirées Musicales': La serenata e L'orgia": "Gran fantasia sobre motius de les «Soirées musicales»: La serenata e L'orgia",
"Hungarian Battle March": "Marxa de batalla hongaresa",
"Hungarian Coronation Mass": "Missa de la coronació hongaresa",
"Mephisto Waltz núm. 1": "Vals Mephisto núm. 1",
"Mephisto Waltz núm. 2": "Vals Mephisto núm. 2",
"Mephisto Waltz núm. 4": "Vals Mephisto núm. 4",
"O du mein holder Abendstern, from 'Tannhäuser'": "O du mein holder Abendstern, de «Tannhäuser»",
"American Centennial March": "Marxa del centenari americà",
"A Society Tale: The Goat": "Un conte de societat: El boc",
"Duma on a theme of V. A. Loginov": "Duma sobre un tema de V. A. Loginov",
"Festive March": "Marxa festiva",
"In the Village, quasi fantasia": "Al poble, quasi fantasia",
"Oedipus in Athens": "Èdip a Atenes",
"Yarema's Song": "Cançó de Iarema",
"Slavonic March": "Marxa eslava",
"In Nature's Realm": "Al regne de la natura",
"Symphonic Variations on 'I am a Fiddler'": "Variacions simfòniques sobre «Soc un violinista»",
"Images, Book 2": "Images, llibre 2",
"Préludes, Book 2": "Préludes, llibre 2",
"Nocturne and Scherzo for Cello and Piano": "Nocturn i scherzo per a violoncel i piano",
"3 Russian Songs": "3 Cançons russes",
"Chopin: Variations on a Theme by Chopin": "Variacions sobre un tema de Chopin",
"Letter to K. S. Stanislavsky": "Carta a K. S. Stanislavski",
"Three Nocturnes": "Tres nocturns",
"11 Variations on a harmonic formula in D": "11 Variacions sobre una fórmula harmònica en re",
"3 Choral Songs": "3 Cançons corals",
"7 Songs of Runeberg": "7 Cançons de Runeberg",
"Academic March": "Marxa acadèmica",
"Allegretto in G": "Allegretto en sol",
"Andante grazioso in D": "Andante grazioso en re",
"Andante, Adagio and Allegro maestoso": "Andante, adagio i allegro maestoso",
"Andantino in C": "Andantino en do",
"Aubade in A": "Aubade en la",
"Presto in D": "Presto en re",
"Scherzino in F": "Scherzino en fa",
"Preludio in D": "Preludio en re",
"Carminalia, 3 songs": "Carminalia",
"Christmas Song": "Cançó de Nadal",
"Fuga for Martin Wegelius": "Fuga per a Martin Wegelius",
"Hymn of the Earth": "Himne de la terra",
"In Memoriam, funeral march": "In memoriam",
"Interludium and Maestoso en do menor": "Interludi i maestoso en do menor",
"Karelia Overture": "Obertura Karelia",
"Karelia's Fate, patriotic march": "El destí de Carèlia",
"March of the Workers": "Marxa dels treballadors",
"Nights of Jealousy, recitation": "Nits de gelosia",
"Trettondagsafton, 2 incidental song settings": "Trettondagsafton",
"3 Hungarian Folk Tunes": "3 Melodies populars hongareses",
"3 Hungarian Folksongs from Csík": "3 Cançons populars hongareses de Csík",
"4 Old Hungarian Folksongs": "4 Cançons populars hongareses antigues",
"4 Piano Pieces, DD71": "4 Peces per a piano",
"5 Hungarian Folksongs": "5 Cançons populars hongareses",
"Choruses in 2 and 3 Parts, 27 works": "27 Cors a dues i tres veus",
"Ciaia Sonata in G": "Sonata de Della Ciaia en sol",
"Dance Suite": "Suite de danses",
"Eight Hungarian Folksongs": "Vuit cançons populars hongareses",
"First Term at the Piano": "Primer trimestre al piano",
"From Gyergó": "De Gyergó",
"Húsz magyar népdal in 4 volumes": "Vint cançons populars hongareses",
"Romanian Dance": "Dansa romanesa",
"Two Portraits": "Dos retrats",
"Faun and Shepherdess": "El faune i la pastora",
"Funeral Song": "Cant fúnebre",
"Song of the Volga Boatmen": "Cançó dels remers del Volga",
"Three Japanese Lyrics": "Tres poemes de la lírica japonesa",
"Three Songs: Recollections of my Childhood": "Tres cançons: records de la meva infantesa",
"Two Melodies": "Dues melodies",
"Two Poems by Paul Verlaine": "Dos poemes de Paul Verlaine",
"Two Poems of Balmont": "Dos poemes de Balmont",
"3 Children's Song": "3 Cançons infantils",
"4 Portraits and Dénoument": "4 Retrats i desenllaç",
"Betrothal in a Monastery": "Noces al monestir",
"Concertino for Cello and Orchestra en sol menor": "Concertino per a violoncel i orquestra en sol menor",
"Green Jar, folk song": "La gerra verda",
"Hail to Stalin": "Salutació a Stalin",
"Ode to the End of the War": "Oda a la fi de la guerra",
"On Guard of Peace": "En guàrdia per la pau",
"On the Dnieper": "A la vora del Dnièper",
"Overture on Hebrew Themes": "Obertura sobre temes hebreus",
"Russian Overture": "Obertura russa",
"Songs of Our Times": "Cançons dels nostres dies",
"Symphonic Song": "Cant simfònic",
"The Year 1941": "L'any 1941",
"Things in Themselves, 2 pieces": "Coses en si mateixes",
"To My Homeland": "A la meva pàtria",
"Waltz Suite": "Suite de valsos"
})
# Gravacions que sonaven una altra obra (revisades a mà amb sospites.py); cal tornar-les a buscar
MALES=set('''albeniz-rhapsodia-cubana-op-66-b-13
bach-cantata-no-205-der-zufriedengestellte-aulos-zerreisset-zer
bach-cantata-no-36-schwingt-freudig-euch-empor-bwv-36
bach-cantata-no-43-gott-fahret-auf-mit-jauchzen-bwv-43
bach-cantata-no-57-selig-ist-der-mann-bwv-57
bach-christe-der-du-bist-der-helle-tag
bartok-andante
chopin-andantino-for-piano-in-g-minor-b-117
chopin-etudes-op-25
chopin-nocturne-in-c-minor-b-108
chopin-polonaise-in-a-flat-major-b-5
granados-impromptu-op-39-h-70
handel-chaconne-in-g-minor-hwv-259
handel-flute-sonata-in-e-minor-op-1-no-1a-hwv-379
handel-flute-sonata-in-e-minor-op-1-no-1b-hwv-359b
haydn-andante-in-g-minor-hob-xvi-11-ii
haydn-divertimento-in-e-major-for-flute-or-2-oboes-2-horns-2-vio
haydn-lo-speziale-hob-xxviii-3
haydn-mass-for-soloists-chorus-organ-and-orchestra-in-b-flat-maj-2
haydn-mass-for-soloists-chorus-organ-and-orchestra-in-b-flat-maj-3
liszt-der-asra-s-554-2-r-239-2
liszt-mephisto-waltz-no-3-s-216-r-38
prokofiev-visions-fugitives-op-22
rakhmaninov-all-glory-to-god
schubert-3-gesange-d-902-op-83
schubert-bagatelle-for-violin-and-piano-op-13-no-9-die-biene
sibelius-4-themes-for-string-quartet
sibelius-alla-marcia-in-c-major-for-piano-trio
sibelius-allegretto-in-a
sibelius-allegretto-in-a-flat-major-for-piano-trio
sibelius-allegretto-in-a-major-for-solo-violin-js-deest
sibelius-allegretto-in-b-flat-major-for-string-quartet
sibelius-allegro-for-brass-septet-and-triangle-in-e-flat-minor
sibelius-allegro-in-c-major-for-piano-trio
sibelius-allegro-in-g-minor
sibelius-allegro-in-g-minor-for-string-quartet
sibelius-andante-cantabile-in-g
sibelius-andantino-in-a-major-for-piano-trio
sibelius-andantino-in-a-minor
sibelius-moderato-in-a-minor-for-piano-trio
vivaldi-concerto-for-violin-2-oboes-2-horns-and-bassoon-in-f-major
vivaldi-concerto-for-violin-2-oboes-2-horns-bassoon-strings-and-co
vivaldi-concerto-for-violin-2-trombones-da-caccia-2-oboes-and-bass
vivaldi-concerto-in-f-for-2-horns-and-strings'''.split())
MALES|=set('''schumann-gedichte-und-requiem-op-90
schumann-songs-op-104
txaikovski-valse-scherzo-for-violin-and-orchestra-in-c-major-op-34
dvorak-4-eclogues-b-103-op-56
monteverdi-crudel-perche-mi-fuggi-sv55
mendelssohn-concerto-for-2-pianos-and-orchestra-in-a-flat-major
mendelssohn-symphony-no-1-in-c-minor-op-11
xostakovitx-the-first-echelon-op-99'''.split())
MALES|=set('''handel-terpsichore-hwv-8b
beethoven-allegretto-in-c-minor-hess69
beethoven-allegretto-in-c-minor-woo-53
beethoven-duo-for-2-flutes-in-g-major-woo-26
beethoven-landler-woo-11
beethoven-rondo-in-a-major-woo-49'''.split())
# Revisió 2026-12-23 (sospites.py): pistes d'una altra obra, d'un altre Strauss, arranjaments, «Chiptune», la mateixa pista per a moltes obres
MALES|=set('''monteverdi-ardo-avvampo-mi-struggo-for-8-voices-and-2-violins-sv152
monteverdi-crudel-perche-mi-fuggi-sv55
monteverdi-dolcissimo-uscignolo-sv161
monteverdi-eri-gia-tutta-mia-for-soprano-sv248
monteverdi-gira-il-nemico-insidioso-sv148
monteverdi-la-violetta-sv-240
monteverdi-maledetto-sia-l-aspetto-for-soprano-sv246
monteverdi-mentre-vaga-angioletta-madrigal-for-2-tenors-and-continuo
monteverdi-messa-a-quatro-voci-et-salmi-sv204
monteverdi-perfidissimo-volto-madrigal-a5-sv69
monteverdi-poi-che-del-mio-dolore-sv30
monteverdi-quel-sguardo-sdegnosetto-sv247-no-1
monteverdi-questa-ordi-il-laccio-sv35
monteverdi-su-su-su-pastorelli-vezzosi-sv166
monteverdi-usciam-ninfe-homai-fuor-di-questi-boschi-sv34
monteverdi-vago-augelletto-che-cantando-vai-sv156
vivaldi-concerto-for-violin-2-oboes-2-horns-and-bassoon-in-f-major
vivaldi-concerto-for-violin-2-oboes-2-horns-bassoon-strings-and-co
vivaldi-concerto-for-violin-2-trombones-da-caccia-2-oboes-and-bass
vivaldi-la-virtu-trionfante-dell-amore-e-dell-odio-overo-il-tigran
vivaldi-sinfonia-in-a-major-rv-85-anh
vivaldi-trio-sonata-in-b-major-rv-80
vivaldi-trio-sonata-in-c-major-rv-82
vivaldi-trio-sonata-in-g-minor-rv-81
bach-cantata-no-205-der-zufriedengestellte-aulos-zerreisset-zer
bach-cantata-no-36-schwingt-freudig-euch-empor-bwv-36
bach-cantata-no-43-gott-fahret-auf-mit-jauchzen-bwv-43
bach-cantata-no-57-selig-ist-der-mann-bwv-57
bach-der-tag-der-ist-so-freudenreich-bwv-605
bach-erbarm-dich-mein-o-herre-gott-bwv-721
bach-fuga-sopra-il-magnificat-meine-seele-erhebet-den-herren-bw
bach-gott-durch-deine-gute-bwv-600
bach-herr-gott-dich-loben-wir-bwv-373
bach-herzlich-tut-mich-verlangen-bwv-727
bach-in-dulci-jubilo-bwv-608
bach-in-dulci-jubilo-bwv-729
bach-in-dulci-jubilo-bwv-751
bach-jesu-meine-freude-bwv-610
bach-jesus-meine-zuversicht-bwv-728
bach-keyboard-concerto-in-e-major-bwv-1053
bach-komm-heiliger-geist-bwv-652
bach-lob-sei-dem-allmachtigen-gott-bwv-602
bach-lobt-gott-ihr-christen-allzugleich-bwv-609
bach-meinen-jesum-lass-ich-nicht-jesus-bwv-379
bach-nun-danket-alle-gott-bwv-657
bach-nun-freut-euch-lieben-christen-g-mein-bwv-734
bach-nun-komm-der-heiden-heiland-bwv-599
bach-puer-natus-in-bethlehem-bwv-603
bach-schmucke-dich-o-liebe-seele-bwv-654
bach-solo-concerto-no-1-in-d-major-bwv-972
bach-solo-concerto-no-10-in-c-minor-bwv-981
bach-solo-concerto-no-11-in-b-flat-major-bwv-982
bach-solo-concerto-no-13-in-c-major-bwv-984
bach-solo-concerto-no-14-in-g-minor-bwv-985
bach-solo-concerto-no-2-in-g-major-bwv-973
bach-solo-concerto-no-4-in-g-minor-bwv-975
bach-solo-concerto-no-5-in-c-major-bwv-976
bach-solo-concerto-no-7-in-f-major-bwv-978
bach-solo-concerto-no-9-in-g-major-bwv-980
bach-sonata-no-2-for-solo-violin-in-a-minor-bwv-1003
bach-vom-himmel-kam-der-engel-schaar-bwv-607-in-dulci-jubilo-bw
bach-vom-himmel-kam-der-engel-schar-bwv-607
bach-wachet-auf-ruft-uns-die-stimme-bwv-645-sleepers-awake
bach-well-tempered-clavier-book-2-bwv-870-893
bach-wenn-wir-in-hochsten-noten-sein-bwv-668
handel-flute-sonata-in-e-minor-op-1-no-1b-hwv-359b
handel-flute-sonata-in-e-minor-op-1-no-1a-hwv-379
handel-recorder-sonata-in-a-minor-op-1-no-4-hwv-362
handel-terpsichore-hwv-8b
handel-trio-sonata-in-g-minor-op-2-no-5-hwv-390
handel-violin-sonata-in-d-minor-op-1-no-1-hwv-359a
haydn-andante-in-g-minor-hob-xvi-11-ii
haydn-divertimento-in-e-major-for-flute-or-2-oboes-2-horns-2-vio
haydn-mass-for-soloists-chorus-organ-and-orchestra-in-b-flat-maj-2
haydn-mass-for-soloists-chorus-organ-and-orchestra-in-b-flat-maj-3
haydn-missa-in-tempore-belli-for-soloists-chorus-organ-and-orche
haydn-string-quartet-in-b-flat-major-hob-iii-69-op-71-no-1
haydn-the-night-her-silent-sable-wore-hob-xxxia-219bis
haydn-trio-for-2-violins-and-cello-in-c-major-hob-v-16
mozart-per-quel-paterno-amplesso-k-79
mozart-violin-sonata-no-10-in-b-flat-major-k-15
beethoven-allegretto-in-c-minor-hess69
beethoven-allegretto-in-c-minor-woo-53
beethoven-duo-for-2-flutes-in-g-major-woo-26
beethoven-duo-for-2-violins-in-a-major-woo-34
beethoven-landler-woo-11
beethoven-rondo-in-a-major-woo-49
schubert-3-gesange-d-902-op-83
schubert-der-knabe-in-der-wiege-d-579
schubert-gebet-d-815-op-posth-139
schubert-mondenschein-d-875-op-102-des-mondes-zauberblume-lacht
schubert-punschlied-d-277-vier-elemente
schubert-rastlose-liebe-d-138-op-51
schubert-rauberlied-quartet-for-male-voices-d-435-no-13
schubert-waldesnacht-d-708
mendelssohn-concerto-for-2-pianos-and-orchestra-in-a-flat-major
mendelssohn-symphony-no-1-in-c-minor-op-11
schumann-gedichte-und-requiem-op-90
schumann-songs-op-104
chopin-andantino-for-piano-in-g-minor-b-117
chopin-nocturne-in-c-minor-b-108
chopin-waltz-in-e-major-b-44
liszt-der-asra-s-554-2-r-239-2
liszt-mephisto-waltz-no-3-s-216-r-38
liszt-orpheus-s-638
liszt-regina-coeli-laetare-s-663
liszt-resignazione-s-187
liszt-stabat-mater-s-579-3
liszt-tscherkessenmarsch-aus-russlan-ludmilla-for-piano-4-hands
liszt-two-lieder-s-494-495
brahms-lieder-op-49
bruckner-pange-lingua-wab-32
txaikovski-valse-scherzo-for-violin-and-orchestra-in-c-major-op-34
dvorak-4-eclogues-b-103-op-56
dvorak-festival-march-b-88-op-54
dvorak-from-the-bohemian-forest-b-133-op-68
sibelius-allegro-for-brass-septet-and-triangle-in-e-flat-minor
sibelius-andantino-in-a-major-for-piano-trio
sibelius-lemminkainen-suite-4-legends-from-the-kalevala-op-22
sibelius-march-of-the-jaegers-for-male-chorus-and-piano-op-91a
sibelius-moderato-in-a-minor-for-piano-trio
bartok-from-gyergo-for-recorder-and-piano-bb45a-sz-35
prokofiev-visions-fugitives-op-22
xostakovitx-the-first-echelon-op-99
xostakovitx-the-tale-of-the-priest-and-his-servant-balda-op-36a
albeniz-rhapsodia-cubana-op-66-b-13
granados-impromptu-op-39-h-70
telemann-overture-suite-in-d-for-trumpet-strings-and-continuo-twv-5
telemann-quartet-for-flute-viola-da-gamba-bassoon-and-continuo-in-b
alessandro-marcello-oboe-concerto-in-d-minor-op-1-sf-935
scarlatti-sonata-in-a-major-k-101
scarlatti-sonata-in-a-major-k-182-l-139
scarlatti-sonata-in-a-major-k-219-l-393
scarlatti-sonata-in-a-major-k-220-l-342
scarlatti-sonata-in-a-major-k-221-l-259
scarlatti-sonata-in-a-major-k-222-l-309
scarlatti-sonata-in-a-major-k-268-l-41
scarlatti-sonata-in-a-major-k-269-l-307
scarlatti-sonata-in-a-major-k-279-l-468
scarlatti-sonata-in-a-major-k-280-l-237
scarlatti-sonata-in-a-major-k-285-l-91
scarlatti-sonata-in-a-major-k-300-l-92
scarlatti-sonata-in-a-major-k-301-l-493
scarlatti-sonata-in-a-major-k-320-l-341
scarlatti-sonata-in-a-major-k-321-l-258
scarlatti-sonata-in-a-major-k-343-l-291
scarlatti-sonata-in-a-major-k-344-l-295
scarlatti-sonata-in-a-major-k-368-l-s20
scarlatti-sonata-in-a-major-k-369-l-240
scarlatti-sonata-in-a-major-k-404-l-222
scarlatti-sonata-in-a-major-k-405-l-43
scarlatti-sonata-in-a-major-k-428-l-131
scarlatti-sonata-in-a-major-k-456-l-491
scarlatti-sonata-in-a-major-k-499-l-193
scarlatti-sonata-in-a-major-k-500-l-492
scarlatti-sonata-in-a-major-k-536-l-236
scarlatti-sonata-in-a-major-k-537-l-293
scarlatti-sonata-in-a-major-k-62-l-45
scarlatti-sonata-in-a-major-k-65-l-195
scarlatti-sonata-in-a-major-k-83-l-s31
scarlatti-sonata-in-a-minor-k-188-l-239
scarlatti-sonata-in-b-major-k-227-l-347
scarlatti-sonata-in-b-major-k-244-l-348
scarlatti-sonata-in-b-major-k-245-l-450
scarlatti-sonata-in-b-major-k-262-l-446
scarlatti-sonata-in-c-minor-k-22-l-360
scarlatti-sonata-in-c-sharp-minor-k-247-l-256
johann-strauss-fill-annika-quadrille-op-53
johann-strauss-fill-aurora-ball-tanze-op-87
johann-strauss-fill-bluette-polka-francaise-op-271
johann-strauss-fill-caroussel-marsch-op-133
johann-strauss-fill-chansonette-quadrille-op-259
johann-strauss-fill-concurrenzen-op-267
johann-strauss-fill-csardas-op-441
johann-strauss-fill-cycloiden-op-207
johann-strauss-fill-ernte-tanze-op-45
johann-strauss-fill-furst-bariatinsky-marsch-op-212
johann-strauss-fill-grossfursten-marsch-op-107
johann-strauss-fill-heski-holki-op-80
johann-strauss-fill-immer-heiterer-op-235
johann-strauss-fill-invitation-a-la-polka-mazur-polka-mazurka-op-277
johann-strauss-fill-kronungslieder-op-184
johann-strauss-fill-kunstler-quadrille-op-201
johann-strauss-fill-l-enfantillage-polka-francaise-op-202
johann-strauss-fill-le-papillon-polka-mazurka-op-174
johann-strauss-fill-motor-quadrille-op-129
johann-strauss-fill-sirenen-op-164
johann-strauss-fill-slaven-potpourri-op-39
johann-strauss-fill-wilde-rosen-op-42
grieg-4-romances-op-10
rimski-korsakov-4-songs-op-27'''.split())
# Revisió 2026-12-23 matí (sospites noves)
MALES|=set('''berlioz-le-ballet-des-ombres-for-chorus-and-piano-h-37-op-2
berlioz-waverly-h-26-op-1
franck-andantino-in-g-minor-for-organ-m-25
franck-messe-solennelle-for-3-voices-chorus-organ-harp-cello-and
franck-offertoire-in-a-major-for-harmonium
johann-strauss-fill-myrten-kranze-op-154
johann-strauss-fill-neues-leben-polka-francaise-op-278
johann-strauss-fill-quadrille-nach-motiven-der-oper-der-liebesbrunnen-op-10
ginastera-concerto-for-strings-op-33'''.split())
# Revisió 2026-12-24 (sospites noves)
MALES|=set('''sibelius-we-praise-thee-our-creator-op-23-no-6a
charpentier-magnificat-h-73
charpentier-marian-antiphon-cycle-for-the-church-year-for-3-or-4-voice
buxtehude-aria-and-10-variations-for-keyboard-in-c-major-buxwv246
buxtehude-aria-and-3-variations-for-harpsichord-in-a-minor-buxwv249
buxtehude-canzona-for-in-g-minor-buxwv173
biber-violin-sonata-in-c-minor-c-107
alessandro-scarlatti-fugue-secondo-tono-in-g-minor
alessandro-scarlatti-fugue-terzo-tono-in-a-minor
alessandro-scarlatti-toccata-for-keyboard-in-e-minor-turin-biblioteca-nazionale
alessandro-scarlatti-toccata-fuga-allegro-corrente-in-g-minor
alessandro-scarlatti-toccata-fuga-allegro-minuetto-presto-in-e-minor
albinoni-concerto-for-2-violins-2-violas-cello-and-continuo-in-b-fl
albinoni-sonata-a-cinque-for-violin-2-violas-and-continuo-in-c-majo
alessandro-marcello-concerto-for-2-oboes-in-b-flat-major-sf-943-no-10-with-ech
alessandro-marcello-concerto-for-2-oboes-in-e-minor-sf-939
alessandro-marcello-concerto-for-2-oboes-no-2-in-e-major-sf-938
alessandro-marcello-concerto-for-2-oboes-no-3-in-b-minor-sf-937
alessandro-marcello-concerto-for-2-oboes-no-6-in-g-major-sf-941
alessandro-marcello-concerto-for-2-oboes-no-1-in-d-major-sf-936
c-p-e-bach-fantasia-in-d-major-for-clavichord-h-160-wq-117-no-14
c-p-e-bach-fantasia-in-d-major-wq-112-2-h-144
c-p-e-bach-keyboard-sonata-in-a-major-wq-89-no-3-h-527
c-p-e-bach-psalm-8-psalm-setting-for-chorus-2-oboes-3-trumpets-string
c-p-e-bach-rondo-in-a-minor-h-262-wq-56-no-5
c-p-e-bach-rondo-in-c-major-h-260-wq-56-no-1
c-p-e-bach-sonatina-in-e-major-concerto-for-harpsichord-2-flutes-2-ho
c-p-e-bach-symphony-in-e-major-wq-182-no-6
c-p-e-bach-trio-sonata-for-2-violins-and-continuo-in-f-major-h-576-wq
c-p-e-bach-trio-sonata-for-2-violins-and-continuo-in-e-minor-h-577-wq
c-p-e-bach-trio-sonata-for-2-violins-and-continuo-in-f-major-h-590-wq
c-p-e-bach-trio-sonata-in-e-major-for-2-flutes-and-continuo-h-580-wq
c-p-e-bach-trio-sonata-for-2-violins-and-continuo-in-a-minor-h-582-wq
c-p-e-bach-weihnachts-musik-auf-schicke-dich-wq-249-h-815
boccherini-flute-sonata-no-2-in-c-major-op-5-g-26
boccherini-quintet-for-flute-and-strings-in-g-major-op-55
boccherini-sonata-for-2-cellos-in-c-major-g-74
boccherini-sonata-for-cello-and-continuo-in-c-major-g-6
boccherini-string-quintet-for-2-violins-viola-and-2-cellos-in-c-minor
boccherini-string-quintet-for-2-violins-viola-and-2-cellos-in-d-major
boccherini-symphony-in-d-major-g-520-op-42
boccherini-symphony-in-d-minor-g-522-op-45
berwald-quartet-for-piano-clarinet-horn-and-bassoon-in-e-flat-majo
clara-schumann-valses-romantiques-op-4
clara-schumann-souvenir-de-vienne-op-9
clara-schumann-scherzo-for-piano-no-2-in-c-minor-op-14
clara-schumann-romance-varie-op-3
clara-schumann-etude-in-a-flat-major-woo-4
clara-schumann-lieder-op-12
clara-schumann-romance-variee-op-3
clara-schumann-souvenir-de-vienne-op-9-2
clara-schumann-valses-romantiques-op-4-2
saint-saens-elevation-ou-communion-in-e-major-for-organ-or-harmonium-o
saint-saens-morceau-de-concert-for-violin-and-orchestra-in-g-major-op
saint-saens-tarantella-for-flute-clarinet-and-orchestra-op-6
bruch-serenade-for-violin-and-orchestra-in-a-minor-op-75
busoni-inno-variato-variations-for-piano-in-f-major-op-12-kiv-16
busoni-zwei-altdeutsche-lieder-op-18-kiv-207
schonberg-suite-septet-in-e-flat-major-op-29
martinu-concertino-for-piano-trio-and-strings-h-232
martinu-fleur-de-pecher-h-213bisb
barber-the-lovers-for-baritone-chorus-and-orchestra-op-43'''.split())
# Revisió 2026-12-28
MALES|=set('''braga-santos-requiem-op-41
smetana-sketches-op-4'''.split())
# Revisió 2026-12-27 (sospites noves de les compositores i Scarlatti)
MALES|=set('''scarlatti-sonata-in-a-major-k-286-l-394
scarlatti-sonata-in-a-major-k-323-l-95
scarlatti-sonata-in-f-sharp-major-k-332-l-62
farrenc-symphony-no-2-op-35
chaminade-lolita-op-54
beach-lento-espressivo-op-125
beach-villanelle-op-20'''.split())
# Revisió 2026-12-26 (sospites noves: to o títol d'una altra obra, fragments, arranjaments)
MALES|=set('''ockeghem-missa
marais-suite-for-2-treble-instruments-and-continuo-in-b-flat-majo
marais-suite-for-2-treble-instruments-and-continuo-in-e-minor
marais-suite-for-2-treble-instruments-and-continuo-in-g-minor
marais-suite-for-viola-da-gamba-and-continuo-in-a-minor
marais-suite-for-viola-da-gamba-and-continuo-in-b-minor
marcello-sonata-for-2-cellos-and-continuo-in-a-major-sf-756
marcello-sonata-for-2-cellos-and-continuo-in-b-flat-major-sf-758
marcello-sonata-for-2-cellos-and-continuo-in-c-minor-sf-753
weiss-suite-in-b-major
weiss-lute-sonata-in-e-flat-major-weisssw-10
weiss-partita-in-a-major-hs-18829-f-21v-27r
tartini-violin-concerto-in-b-minor-d-124
tartini-violin-concerto-in-b-minor-d-125
tartini-violin-concerto-in-c-major-d-11
tartini-violin-concerto-in-c-major-d-12
tartini-violin-concerto-in-c-major-d-13
tartini-violin-concerto-in-c-major-d-6
tartini-violin-concerto-in-e-major-d-53
tartini-violin-sonata-in-b-minor-b-h1
pergolesi-dalsigre-ahi-mia-dalsigre-chamber-cantata-for-soprano-and
pergolesi-luce-degli-occhi-mei-chamber-cantata-for-soprano-strings-a
pergolesi-segreto-tormento-chamber-cantata-for-soprano-strings-and-c
j-c-bach-sextet-for-keyboard-oboe-violin-cello-and-2-horns-in-c-cwb
j-c-bach-sonata-for-keyboard-in-c-minor-op-17-no-2-cw-a8
j-c-bach-symphonie-concertante-for-2-clarinets-and-bassoon-in-e-fla
j-c-bach-violin-sonata-in-f-major-op-16-no-6-cw-b15
stamitz-concerto-in-b-major-for-clarinet-bassoon-and-chamber-orche
stamitz-parthia-for-2-oboes-2-clarinet-2-horns-and-2-bassoons-no-1
stamitz-quartet-for-clarinet-and-strings-in-b-flat-major-op-19-no
stamitz-trio-sonata-no-6-for-flute-violin-and-continuo-op-14
salieri-trio-for-flute-oboe-and-bassoon-no-2-in-e-flat-major
hummel-concerto-for-piano-violin-and-orchestra-in-g-major-op-17
hummel-introduction-and-variations-on-a-german-song-in-f-major-fo
hummel-mass-for-soloists-chorus-and-orchestra-in-d-minor-woo-13-s
hummel-mass-for-soloists-chorus-and-orchestra-no-2-in-e-flat-majo
hummel-piano-concerto-in-a-major-woo-24-s-4
hummel-sonata-in-a-major-for-flute-or-violin-and-piano-op-64
sor-introduction-theme-and-variations-op-20
sor-theme-varie-in-c-major-op-15c
sor-theme-variations-and-menuet-op-3
field-divertissment-no-2-in-a-major-for-piano-quintet-h-14
field-nocturne-no-12-h-58
field-romance-h-30
paganini-trio-in-f-major-ms101
paganini-waltz-in-c-major-ms92
spohr-concertante-for-2-violins-and-orchestra-in-b-minor-op-88
spohr-trio-for-harp-violin-and-cello-in-e-minor-and-f-woo-28
glinka-overture-for-orchestra-in-g-minor-g-i85
fanny-mendelssohn-nahe-des-geliebten-h-36
widor-fugue-for-organ-in-e-minor
widor-la-korrigane-ballet-op-42
widor-mass-for-double-choir-and-2-organs-op-36
faure-piece-for-treble-alto-instrument-and-piano-in-a-minor
strauss-string-quartet-in-a-major-op-2-trv95
stenhammar-sonata-for-violin-and-piano-in-a-minor-op-19
skriabin-fantasy-for-2-pianos-in-a-minor
reger-7-lieder-op-48
reger-neue-kinderlieder-5-songs-for-soprano-or-tenor-and-piano-o
reger-sonata-for-violin-and-piano-no-1-in-d-minor-op-1
holst-in-the-bleak-midwinter-for-chorus-and-organ-h-73
schmidt-chaconne-for-organ-in-c-sharp-minor
schmidt-quintet-for-clarinet-violin-viola-cello-and-piano-in-b-fla
gliere-waltz-for-cello-and-piano-op-48
enescu-trio-for-violin-cello-and-piano-in-g-minor
moeran-trio-for-strings-in-g-major-r-59
korngold-tomorrow-for-alto-chorus-and-orchestra-op-33'''.split())
FORA|=MALES
TITOL.update({"Choral Fantasy":"Fantasia coral","God is our Refuge":"God is our Refuge"})

# Poliment final dels títols automàtics (2026-12-27): tonalitats i números en anglès que han quedat dins el títol, i caps genèrics
_NOTA={"C":"do","D":"re","E":"mi","F":"fa","G":"sol","A":"la","B":"si"}
def _to(m):
    return "en "+_NOTA[m[1].upper()]+({"flat":" bemoll","sharp":" sostingut"}.get((m[2] or "").strip(" -").lower(),""))+({"major":" major","minor":" menor"}.get((m[3] or "").strip().lower(),""))
CAP=[("Chamber Concerto","Concert de cambra"),("Chamber Symphony","Simfonia de cambra"),("Organ Symphony","Simfonia per a orgue"),("Solo Concerto","Concert"),
     ("Pavan and Galliard","Pavana i gallarda"),("Pavan and Gaillard","Pavana i gallarda"),("Variations on an Original Theme","Variacions sobre un tema original"),
     ("Little Suite","Petita suite"),("Lyric Pieces","Peces líriques"),("Piano Pieces","Peces per a piano"),("Piano Piece","Peça per a piano"),("Harp Concerto","Concert per a arpa"),
     ("Tuba Concerto","Concert per a tuba"),("Cradle Song","Cançó de bressol"),("String Quartet Movement","Moviment de quartet de corda"),("Lute Suite","Suite per a llaüt"),
     ("Solo Cello Suite","Suite per a violoncel sol"),("Requiem Mass","Missa de rèquiem"),("Prelude and Fughetta","Preludi i fugueta"),("Prelude and Fugue","Preludi i fuga"),
     ("Preludes and Fugues","Preludis i fugues"),("Three String Quartets","Tres quartets de corda"),("Two String Quartets","Dos quartets de corda"),("String Quartet","Quartet de corda"),
     ("Piano Sonata","Sonata per a piano"),("Violin Sonata","Sonata per a violí"),("Cello Sonata","Sonata per a violoncel"),("Cello Sonatina","Sonatina per a violoncel"),
     ("Flute Sonata","Sonata per a flauta"),("Piano Concerto","Concert per a piano"),("Violin Concerto","Concert per a violí"),("Cello Concerto","Concert per a violoncel"),
     ("Flute Concerto","Concert per a flauta"),("Oboe Concerto","Concert per a oboè"),("Trumpet Concerto","Concert per a trompeta"),("Horn Concerto","Concert per a trompa"),
     ("Clarinet Concerto","Concert per a clarinet"),("Bassoon Concerto","Concert per a fagot"),("Keyboard Concerto","Concert per a teclat"),("Harpsichord Concerto","Concert per a clavecí"),
     ("Organ Concerto","Concert per a orgue"),("Piano Trio","Trio amb piano"),("Piano Quartet","Quartet amb piano"),("Piano Quintet","Quintet amb piano"),("String Quintet","Quintet de corda"),
     ("Symphony","Simfonia"),("Overture to","Obertura de"),("Overture","Obertura"),("Sonata","Sonata"),("Suite","Suite"),("Prelude","Preludi"),("Fugue","Fuga"),("March","Marxa"),("Variations on","Variacions sobre")]
_INS={"solo":"sol","two":"2","three":"3","four":"4","and":"i","or":"o","small":"petita","violin":"violí","violins":"violins","viola":"viola","violas":"violes","cello":"violoncel","cellos":"violoncels","flute":"flauta","flutes":"flautes","oboe":"oboè","oboes":"oboès","piano":"piano","harpsichord":"clavecí","organ":"orgue","strings":"corda","string orchestra":"orquestra de corda","orchestra":"orquestra","continuo":"continu","voice":"veu","voices":"veus","chorus":"cor","keyboard":"teclat","guitar":"guitarra","guitars":"guitarres","lute":"llaüt","clarinet":"clarinet","clarinets":"clarinets","horn":"trompa","horns":"trompes","basset horn":"corn di bassetto","trumpet":"trompeta","trumpets":"trompetes","bassoon":"fagot","bassoons":"fagots","fortepiano":"fortepiano","harp":"arpa","viola da gamba":"viola da gamba","recorder":"flauta de bec","recorders":"flautes de bec","wind":"vent","winds":"vents","wind ensemble":"conjunt de vent","ensemble":"conjunt","soprano":"soprano","alto":"contralt","tenor":"tenor","bass":"baix","baritone":"baríton"}
def _per(m):
    g=m[1].rstrip(", "); cua=m[1][len(g):]
    w=re.findall(r"string orchestra|basset horn|viola da gamba|wind ensemble|\d+|[a-z]+|,",g.lower())
    if not w or any(x not in _INS and not x.isdigit() and x!="," for x in w): return m[0]
    r=" ".join(_INS.get(x,x) for x in w if x!="solo").replace(" ,",",").replace(", i "," i ")
    return " per a "+r+("," if "," in cua else "")+(" " if cua.endswith(" ") else "")
def poleix(t):
    if not t: return t
    cos=re.split(r"(«[^»]*»)",t)   # el que és entre cometes no es toca
    for i in range(0,len(cos),2):
        s=cos[i]
        s=re.sub(r"\b[Ii]n ([A-G])((?:[ -])(?:[Ff]lat|[Ss]harp))?((?:[ -])(?:[Mm]ajor|[Mm]inor))?\b(?=$|[,;:)\s])",_to,s)
        s=re.sub(r"\b[Nn]o\. ?(\d)",r"núm. \1",s)
        s=re.sub(r"(?i),? for ((?:(?:solo|\d+|two|three|four|and|or|small|violins?|violas?|cellos?|flutes?|oboes?|piano|harpsichord|organ|strings|string orchestra|orchestra|continuo|voices?|chorus|keyboard|guitars?|lute|clarinets?|horns?|basset horn|trumpets?|bassoons?|fortepiano|harp|viola da gamba|recorders?|winds?|wind ensemble|ensemble|soprano|alto|tenor|bass|baritone)[ ,]*)+?)(?=$| en (?:do|re|mi|fa|sol|la|si)\b| núm\.|,? [A-Z]{1,5}[ .]?\d)",_per,s)
        if i==0:
            q=lambda x:"«"+x.strip("'\"‘’“”")+"»"
            m=re.match(r"^(\d+ )?Variations on (?:an? )?(?:theme|Theme) (?:from|of) ('[^']+'|\"[^\"]+\")(.*)$",s) or re.match(r"^(\d+ )?Variations on ('[^']+'|\"[^\"]+\")(.*)$",s)
            if m: s=(m[1] or "")+"Variacions sobre "+("un tema de " if "heme" in m[0][:40] else "")+q(m[2])+m[3]
            m=re.match(r"^(\d+ )?Variations on ([A-Z][\w.\- ]+?)'s ('[^']+'|\"[^\"]+\")(.*)$",s)
            if m: s=(m[1] or "")+"Variacions sobre "+q(m[3])+" de "+m[2]+m[4]
            m=re.match(r"^Overture to ('[^']+'|\"[^\"]+\")(.*)$",s)
            if m: s="Obertura de "+q(m[1])+m[2]
            for en,ca in CAP:
                m=re.match(re.escape(en)+r"(?=$|[ ,:;])",s)
                if m and re.match(r"^(?: núm\. ?\S+)?(?: en (?:do|re|mi|fa|sol|la|si)(?: bemoll| sostingut)?(?: major| menor)?)?(?: núm\. ?\S+)?(?:,.*)?$",s[m.end():]) and not re.search(r"\b(?:and|of|the|on|for|with)\b",s[m.end():]):
                    s=ca+s[m.end():]; break
        cos[i]=s
    r="".join(cos).replace("  "," ").strip(" ,")
    # Cap híbrid (2026-12-27): si fora de les cometes hi queda anglès, el títol es queda tal com era
    fora=re.sub(r"«[^»]*»|'[^']*'|\"[^\"]*\"","",r)
    if re.search(r"\b(?:and|of|the|on|for|with|from|by|to|in|Variations?|Fantastic|Theme|Pieces?|Music|Songs?|Movement|Exercises|Preludes|Suite for|Concerto for|Sonata for|Piano|Violin|Cello|Lute|Viola da Gamba|Harpsichord|Organ|Little|Second|First|Three|Two|Concert Piece|Essay|Fanfare|Introduction|Dance|Dances|March|Overture|Symphony|Prelude|Fugue|Trio|Quartet for)\b",fora): return t
    return r[:1].upper()+r[1:]
