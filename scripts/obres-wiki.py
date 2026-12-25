"""Articles posats a mà (obres-wiki.txt: títol=article anglès) -> afegeix a wiki-obres.json i wiki.json"""
import json,time,urllib.request,urllib.parse
from cataleg import A
D=json.loads((A.parent/"dades.json").read_text()); P=A/"brut/wiki-obres.json"; R=json.loads(P.read_text()); F=A/"brut/wiki.json"; W=json.loads(F.read_text())
T=dict(l.strip().split("=",1) for l in (A/"obres-wiki.txt").read_text().splitlines() if l)
def api(l,**k):
    for i in range(12):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(f"https://{l}.wikipedia.org/w/api.php?"+urllib.parse.urlencode(dict(action="query",redirects=1,format="json",formatversion=2,**k)),headers={"User-Agent":"classical-prototype/0.1 (local test)"}),timeout=40))["query"]
        except Exception: time.sleep(4+3*i)
def vells(q,ts):
    v={t:t for t in ts}
    for k in("normalized","redirects"):
        m={x["from"]:x["to"] for x in q.get(k,[])}; v={a:m.get(b,b) for a,b in v.items()}
    return v
def text(l,ts):
    ts=[t for t in ts if f"{l}:{t}" not in W]
    for i in range(0,len(ts),20):
        q=api(l,prop="extracts",exintro=1,explaintext=1,exlimit=20,titles="|".join(ts[i:i+20])); e={p["title"]:p.get("extract","") for p in q["pages"]}
        for a,b in vells(q,ts[i:i+20]).items(): W[f"{l}:{a}"]=e.get(b,"")
        time.sleep(2)
en=sorted(set(T.values())); LL={}
for i in range(0,len(en),20):
    for l in("ca","es"):
        q=api("en",prop="langlinks",lllang=l,lllimit=500,titles="|".join(en[i:i+20])); d={p["title"]:p for p in q["pages"]}
        for a,b in vells(q,en[i:i+20]).items():
            if "missing" in d.get(b,{"missing":1}): print("NO EXISTEIX",a); continue
            LL.setdefault(a,{"en":b}); 
            for x in d[b].get("langlinks",[]): LL[a][l]=x["title"]
        time.sleep(2)
text("ca",[v["ca"] for v in LL.values() if "ca" in v]); text("es",[v["es"] for v in LL.values() if "es" in v]); text("en",[v["en"] for v in LL.values()])
for o in D["obres"]:
    if not o.get("auto") and o["titol"] in T and T[o["titol"]] in LL and o["id"] not in R: R[o["id"]]=LL[T[o["titol"]]]
P.write_text(json.dumps(R,ensure_ascii=False)); F.write_text(json.dumps(W,ensure_ascii=False))
print([(o["c"],o["titol"],R.get(o["id"])) for o in D["obres"] if not o.get("auto") and o["titol"] in T][:60])
