"""Títols d'obra en anglès per a la versió /en/ (i18n/titols-en.json i i18n/movs-en.json). No toca dades.json.

Font: els títols anglesos d'Open Opus (brut/openopus.json, brut/capa2-obres.json) que obres.py ja llegeix i dels quals
titols.py + traduccions.py fan el català. Aquí es netegen igual que fa catala() (fora números de catàleg, que la web mostra a «cat»)
però es deixen en anglès. Les 184 obres fetes a mà (build.py, cataleg.txt) porten el títol anglès escrit aquí sota.

Sortida: {id d'obra: títol anglès}, només quan el títol català que es mostra és diferent.
movs-en.json: {id: [moviments]} només per a les obres a mà amb moviments traduïts al català. A les automàtiques d'una sola pista,
movs == [titol]: s'hi ha de fer servir el mateix títol anglès.

Ús: python3 -I scripts/titols-en.py [--brut DIR]   (DIR = carpeta brut/ amb openopus.json; per defecte scripts/brut)
"""
import json,re,sys,pathlib,argparse
S=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(S))
ap=argparse.ArgumentParser(); ap.add_argument("--brut",default=str(S/"brut")); arg=ap.parse_args()
BRUT=pathlib.Path(arg.brut)
if not (BRUT/"openopus.json").exists(): sys.exit(f"No hi ha {BRUT}/openopus.json: passa --brut <carpeta brut>")
import cataleg; cataleg.A=BRUT.parent   # obres.py llegeix A/"brut/…"; cal fer-ho abans d'importar-lo
if BRUT.name!="brut": sys.exit("--brut ha de ser una carpeta que es digui brut")
import obres as OB
from titols import D as TD,INS,ins as ins_ca
from traduccions import SOBRENOM
Q="‘{}’"   # sobrenom: ‘Jupiter’ (cometes simples, ús britànic)

def to_en(m):
    alt={"flat":" flat","sharp":" sharp"}.get((m[2] or "").strip(" -").lower(),"")
    mode={"major":" major","minor":" minor"}.get((m[3] or "").strip().lower(),"")
    return " in "+m[1]+alt+mode
