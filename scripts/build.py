#!/usr/bin/env python3
"""Genera dades.json. Ús: python3 scripts/build.py (les 15 obres inicials són aquí; la resta, a cataleg.txt, via amplia.py)
YouTube: scripts/youtube.json (vídeos de discos oficials, ja triats).
Internet Archive: llegeix la llista de fitxers de cada ítem; només discos publicats abans de 1963."""
import collections,json,re,urllib.request,urllib.parse,pathlib,sys
from concurrent.futures import ThreadPoolExecutor
A=pathlib.Path(__file__).parent; YT=json.load(open(A/"youtube.json"))
C=[
 dict(id="bach",nom="Johann Sebastian Bach",curt="Bach",neix=1685,mor=1750,lloc="Eisenach – Leipzig",text="Organista, mestre de capella i, els últims vint-i-set anys, cantor de l'església de Sant Tomàs de Leipzig. Va portar el contrapunt barroc al punt més alt quan el gust ja anava cap a una altra banda."),
 dict(id="mozart",nom="Wolfgang Amadeus Mozart",curt="Mozart",neix=1756,mor=1791,lloc="Salzburg – Viena",text="Nen prodigi de gira per Europa i, des del 1781, músic pel seu compte a Viena. Va escriure més de sis-centes obres en trenta-cinc anys de vida."),
 dict(id="beethoven",nom="Ludwig van Beethoven",curt="Beethoven",neix=1770,mor=1827,lloc="Bonn – Viena",text="Pianista format a Bonn i establert a Viena. Va eixamplar les formes heretades de Haydn i Mozart mentre perdia l'oïda."),
 dict(id="chopin",nom="Frédéric Chopin",curt="Chopin",neix=1810,mor=1849,lloc="Żelazowa Wola – París",text="Polonès exiliat a París des del 1831. Va escriure gairebé només per a piano, i li va donar una veu nova."),
 dict(id="debussy",nom="Claude Debussy",curt="Debussy",neix=1862,mor=1918,lloc="Saint-Germain-en-Laye – París",text="Va trencar amb l'harmonia tradicional a força de color, timbre i suggeriment, i va obrir la porta a la música del segle XX."),
]
def ia(item,any,interp,nota="",nums=None,filtre=None): return dict(font="ia",item=item,any=any,interp=interp,nota=nota,nums=nums,filtre=filtre)
def yt(clau,any,interp,segell,nota=""): return dict(font="yt",clau=clau,any=any,interp=interp,segell=segell,nota=nota)
GOLD=["Ària"]+[f"Variació {i}"+{3:" (cànon a l'uníson)",10:" (fughetta)",16:" (obertura)",30:" (quodlibet)"}.get(i,"") for i in range(1,31)]+["Ària da capo"]
O=[
 dict(id="goldberg",c="bach",titol="Variacions Goldberg",cat="BWV 988",any=1741,genere="Teclat",text="Una ària i trenta variacions sobre el mateix baix, amb un cànon cada tres. Al final torna l'ària, idèntica.",movs=GOLD,grav=[
  ia("J.S.BACHGoldbergVariations-NEWTRANSFER",1945,[("Wanda Landowska","clavecí")]),
  yt("gold-gould81",1982,[("Glenn Gould","piano")],"Sony Classical","Segona gravació de Gould, del 1981."),
  yt("gold-perahia",2000,[("Murray Perahia","piano")],"Sony Classical")]),
 dict(id="suite-1",c="bach",titol="Suite per a violoncel núm. 1 en sol major",cat="BWV 1007",any=1720,aprox=True,genere="Instrument sol",text="Un instrument que sembla que faci de melodia i d'acompanyament alhora. Va ser repertori d'estudi fins que Casals la va portar a les sales de concert.",movs=["Preludi","Al·lemanda","Courante","Sarabanda","Minuets I i II","Giga"],grav=[
  ia("lp_suites-for-unaccompanied-violoncello-no-1_pablo-casals-johann-sebastian-bach",1938,[("Pau Casals","violoncel")],"Digitalitzada d'un LP del 1957.",filtre="1007"),
  yt("suite-ma",1983,[("Yo-Yo Ma","violoncel")],"Sony Classical"),
  yt("suite-queyras",2007,[("Jean-Guihen Queyras","violoncel")],"harmonia mundi")]),
 dict(id="doble",c="bach",titol="Concert per a dos violins en re menor",cat="BWV 1043",any=1730,aprox=True,genere="Concert",text="Dos solistes d'igual a igual, que s'encalcen i s'entrellacen. El moviment lent és una de les pàgines més cantables de Bach.",movs=["Vivace","Largo ma non tanto","Allegro"],grav=[
  ia("J.S.BACHDoubleConcertoInDMinor-NEWTRANSFER",1932,[("Yehudi Menuhin","violí"),("George Enescu","violí"),("Pierre Monteux","direcció"),("Orquestra Simfònica de París","")]),
  yt("double-podger",1997,[("Andrew Manze","violí"),("Rachel Podger","violí"),("Academy of Ancient Music","")],"harmonia mundi","Amb instruments d'època."),
  yt("double-hahn",2003,[("Hilary Hahn","violí"),("Margaret Batjer","violí"),("Jeffrey Kahane","direcció"),("Los Angeles Chamber Orchestra","")],"Deutsche Grammophon")]),
 dict(id="piano-20",c="mozart",titol="Concert per a piano núm. 20 en re menor",cat="K. 466",any=1785,genere="Concert",text="El primer dels dos únics concerts per a piano de Mozart en mode menor. Beethoven l'admirava i en va escriure les cadències.",movs=["Allegro","Romance","Rondo. Allegro assai"],grav=[
  ia("MOZARTPianoConcertoNo.20InDMinor-NEWTRANSFER",1937,[("Bruno Walter","piano i direcció"),("Filharmònica de Viena","")]),
  yt("pc20-uchida",1986,[("Mitsuko Uchida","piano"),("Jeffrey Tate","direcció"),("English Chamber Orchestra","")],"Philips"),
  yt("pc20-pires",2012,[("Maria João Pires","piano"),("Claudio Abbado","direcció"),("Orchestra Mozart","")],"Deutsche Grammophon","En directe.")]),
 dict(id="jupiter",c="mozart",titol="Simfonia núm. 41, «Júpiter»",cat="K. 551",any=1788,genere="Simfonia",text="L'última simfonia de Mozart. Al final, cinc temes acaben sonant tots alhora.",movs=["Allegro vivace","Andante cantabile","Menuetto. Allegretto","Molto allegro"],grav=[
  ia("MOZARTSymphonyNo.41Jupiter-NEWTRANSFER",1945,[("Bruno Walter","direcció"),("Filharmònica de Nova York","")],"L'original ja distorsiona als passatges forts."),
  yt("jup-bohm",1962,[("Karl Böhm","direcció"),("Filharmònica de Berlín","")],"Deutsche Grammophon"),
  yt("jup-mackerras",2008,[("Charles Mackerras","direcció"),("Scottish Chamber Orchestra","")],"Linn Records","Amb totes les repeticions.")]),
 dict(id="quintet-clarinet",c="mozart",titol="Quintet per a clarinet en la major",cat="K. 581",any=1789,genere="Cambra",text="Escrit per a Anton Stadler, amic de Mozart i gran clarinetista. El clarinet hi és un més entre les cordes, no pas un solista.",movs=["Allegro","Larghetto","Menuetto","Allegretto con variazioni"],grav=[
  ia("national-gramophonic-society-xx-aaa-mozart-quintet-k581-duo-k423-draper-spencer-dyke-quartet",1926,[("Charles Draper","clarinet"),("Quartet Spencer Dyke","")],"Tota l'obra en una sola pista.",nums=[0],filtre="K581"),
  yt("cq-meyer",1988,[("Sabine Meyer","clarinet"),("Wiener Streichsextett","")],"Warner Classics"),
  yt("cq-frost",2003,[("Martin Fröst","clarinet"),("Vertavo String Quartet","")],"BIS")]),
 dict(id="requiem",c="mozart",titol="Rèquiem en re menor",cat="K. 626",any=1791,genere="Coral",text="Mozart va morir sense acabar-lo. El va completar el seu deixeble Franz Xaver Süssmayr a partir dels esbossos.",movs=["Introitus","Kyrie","Dies irae","Tuba mirum","Rex tremendae","Recordare","Confutatis","Lacrimosa","Domine Jesu","Hostias","Sanctus","Benedictus","Agnus Dei","Communio"],grav=[
  yt("req-bohm",1987,[("Riccardo Muti","direcció"),("Filharmònica de Berlín","")],"Warner Classics"),
  yt("req-herreweghe",1997,[("Philippe Herreweghe","direcció"),("La Chapelle Royale",""),("Collegium Vocale Gent","")],"harmonia mundi","Amb instruments d'època.")]),
 dict(id="clar-de-lluna",c="beethoven",titol="Sonata per a piano núm. 14, «Clar de lluna»",cat="Op. 27 núm. 2",any=1801,genere="Teclat",text="Beethoven la va titular «quasi una fantasia». El nom de clar de lluna l'hi van posar anys després de la seva mort.",movs=["Adagio sostenuto","Allegretto","Presto agitato"],grav=[
  ia("BeethovenPianoSonataNo.14moonlight",1934,[("Artur Schnabel","piano")],"Tota l'obra en una sola pista. Any aproximat.",nums=[0]),
  yt("moon-kempff",1965,[("Wilhelm Kempff","piano")],"Deutsche Grammophon"),
  yt("moon-brendel",1972,[("Alfred Brendel","piano")],"Philips")]),
 dict(id="concert-violi",c="beethoven",titol="Concert per a violí en re major",cat="Op. 61",any=1806,genere="Concert",text="Comença amb cinc cops de timbal. L'estrena va passar sense pena ni glòria, i no es va imposar fins que Joachim el va recuperar el 1844.",movs=["Allegro ma non troppo","Larghetto","Rondo. Allegro"],grav=[
  ia("BEETHOVENViolinConcerto-Kreisler-NEWTRANSFER",1936,[("Fritz Kreisler","violí"),("John Barbirolli","direcció"),("London Philharmonic Orchestra","")],"Cadències del mateix Kreisler."),
  ia("BEETHOVENViolinConcerto-Heifetz-NEWTRANSFER",1940,[("Jascha Heifetz","violí"),("Arturo Toscanini","direcció"),("NBC Symphony Orchestra","")]),
  ia("BEETHOVENViolinConcerto-Szigeti-NEWTRANSFER",1947,[("Joseph Szigeti","violí"),("Bruno Walter","direcció"),("Filharmònica de Nova York","")]),
  yt("vc-perlman",1981,[("Itzhak Perlman","violí"),("Carlo Maria Giulini","direcció"),("Philharmonia Orchestra","")],"Warner Classics"),
  yt("vc-faust",2012,[("Isabelle Faust","violí"),("Claudio Abbado","direcció"),("Orchestra Mozart","")],"harmonia mundi")]),
 dict(id="simfonia-5",c="beethoven",titol="Simfonia núm. 5 en do menor",cat="Op. 67",any=1808,genere="Simfonia",text="Quatre notes que ho governen tot, del do menor inicial al do major triomfal del final.",movs=["Allegro con brio","Andante con moto","Scherzo. Allegro","Allegro"],grav=[
  ia("BeethovenFifth1910",1910,[("Friedrich Kark","direcció"),("Gran Orquestra Odeon","")],"La primera gravació coneguda de la simfonia, feta davant d'una botzina."),
  ia("BEETHOVENSymphonyNo.5-Walter-NEWTRANSFER",1941,[("Bruno Walter","direcció"),("Filharmònica de Nova York","")]),
  yt("b5-kleiber",1975,[("Carlos Kleiber","direcció"),("Filharmònica de Viena","")],"Deutsche Grammophon"),
  yt("b5-gardiner",1994,[("John Eliot Gardiner","direcció"),("Orchestre Révolutionnaire et Romantique","")],"Archiv","Amb instruments d'època.")]),
 dict(id="sonata-2",c="chopin",titol="Sonata per a piano núm. 2 en si bemoll menor",cat="Op. 35",any=1839,genere="Teclat",text="La de la marxa fúnebre. Després ve un final de minut i mig, sense melodia ni acords, que va desconcertar tothom.",movs=["Grave. Doppio movimento","Scherzo","Marxa fúnebre","Finale. Presto"],grav=[
  ia("CHOPINSonataInB-flatMinor-NEWTRANSFER",1930,[("Serguei Rakhmàninov","piano")]),
  yt("s2-argerich",1975,[("Martha Argerich","piano")],"Deutsche Grammophon"),
  yt("s2-pollini",1985,[("Maurizio Pollini","piano")],"Deutsche Grammophon")]),
 dict(id="balades",c="chopin",titol="Quatre balades",cat="Op. 23, 38, 47 i 52",any=1842,genere="Teclat",text="Quatre relats sense paraules, compostos entre el 1831 i el 1842. Chopin va ser el primer a fer servir el nom de balada per a una peça instrumental d'aquesta mena.",movs=["Balada núm. 1 en sol menor","Balada núm. 2 en fa major","Balada núm. 3 en la bemoll major","Balada núm. 4 en fa menor"],grav=[
  ia("CHOPINBallades-NEWTRANSFER",1933,[("Alfred Cortot","piano")]),
  yt("bal-rubinstein",1959,[("Arthur Rubinstein","piano")],"RCA Red Seal"),
  yt("bal-zimerman",1988,[("Krystian Zimerman","piano")],"Deutsche Grammophon")]),
 dict(id="faune",c="debussy",titol="Preludi a la migdiada d'un faune",cat="L. 86",any=1894,genere="Orquestra",text="Una flauta sola, sense to ni compàs clars, a partir d'un poema de Mallarmé. Per a Pierre Boulez, la música moderna desperta aquí.",movs=["Preludi a la migdiada d'un faune"],grav=[
  ia("DEBUSSYPreludeToTheAfternoonOfAFaun-NEWTRANSFER",1940,[("Leopold Stokowski","direcció"),("Orquestra de Filadèlfia","")]),
  yt("faun-boulez",1992,[("Pierre Boulez","direcció"),("Orquestra de Cleveland","")],"Deutsche Grammophon"),
  yt("faun-abbado",2001,[("Claudio Abbado","direcció"),("Emmanuel Pahud","flauta"),("Filharmònica de Berlín","")],"Deutsche Grammophon")]),
 dict(id="la-mer",c="debussy",titol="La mer",cat="L. 109",any=1905,genere="Orquestra",text="Tres esbossos simfònics, en bona part escrits lluny de la costa. Debussy deia que els seus records del mar valien més que tenir-lo al davant.",movs=["De l'alba al migdia al mar","Jocs d'onades","Diàleg del vent i el mar"],grav=[
  ia("DEBUSSYLaMer-Rodzinski-NEWTRANSFER",1941,[("Artur Rodziński","direcció"),("Orquestra de Cleveland","")]),
  ia("lp_la-mer-incidental-music-to-a-midsummer-ni_claude-debussy-felix-mendelssohn-bartholdy_0",1951,[("Arturo Toscanini","direcció"),("NBC Symphony Orchestra","")],"Any de publicació del disc.",filtre="La Mer:"),
  yt("mer-boulez",1995,[("Pierre Boulez","direcció"),("Orquestra de Cleveland","")],"Deutsche Grammophon")]),
 dict(id="preludis-1",c="debussy",titol="Preludis, llibre I",cat="L. 117",any=1910,genere="Teclat",text="Dotze peces breus. Debussy en va posar el títol al final de cada partitura, entre parèntesis, perquè primer s'escoltés la música.",movs=["Danseuses de Delphes","Voiles","Le vent dans la plaine","Les sons et les parfums tournent dans l'air du soir","Les collines d'Anacapri","Des pas sur la neige","Ce qu'a vu le vent d'ouest","La fille aux cheveux de lin","La sérénade interrompue","La cathédrale engloutie","La danse de Puck","Minstrels"],grav=[
  ia("DEBUSSYPreludesBookI-Cortot-NewTransfer",1931,[("Alfred Cortot","piano")]),
  ia("DebussyPreludes-Book1-gieseking",1937,[("Walter Gieseking","piano")],"Hi falta «La cathédrale engloutie».",nums=[0,1,2,3,4,5,6,7,8,10,11]),
  yt("pre-michelangeli",1978,[("Arturo Benedetti Michelangeli","piano")],"Deutsche Grammophon"),
  yt("pre-zimerman",1994,[("Krystian Zimerman","piano")],"Deutsche Grammophon")]),
]
def segons(v):
    v=str(v)
    if ":" in v:
        r=0
        for x in v.split(":"): r=r*60+float(x)
        return round(r)
    return round(float(v))
