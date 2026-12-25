#!/usr/bin/env python3
"""Capa 2: QID de cada nom de capa2.txt i dades de Wikidata (nom català, anys, llocs, país, sexe, IMSLP, MusicBrainz). → brut/capa2-wd.json"""
import json,urllib.request,urllib.parse,pathlib
A=pathlib.Path(__file__).parent
FIX={"Alfonso X of Castile":"Q47595","Xavier Benguerel":"Q1714220"}
N=[l.split("|")[0].strip() for l in open(A/"capa2.txt") if l.strip() and l[0] not in "#@"]
P="PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX skos: <http://www.w3.org/2004/02/skos/core#> "
def q(s):
    r=urllib.request.Request("https://qlever.dev/api/wikidata",data=urllib.parse.urlencode({"query":P+s}).encode(),headers={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/sparql-results+json"})
    return [{k:v["value"] for k,v in x.items()} for x in json.load(urllib.request.urlopen(r,timeout=300))["results"]["bindings"]]
V=" ".join(json.dumps(n,ensure_ascii=False)+"@"+l for n in N if n not in FIX for l in ("en","ca","es","it","fr","de","mul","cs","ja"))
best={}
for x in q("SELECT ?x (STR(?n) AS ?nom) (SAMPLE(?sl) AS ?fama) WHERE{VALUES ?n{"+V+"} {?x rdfs:label ?n} UNION {?x skos:altLabel ?n} ?x wdt:P31 wd:Q5; wikibase:sitelinks ?sl.} GROUP BY ?x ?n"):
    if x["nom"] not in best or int(x["fama"])>int(best[x["nom"]]["fama"]): best[x["nom"]]=x
QID={n:FIX.get(n) or best[n]["x"].rsplit("/",1)[-1] for n in N}
V=" ".join("wd:"+v for v in QID.values())
D={x["x"].rsplit("/",1)[-1]:x for x in q("SELECT ?x (SAMPLE(?sl) AS ?fama) (MIN(YEAR(?b)) AS ?neix) (MIN(YEAR(?d)) AS ?mor) (SAMPLE(?ca) AS ?nca) (SAMPLE(?en) AS ?nen) (SAMPLE(?ln) AS ?lneix) (SAMPLE(?lm) AS ?lmor) (SAMPLE(?im) AS ?imslp) (SAMPLE(?mb) AS ?mbid) (GROUP_CONCAT(DISTINCT STRAFTER(STR(?s),'entity/');separator=' ') AS ?sexe) WHERE{VALUES ?x{"+V+"} ?x wikibase:sitelinks ?sl. OPTIONAL{?x wdt:P569 ?b} OPTIONAL{?x wdt:P570 ?d} OPTIONAL{?x rdfs:label ?ca FILTER(LANG(?ca)='ca')} OPTIONAL{?x rdfs:label ?en FILTER(LANG(?en)='en')} OPTIONAL{?x wdt:P19 ?l1. ?l1 rdfs:label ?ln FILTER(LANG(?ln)='ca')} OPTIONAL{?x wdt:P20 ?l2. ?l2 rdfs:label ?lm FILTER(LANG(?lm)='ca')} OPTIONAL{?x wdt:P839 ?im} OPTIONAL{?x wdt:P434 ?mb} OPTIONAL{?x wdt:P21 ?s}} GROUP BY ?x")}
P2={x["x"].rsplit("/",1)[-1]:x for x in q("SELECT ?x (GROUP_CONCAT(DISTINCT ?i1;separator=' ') AS ?naix) (GROUP_CONCAT(DISTINCT ?i2;separator=' ') AS ?nac) WHERE{VALUES ?x{"+V+"} OPTIONAL{?x wdt:P19/wdt:P17/wdt:P297 ?i1} OPTIONAL{?x wdt:P27/wdt:P297 ?i2}} GROUP BY ?x")}
R=[dict(nom=n,wd=QID[n],**{k:v for k,v in D.get(QID[n],{}).items() if k!="x"},**{k:v for k,v in P2.get(QID[n],{}).items() if k!="x"}) for n in N]
(A/"brut/capa2-wd.json").write_text(json.dumps(R,ensure_ascii=False,indent=0))
for r in R: print(r["wd"],r.get("nca") or r.get("nen"),r.get("neix"),r.get("mor"),"|",r.get("lneix"),"–",r.get("lmor"),"| imslp:",bool(r.get("imslp")),"mb:",bool(r.get("mbid")),r.get("naix"))
