#!/usr/bin/env python3
"""Ordre de cerca de les obres sense gravació → brut/prioritat.json (llista d'ids, primer les més conegudes).
Criteri: articles de la Viquipèdia de l'obra a Wikidata (sitelinks), després text a info/, després importància d'Open Opus de l'obra, després fama del compositor.
Una consulta a QLever (sitelinks de totes les obres dels compositors), desada a brut/wd-sitelinks.json; --sense-xarxa la reaprofita."""
import json,urllib.request,urllib.parse,pathlib,collections,sys
from obres import cats
from anys import clau
from obres import obres
A=pathlib.Path(__file__).parent; B=A/"brut"
D=json.loads((A.parent/"dades.json").read_text()); cm={c["id"]:c for c in D["compositors"]}
F=B/"wd-sitelinks.json"
if "--sense-xarxa" not in sys.argv or not F.exists():
    C=[c["wd"] for c in D["compositors"] if c.get("wd") and not c.get("recull")]
    Q="""PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/>
SELECT ?x ?c ?n (GROUP_CONCAT(DISTINCT ?k;separator=" | ") AS ?cat) (SAMPLE(?en) AS ?nen) (SAMPLE(?mul) AS ?nmul) (SAMPLE(?alt) AS ?nalt) WHERE{
VALUES ?c{"""+" ".join("wd:"+q for q in C)+"""} ?x wdt:P86 ?c. ?x wikibase:sitelinks ?n. FILTER(?n>0)
FILTER NOT EXISTS{?x wdt:P31/wdt:P279* ?no. VALUES ?no{wd:Q11424 wd:Q5398426 wd:Q7889 wd:Q15416 wd:Q21191270 wd:Q24862 wd:Q1261214}}
OPTIONAL{?x wdt:P528 ?k} OPTIONAL{?x rdfs:label ?en FILTER(LANG(?en)="en")} OPTIONAL{?x rdfs:label ?mul FILTER(LANG(?mul)="mul")} OPTIONAL{?x rdfs:label ?alt FILTER(LANG(?alt) IN ("de","fr","it","es","ca"))}
} GROUP BY ?x ?c ?n"""
    r=urllib.request.Request("https://qlever.dev/api/wikidata",data=urllib.parse.urlencode({"query":Q}).encode(),headers={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/sparql-results+json"})
    F.write_text(json.dumps([{k:v["value"] for k,v in x.items()} for x in json.load(urllib.request.urlopen(r,timeout=300))["results"]["bindings"]],ensure_ascii=False))
W=collections.defaultdict(list)
for x in json.loads(F.read_text()):
    x["q"]=x["x"].rsplit("/",1)[-1]; x["n"]=int(x["n"])
    x["ks"]={k for k in cats(" , ".join(x.get("cat","").split(" | ")+[x.get(k,"") for k in("nen","nmul","nalt")])) if k[0]!="op" or k[2]}
    x["tt"]={clau(x[k]) for k in("nen","nmul","nalt") if x.get(k)}-{""}; W[x["c"].rsplit("/",1)[-1]].append(x)
EN={o["id"]:o["en"] for L in obres().values() for o in L}
INFO={}
for f in (A.parent/"info").glob("*.json"):
    try: INFO.update({k:1 for k in (json.loads(f.read_text()).get("obres") or {})})
    except Exception: pass
def links(o):
    L=W.get(cm[o["c"]].get("wd"),[])
    if not L: return 0
    q=set(o.get("wd") or []); r=[x for x in L if x["q"] in q]
    en=EN.get(o["id"]) or ""
    if not r:
        ks={k for k in cats(en+", "+o["cat"].replace("núm.","No.")) if k[0]!="op" or k[2]}
        r=[x for x in L if ks&x["ks"]] if ks else []
    if not r and len(clau(en))>6: r=[x for x in L if clau(en) in x["tt"]]
    return max((x["n"] for x in r),default=0) if len({x["q"] for x in r})<=3 else 0
P=[]
for o in D["obres"]:
    if o["grav"]: continue
    P.append((-links(o),-INFO.get(o["id"],0),-(o.get("imp") or 0),-(cm[o["c"]].get("imp") or 0),o["id"],o["c"]))
P.sort(); (B/"prioritat.json").write_text(json.dumps([[p[4],p[5]] for p in P]))
print(len(P),"sense gravació;",sum(1 for p in P if p[0]<0),"amb article;",sum(1 for p in P if p[1]<0),"amb text a info/")
for p in P[:25]: print(-p[0],p[4])
