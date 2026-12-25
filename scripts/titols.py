"""Títols d'obra de l'anglès (Open Opus) al català. Els títols propis (lieder, cantates, òperes) es queden en la llengua original."""
import re
NOTA={"C":"do","D":"re","E":"mi","F":"fa","G":"sol","A":"la","B":"si"}
def to(m):
    return "en "+NOTA[m[1]]+({"flat":" bemoll","sharp":" sostingut"}.get((m[2] or "").strip(" -"),""))+({"major":" major","minor":" menor"}.get((m[3] or "").strip(),""))
F=[ # (anglès, català singular, català plural, gènere)
("Unaccompanied Cello Suite","Suite per a violoncel sol"),("Cello Suite","Suite per a violoncel"),("Trio Sonata","Sonata en trio"),("Violin Sonata","Sonata per a violí"),("Cello Sonata","Sonata per a violoncel"),("Viola Sonata","Sonata per a viola"),("Flute Sonata","Sonata per a flauta"),("Recorder Sonata","Sonata per a flauta de bec"),("Oboe Sonata","Sonata per a oboè"),("Clarinet Sonata","Sonata per a clarinet"),("Organ Sonata","Sonata per a orgue"),("Keyboard Sonata","Sonata per a teclat"),("Piano Sonata","Sonata per a piano"),("Harpsichord Sonata","Sonata per a clavecí"),("Violin Sonatina","Sonatina per a violí"),
("Violin Concerto","Concert per a violí"),("Cello Concerto","Concert per a violoncel"),("Viola d'amore Concerto","Concert per a viola d'amor"),("Viola Concerto","Concert per a viola"),("Flute Concerto","Concert per a flauta"),("Recorder Concerto","Concert per a flauta de bec"),("Piccolo Concerto","Concert per a flautí"),("Oboe Concerto","Concert per a oboè"),("Bassoon Concerto","Concert per a fagot"),("Clarinet Concerto","Concert per a clarinet"),("Horn Concerto","Concert per a trompa"),("Trumpet Concerto","Concert per a trompeta"),("Organ Concerto","Concert per a orgue"),("Keyboard Concerto","Concert per a teclat"),("Harpsichord Concerto","Concert per a clavecí"),("Piano Concerto","Concert per a piano"),("Mandolin Concerto","Concert per a mandolina"),("String Concerto","Concert per a corda"),("Triple Concerto","Triple concert"),("Double Concerto","Doble concert"),("Concerto Grosso","Concerto grosso"),("Concerto grosso","Concerto grosso"),
("Brandenburg Concerto","Concert de Brandenburg"),("Water Music Suite","Música aquàtica, suite"),("Romeo and Juliet Suite","Romeu i Julieta, suite"),("Toccata, Adagio and Fugue","Tocata, adagio i fuga"),("Concerto for Orchestra","Concert per a orquestra"),("Double Violin Concerto","Concert per a dos violins"),
("String Quartet","Quartet de corda"),("String Quintet","Quintet de corda"),("String Sextet","Sextet de corda"),("String Trio","Trio de corda"),("String Octet","Octet de corda"),("Piano Trio","Trio amb piano"),("Keyboard Trio","Trio amb piano"),("Piano Quartet","Quartet amb piano"),("Piano Quintet","Quintet amb piano"),("Flute Quartet","Quartet amb flauta"),("Oboe Quartet","Quartet amb oboè"),("Clarinet Quintet","Quintet amb clarinet"),("Horn Quintet","Quintet amb trompa"),("Clarinet Trio","Trio amb clarinet"),("Horn Trio","Trio amb trompa"),("Baryton Trio","Trio amb baríton (viola)"),("Flute Trio","Trio amb flauta"),("Wind Quintet","Quintet de vent"),
("Sinfonia Concertante","Simfonia concertant"),("Symphonic Poem","Poema simfònic"),("Symphonic Variations","Variacions simfòniques"),("Symphonic Dances","Danses simfòniques"),("Concert Overture","Obertura de concert"),
("Symphony","Simfonia"),("Sinfonia","Sinfonia"),("Sonata","Sonata"),("Concerto","Concert"),("Overture","Obertura"),("Ouverture","Obertura"),("Orchestral Suite","Suite per a orquestra"),("Suite","Suite"),("Partita","Partita"),("Serenade","Serenata"),("Fantasia","Fantasia"),("Fantasy","Fantasia"),("Fantasie","Fantasia"),("Prelude and Fugue","Preludi i fuga"),("Toccata and Fugue","Tocata i fuga"),("Fantasia and Fugue","Fantasia i fuga"),("Fantasy and Fugue","Fantasia i fuga"),("Prelude, Fugue and Allegro","Preludi, fuga i allegro"),("Prelude, Toccata and Fugue","Preludi, tocata i fuga"),("Prelude","Preludi"),("Fugue","Fuga"),("Fughetta","Fugueta"),("Toccata","Tocata"),("Passacaglia and Fugue","Passacaglia i fuga"),("Trio","Trio"),("Quartet","Quartet"),("Quintet","Quintet"),("Sextet","Sextet"),("Septet","Septet"),("Octet","Octet"),("Nonet","Nonet"),("Allemande","Allemande"),("Minuet","Minuet"),("March","Marxa"),("Funeral March","Marxa fúnebre"),("Waltz","Vals"),("Polonaise","Polonesa"),("Mazurka","Masurca"),("Nocturne","Nocturn"),("Ballade","Balada"),("Impromptu","Impromptu"),("Rondo","Rondó"),("Romance","Romança"),("Barcarolle","Barcarola"),("Berceuse","Berceuse"),("Bolero","Bolero"),("Tarantella","Tarantel·la"),("Hungarian Rhapsody","Rapsòdia hongaresa"),("Rhapsody","Rapsòdia"),("Scherzo","Scherzo"),("Divertimento","Divertimento"),("Cassation","Cassació"),("Adagio","Adagio"),("Andante","Andante"),("Allegro","Allegro"),("Mass","Missa"),("Missa","Missa"),("Motet","Motet"),("Hymn","Himne"),("Psalm","Salm"),("Cantata","Cantata"),("Canon","Cànon"),("Capriccio","Capritx"),("Chorale","Coral"),("Invention","Invenció"),("French Suite","Suite francesa"),("English Suite","Suite anglesa"),("Church Sonata","Sonata d'església"),("Gigue","Giga"),("Polka","Polca"),("Elegy","Elegia"),("Humoresque","Humoresca"),("Bagatelle","Bagatel·la"),("Intermezzo","Intermezzo"),("Étude","Estudi"),("Etude","Estudi"),("Sonatina","Sonatina"),("Sonatine","Sonatina"),("Album Leaf","Full d'àlbum"),("Albumleaf","Full d'àlbum"),("Pastorale","Pastoral"),("Pastoral","Pastoral"),("Chaconne","Xacona"),("Sarabande","Sarabanda"),("Ecossaise","Escocesa"),("Écossaise","Escocesa"),("Ländler","Ländler"),("German Dance","Dansa alemanya"),("Contredanse","Contradansa"),("Slavonic Dance","Dansa eslava"),("Hungarian Dance","Dansa hongaresa"),("Dance","Dansa"),("Song","Cançó"),("Piece","Peça"),("Variation","Variació"),("Lied","Lied"),("Duet","Duet"),("Aria","Ària"),("Ode","Oda"),("Requiem","Rèquiem"),("Stabat Mater","Stabat Mater"),("Violin Duo","Duo per a violins"),("Duo","Duo"),("Study","Estudi"),("Madrigal","Madrigal"),("Symphonic Study","Estudi simfònic"),("Musical Moment","Moment musical"),("Equali","Equali"),("Anthem","Anthem"),("Folk Song","Cançó popular"),("Folksong","Cançó popular"),("Choral Prelude","Preludi coral"),("Chorale Prelude","Preludi coral"),("Vespers","Vespres"),("Litany","Lletania"),("Offertory","Ofertori"),("Romanza","Romança")]
PL={"Dansa":"Danses","Peça":"Peces","Cançó":"Cançons","Variació":"Variacions","Fuga":"Fugues","Masurca":"Masurques","Polonesa":"Poloneses","Sonata":"Sonates","Marxa":"Marxes","Balada":"Balades","Romança":"Romances","Humoresca":"Humoresques","Vals":"Valsos","Invenció":"Invencions","Ària":"Àries","Contradansa":"Contradanses","Escocesa":"Escoceses","Rapsòdia hongaresa":"Rapsòdies hongareses","Rapsòdia":"Rapsòdies","Dansa eslava":"Danses eslaves","Dansa hongaresa":"Danses hongareses","Dansa alemanya":"Danses alemanyes","Cançó popular":"Cançons populars","Elegia":"Elegies","Coral":"Corals","Salm":"Salms","Preludi coral":"Preludis corals","Dansa simfònica":"Danses simfòniques","Moment musical":"Moments musicals","Estudi simfònic":"Estudis simfònics","Bagatel·la":"Bagatel·les","Polca":"Polques","Tocata":"Tocates","Fantasia":"Fantasies","Giga":"Gigues","Serenata":"Serenates","Cantata":"Cantates","Sonatina":"Sonatines","Obertura":"Obertures","Missa":"Misses","Full d'àlbum":"Fulls d'àlbum","Suite":"Suites","Himne":"Himnes","Rondó":"Rondós","Capritx":"Capritxos","Cànon":"Cànons","Ländler":"Ländler","Lied":"Lieder","Duo":"Duos","Intermezzo":"Intermezzi","Scherzo":"Scherzi","Oda":"Odes","Pastoral":"Pastorals","Lletania":"Lletanies","Peça per a piano":"Peces per a piano"}
D={k:v for k,v in F}
def plural(c):
    if c in PL: return PL[c]
    a,_,b=c.partition(" "); return (PL.get(a) or a+"s")+(" "+b if b else "")
