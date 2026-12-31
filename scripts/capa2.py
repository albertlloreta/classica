#!/usr/bin/env python3
"""Capa 2: suma a compositors.json els compositors i reculls de capa2.txt, i desa les seves obres (MusicBrainz + IMSLP, sense repetits) a brut/capa2-obres.json.
Cal tornar-lo a passar després de compositors.py (que refà compositors.json des de zero)."""
import json,re,pathlib,collections
from cataleg import net,slug
A=pathlib.Path(__file__).parent
REG=json.loads((A/"compositors.json").read_text()); REG=[r for r in REG if not r.get("capa")]
ja={r["id"] for r in REG}; curts={r["curt"] for r in REG}
WD=json.loads((A/"brut/capa2-wd.json").read_text())
IM=collections.defaultdict(list)
for x in json.loads((A/"brut/imslp-obres.json").read_text()): IM[x["c"]].append(x)
NOM={"Theobald I of Navarre":"Teobald I de Navarra (Thibaut de Champagne)","Philip the Chancellor":"Felip el Canceller (Philippe le Chancelier)","Comtesse de Die":"Comtessa de Dia (Beatriu de Dia)","Peire Vidal":"Peire Vidal","Leonardo Balada":"Lleonard Balada","Vicent Martín i Soler":"Vicent Martín i Soler","Pere Alberch Vila":"Pere Alberch Vila","Somei Satoh":"Somei Satoh"}
CURT={"Bernard de Ventadour":"Bernat de Ventadorn","Raimbaut de Vaqueiras":"Raimbaut de Vaqueiras","Guiraut Riquier":"Guiraut Riquier","Cerverí de Girona":"Cerverí de Girona","Guiraut de Bornelh":"Giraut de Bornelh","Folquet de Marseille":"Folquet de Marsella","Comtesse de Die":"Comtessa de Dia","Peire Vidal":"Peire Vidal","Gaucelm Faidit":"Gaucelm Faidit","Jaufré Rudel":"Jaufré Rudel","Adam de la Halle":"Adam de la Halle","Theobald I of Navarre":"Teobald de Xampanya","Gace Brulé":"Gace Brulé","Martín Codax":"Martín Codax","Solage":"Solage","Philip the Chancellor":"Felip el Canceller","Hildegard of Bingen":"Hildegarda","Alfonso X of Castile":"Alfons X","Mateu Fletxa el Vell":"Fletxa el Vell","Mateu Fletxa el Jove":"Fletxa el Jove","Luis de Milán":"Milà",
      "Juan del Encina":"Juan del Encina","Antoni Soler":"Antoni Soler","Josep Soler i Sardà":"Josep Soler","Vicent Martín i Soler":"Martín i Soler","Andrea Gabrieli":"Andrea Gabrieli","Giovanni Gabrieli":"Giovanni Gabrieli",
      "Giulio Caccini":"Giulio Caccini","Francesca Caccini":"Francesca Caccini","Clara Schumann":"Clara Schumann","Fanny Mendelssohn":"Fanny Mendelssohn","Élisabeth Jacquet de La Guerre":"Jacquet de La Guerre",
      "Monsieur de Sainte-Colombe":"Sainte-Colombe","Lili Boulanger":"Lili Boulanger","Nadia Boulanger":"Nadia Boulanger","Hélène de Montgeroult":"Montgeroult","Pere Alberch Vila":"Alberch Vila","Philippe de Vitry":"Vitry","Cristóbal de Morales":"Morales","Antonio de Cabezón":"Cabezón","Cipriano de Rore":"Rore"}
