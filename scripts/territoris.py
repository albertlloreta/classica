"""Territori i sexe dels compositors de l'arxiu (mateixos grups que la cronologia, build-mapa.py)."""
import json,pathlib,collections
A=pathlib.Path(__file__).parent; J=lambda n:json.loads((A/"brut"/(n+".json")).read_text())
q=lambda u:u.rsplit("/",1)[-1]
T=[("Països Catalans",""),("Espanya i Portugal","ES PT"),("França","FR MC"),("Itàlia","IT VA SM MT"),("Àustria i Suïssa","AT CH LI"),("Alemanya","DE"),("Països Baixos i Bèlgica","NL BE LU"),("Illes Britàniques","GB IE"),("Nòrdics i bàltics","DK NO SE FI IS EE LV LT FO"),("Polònia, Ucraïna i Rússia","PL UA RU BY SU"),("Centre i sud-est d'Europa","CZ SK HU RO BG GR RS HR SI BA MK AL ME MD XK CY"),("Amèrica","US CA MX CU PR DO HT GT HN NI CR PA SV JM TT BB CO VE EC PE BO CL AR UY PY BR GY SR CW AW BZ BS"),("Àsia, Àfrica i Oceania",None)]
NOMS=[t[0] for t in T]
ISO={i:n for n,(_,l) in enumerate(T) if l for i in l.split()}
CAT={q(x["x"]) for x in J("catalans")}
P={q(x["x"]):x for x in J("oo-wd2")["pais"]}
LL={q(x["x"]):x for x in J("llocs")}; SX={q(x["x"]):x["q"].split() for x in J("sexe")}
FIXT={"Q215134":7,"Q110294":6}   # Dunstable (Anglaterra) i Sweelinck (Països Baixos): Wikidata no en dona el país de naixement (2026-12-27)
def terr(i):
    if i in CAT: return 0
    if i in FIXT: return FIXT[i]
    for k in("naix","nac"):
        l=(P.get(i) or LL.get(i) or {}).get(k,"").split()
        if l:
            c=collections.Counter(ISO.get(p,12) for p in l if p!="SU") or {9:1}
            return min(c,key=lambda t:(-c[t],t==12))
    return -1
def dona(i): return (P.get(i,{}).get("sexe","").split() or SX.get(i,[]))==["Q6581072"]
