"""Suma a dades.json les obres de cataleg.txt amb el que han trobat busca-youtube.py i busca-arxiu.py."""
import json,re,os,collections,statistics
from cataleg import *
from valida import motiu,gris,parts
MORT={'Alicia de Larrocha':2009,'André Previn':2019,'Charles Mackerras':2010,'Emil Gilels':1985,'Frederic Mompou':1987,'Friedrich Gulda':2000,'Georges Cziffra':1994,'Helmut Walcha':1991,'Yevgeny Mravinsky':1988,'Igor Markevitch':1983}
REED={'rakhmaninov-paganini--vladimir-ashkenazy','rakhmaninov-piano-2--vladimir-ashkenazy','beethoven-waldstein--emil-gilels'}
COMP=[("monteverdi","Claudio Monteverdi","Monteverdi",1567,1643,"Cremona – Venècia","Va portar la música del Renaixement al Barroc i va fer de l'òpera, acabada d'inventar, un gènere de debò."),
("vivaldi","Antonio Vivaldi","Vivaldi",1678,1741,"Venècia – Viena","Capellà, violinista i mestre de música de l'Ospedale della Pietà, un orfenat de noies de Venècia. Va deixar uns cinc-cents concerts."),
("handel","Georg Friedrich Händel","Händel",1685,1759,"Halle – Londres","Alemany format a Itàlia i establert a Londres, on va triomfar amb l'òpera italiana i, més tard, amb els oratoris en anglès."),
("haydn","Joseph Haydn","Haydn",1732,1809,"Rohrau – Viena","Va treballar gairebé trenta anys per als Esterházy. Va donar forma a la simfonia i al quartet de corda tal com els coneixem."),
("schubert","Franz Schubert","Schubert",1797,1828,"Viena","Va viure trenta-un anys i va escriure més de sis-centes cançons. Bona part de la seva obra gran no es va estrenar fins després de mort."),
("mendelssohn","Felix Mendelssohn","Mendelssohn",1809,1847,"Hamburg – Leipzig","Nen prodigi, director i compositor. El 1829 va tornar a fer sentir a Berlín la Passió segons sant Mateu de Bach."),
("schumann","Robert Schumann","Schumann",1810,1856,"Zwickau – Endenich","Pianista frustrat, crític i compositor. Va escriure per al piano i la veu com qui escriu un diari."),
("liszt","Franz Liszt","Liszt",1811,1886,"Raiding – Bayreuth","El gran virtuós del piano del segle XIX, inventor del recital i del poema simfònic."),
("wagner","Richard Wagner","Wagner",1813,1883,"Leipzig – Venècia","Va voler fer de l'òpera una obra d'art total i es va construir un teatre a mida, a Bayreuth. També va escriure pamflets antisemites."),
("verdi","Giuseppe Verdi","Verdi",1813,1901,"Le Roncole – Milà","El gran nom de l'òpera italiana del segle XIX. Va estrenar Falstaff, l'última, quan tenia gairebé vuitanta anys."),
("bruckner","Anton Bruckner","Bruckner",1824,1896,"Ansfelden – Viena","Organista i mestre que va arribar tard a la simfonia. Les va revisar tant que de moltes n'hi ha diverses versions."),
("brahms","Johannes Brahms","Brahms",1833,1897,"Hamburg – Viena","Va trigar més de vint anys a acabar la primera simfonia, amb l'ombra de Beethoven al damunt."),
("mussorgski","Modest Mussorgski","Mussorgski",1839,1881,"Karevo – Sant Petersburg","Funcionari i compositor del grup dels Cinc. Va deixar moltes obres a mig fer, que altres van acabar o orquestrar."),
("txaikovski","Piotr Ilitx Txaikovski","Txaikovski",1840,1893,"Vótkinsk – Sant Petersburg","Melodista immens, va portar la simfonia i el ballet russos a tot Europa."),
("dvorak","Antonín Dvořák","Dvořák",1841,1904,"Nelahozeves – Praga","Va portar la música popular txeca a la sala de concerts i, del 1892 al 1895, va dirigir el Conservatori Nacional de Nova York."),
("mahler","Gustav Mahler","Mahler",1860,1911,"Kaliště – Viena","Director d'orquestra durant l'any i compositor als estius. Les seves simfonies volien contenir el món sencer."),
("albeniz","Isaac Albéniz","Albéniz",1860,1909,"Camprodon – Cambo-les-Bains","Pianista precoç nascut a Camprodon. Va escriure Ibèria a França, els últims anys de vida."),
("sibelius","Jean Sibelius","Sibelius",1865,1957,"Hämeenlinna – Järvenpää","La veu musical de Finlàndia. Gairebé no va publicar res els últims trenta anys."),
("granados","Enric Granados","Granados",1867,1916,"Lleida – canal de la Mànega","Pianista, compositor i mestre a Barcelona. Va morir quan un submarí alemany va torpedinar el vaixell en què tornava de Nova York."),
("rakhmaninov","Serguei Rakhmàninov","Rakhmàninov",1873,1943,"Nóvgorod – Beverly Hills","Un dels grans pianistes del segle. Després de la Revolució del 1917 es va exiliar i va compondre molt poc."),
("ravel","Maurice Ravel","Ravel",1875,1937,"Ziburu – París","Orquestrador prodigiós, nascut al País Basc del Nord. Deia que el Bolero era una obra mestra sense música."),
("falla","Manuel de Falla","Falla",1876,1946,"Cadis – Alta Gracia","Va passar pel París de Debussy i Ravel i va morir exiliat a l'Argentina. L'última obra, Atlàntida, amb text de Verdaguer, va quedar inacabada."),
("bartok","Béla Bartók","Bartók",1881,1945,"Nagyszentmiklós – Nova York","Va recórrer pobles d'Hongria i Romania gravant cançons en cilindres de cera, i en va fer una música nova."),
("stravinski","Ígor Stravinski","Stravinski",1882,1971,"Oranienbaum – Nova York","Va escandalitzar París amb La consagració de la primavera i va canviar d'estil unes quantes vegades més."),
("prokofiev","Serguei Prokófiev","Prokófiev",1891,1953,"Sontsivka – Moscou","Va viure a l'estranger fins que, el 1936, es va instal·lar a la Unió Soviètica. Va morir el mateix dia que Stalin."),
("mompou","Frederic Mompou","Mompou",1893,1987,"Barcelona","Va escriure sobretot peces breus per a piano, despullades i plenes de silencis, amb les campanes sempre de fons."),
("xostakovitx","Dmitri Xostakóvitx","Xostakóvitx",1906,1975,"Sant Petersburg – Moscou","Va compondre quinze simfonies i quinze quartets sota la vigilància del règim soviètic, que el va premiar i el va condemnar.")]
MOSTRA={"Yevgeny Mravinsky":"Ievgueni Mravinski","Valery Gergiev":"Valeri Guérguiev","Evgeny Kissin":"Ievgueni Kissin","Grigory Sokolov":"Grigori Sokolov","Mikhail Pletnev":"Mikhaïl Pletniov","Daniil Trifonov":"Daniïl Trífonov","Mstislav Rostropovich":"Mstislav Rostropóvitx","Sviatoslav Richter":"Sviatoslav Richter","David Oistrakh":"David Óistrakh","Gennadi Rozhdestvensky":"Guennadi Rojdéstvenski","Benno Moiseivitch":"Benno Moiseiwitsch","Georg Szell":"George Szell","Artur Rodzinski":"Artur Rodziński","Georges Enesco":"George Enescu","Pablo Casals":"Pau Casals","Sergei Rachmaninoff":"Serguei Rakhmàninov","Elizabeth Schwarzkopf":"Elisabeth Schwarzkopf","Maria Caiglio":"Maria Caniglia","Antal Dorati":"Antal Doráti","Magdalena Kozena":"Magdalena Kožená"}
ORQ={"berliner philharmoniker":"Filharmònica de Berlín","berlin philharmonic":"Filharmònica de Berlín","berlin philharmonic orchestra":"Filharmònica de Berlín","wiener philharmoniker":"Filharmònica de Viena","vienna philharmonic":"Filharmònica de Viena","vienna philharmonic orchestra":"Filharmònica de Viena","new york philharmonic":"Filharmònica de Nova York","new york philharmonic orchestra":"Filharmònica de Nova York","philharmonic symphony orchestra of new york":"Filharmònica de Nova York","chicago symphony orchestra":"Simfònica de Xicago","boston symphony orchestra":"Simfònica de Boston","london symphony orchestra":"Simfònica de Londres","london philharmonic orchestra":"London Philharmonic Orchestra","cleveland orchestra":"Orquestra de Cleveland","philadelphia orchestra":"Orquestra de Filadèlfia","royal concertgebouw orchestra":"Orquestra del Concertgebouw","concertgebouw orchestra":"Orquestra del Concertgebouw","concertgebouw orchestra of amsterdam":"Orquestra del Concertgebouw","concertgebouworkest":"Orquestra del Concertgebouw","czech philharmonic orchestra":"Filharmònica Txeca","czech philharmonic":"Filharmònica Txeca","leningrad philharmonic orchestra":"Filharmònica de Leningrad","leningrad philharmonic":"Filharmònica de Leningrad","symphonieorchester des bayerischen rundfunks":"Simfònica de la Ràdio Bavaresa","bavarian radio symphony orchestra":"Simfònica de la Ràdio Bavaresa","chor des bayerischen rundfunks":"Cor de la Ràdio Bavaresa","los angeles philharmonic":"Filharmònica de Los Angeles","bbc symphony orchestra":"BBC Symphony Orchestra","b b c symphony orchestra":"BBC Symphony Orchestra","orchestra of the bayreuth festival":"Orquestra del Festival de Bayreuth","orchester der bayreuther festspiele":"Orquestra del Festival de Bayreuth","orchestra del teatro alla scala di milano":"Orquestra de La Scala","coro del teatro alla scala di milano":"Cor de La Scala","orquestra simfonica del gran teatre del liceu":"Orquestra del Liceu"}
RE=dict(conductor="direcció",condutor="direcció",piano="piano",violin="violí",cello="violoncel",viola="viola",soprano="soprano",contralto="contralt",tenor="tenor",bass="baix",baritone="baríton")
RE["mezzo-soprano"]="mezzosoprano"
OREX=re.compile(r"orchest|philharmon|symphony|ensemble|choir|chor\b|chorus|coro\b|quartet|quatuor|quartett|singverein|players|akademie|academy|concert|consort|solisten|staatskapelle|capella|chapelle|collegium|cor de |cleveland|sinfon|filharm|simfon|orquestra|arts florissants|nations|musicaeterna|soloists|opera",re.I)
CONJ=lambda n: bool(OREX.search(n))
MOSTRA.update({"Rafael Kubelik":"Rafael Kubelík","Kiril Kondrashin":"Kirill Kondraixin","Kirill Kondrashin":"Kirill Kondraixin","Sächsische Staatskapelle":"Staatskapelle Dresden","Oslo-Filharmonien":"Oslo Philharmonic Orchestra","Philarmonia Orchestra":"Philharmonia Orchestra","Bremen German Chamber Philharmonic":"Deutsche Kammerphilharmonie Bremen","Die Deutsche Kammerphilharmonie Bremen":"Deutsche Kammerphilharmonie Bremen","Singverein der Gesellschaft des Musik Freunde in Wien":"Wiener Singverein","Vienna Symphony Orchestra":"Wiener Symphoniker","Jiri Belohlavek":"Jiří Bělohlávek","Saxon State Orchestra":"Staatskapelle Dresden"})
ROLP={n:ROL[r] for o in llegeix() for n,r in o["perf"] if r in "dpvc"}
ROLP.update({n:"direcció" for n in("Seiji Ozawa","Riccardo Chailly","Yannick Nézet-Séguin","Zubin Mehta","Paavo Järvi","Kurt Sanderling","Eugen Jochum","Daniel Harding","Jeffrey Tate","Andrea Marcon","Kirill Kondraixin","Jiří Bělohlávek","Daniel Barenboim","Rafael Kubelík","André Previn")})
ROLP.update({n:"piano" for n in("Gerald Moore","Christoph Eschenbach","Alexander Melnikov","Lambert Orkis","Hubert Giesen","Stephen Hough","Leslie Pearson")})
ROLP.update({n:"violí" for n in("Pinchas Zukerman","Walter Weller")}); ROLP.update({"Yuri Bashmet":"viola","Kim Kashkashian":"viola","Pablo Ferrández":"violoncel"})
SEG={"Universal Music Operations":"Universal","harmonia mundi s.a.":"harmonia mundi","harmonia mundi musique":"harmonia mundi","Warner Music Group Germany Holding":"Warner Classics","Hilary Hahn, under exclusive":"Deutsche Grammophon","BBC Music, under license to":"BBC Music","- BNF Collection":"BnF Collection","British Broadcasting Corporation":"BBC","Mezhdunarodnaya kniga - Musica":"Mezhdunarodnaya Kniga","Mezhdunarodnaya kniga":"Mezhdunarodnaya Kniga","Essential Media Group LLC":"Essential Media","Eudora Records, S.L.":"Eudora","LPO":"London Philharmonic Orchestra","Decca Records France":"Decca"}
NOTES={"mussorgski-quadres-claudio-abbado":"Orquestració de Ravel.","mussorgski-quadres-valeri-guerguiev":"Orquestració de Ravel.","mussorgski-quadres-artur-rodzinski-1945":"Orquestració de Ravel.","mussorgski-quadres-sviatoslav-richter":"Original per a piano, en concert a Sofia el 1958.","mussorgski-quadres-ievgueni-kissin":"Original per a piano.","stravinski-petruixka-maurizio-pollini":"Els tres moviments que Stravinski en va arranjar per a piano.","stravinski-ocell-foc-claudio-abbado":"Suite.","ravel-dafnis-claudio-abbado":"Només la segona suite.","prokofiev-romeu-claudio-abbado":"Selecció.","prokofiev-romeu-georg-solti":"Selecció.","mahler-ruckert-dietrich-fischer-dieskau":"Versió amb piano.","liszt-rapsodia-2-herbert-von-karajan":"Versió per a orquestra."}
EST=["Primavera","Estiu","Tardor","Hivern"]
def arregla(o,mv):
    """Noms de moviment que no es poden netejar sols"""
    i=o["id"]; cua=lambda m: re.sub(r"^.*?(?:^|[\s:])[IVX]{1,4}[.\s]\s*","",m)
    if i=="bach-suites-violoncel": mv=[f"Suite {2+k//6}. {cua(m)}" for k,m in enumerate(mv)]
    if i=="vivaldi-quatre-estacions": mv=[f"{EST[k//3]}. {m}" for k,m in enumerate("Allegro;Largo;Allegro;Allegro non molto;Adagio;Presto;Allegro;Adagio molto;Allegro;Allegro non molto;Largo;Allegro".split(";"))]
    if i=="chopin-estudis": mv=[f"Op. {10 if k<12 else 25}, núm. {k%12+1}. "+re.sub(r'^.*No\. \d+ in ([\w\- ]+?)(?: "(.*)")?$',r"\1",m) for k,m in enumerate(mv)]
    if i=="debussy-images": mv=[f"{'Primer' if k<3 else 'Segon'} llibre. {cua(m)}" for k,m in enumerate(mv)]
    if i in("xostakovitx-quartet-8","txaikovski-simfonia-4"): mv=[cua(re.sub(r".*: (?=[IVX]+\.)","",m)) for m in mv]
    if i=="mahler-ruckert": mv=[m.split(": ",1)[-1] for m in mv]
    return [re.sub(r"\s*\([^()]*(Live|Recorded)[^()]*\)?$","",re.sub(r"^\d{1,2} (?=[A-Z])","",re.sub(r"[\s,.–-]*\.\.\.$","",m))).strip(" ,") for m in mv]