MOR={"Francesca Caccini":1641}
ECO={"Bernard de Ventadour":"ventadorn","Raimbaut de Vaqueiras":"vaqueiras","Guiraut Riquier":"riquier","Cerverí de Girona":"cerveri","Guiraut de Bornelh":"de borne","Folquet de Marseille":"folquet","Comtesse de Die":"de di","Peire Vidal":"peire vidal","Gaucelm Faidit":"faidit","Jaufré Rudel":"jaufre rudel","Adam de la Halle":"adam de la halle","Theobald I of Navarre":"thibaut","Gace Brulé":"gace brule","Martín Codax":"codax","Solage":"solage","Philip the Chancellor":"chancel","Lili Boulanger":"lili boulanger","Nadia Boulanger":"nadia boulanger","Rebecca Clarke":"rebecca clarke"}   # les dues germanes: que l'una no passi per l'altra
ETAPA={"Ramon Carnicer":"romanticisme"}
TERR={"Cerverí de Girona":0,"Martín Codax":1,"Bernard de Ventadour":2,"Raimbaut de Vaqueiras":2,"Guiraut Riquier":2,"Guiraut de Bornelh":2,"Folquet de Marseille":2,"Comtesse de Die":2,"Peire Vidal":2,"Gaucelm Faidit":2,"Jaufré Rudel":2,"Adam de la Halle":2,"Theobald I of Navarre":2,"Gace Brulé":2,"Solage":2,"Philip the Chancellor":2,"Joan Brudieu":0}
SOL={"Francesc Tàrrega","Silvius Leopold Weiss","Luis de Milán","Alonso Mudarra"}; TEC={"Antonio de Cabezón","Joan Baptista Cabanilles","Antoni Soler"}; CAM={"Pau Casals","Gaspar Cassadó","Monsieur de Sainte-Colombe","Joan Manén"}
def etapa(n): a=n+30; return "medieval" if a<1400 else "renaixement" if a<1600 else "barroc" if a<1750 else "classicisme" if a<1820 else "romanticisme" if a<1860 else "tarda" if a<1900 else "segle-xx"
RX=[("Stage",r"\b(opera|òpera|ópera|zarzuela|sarsuela|operetta|ballet|intermezzo|dramma|melodrama|auto sacramental|tonadilla)\b"),
    ("Orchestral",r"\b(symphon|simfonia|sinfonía|concert[oi]?|concierto|overture|obertura|suite for orchestra|orchestra|orquestra|poema sinf)"),
    ("Keyboard",r"\b(piano|organ|orgue|órgano|harpsichord|clavecí|clavecin|cembalo|toccata|tiento|fugue|fuga|prelud|sonata for keyboard|tecla|keyboard)\b"),
    ("Instrument sol",r"\b(guitar|guitarra|lute|llaüt|laúd|vihuela|solo)\b"),
    ("Chamber",r"\b(quartet|quintet|trio|sonata|duo|cello|violoncel|violin|violí|viol[ae]s?|flute|flauta|clarinet|sextet|octet|partita)\b"),
    ("Vocal",r"\b(missa|mass|misa|motet|motete|magnificat|madrigal|chanson|song|cançó|canción|lied|lieder|villancico|cantata|oratori|psalm|salm|hymn|himne|anthem|requiem|stabat|ave|salve|o |kyrie|gloria|lamentat|responsori|antiphon|antífona|sequen|cantiga|ballata|rondeau|virelai|ballade|caccia|lauda|frottola|chorus|cor\b|coral|choir)")]
def genere(t,tipus,nom,neix):
    if tipus in("Opera","Zarzuela","Operetta","Ballet"): return "Stage"
    if tipus in("Symphony","Concerto","Overture","Symphonic poem"): return "Orchestral"
    if tipus in("Mass","Motet","Madrigal","Song","Chanson","Cantata","Oratorio","Aria","Song-cycle","Anthem","Villancico","Partsong","Psalm","Hymn","Requiem","Madrigal"): return "Vocal"
    if tipus in("Quartet","Trio","Quintet"): return "Chamber"
    tl=t.lower()
    for g,rx in RX:
        if re.search(rx,tl): return g
    return "Instrument sol" if nom in SOL else "Keyboard" if nom in TEC else "Chamber" if nom in CAM else "Vocal"