for k,v in F: D.setdefault(k+("es" if k[-1] in "sz" else "s") if k[-1]!="y" else k[:-1]+"ies",plural(v))
D.update({"Mazurkas":"Masurques","Songs without Words":"Romances sense paraules","Song without Words":"Romança sense paraules","Minuets":"Minuets","Études":"Estudis","Klavierstücke":"Klavierstücke","Lieder":"Lieder"})
INS={"violin":"violí","violins":"violins","viola":"viola","violas":"violes","cello":"violoncel","cellos":"violoncels","violoncello":"violoncel","flute":"flauta","flutes":"flautes","recorder":"flauta de bec","recorders":"flautes de bec","oboe":"oboè","oboes":"oboès","bassoon":"fagot","bassoons":"fagots","clarinet":"clarinet","clarinets":"clarinets","horn":"trompa","horns":"trompes","trumpet":"trompeta","trumpets":"trompetes","trombone":"trombó","trombones":"trombons","harpsichord":"clavecí","harpsichords":"clavecins","keyboard":"teclat","keyboards":"teclats","organ":"orgue","piano":"piano","pianos":"pianos","orchestra":"orquestra","strings":"corda","string orchestra":"orquestra de corda","continuo":"baix continu","basso continuo":"baix continu","voice":"veu","voices":"veus","chorus":"cor","mixed chorus":"cor mixt","male chorus":"cor masculí","male voices":"veus masculines","female chorus":"cor femení","female voices":"veus femenines","soprano":"soprano","tenor":"tenor","bass":"baix","baritone":"baríton","alto":"contralt","contralto":"contralt","mezzo-soprano":"mezzosoprano","lute":"llaüt","guitar":"guitarra","mandolin":"mandolina","mandolins":"mandolines","harp":"arpa","piano 4-hands":"piano a quatre mans","piano four hands":"piano a quatre mans","piano 4 hands":"piano a quatre mans","2 pianos":"dos pianos","solo violin":"violí sol","solo piano":"piano sol","soloists":"solistes","soloist":"solista","double bass":"contrabaix","winds":"vent","wind ensemble":"conjunt de vent","unaccompanied chorus":"cor a cappella","a cappella chorus":"cor a cappella","narrator":"narrador","glass harmonica":"harmònica de vidre","musical clock":"rellotge musical","mechanical organ":"orgue mecànic","viola d'amore":"viola d'amor","military band":"banda militar","chamber orchestra":"orquestra de cambra","string quartet":"quartet de corda","brass":"metall","percussion":"percussió","celesta":"celesta","unaccompanied male voices":"veus masculines a cappella","unaccompanied cello":"violoncel sol","unaccompanied violin":"violí sol","pedal piano":"piano de pedals","harmonium":"harmònium","wind band":"banda","vocal soloists":"solistes"}
NUM={"2":"dos","3":"tres","4":"quatre","5":"cinc","6":"sis","7":"set","8":"vuit"}
FI={"violins","veus","violes"}
def ins(t):
    r=[]
    for x in re.split(r"\s*,\s*(?:and )?|\s+and\s+|\s*&\s*",t.strip()):
        if not x: continue
        k=x.lower().strip(); m=re.match(r"(\d|two|three|four) (.+)",k)
        if k in INS: r.append(INS[k])
        elif m and m[2] in INS:
            n=NUM.get({"two":"2","three":"3","four":"4"}.get(m[1],m[1]),m[1]); i=INS[m[2]]
            if n=="dos" and re.search(r"(es|eus)$",i) : n="dues"
            r.append(n+" "+i)
        else: return None
    return ", ".join(r[:-1])+(" i " if len(r)>1 else "")+r[-1] if r else None