def nomcat(n):
    n=re.sub(r"\s+"," ",n).strip(); n=re.sub(r"^(Sir|The|Dame) ","",n); return ORQ.get(net(n)) or MOSTRA.get(n,n)
def interp(llista):
    r=[];v=set()
    for n,rol in llista:
        n=nomcat(n);i=slug(n)
        if not i or i in v: continue
        rol=rol or ROLP.get(n,"")
        v.add(i); r.append(dict(id=i,nom=n,rol=rol))
    return r[:6]
def neteja(ts):
    """Treu la part comuna del davant (compositor i obra) i la numeració"""
    if len(ts)==1: return ts
    c=os.path.commonprefix(ts); k=max((c.rfind(d)+len(d) for d in(": "," - "," – ","/ ") if d in c),default=0)
    r=[]
    for t in ts:
        t=re.sub(r"\s*[\(\[][^)\]]*(live|remaster|version \d|recorded)[^)\]]*[\)\]]","",t[k:],flags=re.I)
        t=re.sub(r"^\s*(?:(?:[IVXL]+|\d{1,2}[a-z]?)\s*[.:)\-]\s*)+(?=\S)","",t).strip(" -–:")
        r.append(t or "Part")
    return r
PART=r"(?=(?:Act|Act[eo]|Atto|Pt\.|Part|Scene|Scena|Erster|Zweiter|Dritter|Prologue|Prologo|Kyrie|Gloria|Credo|Sanctus|Agnus)\b)"
def sense_obra(ts):
    """Treu el nom de l'obra del davant de les pistes, però deixa l'acte, la part o el número de la peça"""
    r=[]
    for t in ts:
        a=re.sub(r"^[^:]*?(?:, | / )(?:L\. 88, )?"+PART,"",t)
        if a==t: a=re.sub(r"^[^:]*?Hob\. XXI:2(?:, | / )"+PART,"",t)
        if a==t and len(t)>40: a=re.sub(r"^(?:The Well-Tempered Clavier[^P]*?: |Rhapsody on a Theme of Paganini, Op\. 43: |Mass in (?:B|C) Minor, (?:BWV 232|K\. 427)[^:]*: |Messiah, HWV 56[^:]*: |Music for the Royal Fireworks, HWV 351: |Romeo & Juliet: |Monteverdi : L'Orfeo : )","",t)
        if a==t: a=re.sub(r"^(?:Parsifal(?:, WWV 111)?|L'Orfeo, SV 318|Don Giovanni, K\. 527|Le nozze di Figaro, K\. 492|Die Zauberflöte, K\. 620|Rigoletto): ","",t)
        a=re.sub(r"\s*\((?:Version for|Live|Rev\.)[^)]*\)?","",a).strip()
        r.append(a[:1].upper()+a[1:])
    return r