clau=lambda t: " ".join(net(re.sub(r",? *(?:[A-Z][A-Za-z]*WV|Op\.|BWV|K\.|RV|SV|HWV|D\.|No\.|Nr\.)[^,()]*$","",re.sub(r"\(.*?\)","",t))).split()[:6])
NOUS=[]; OB={}
for r in WD:
    n=r["nom"]; nca=r.get("nca") or n; nom=NOM.get(n) or (n if set(n.split())<=set(nca.split()) else nca)
    curt=CURT.get(n) or nom.split()[-1]
    if curt in curts: curt=nom
    neix=int(r["neix"]); mor=int(r["mor"]) if r.get("mor") else MOR.get(n)
    i=slug(curt)
    while i in ja: i+="-"+str(neix)
    ja.add(i); curts.add(curt)
    x=dict(id=i,nom=nom,curt=curt,neix=neix,mor=mor,lloc=" – ".join(dict.fromkeys(l for l in (r.get("lneix"),r.get("lmor")) if l and l!="None")),e=ETAPA.get(n) or etapa(neix),oo="",wd=r["wd"],imp=0,eco=ECO.get(n) or net(curt).split()[-1],capa=2)
    if n in TERR: x["t"]=TERR[n]
    if r.get("sexe")=="Q6581072": x["dona"]=1
    NOUS.append(x)
    W=[];vist=set()
    mbf=A/"brut/capa2-mb"/(r["wd"]+".json")
    for w in (json.loads(mbf.read_text()) if mbf.exists() else []):
        k=clau(w["t"])
        if not k or k in vist: continue
        vist.add(k); W.append(dict(en=w["t"],gen=genere(w["t"]+" "+w.get("dis",""),w.get("tipus"),n,neix),src="mb"))
    for w in IM.get((r.get("imslp") or "").replace("Category:","").replace("_"," "),[]):
        k=clau(w["t"])
        if not k or k in vist: continue
        vist.add(k); W.append(dict(en=w["t"],gen=genere(w["t"],None,n,neix),src="imslp",cat=w.get("k","")))
    OB[i]=W
# Reculls i manuscrits (línies «@»)
VERMELL=["O Virgo splendens","Stella splendens in monte","Laudemus Virginem","Splendens ceptigera","Los set gotxs","Cuncti simus concanentes","Polorum regina","Mariam matrem virginem","Imperayritz de la ciutat joyosa","Ad mortem festinamus"]
TR={"misteri-elx":0,"cant-hispanic":1,"cant-ambrosia":3,"cant-beneventa":3,"cant-roma-antic":3,"cant-a-tenore":3,"paghjella":2,"goigs":0,"florencia-pluteus":2,"wolfenbuttel-w1":2,"wolfenbuttel-w2":2,"chansonnier-du-roi":2,"squarcialupi":3,"reina":3,"ivrea":2,"apt":2,"trento":3,"cordiforme":2,"lochamer":5,"glogauer":5,"buxheim":5,"colombina":1,"upsala":1,"winchester-troper":7,"eton":7,"mulliner":7,"fitzwilliam":7,"carmina-burana":5,"calixtinus":1,"montpeller":2,"bamberg":2,"fauvel":2,"chantilly":2,"faenza":3,"cortona":3,"robertsbridge":7,"llibre-vermell":0,"sibilla":0,"las-huelgas":1,"cancionero-palacio":1,"cancionero-medinaceli":1,"old-hall":7,"specialnik":10}
for l in open(A/"capa2.txt"):
    if not l.startswith("@"): continue
    i,nom,a,e,lloc,q=[s.strip() for s in l[1:].split("|")]
    x=dict(id=i,nom=nom,curt=nom,neix=int(a),mor=int(a),lloc=lloc,e=e,oo="",wd=q,imp=0,eco=net(nom).split()[-1],capa=2,recull=1)
    if i in TR: x["t"]=TR[i]
    NOUS.append(x)
    OB[i]=[dict(en=t,gen="Vocal",src="ma") for t in VERMELL] if i=="llibre-vermell" else [dict(en=nom,gen="Vocal",src="ma")]
REG+=NOUS; REG.sort(key=lambda r:r["neix"])
(A/"compositors.json").write_text(json.dumps(REG,ensure_ascii=False,indent=0))
(A/"brut/capa2-obres.json").write_text(json.dumps(OB,ensure_ascii=False))
print(len(NOUS),"nous;",sum(map(len,OB.values())),"obres;",collections.Counter(x["e"] for x in NOUS))
for x in NOUS: print(" ",x["id"],"|",x["nom"],"|",x["curt"],x["neix"],x["mor"],x["e"],len(OB[x["id"]]),collections.Counter(w["gen"] for w in OB[x["id"]]).most_common(2))