def pistes_ia(g):
    d=json.load(urllib.request.urlopen("https://archive.org/metadata/"+g["item"],timeout=60))
    f=sorted((x for x in d["files"] if x["name"].lower().endswith(".mp3") and (not g["filtre"] or g["filtre"] in x["name"])),key=lambda x:x["name"])
    return [dict(u="https://archive.org/download/"+g["item"]+"/"+urllib.parse.quote(x["name"]),s=segons(x["length"])) for x in f]
def slug(s):
    import unicodedata
    return re.sub(r"[^a-z0-9]+","-",unicodedata.normalize("NFD",s.lower().replace("ł","l")).encode("ascii","ignore").decode()).strip("-")
tot=[(o,g) for o in O for g in o["grav"]]
with ThreadPoolExecutor(6) as p:
    ps=list(p.map(lambda x: pistes_ia(x[1]) if x[1]["font"]=="ia" else [dict(v=t["id"],s=t["s"]) for t in YT[x[1]["clau"]]],tot))
mal=0
for (o,g),pi in zip(tot,ps):
    nums=g.pop("nums",None); g.pop("filtre",None); g.pop("clau",None)
    sencera=nums==[0] and len(o["movs"])>1
    nums=nums if nums is not None else list(range(len(o["movs"])))
    if len(pi)!=len(nums): print("ERROR",o["id"],g["interp"][0][0],len(pi),"pistes,",len(nums),"moviments"); mal=1
    for n,x in zip(nums,pi): x["m"]=-1 if sencera else n
    g["pistes"]=pi; g["id"]=o["id"]+"-"+slug(g["interp"][0][0])
    if g["font"]=="ia": assert g["any"]<1963; g["enllac"]="https://archive.org/details/"+g["item"]
    else: g["enllac"]="https://www.youtube.com/watch?v="+pi[0]["v"]
    g["interp"]=[dict(id=slug(n),nom=n,rol=r) for n,r in g["interp"]]