NOMS={"The Creation":"La creació"}
def catala(en):
    """-> (títol, sobrenom)"""
    t=en; nom=""
    m=re.search(r'"([^"]+)"',t)
    if m: nom=m[1]; t=t.replace(m[0],"")
    from obres import SIS
    t=re.sub(r"\b(?:Hob|H)\.? ?[XVI]+\w*[:.] ?[\w:/-]+","",t)
    t=re.sub(r",?\s*\b(?:"+SIS+r")\.? ?(?:Anh\.? ?)?\d+\w*(?:/\w+)?(?:[-–]\w+)?(?:,? no\. ?\d+)?(?=[\s,;)]|$)","",t)
    t=re.sub(r",?\s*\b[Oo]p\.? ?(?:posth\.? ?)?\d+\w*(?:/\w+)?(?:,? ?[Nn]os?\.? ?\d+\w?(?:[-–]\d+)?)?","",t); t=re.sub(r",? ?\b[Oo]p\.? posth\.?","",t)
    t=re.sub(r",? TN [iv]+/\d+(?:/\d+)?|,? R\.? ?\d+\w?\b|,? JS deest|,? op\. [Pp]osth\b\.?","",t)
    t=re.sub(r"\(\s*\)","",t); t=re.sub(r"\s*([,;])(?:\s*[,;])+",r"\1",re.sub(r"\s+"," ",t)).strip(" ,;.")
    m=re.match(r"^(\d+ )?(.+?)(?= in [A-G]\b| [Nn]os?\. ?\d| for |,|;|:|$)",t); cap=m[2].strip() if m else ""
    norm={k.lower():v for k,v in D.items()}
    if cap.lower() in norm:
        r=(m[1] or "")+norm[cap.lower()]+t[m.end():]
        r=re.sub(r"\b[Nn]o\. ?(\d+\w?)",r"núm. \1",r); r=re.sub(r" in ([A-G])\b([ -]flat|[ -]sharp)?( major| minor)?",lambda m:" "+to(m),r)
        m2=re.search(r",? for (.+)$",r)
        if m2:
            q=re.search(r",? (en (?:do|re|mi|fa|sol|la|si)(?: bemoll| sostingut)?(?: major| menor)?)",m2[1]); tot=m2[1].replace(q[0],"") if q else m2[1]
            i=ins(tot); to_=" "+q[1] if q else ""; r=r[:m2.start()]+(" per a "+i if i else "")
            if i and " per a " in r[:m2.start()]: r=r[:m2.start()]+" i "+i if False else r[:m2.start()]+", "+i
            r=r+to_; r=re.sub(r"(en (?:do|re|mi|fa|sol|la|si)(?: bemoll| sostingut)?(?: major| menor)?)( per a .*)$",r"\2 \1",r).replace("  "," ")
    else:
        m2=re.search(r",? for ((?:[a-z0-9]|\d |SATB).*)$",t); r=t[:m2.start()] if m2 and len(t[:m2.start()])>2 else t
        r=re.sub(r", (?:cantata|opera|oratorio|ballet|incidental music|mazurka|polka|waltz|song|suite|prelude|overture|symphonic poem|tone poem|motet|madrigal|duet|trio|march)\b.*$","",r)
        r=re.sub(r"\bCantata no\. ?(\d+\w?)",r"Cantata núm. \1",r); r=re.sub(r"\b[Nn]o\. ?(\d)",r"núm. \1",r)
        r=re.sub(r" in ([A-G])\b([ -]flat|[ -]sharp)?( major| minor)",lambda m:" "+to(m),r)
    r=re.sub(r'\b(Trios|Sonates|Quartets|Concerts|Duos)(?= amb .* núm| per a .* núm)',lambda m:m[1][:-2]+'a' if m[1]=='Sonates' else m[1][:-1],r); r=r.replace('en la Mineur','en la menor').strip(" ,;:"); return r[:1].upper()+r[1:],nom
if __name__=="__main__":
    import random; from obres import *
    O=[o for w in obres().values() for o in w]; random.seed(4)
    for o in random.sample(O,110): print(o["c"][:5],"|",o["en"][:80],"→",catala(o["en"]))
    ang=re.compile(r"\b(the|and|for|of|in|with|from|major|minor|pieces|songs|dances|on|to|arr)\b")
    L=[(o["imp"],o["en"],catala(o["en"])[0]) for o in O if not o.get("ca") and ang.search(catala(o["en"])[0])]; print(len(L),"amb anglès")
    for x in sorted(L,reverse=True)[:100]: print(x)