NL=dict(do="C",re="D",mi="E",fa="F",sol="G",la="A",si="B"); NUM=dict(zip("2345678","two three four five six seven eight".split()))
MIN={"and","for","in","of","on","the","a","an","with","from","to","by","at","de","la","le","les","du","des"}
def angles(en):
    """Títol d'Open Opus -> títol anglès com el mostraria la web (mateixa poda que titols.catala)"""
    t=en; nom=""
    m=re.search(r'"([^"]+)"',t)
    if m: nom=m[1]; t=t.replace(m[0],"")
    t=re.sub(r"\b(?:Hob|H)\.? ?[XVI]+\w*[:.] ?[\w:/-]+","",t)
    t=re.sub(r",?\s*\b(?:"+OB.SIS+r")\.? ?(?:Anh\.? ?)?\d+\w*(?:/\w+)?(?:[-–]\w+)?(?:,? no\. ?\d+)?(?=[\s,;)]|$)","",t)
    t=re.sub(r",?\s*\b[Oo]p\.? ?(?:posth\.? ?)?\d+\w*(?:/\w+)?(?:,? ?[Nn]os?\.? ?\d+\w?(?:[-–]\d+)?)?","",t); t=re.sub(r",? ?\b[Oo]p\.? posth\.?","",t)
    t=re.sub(r",? TN [iv]+/\d+(?:/\d+)?|,? R\.? ?\d+\w?\b|,? JS deest|,? op\. [Pp]osth\b\.?","",t)
    t=re.sub(r"\(\s*\)","",t); t=re.sub(r"\s*([,;])(?:\s*[,;])+",r"\1",re.sub(r"\s+"," ",t)).strip(" ,;.")
    m=re.match(r"^(\d+ )?(.+?)(?= in [A-G]\b| [Nn]os?\. ?\d| for |,|;|:|$)",t); cap=m[2].strip() if m else ""
    if cap.lower() in {k.lower() for k in TD}:
        m2=re.search(r",? for (.+)$",t)
        if m2:   # catala() només hi deixa la plantilla si sap traduir els instruments
            q=re.search(r",? (in [A-G]\b(?:[ -]flat|[ -]sharp)?(?: major| minor)?)",m2[1]); tot=m2[1].replace(q[0],"") if q else m2[1]
            r=t[:m2.start()]+(" for "+tot.strip(" ,") if ins_ca(tot) else "")+(" "+q[1] if q else "")
        else: r=t
    else:
        m2=re.search(r",? for ((?:[a-z0-9]|\d |SATB).*)$",t); r=t[:m2.start()] if m2 and len(t[:m2.start()])>2 else t
        r=re.sub(r", (?:cantata|opera|oratorio|ballet|incidental music|mazurka|polka|waltz|song|suite|prelude|overture|symphonic poem|tone poem|motet|madrigal|duet|trio|march)\b.*$","",r)
    r=re.sub(r"\b[Nn]o\. ?(\d)",r"No. \1",r); r=re.sub(r"\b[Nn]os\. ?(\d)",r"Nos. \1",r)
    r=re.sub(r" in ([A-G])\b([ -][Ff]lat|[ -][Ss]harp)?( [Mm]ajor| [Mm]inor)?",to_en,r)
    r=re.sub(r"( for )(.+?)(?= in [A-G]\b|$)",lambda m:m[1]+m[2].lower() if all(w.lower() in INS or w.lower() in MIN or w.isdigit() or w.lower() in INS.keys() for w in re.split(r"[ ,]+",m[2]) if w) else m[0],r)
    r=re.sub(r"(?i)\ben (do|ré|re|mi|fa|sol|la|si)( bemoll?| bémol| sostenido| sostingut| dièse)?( mayor| major| majeur| menor| mineur)\b",lambda m:"in "+NL[m[1].lower().replace("é","e")]+(" flat" if m[2] and "b" in m[2].lower() else " sharp" if m[2] else "")+(" minor" if "n" in m[3].lower()[1:3] or "mineur" in m[3].lower() else " major"),r)
    r=re.sub(r"(?<!\w)'([^']+)'(?!\w)",lambda m:Q.format(m[1]),r)   # 'Non più mesta' -> ‘Non più mesta’
    r=re.sub(r"\bE(?:tude|tudes)\b",lambda m:"É"+m[0][1:],r)
    r=re.sub(r"( for )(\d)(?= )",lambda m:m[1]+NUM.get(m[2],m[2]),r)
    r=re.sub(r"\bnúm\. ?(\d)",r"No. \1",r); r=re.sub(r"^Simfonia\b","Symphony",r)   # títols d'Open Opus ja en català
    r=r.strip(" ,;:"); r=r[:1].upper()+r[1:]
    if nom and SOBRENOM.get(nom,nom) and len(SOBRENOM.get(nom,nom))<70: r+=", "+Q.format(nom)
    return r

