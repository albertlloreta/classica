#!/usr/bin/env python3
"""Registre de compositors (Open Opus + Wikidata) → compositors.json. Els 33 primers conserven id i textos; correccions a mà a FIX."""
import json,re,pathlib,collections
from cataleg import net,slug,EN0 as EN
A=pathlib.Path(__file__).parent
oo=json.loads((A/"brut/openopus.json").read_text())["composers"]
wd=collections.defaultdict(list)
for x in json.loads((A/"brut/oo-wd.json").read_text()): wd[x["n"]].append(x)
EP={"Medieval":"medieval","Renaissance":"renaixement","Baroque":"barroc","Classical":"classicisme","Early Romantic":"romanticisme","Romantic":"romanticisme","Late Romantic":"tarda","20th Century":"segle-xx","Post-War":"segle-xx","21st Century":"segle-xx"}
ANT={"barroc":"monteverdi vivaldi bach handel","classicisme":"haydn mozart beethoven","romanticisme":"schubert mendelssohn chopin schumann liszt wagner verdi","tarda":"bruckner brahms mussorgski txaikovski dvorak mahler albeniz granados sibelius rakhmaninov","segle-xx":"debussy ravel falla bartok stravinski prokofiev mompou xostakovitx"}
ANT={c:e for e,l in ANT.items() for c in l.split()}
FIX={"Guillaume Dufay":dict(e="renaixement"),"Carl Philipp Emanuel Bach":dict(curt="C. P. E. Bach"),"Johann Christian Bach":dict(curt="J. C. Bach"),
     "Alessandro Marcello":dict(curt="Alessandro Marcello",nom="Alessandro Marcello",wd="Q336137"),"Camargo Guarnieri":dict(wd="Q721439"),"Henryk Górecki":dict(wd="Q294568"),"Jacob Obrecht":dict(wd="Q311629"),"Johannes Ockeghem":dict(wd="Q143059"),"Marc-Antoine Charpentier":dict(wd="Q55524"),"Zoltán Kodály":dict(wd="Q153008"),"Alessandro Scarlatti":dict(curt="Alessandro Scarlatti"),"Johann Strauss Jr":dict(curt="Johann Strauss (fill)",nom="Johann Strauss (fill)"),
     "Josquin Des Prez":dict(curt="Josquin",nom="Josquin des Prez",eco="josquin",wd="Q143100"),"Johann Strauss Jr":dict(curt="Johann Strauss (fill)",nom="Johann Strauss (fill)",eco="strauss")}
LLOC={"Rue Louise-Émilie-de-La-Tour-d'Auvergne":"París","Parròquia de Santa Gertrud d'Alemanya":"Estocolm","ciutat de Tòquio":"Tòquio","Minato":"Tòquio","Carrer Malaya Morskaya, 13":"Sant Petersburg","Nové Město":"Praga","comtat de Lincoln":"Nebraska","Neidín":"Kenmare"}
def antic(c):
    for k,v in EN.items():
        if " "+v in " "+net(c["complete_name"]) and c["complete_name"].split()[0] not in("Johann","Michael","Fanny","Clara","Leopold","Carl","Wilhelm") or k=="bach" and c["complete_name"]=="Johann Sebastian Bach": return k
MC=sorted(json.loads((A.parent/"mapa.json").read_text())["comp"],key=lambda y:-y[4])
NCA={x["x"].rsplit("/",1)[-1]:x.get("nca") for x in json.loads((A/"brut/compositors.json").read_text())}
LL={}
f=A/"brut/oo-wd2.json"
for x in (json.loads(f.read_text())["llocs"] if f.exists() else []):
    l=[re.sub(r"^\d+\S* districte de ","",x[k]) for k in("lneix","lmor") if x.get(k)]
    LL[x["x"].rsplit("/",1)[-1]]=" – ".join(dict.fromkeys(LLOC.get(y,y) for y in l))
R=[];ids=set();sense=[]
for c in oo:
    n=c["complete_name"]; b=int(c["birth"][:4]); m=int(c["death"][:4]) if c.get("death") else None
    cand=[x for k in {n,n.replace(" Des "," des "),n.replace(" De "," de "),c["name"]} for x in wd.get(k,[]) if x.get("neix") and abs(int(x["neix"])-b)<=5]
    cand.sort(key=lambda x:(x["n"]!=n,-int(x["fama"])))
    w=cand[0] if cand else {}
    if not w:
        y=[y for y in MC if abs(y[1]-b)<=3 and net(y[0]).split()[-1]==net(n).split()[-1]]
        if y: w=dict(x=y[0][5],nca=y[0][0] if NCA.get(y[0][5]) is None else NCA[y[0][5]])
    if not w and n not in FIX: sense.append(n)
    nom=w.get("nca") or n
    if nom.endswith(" i Pascual") or nom.endswith(" y Matheu"): nom=nom.rsplit(" ",2)[0]
    nom=re.sub(r"^(Ferran Sor|Joaquín Rodrigo|Carlo Gesualdo)\b.*",r"\1",nom).replace("Mac Dowell","MacDowell")
    k=len(c["name"].split()); sur=net(c["name"]); par=[x for x in nom.split() if net(x)==sur]
    curt=par[0] if par else " ".join(nom.split()[-k:]) if k>1 or sur[:4]==net(nom.split()[-1])[:4] else nom.split()[-1]
    lloc=[re.sub(r"^\d+\S* districte de ","",l) for l in (w.get("lneix"),w.get("lmor")) if l]
    lloc=[LLOC.get(l,l) for l in lloc]
    r=dict(id=antic(c),nom=nom,curt=curt,neix=b,mor=m,lloc=" – ".join(dict.fromkeys(l for l in lloc if l)),e=EP[c["epoch"]],oo=n,wd=w.get("x","").rsplit("/",1)[-1],imp=int(c["popular"] or 0)*2+int(c["recommended"] or 0))
    r.update(FIX.get(n,{}))
    if not r["lloc"] and r["wd"] in LL: r["lloc"]=LL[r["wd"]]
    if r["id"]: r["e"]=ANT[r["id"]]
    else:
        r["id"]=slug(r["curt"].replace("(fill)","fill"))
        while r["id"] in ids: r["id"]+="-"+str(b)
    ids.add(r["id"]); r["eco"]=r.get("eco") or EN.get(r["id"]) or net(c["name"].split(",")[0]).split()[-1]
    R.append(r)
R.sort(key=lambda r:r["neix"])
(A/"compositors.json").write_text(json.dumps(R,ensure_ascii=False,indent=0))
print(len(R),"compositors;",collections.Counter(r["e"] for r in R),"\nsense Wikidata:",sense)
