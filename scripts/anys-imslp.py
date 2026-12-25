#!/usr/bin/env python3
"""Any de composició de les fitxes d'IMSLP de les obres de dades.json. Aparella per catàleg o títol amb brut/imslp-obres.json,
llegeix el wikitext de 50 pàgines per consulta (pausa 6 s, reprèn) i desa {pàgina: [any de composició, primera publicació]} a brut/imslp-anys.json; l'aparellament a brut/imslp-casades.json."""
import json,re,urllib.request,urllib.parse,pathlib,time,collections,sys
from cataleg import net
from obres import obres,cats
A=pathlib.Path(__file__).parent; B=A/"brut"
D=json.loads((A.parent/"dades.json").read_text())
IMC={}
for x in json.loads((B/"compositors.json").read_text())+json.loads((B/"capa2-wd.json").read_text()):
    if x.get("imslp"): IMC[x["x"].rsplit("/",1)[-1] if "x" in x else x["wd"]]=x["imslp"].replace("Category:","").replace("_"," ")
IM=collections.defaultdict(list)
for x in json.loads((B/"imslp-obres.json").read_text()): IM[x["c"]].append(x)
EN={o["id"]:o["en"] for L in obres().values() for o in L}
sense=lambda t: net(re.sub(r"\(.*?\)|,? *(?:op|no|bwv|k|kv|d|rv|hwv|hob|wq|h|sz|bb|b|l|s|sv|woo)\b.*$","",t,flags=re.I))
M={}
for c in D["compositors"]:
    L=IM.get(IMC.get(c.get("wd"),""),[])
    if not L: continue
    pc=collections.defaultdict(list); pt=collections.defaultdict(list)
    for x in L:
        for k in cats(x["t"]+", "+x.get("k","")): pc[k].append(x)
        pt[sense(x["t"])].append(x)
    for o in D["obres"]:
        if o["c"]!=c["id"]: continue
        ks=cats((EN.get(o["id"]) or "")+", "+o["cat"].replace("núm.","No."))
        cand={id(x):x for k in ks if k[0]!="op" or k[2] for x in pc.get(k,[])} or ({id(x):x for k in ks for x in pc.get(k,[])} if len(ks)==1 else {})
        if not cand and EN.get(o["id"]): cand={id(x):x for x in pt.get(sense(EN[o["id"]]),[])}
        if len(cand)==1: M[o["id"]]=urllib.parse.unquote(next(iter(cand.values()))["u"].rsplit("/wiki/",1)[1]).replace("_"," ")
(B/"imslp-casades.json").write_text(json.dumps(M,ensure_ascii=False)); print("casades",len(M),"de",len(D["obres"]),flush=True)
if "--nomes-casa" in sys.argv: sys.exit()
F=B/"imslp-anys.json"; R=json.loads(F.read_text()) if F.exists() else {}
P=sorted({p for p in M.values() if p not in R})
print("per llegir",len(P),flush=True)
UA={"User-Agent":"classical-prototype/0.1 (local test)"}
for i in range(0,len(P),50):
    lot=P[i:i+50]
    for n in range(4):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request("https://imslp.org/api.php?"+urllib.parse.urlencode(dict(action="query",prop="revisions",rvprop="content",format="json",titles="|".join(lot))),headers=UA),timeout=90)); break
        except Exception as e: print("reintent",e,flush=True); time.sleep(60)
    else: sys.exit("IMSLP no respon")
    nor={x["to"]:x["from"] for x in d["query"].get("normalized",[])}
    for p in d["query"]["pages"].values():
        t=nor.get(p["title"],p["title"]); w=(p.get("revisions") or [{}])[0].get("*","")
        m=re.search(r"\|\s*Year/Date of Composition\s*=\s*([^\n|]*)",w); pb=re.search(r"\|\s*(?:Year of )?First Publication\s*=\s*([^\n|]*)",w)
        R[t]=[m[1].strip() if m else "",pb[1].strip() if pb else ""]
    for t in lot: R.setdefault(t,["",""])
    F.write_text(json.dumps(R,ensure_ascii=False)); print(i+len(lot),"/",len(P),flush=True); time.sleep(6)
print("fet")
