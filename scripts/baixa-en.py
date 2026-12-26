"""Extractes de la Viquipèdia anglesa que falten a brut/wiki.json (repo principal, només lectura) -> brut-en/wiki-en.json ({"en:Títol": text}).
Biografies (brut/info-comp.json) i articles d'obra (brut/wiki-obres.json). Una consulta cada pocs segons, 20 títols per consulta."""
import json,time,urllib.request,urllib.error,urllib.parse,pathlib
A=pathlib.Path(__file__).parent; M=A.parent.parent/"musica-classica"/"scripts"
J=lambda p:json.loads((M/p).read_text()); W=J("brut/wiki.json")
F=A/"brut-en/wiki-en.json"; F.parent.mkdir(exist_ok=True); E=json.loads(F.read_text()) if F.exists() else {}
tit=lambda u:urllib.parse.unquote(u.split("/wiki/",1)[1]).replace("_"," ")
ts={tit(r["aen"]) for r in J("brut/info-comp.json") if "aen" in r}|{a["en"] for a in J("brut/wiki-obres.json").values() if "en" in a}
ts=sorted(t for t in ts if f"en:{t}" not in W and f"en:{t}" not in E)
print("falten",len(ts),flush=True)
def baixa(b):
    u="https://en.wikipedia.org/w/api.php?"+urllib.parse.urlencode(dict(action="query",prop="extracts",exintro=1,explaintext=1,exlimit=20,redirects=1,titles="|".join(b),format="json",formatversion=2,maxlag=5))
    for i in range(6):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"cecilia-classica/1.0"}),timeout=40))
            if "query" in d: break
            espera=5
        except urllib.error.HTTPError as e: espera=float(e.headers.get("retry-after") or 5)
        except Exception: espera=5
        time.sleep(espera+3*i)
    else: print("falla",b[0]); return
    v={t:t for t in b}; q=d["query"]
    for k in("normalized","redirects"):
        m={x["from"]:x["to"] for x in q.get(k,[])}; v={a:m.get(c,c) for a,c in v.items()}
    e={p["title"]:p.get("extract","") for p in q["pages"]}
    for a,c in v.items(): E[f"en:{a}"]=e.get(c,"")
for i in range(0,len(ts),20):
    baixa(ts[i:i+20]); F.write_text(json.dumps(E,ensure_ascii=False)); print(i+20,flush=True); time.sleep(2)
print("fet",len(E),"buits",sum(not v.strip() for v in E.values()))