def suma(C,O):
    M=json.loads((A.parent/"mapa.json").read_text()); mort={net(x[0]):x[2] for x in M["interp"]}
    for k,n,cu,a,b,l,t in COMP: C.append(dict(id=k,nom=n,curt=cu,neix=a,mor=b,lloc=l,text=t))
    ja={c["id"] for c in C}; R={r["id"]:r for r in REG}
    for r in REG:
        if r["id"] not in ja: C.append(dict(id=r["id"],nom=r["nom"],curt=r["curt"],neix=r["neix"],mor=r["mor"],lloc=r["lloc"],text="",wd=r["wd"],nou=1,**({"recull":1} if r.get("recull") else {})))
    for c in C:
        c["e"]=R[c["id"]]["e"] if c["id"] in R else "segle-xx"
        if c["id"] in R: c["imp"]=R[c["id"]]["imp"]
    C.sort(key=lambda c:c["neix"]); cm={c["id"]:c for c in C}
    W=json.loads((A/"brut/obres.json").read_text()); Wc=collections.defaultdict(list)
    for c in C:
        x=[y for y in sorted(M["comp"],key=lambda y:-y[4]) if abs(y[1]-c["neix"])<=4 and (net(y[0]).split()[-1]==net(c["nom"]).split()[-1] or net(c["curt"]) in net(y[0]) or y[5]=="Q132682" and c["id"]=="mussorgski")]
        if c.get("wd") or c.get("recull"): pass
        elif x: c["wd"]=x[0][5]
        else: print("sense Wikidata:",c["nom"])
    import territoris
    for c in C:
        t=R[c["id"]]["t"] if c["id"] in R and "t" in R[c["id"]] else territoris.terr(c.get("wd",""))
        if t>=0: c["t"]=t
        if territoris.dona(c.get("wd","")) or R.get(c["id"],{}).get("dona"): c["dona"]=1
    for w in W: Wc[w["c"].rsplit("/",1)[-1]].append(w)
    ia=json.loads((A/"brut/ia.json").read_text()); fora=[]
    for o in llegeix():
        G=[]
        for x in ia:
            if x["o"]!=o["id"]: continue
            ps=x["pistes"]
            if o["id"]=="beethoven-patetica": ps=ps[:1]
            if o["n"] and len(ps)>o["n"]: ps=ps[:o["n"]]
            assert 1900<x["any"]<1963 and cm[o["c"]]["mor"]<1946,x["item"]
            l=[(n,ROL[r]) for n,r in x["interp"]]
            for z in x["lin"][1:9]:
                m=re.match(r"^([^,\d]{5,45}), ([\w-]+)\.?$",z)
                if m and m[2].lower() in RE: l.append((m[1],RE[m[2].lower()]))
                elif not re.search(r"[,:\d\[]",z) and CONJ(z) and len(z)<60: l.append((z.rstrip("."),""))
            l=[y for y in l if not(y[1]=="" and any(net(y[0])==net(q) or {"pascal","budapest","busch"}&set(net(y[0]).split())&set(net(q).split()) for q,_ in l[:1]))]
            g=dict(font="ia",item=x["item"],any=x["any"],interp=interp(l),nota="Any aproximat." if "circa" in " ".join(x["lin"]) else "",enllac="https://archive.org/details/"+x["item"])
            G.append((g,ps))
        for n,r in o["perf"]:
            f=A/"brut/yt"/(o["id"]+"--"+slug(n)+".json")
            d=json.loads(f.read_text()) if f.exists() else None
            if not d: fora.append((o["id"],n)); continue
            q=motiu(o,n,r,d)
            if q: fora.append((o["id"],n,q)); continue
            L=[z.strip() for z in d["desc"].split("\n") if z.strip()]
            no={net(z.split(":",1)[1]) for z in L if re.match(r"(Lyricist|Librettist|Author|Writer|Composer|Arranger|Text|Work Arranger|Orchestrator|Producer)\b[^:]*:",z)}
            art=[z.strip() for z in L[1].split(" · ")[1:]]
            rols={}
            for z in L[2:]:
                m=re.match(r"(Conductor|Piano|Violin|Cello|Soprano|Tenor|Baritone|Bass|Alto|Mezzo-Soprano|Orchestra|Choir|Chorus|Ensemble)[^:]*: (.+)",z)
                if m: rols[m[2]]={"Conductor":"direcció","Piano":"piano","Violin":"violí","Cello":"violoncel","Soprano":"soprano","Tenor":"tenor","Baritone":"baríton","Bass":"baix","Alto":"contralt","Mezzo-Soprano":"mezzosoprano"}.get(m[1],"")
            art+=[a for a in rols if a not in art]
            clau=net(ALIES.get(n,n)); mm=EN[o["c"]]
            art=[a for a in art if net(a) not in no and mm not in net(a) and net(a)!=clau and clau not in net(a) and net(a).split()[-1:]!=clau.split()[-1:] and not(r=="q" and set(clau.split())&set(net(a).split())-{"quartet","quartett","string"})]
            ARA=__import__("datetime").date.today().year   # ℗ de l'any vinent (preordre): es passa a «Released on»
            an=[int(y) for z in L if z.startswith("℗") for y in re.findall(r"\b(19[2-9]\d|20[0-2]\d)\b",z) if int(y)<=ARA] or [int(y) for z in L if z.startswith("Released on") for y in re.findall(r"(\d{4})-",z) if int(y)<=ARA]
            if not an: fora.append((o["id"],n,"any")); continue
            seg=re.sub(r"^℗\s*|A Warner Classics release,|℗|\b(19|20)\d\d\b","",next((z for z in L if z.startswith("℗")),"")).strip(" ,")
            seg=re.sub(r",? (GmbH|Ltd|Limited|Inc|B\.V|S\.A).*","",seg)
            if "Warner Classics" in seg or "Provided to YouTube by Warner" in L[0]: seg="Warner Classics"
            if "Sony" in seg or "Sony" in L[0] or "RCA" in L[0]: seg="RCA Red Seal" if "RCA" in L[0] else "Sony Classical"
            seg={"harmonia mundi":"harmonia mundi","Harmonia Mundi":"harmonia mundi","Universal International Music":"Philips / Decca","Decca Music Group":"Decca"}.get(seg,seg)
            seg=SEG.get(seg.strip(),seg.strip())
            if len(seg)>34: seg=seg[:34].rsplit(" ",1)[0]
            g=dict(font="yt",any=min(an),segell=seg,interp=interp([(n,ROL[r])]+[(a,rols.get(a,"")) for a in art]),nota="",album=d["album"],enllac="https://www.youtube.com/watch?v="+d["pistes"][0]["id"])
            mo=MORT.get(n) or mort.get(net(nomcat(n)))
            if mo and min(an)>mo+1 or gris(d) and min(an)>1965 or o["id"]+"--"+slug(n) in REED: g["reed"]=1
            G.append((g,[dict(v=p["id"],s=p["s"],t=p["t"]) for p in d["pistes"]]))
        n=o["n"]; al=[(g,p) for g,p in G if n and len(p)==n]
        if n and len(al)>=3:
            med=[statistics.median(p[i]["s"] for _,p in al) for i in range(n)]; bo=[]
            for g,p in al:
                mal=[i for i in range(n) if p[i]["s"]>2.3*med[i]+20 or p[i]["s"]<.4*med[i]-5]
                if mal: fora.append((o["id"],g["interp"][0]["nom"],"durades",[(p[i]["s"],med[i]) for i in mal][:2]))
                else: bo.append((g,p))
            G=[x for x in G if x not in al or x in bo]; al=bo
        # Si l'ordre dels moviments no és el mateix, aquella versió fa servir la seva pròpia llista
        if n>=3 and len(al)>1:
            paraules=lambda t: set(net(t).split())-{"in","no","op","major","minor","the","and","de","la","for","a","b","c","d","e","f","g","flat","sharp","part","maj","min"}
            N=[[paraules(t) for t in neteja([q["t"] for q in p])] for _,p in al]; dolents=[]
            for k,(g,p) in enumerate(al):
                def s(i,j): 
                    v=[len(N[k][i]&N[h][j])/max(1,len(N[k][i]|N[h][j])) for h in range(len(al)) if h!=k]; return sum(v)/len(v)
                mal=[i for i in range(n) if max(s(i,j) for j in range(n))>s(i,i)+.34]
                if len(mal)>1: dolents.append(k); print("ORDRE",o["id"],g["interp"][0]["nom"],len(mal),"de",n,[q["t"][-38:] for q in p][mal[0]])
            for k in dolents: al[k][0]["propi"]=1
        mv=[]
        if n==1: mv=[o["titol"]]
        elif n and al:
            y=[p for g,p in al if g["font"]=="yt"] or [p for _,p in al]; y=[p for g,p in al if g["font"]=="yt" and not g.get("propi")] or y; cand=[neteja([q["t"] for q in p]) for p in y]
            mv=max(cand,key=lambda c:(len(set(c)),sum(4<len(z)<60 and "..." not in z for z in c),-sum(map(len,c))))
        mv=arregla(o,mv)
        gs=[]
        for g,p in G:
            if n and len(p)==n and mv and not g.get("propi"): P=[dict({k:q[k] for k in("u","v","s") if k in q},m=i) for i,q in enumerate(p)]
            elif len(p)==1: P=[dict({k:q[k] for k in("u","v","s") if k in q},m=-1) for q in p]
            elif n and not g.get("propi"): fora.append((o["id"],g["interp"][0]["nom"],len(p))); continue
            else:
                tt=[re.sub(r"[\s,.–-]*\.\.\.$","",t) for t in sense_obra(neteja([q["t"] for q in p]))]; g["propi"]=1
                P=[dict({k:q[k] for k in("u","v","s") if k in q},m=i,t=re.sub(r"^\d\d\.\s*","",tt[i])) for i,q in enumerate(p)]
            g["pistes"]=P; g["id"]=o["id"]+"-"+g["interp"][0]["id"]+("" if g["font"]=="yt" else "-"+str(g["any"])); gs.append(g)
        mx=max([sum(q["s"] for q in g["pistes"]) for g in gs] or [0])
        for g in list(gs):
            t=sum(q["s"] for q in g["pistes"])
            if not n and t<.3*mx: gs.remove(g); fora.append((o["id"],g["interp"][0]["nom"],"massa curta")); continue
            if g["id"] in NOTES: g["nota"]=NOTES[g["id"]]
            elif t<.62*mx:
                if o["genere"] in("Òpera","Coral","Ballet"): g["nota"]="Fragments."
                print("CURTA",o["id"],g["interp"][0]["nom"],round(t/60),"de",round(mx/60),"min",g.get("album"))
            g.pop("album",None) if 0 else None
        if not gs: print("SENSE GRAVACIONS",o["id"]); continue
        x=dict(id=o["id"],c=o["c"],titol=o["titol"],cat=o["cat"],any=o["any"],genere=o["genere"],text="",movs=mv,grav=gs)
        O.append(x)
    # Enllaç amb la cronologia (Wikidata): mateix número de catàleg o mateix títol
    num=lambda s: re.sub(r"\bkv\b","k",net(s)); curt=lambda s: net(re.split(r",| en (?:do|re|mi|fa|sol|la|si)\b|\(|«",s)[0])
    for o in O:
        cands=[w for w in Wc.get(cm[o["c"]].get("wd"),[])]
        r=[w for w in cands if o["cat"] and w.get("cat") and num(w["cat"])==num(o["cat"])] or [w for w in cands if curt(w.get("nca") or w.get("nen") or "")==curt(o["titol"]) and len(curt(o["titol"]))>5]
        if r: o["wd"]=sorted({w["x"].rsplit("/",1)[-1] for w in r})[:3]
    from automatic import suma_auto
    suma_auto(C,O,cm,Wc,(interp,ROLP,nomcat,SEG,MORT,mort,CONJ,neteja,sense_obra))
    print("Enllaçades amb la cronologia:",sum("wd" in o for o in O)); print("Fora:",len(fora))
    (A/"brut/fora.json").write_text(json.dumps(fora,ensure_ascii=False,indent=0))