# Obres a mà (build.py, cataleg.txt): el número de catàleg és a «cat»
MA={"goldberg":"Goldberg Variations","suite-1":"Cello Suite No. 1 in G major","doble":"Concerto for Two Violins in D minor","piano-20":"Piano Concerto No. 20 in D minor",
"jupiter":"Symphony No. 41, ‘Jupiter’","quintet-clarinet":"Clarinet Quintet in A major","requiem":"Requiem in D minor","clar-de-lluna":"Piano Sonata No. 14, ‘Moonlight’",
"concert-violi":"Violin Concerto in D major","simfonia-5":"Symphony No. 5 in C minor","sonata-2":"Piano Sonata No. 2 in B flat minor","balades":"Four Ballades",
"faune":"Prélude à l'après-midi d'un faune","preludis-1":"Préludes, Book I","monteverdi-vespres":"Vespers of the Blessed Virgin",
"vivaldi-quatre-estacions":"The Four Seasons","vivaldi-gloria":"Gloria in D major","bach-brandenburg":"Brandenburg Concertos","bach-claveci-1":"The Well-Tempered Clavier, Book I",
"bach-suites-violoncel":"Cello Suites Nos. 2–6","bach-partita-violi-2":"Violin Partita No. 2 (with the Chaconne)","bach-passio-mateu":"St Matthew Passion","bach-missa-si":"Mass in B minor",
"bach-toccata-fuga":"Toccata and Fugue in D minor","bach-suite-orq-3":"Orchestral Suite No. 3 in D major (with the Air)","bach-violi-mi":"Violin Concerto in E major","handel-messies":"Messiah",
"handel-musica-aquatica":"Water Music","handel-focs-artificials":"Music for the Royal Fireworks","haydn-simfonia-94":"Symphony No. 94, ‘Surprise’","haydn-simfonia-104":"Symphony No. 104, ‘London’",
"haydn-trompeta":"Trumpet Concerto in E flat major","haydn-violoncel-do":"Cello Concerto No. 1 in C major","haydn-creacio":"The Creation","haydn-quartet-emperador":"String Quartet, ‘Emperor’",
"mozart-simfonia-40":"Symphony No. 40 in G minor","mozart-simfonia-25":"Symphony No. 25 in G minor","mozart-piano-21":"Piano Concerto No. 21 in C major","mozart-piano-23":"Piano Concerto No. 23 in A major",
"mozart-clarinet":"Clarinet Concerto in A major","mozart-serenata":"Eine kleine Nachtmusik","mozart-violi-5":"Violin Concerto No. 5 in A major","mozart-concertant":"Sinfonia Concertante for Violin and Viola",
"mozart-sonata-11":"Piano Sonata No. 11 (with the Turkish March)","mozart-missa-do":"Mass in C minor, ‘Great’","mozart-dissonancies":"String Quartet No. 19, ‘Dissonance’","mozart-noces":"The Marriage of Figaro",
"mozart-flauta":"The Magic Flute","beethoven-simfonia-3":"Symphony No. 3, ‘Eroica’","beethoven-simfonia-4":"Symphony No. 4 in B flat major","beethoven-simfonia-6":"Symphony No. 6, ‘Pastoral’",
"beethoven-simfonia-7":"Symphony No. 7 in A major","beethoven-simfonia-8":"Symphony No. 8 in F major","beethoven-simfonia-9":"Symphony No. 9, ‘Choral’","beethoven-piano-4":"Piano Concerto No. 4 in G major",
"beethoven-piano-5":"Piano Concerto No. 5, ‘Emperor’","beethoven-patetica":"Piano Sonata No. 8, ‘Pathétique’","beethoven-waldstein":"Piano Sonata No. 21, ‘Waldstein’","beethoven-appassionata":"Piano Sonata No. 23, ‘Appassionata’",
"beethoven-hammerklavier":"Piano Sonata No. 29, ‘Hammerklavier’","beethoven-sonata-32":"Piano Sonata No. 32 in C minor","beethoven-diabelli":"Diabelli Variations","beethoven-kreutzer":"Violin Sonata No. 9, ‘Kreutzer’",
"beethoven-quartet-131":"String Quartet No. 14 in C sharp minor","beethoven-quartet-132":"String Quartet No. 15 in A minor","schubert-simfonia-inacabada":"Symphony No. 8, ‘Unfinished’","schubert-simfonia-gran":"Symphony No. 9, ‘Great’",
"schubert-truita":"Piano Quintet, ‘Trout’","schubert-mort-donzella":"String Quartet No. 14, ‘Death and the Maiden’","schubert-quintet-do":"String Quintet in C major","schubert-viatge-hivern":"Winterreise",
"schubert-sonata-21":"Piano Sonata No. 21 in B flat major","schubert-impromptus":"Four Impromptus","schubert-wanderer":"Wanderer Fantasy","mendelssohn-violi":"Violin Concerto in E minor",
"mendelssohn-italiana":"Symphony No. 4, ‘Italian’","mendelssohn-octet":"String Octet","mendelssohn-hebrides":"The Hebrides","schumann-piano":"Piano Concerto in A minor","schumann-escenes-infants":"Kinderszenen",
"schumann-amor-poeta":"Dichterliebe","schumann-simfonia-3":"Symphony No. 3, ‘Rhenish’","chopin-nocturns":"Nocturnes","chopin-preludis":"24 Preludes","chopin-estudis":"24 Études",
"chopin-piano-1":"Piano Concerto No. 1 in E minor","chopin-piano-2":"Piano Concerto No. 2 in F minor","chopin-sonata-3":"Piano Sonata No. 3 in B minor","chopin-valsos":"Waltzes","chopin-scherzi":"Four Scherzos",
"liszt-sonata":"Sonata in B minor","liszt-piano-1":"Piano Concerto No. 1 in E flat major","liszt-rapsodia-2":"Hungarian Rhapsody No. 2","wagner-tristany":"Prelude and Liebestod from Tristan und Isolde",
"wagner-siegfried":"Siegfried Idyll","wagner-valquiria":"Die Walküre","verdi-requiem":"Requiem","brahms-simfonia-1":"Symphony No. 1 in C minor","brahms-simfonia-2":"Symphony No. 2 in D major",
"brahms-simfonia-3":"Symphony No. 3 in F major","brahms-simfonia-4":"Symphony No. 4 in E minor","brahms-violi":"Violin Concerto in D major","brahms-piano-1":"Piano Concerto No. 1 in D minor",
"brahms-piano-2":"Piano Concerto No. 2 in B flat major","brahms-doble":"Double Concerto for Violin and Cello","brahms-requiem":"A German Requiem","brahms-quintet-piano":"Piano Quintet in F minor",
"brahms-quintet-clarinet":"Clarinet Quintet in B minor","brahms-intermezzi":"Three Intermezzi","bruckner-simfonia-4":"Symphony No. 4, ‘Romantic’","bruckner-simfonia-7":"Symphony No. 7 in E major",
"bruckner-simfonia-8":"Symphony No. 8 in C minor","bruckner-simfonia-9":"Symphony No. 9 in D minor","mussorgski-quadres":"Pictures at an Exhibition","txaikovski-simfonia-4":"Symphony No. 4 in F minor",
"txaikovski-simfonia-5":"Symphony No. 5 in E minor","txaikovski-simfonia-6":"Symphony No. 6, ‘Pathétique’","txaikovski-violi":"Violin Concerto in D major","txaikovski-piano-1":"Piano Concerto No. 1 in B flat minor",
"txaikovski-llac-cignes":"Swan Lake (suite)","txaikovski-trencanous":"The Nutcracker (suite)","txaikovski-romeu":"Romeo and Juliet","dvorak-nou-mon":"Symphony No. 9, ‘From the New World’",
"dvorak-simfonia-8":"Symphony No. 8 in G major","dvorak-violoncel":"Cello Concerto in B minor","dvorak-quartet-america":"String Quartet No. 12, ‘American’","mahler-simfonia-1":"Symphony No. 1, ‘Titan’",
"mahler-simfonia-2":"Symphony No. 2, ‘Resurrection’","mahler-simfonia-5":"Symphony No. 5 in C sharp minor","mahler-simfonia-6":"Symphony No. 6, ‘Tragic’","mahler-simfonia-9":"Symphony No. 9 in D major",
"mahler-canco-terra":"Das Lied von der Erde","mahler-ruckert":"Rückert-Lieder","debussy-suite-bergamasque":"Suite bergamasque (with Clair de lune)","debussy-quartet":"String Quartet in G minor",
"debussy-nocturns":"Nocturnes","debussy-images":"Images, Series I and II","ravel-piano-sol":"Piano Concerto in G major","ravel-piano-ma-esquerra":"Piano Concerto for the Left Hand",
"ravel-quartet":"String Quartet in F major","ravel-dafnis":"Daphnis et Chloé, Suite No. 2","rakhmaninov-piano-2":"Piano Concerto No. 2 in C minor","rakhmaninov-piano-3":"Piano Concerto No. 3 in D minor",
"rakhmaninov-paganini":"Rhapsody on a Theme of Paganini","rakhmaninov-simfonia-2":"Symphony No. 2 in E minor","sibelius-violi":"Violin Concerto in D minor","sibelius-simfonia-2":"Symphony No. 2 in D major",
"sibelius-simfonia-5":"Symphony No. 5 in E flat major","bartok-concert-orquestra":"Concerto for Orchestra","bartok-musica-cordes":"Music for Strings, Percussion and Celesta","bartok-quartet-4":"String Quartet No. 4",
"stravinski-consagracio":"The Rite of Spring","stravinski-ocell-foc":"The Firebird","stravinski-petruixka":"Petrushka","stravinski-salms":"Symphony of Psalms","prokofiev-romeu":"Romeo and Juliet (excerpts)",
"prokofiev-piano-3":"Piano Concerto No. 3 in C major","prokofiev-simfonia-1":"Symphony No. 1, ‘Classical’","xostakovitx-simfonia-5":"Symphony No. 5 in D minor","xostakovitx-simfonia-10":"Symphony No. 10 in E minor",
"xostakovitx-quartet-8":"String Quartet No. 8 in C minor","xostakovitx-violoncel-1":"Cello Concerto No. 1 in E flat major","albeniz-iberia":"Iberia","granados-danses":"Twelve Spanish Dances",
"falla-nits-jardins":"Nights in the Gardens of Spain","falla-amor-bruixot":"El amor brujo","sibilla-cant-de-la-sibilla":"Song of the Sibyl","la-mer":"La mer","las-huelgas-codex-de-las-huelgas":"Las Huelgas Codex","mompou-musica-callada":"Música callada","mompou-cancons-danses":"Songs and Dances"}
V=lambda n,x="":f"Variation {n}"+(f" ({x})" if x else "")
MOVS={"goldberg":["Aria"]+[V(i,{3:"canon at the unison",10:"fughetta",16:"overture",30:"quodlibet"}.get(i,"")) for i in range(1,31)]+["Aria da capo"],
"suite-1":["Prelude","Allemande","Courante","Sarabande","Minuets I and II","Gigue"],
"sonata-2":["Grave. Doppio movimento","Scherzo","Funeral March","Finale. Presto"],
"balades":["Ballade No. 1 in G minor","Ballade No. 2 in F major","Ballade No. 3 in A flat major","Ballade No. 4 in F minor"],
"faune":["Prélude à l'après-midi d'un faune"],
"la-mer":["From Dawn to Noon on the Sea","Play of the Waves","Dialogue of the Wind and the Sea"],
"vivaldi-quatre-estacions":[s+". "+t for s,t in zip(["Spring"]*3+["Summer"]*3+["Autumn"]*3+["Winter"]*3,["Allegro","Largo","Allegro","Allegro non molto","Adagio","Presto","Allegro","Adagio molto","Allegro","Allegro non molto","Largo","Allegro"])],
"chopin-estudis":[f"Op. {o}, No. {i}. {k}" for o,K in ((10,["C major","A minor","E major","C sharp minor","G flat major","E flat minor","C major","F major","F minor","A flat major","E flat major","C minor"]),(25,["A flat major","F minor","F major","A minor","E minor","G sharp minor","C sharp minor","D flat major","G flat major","B minor","A minor","C minor"])) for i,k in enumerate(K,1)],
"mendelssohn-hebrides":["The Hebrides"],"wagner-siegfried":["Siegfried Idyll"],"txaikovski-romeu":["Romeo and Juliet"],
"debussy-images":["Book I. Reflets dans l'eau","Book I. Hommage à Rameau","Book I. Mouvement","Book II. Cloches à travers les feuilles","Book II. Et la lune descend sur le temple qui fût","Book II. Poissons d'or"]}

