"""Comprova que una pista trobada és de debò d'aquell intèrpret i d'aquella obra (no només del mateix disc)."""
import re
from cataleg import *
TOTS=[(p,r) for o in llegeix() for p,r in o["perf"]]
DIR={net(p).split()[-1] for p,r in TOTS if r=="d"}|{"munchinger","dohnanyi","furtwangler","toscanini","szell","ormandy","reiner","bruno walter"}
def parts(de):
    L=[z.strip() for z in de.split("\n") if z.strip()]
    rols=[]
    for z in L[2:]:
        m=re.match(r"([A-Z][A-Za-z ,\-/]{2,60}): (.+)",z)
        if m: rols.append((m[1],m[2]))
    return L,[a.strip() for a in L[1].split(" · ")[1:]] if len(L)>1 else [],rols
def motiu(o,nom,rol,d):
    L,art,rols=parts(d["desc"]); en=net(ALIES.get(nom,nom)); clau=en.split()[-1] if rol!="q" else en.split()[0]
    mus=[v for k,v in rols if not re.search(r"Composer|Lyric|Librett|Author|Writer|Arrang|Produc|Engineer|Editor|Master|Mixer|Text|Publisher|Record|Balance|Director$",k)]
    gent=net(" ".join(art+mus)); eco=EN[o["c"]]
    comp=[net(v) for k,v in rols if "Composer" in k]
    if comp and not any(eco in c for c in comp): return "compositor "+comp[0]
    if not comp and eco not in net(" ".join(art)+" "+L[1].split(" · ")[0]):
        if eco not in net(d["album"]) or re.search(r"/| & .*:",d["album"]): return "compositor no consta"
    if net(nom).split()[-1]==eco or clau==eco:
        resta=[a for a in art if eco not in net(a)]
        if resta and rol!="d": return "toca "+resta[0]
    if clau not in gent: return "intèrpret no consta: "+", ".join(art)[:70]
    if rol=="d":
        dr=[net(v) for k,v in rols if "Conductor" in k]
        if dr and not any(clau in x for x in dr): return "dirigeix "+dr[0]
        al=[x for x in DIR if x!=clau and (" "+x+" ") in (" "+gent+" ")]
        if al and not any(clau in x for x in dr): return "també hi consta "+",".join(al)

GRIS=re.compile(r"musikazoo|rc3|alexandre bak|discoverclassical|saland|mangora|membran|ameritz|artemisia|regis rec|restoration project|nar international|music online|crates digger|past classics|puzzle prod|revolver|emkay|entertain me|idis|andromeda|urania|mve|smith & co|sunday club|maphil|faro|orfeo",re.I)
def gris(d): return bool(GRIS.search(" ".join(z for z in d["desc"].split("\n") if z.startswith("℗"))))
