"""Gravacions de la cerca que no quadren amb l'obra (to o títol diferents). No consulta res en línia."""
import json,re,collections
from obres import *
B=A/"brut/obres"
def to(s):
    m=re.search(r"\b(?:in|en) ([A-G])[ -]?(flat|sharp|♭|♯|b(?![a-z])|#)?[ -]?(major|minor|maj|min)\b",s,re.I)
    return m and (m[1].upper(),{"♭":"flat","b":"flat","♯":"sharp","#":"sharp"}.get((m[2] or "").lower(),(m[2] or "").lower()),m[3][:3].lower())
O=obres(); pend=collections.Counter(); no=collections.Counter(); S=[]
web={o["id"] for o in json.loads((A.parent/"dades.json").read_text())["obres"]}
JA={c:set() for c in O}
for x in json.loads((A.parent/"dades.json").read_text())["obres"]:
    if not x.get("auto"): JA[x["c"]]|={y for y in cats(re.sub("–","-",x["cat"])) if not(y[0]=="op" and not y[2] and x["c"] in("beethoven","haydn"))}
for c in O:
    for o in O[c]:
        f=B/(o["id"]+".json")
        if not f.exists():
            if not any(tuple(x) in JA[c] for x in o["cats"]): pend[c]+=1
            continue
        r=json.loads(f.read_text())
        if not r: no[c]+=1; continue
        t=to(o["en"]); ts=[to(p["t"]) for p in r["pistes"]]; ts=[x for x in ts if x]
        num=re.match(r"\d+ ",o["en"])
        if t and ts and t not in ts and not num: S.append((c,"TO",o["en"],o["cats"],r["album"],r["pistes"][0]["t"],o["id"] in web)); continue
        p=set(net(re.sub(r"\(.*?\)|,.*","",o["en"])).split())-{"the","and","for","of","in","de","la","le","no","op","a","der","die","das","und","major","minor","il","l"}
        tot=net(" ".join(x["t"] for x in r["pistes"])+" "+r["album"]+" "+r["desc"])
        p={x for x in p if not x.isdigit()}
        if p and not any(x[:5] in tot for x in p): S.append((c,"TÍTOL",o["en"],o["cats"],r["album"],r["pistes"][0]["t"],o["id"] in web))
print("pendents",sum(pend.values()),dict(pend)); print("no trobades",sum(no.values()))
print(len(S)); 
for s in S: print(" | ".join(map(str,s)))