d=json.loads((S.parent/"dades.json").read_text())
EN={o["id"]:o for L in OB.obres().values() for o in L}
out={}; movs={}; st={"a mà":0,"auto":0,"igual":0,"sense font":0,"mompou (font castellana)":0}; sense=[]
for o in d["obres"]:
    i=o["id"]
    if i in MA: e=MA[i]; st["a mà"]+=1
    else:
        k=i
        while k not in EN and k.endswith("-b"): k=k[:-2]
        x=EN.get(k)
        if not x: st["sense font"]+=1; sense.append(i); continue
        if x.get("ca"): st["mompou (font castellana)"]+=1; continue
        e=angles(x["en"]); st["auto"]+=1
        if "," not in re.sub("«.*?»","",o["titol"]):   # el català no porta la coleta descriptiva («, folk song», «, in F minor»)
            e=re.sub(r", in ([A-G])\b",r" in \1",e); e=re.sub(r", (?![‘\d])[a-z][^,‘]*$","",e)
    if i in MOVS:
        assert len(MOVS[i])==len(o["movs"]),(i,len(MOVS[i]),len(o["movs"])); movs[i]=MOVS[i]
    if e.casefold()==o["titol"].casefold(): st["igual"]+=1; continue
    out[i]=e
I=S.parent/"i18n"
(I/"titols-en.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")))
(I/"movs-en.json").write_text(json.dumps(movs,ensure_ascii=False,separators=(",",":")))
print("Obres:",len(d["obres"]),"· traduïdes:",len(out),"·",st)
if sense: print("Sense títol anglès:",sense[:40])