if mal: sys.exit(1)
import amplia; amplia.suma(C,O)
import facetes; facetes.aplica(O,C)
import anys; anys.aplica(O,C)
# Neteja de versions (2026-12-25): Trad./Anònim no són intèrprets; el mateix enregistrament en dos discos; ids únics dins de l'obra
ANON=re.compile(r"(?i)^(?:trad\.?|traditional|tradicional|traditionnel|tradizionale|anon\.?|anonymous|an[oò]nim[oa]?|an[oó]nimo|anonyme)$")
# Compositors que YouTube posa als crèdits com a intèrprets (de vegades mal escrits): fora de la llista d'intèrprets
NO_INTERP={"francisoc-del-torre"}   # Francisco de la Torre (Cancionero de Palacio), al disc d'Alia Vox del 2009
ARA=__import__("datetime").date.today().year
for o in O:
    for g in o["grav"]:
        if (g.get("any") or 0)>ARA: g["any"]=0   # any de disc futur: desconegut
        if len(g["interp"])>1: g["interp"]=[i for i in g["interp"] if not ANON.match(i["nom"].strip()) and i["id"] not in NO_INTERP] or g["interp"]
    # Reedició del mateix enregistrament: mateix primer intèrpret, mateix nombre de pistes (2 o més), cada pista a ±2 % (mín. 3 s).
    # La més antiga es queda; l'altra porta reed=1 i igual=<id de la primera>, i no surt com una versió més.
    gs=sorted((g for g in o["grav"] if g["font"]=="yt"),key=lambda g:(g["any"],g["enllac"]))
    for i,g in enumerate(gs):
        if g.get("igual"): continue
        for h in gs[i+1:]:
            if h.get("igual") or h["interp"][0]["id"]!=g["interp"][0]["id"] or len(h["pistes"])!=len(g["pistes"]) or len(g["pistes"])<2: continue
            if all(x.get("s") and y.get("s") and abs(x["s"]-y["s"])<=max(3,.02*x["s"]) for x,y in zip(g["pistes"],h["pistes"])):
                h["reed"]=1; h["igual"]=g["id"]+"@"+str(g["any"])
    vist=collections.defaultdict(list)
    for g in sorted(o["grav"],key=lambda g:(g["any"],g["enllac"])): vist[g["id"]].append(g)
    for k,L in vist.items():
        for g in L[1:]:
            n=k+"-"+str(g["any"]); ja={x["id"] for x in o["grav"]}
            if n in ja: n+="-"+re.sub(r"\W","",(g["pistes"][0].get("v") or g.get("item") or "x"))[:6].lower()
            g["id"]=n
    for g in o["grav"]:   # igual apunta a l'id definitiu
        if g.get("igual"):
            k,a=g["igual"].rsplit("@",1); g["igual"]=next((x["id"] for x in vist[k] if str(x["any"])==a),k)
    assert len({g["id"] for g in o["grav"]})==len(o["grav"]),("id de versió repetit",o["id"])
