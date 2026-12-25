"""Textos de Viquipèdia per a compositors i obres -> brut/wiki.json ({"ca:Títol": text}) i aparella articles amb obres -> brut/wiki-obres.json"""
import json,re,time,urllib.request,urllib.error,urllib.parse,collections
from cataleg import A,net
from obres import obres,cats
L=lambda n:json.loads((A/f"brut/info-{n}.json").read_text()); D=json.loads((A.parent/"dades.json").read_text())
Q={c["wd"]:c["id"] for c in D["compositors"]}; q=lambda u:u.rsplit("/",1)[-1]
tit=lambda u:urllib.parse.unquote(u.split("/wiki/",1)[1]).replace("_"," ")
art=collections.defaultdict(dict); percat=collections.defaultdict(set); pernom=collections.defaultdict(set)
for r in L("obres"):
    c=Q[q(r["c"])]; x=q(r["x"]); a=art[x]
    for l in("ca","es","en"):
        if "a"+l in r: a[l]=tit(r["a"+l])
    s=" ; ".join([r.get("cat",""),r.get("nen",""),a.get("en",""),a.get("ca","")])
    for k in cats(s): percat[c,tuple(k)].add(x)
    for n in(r.get("nen"),r.get("nca"),a.get("en"),a.get("ca")):
        if n: pernom[c,net(re.sub(r" \(.*\)$","",n))].add(x)
def tria(c,ks,noms):
    """Només si hi ha un sol article candidat: val més cap descripció que una d'equivocada."""
    ks=[tuple(k) for k in ks]
    for k in ks:
        s=percat.get((c,k),set())
        if len(s)==1: return next(iter(s))
        if len(s)>1:
            t=set().union(*(pernom.get((c,net(n)),set()) for n in noms))&s
            if len(t)==1: return next(iter(t))
    if not ks:
        s=set().union(*(pernom.get((c,net(re.sub(r",.*$","",n))),set()) for n in noms))
        if len(s)==1: return next(iter(s))
F=A/"brut/wiki.json"; W=json.loads(F.read_text()) if F.exists() else {}
def baixa(l,ts):
    u=f"https://{l}.wikipedia.org/w/api.php?"+urllib.parse.urlencode(dict(action="query",prop="extracts",exintro=1,explaintext=1,exlimit=20,redirects=1,titles="|".join(ts),format="json",formatversion=2))
    for i in range(12):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"classical-prototype/0.1 (local test)"}),timeout=40))
            if "query" in d: break
            print('resposta',str(d)[:150],flush=True)
        except urllib.error.HTTPError as e: espera=float(e.headers.get('retry-after') or 5)
        except Exception: espera=5
        else: espera=5
        time.sleep(espera+3*i)
    else: print("falla",l,ts[0]); return
    v={t:t for t in ts}; qq=d["query"]
    for k in("normalized","redirects"):
        m={x["from"]:x["to"] for x in qq.get(k,[])}; v={a:m.get(b,b) for a,b in v.items()}
    e={p["title"]:p.get("extract","") for p in qq["pages"]}
    for a,b in v.items(): W[f"{l}:{a}"]=e.get(b,"")
    F.write_text(json.dumps(W,ensure_ascii=False)); print(l,len(W),flush=True); time.sleep(2)
def tanda(l,ts):
    ts=sorted({t for t in ts if f"{l}:{t}" not in W})
    for i in range(0,len(ts),20): baixa(l,ts[i:i+20])
    F.write_text(json.dumps(W,ensure_ascii=False)); print(l,len(ts),flush=True)
bo=lambda l,a:len(W.get(f"{l}:{a[l]}","") if l in a else "")>=110
# Biografies: article del compositor en català; si no n'hi ha (o és massa curt), castellà; si no, anglès
BC={}
for r in L("comp"):
    for l in("ca","es","en"):
        if "a"+l in r: BC.setdefault(r["c"],{})[l]=tit(r["a"+l])
tanda("ca",[a["ca"] for a in BC.values() if "ca" in a])
# Català si hi ha article; si no, anglès; si no, res (decisió de l'Albert: res de castellà)
te=lambda l,a:bool(W.get(f"{l}:{a[l]}","").strip()) if l in a else False
tanda("en",[a["en"] for a in BC.values() if "en" in a and not te("ca",a)])
print("biografies",len(BC),collections.Counter(next((l for l in("ca","en") if te(l,a)),"cap") for a in BC.values()))
import sys
if sys.argv[1:]==["bios"]:  # sense recalcular brut/wiki-obres.json: només completa l'anglès de les obres que ja hi són
    U=list(json.loads((A/"brut/wiki-obres.json").read_text()).values())
    tanda("ca",[a["ca"] for a in U if "ca" in a]); tanda("en",[a["en"] for a in U if "en" in a and not te("ca",a)])
    print("obres",len(U),collections.Counter(next((l for l in("ca","en") if te(l,a)),"cap") for a in U)); raise SystemExit
R={}
for c,l in obres().items():
    for o in l:
        x=tria(c,o["cats"],[o["en"]])
        if x: R[o["id"]]=x
for o in D["obres"]:
    if o.get("auto"): continue
    x=o["wd"][0] if o.get("wd") else None
    if x not in art: x=tria(o["c"],cats(o["cat"]),[re.sub(r", «.*","",o["titol"])])
    if x: R[o["id"]]=x
# Les parelles que ja hi eren es mantenen: amb més obres a Wikidata, tria() troba més candidats i deixaria sense text obres que ja en tenien (Goldberg, Traviata...)
_F=A/"brut/wiki-obres.json"; _ANT=json.loads(_F.read_text()) if _F.exists() else {}
_ids={o["id"] for o in D["obres"]}|{o["id"] for l in obres().values() for o in l}
WO={k:dict(wd=x,**art[x]) for k,x in R.items()}; WO.update({k:v for k,v in _ANT.items() if k in _ids})
_F.write_text(json.dumps(WO,ensure_ascii=False))
U=list(WO.values())
tanda("ca",[a["ca"] for a in U if "ca" in a])
tanda("en",[a["en"] for a in U if "en" in a and not te("ca",a)])
print("obres amb article",len(R),"de",sum(map(len,obres().values())),collections.Counter(next((l for l in("ca","en") if te(l,art[x])),"cap") for x in R.values()))
ids={o["id"] for o in D["obres"]}; print("ja a la web",len(ids&set(R)),"a mà",sum(o["id"] in R for o in D["obres"] if not o.get("auto")),"de",sum(not o.get("auto") for o in D["obres"]))