print("Reedicions del mateix enregistrament:",sum(1 for o in O for g in o["grav"] if g.get("igual")))
# Un recull sense cap peça amb versió no es publica (decisió de l'Albert, 2026-12-25): ni el compositor ni les seves obres
buits={c["id"] for c in C if c.get("recull") and not any(o["grav"] for o in O if o["c"]==c["id"])}
if buits: print("Reculls sense versions, fora:",sorted(buits)); C=[c for c in C if c["id"] not in buits]; O=[o for o in O if o["c"] not in buits]
# Reculls → «Anònim»: es fa a particio.py (sortida per a la web); dades.json no canvia perquè el fa servir la cerca del NAS.
# Poliment final dels títols automàtics (tonalitats, «for …», caps genèrics en anglès): traduccions.poleix, 2026-12-27
from traduccions import poleix
for o in O:
    if o.get("auto") and o.get("titol"):
        n=poleix(o["titol"])
        if n!=o["titol"]:
            if o.get("movs")==[o["titol"]]: o["movs"]=[n]
            o["titol"]=n
(A.parent/"dades.json").write_text(json.dumps(dict(compositors=C,obres=O,instruments=facetes.ORD,territoris=__import__("territoris").NOMS),ensure_ascii=False,separators=(",",":")))
import particio; particio.main()
# Títols anglesos de la versió /en/ (2026-12-27): sempre al dia amb aquesta compilació
import subprocess,sys; subprocess.run([sys.executable,"-I",str(A/"titols-en.py"),"--brut",str(A/"brut")],check=True)
print(len(C),"compositors,",len(O),"obres,",sum(len(o["grav"]) for o in O),"gravacions,",sum(len(g["pistes"]) for o in O for g in o["grav"]),"pistes")
