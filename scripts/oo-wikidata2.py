#!/usr/bin/env python3
"""Segona passada: QID dels que no s'han trobat (etiquetes en diverses llengües) i llocs de naixement i mort de tots. Desa brut/oo-wd2.json."""
import json,urllib.request,urllib.parse,pathlib
A=pathlib.Path(__file__).parent; B=A/"brut"
R=json.loads((A/"compositors.json").read_text())
qid=" ".join("wd:"+r["wd"] for r in R if r["wd"])
noms=[r["oo"] for r in R if not r["wd"]]+["Josquin des Prez","Johannes Ockeghem","Jacob Obrecht","Henryk Mikołaj Górecki","Zoltán Kodály","Mozart Camargo Guarnieri","Alessandro Marcello"]
V=" ".join(json.dumps(n,ensure_ascii=False)+"@"+l for n in set(noms) for l in("en","fr","pt","hu","pl","nl","it","mul"))
P="PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> "
Q={"noms":"SELECT ?x ?n (SAMPLE(?sl) AS ?fama) (MIN(YEAR(?b)) AS ?neix) (SAMPLE(?ca) AS ?nca) WHERE{VALUES ?n{"+V+"} ?x rdfs:label ?n; wdt:P31 wd:Q5; wikibase:sitelinks ?sl. OPTIONAL{?x wdt:P569 ?b} OPTIONAL{?x rdfs:label ?ca FILTER(LANG(?ca)='ca')}} GROUP BY ?x ?n",
   "pais":"SELECT ?x (GROUP_CONCAT(DISTINCT ?i1;separator=' ') AS ?naix) (GROUP_CONCAT(DISTINCT ?i2;separator=' ') AS ?nac) (GROUP_CONCAT(DISTINCT STRAFTER(STR(?s),'entity/');separator=' ') AS ?sexe) WHERE{VALUES ?x{"+qid+"} OPTIONAL{?x wdt:P19/wdt:P17/wdt:P297 ?i1} OPTIONAL{?x wdt:P27/wdt:P297 ?i2} OPTIONAL{?x wdt:P21 ?s}} GROUP BY ?x",
   "llocs":"SELECT ?x (SAMPLE(?ln) AS ?lneix) (SAMPLE(?lm) AS ?lmor) WHERE{VALUES ?x{"+qid+"} OPTIONAL{?x wdt:P19 ?l1. ?l1 rdfs:label ?ln FILTER(LANG(?ln)='ca')} OPTIONAL{?x wdt:P20 ?l2. ?l2 rdfs:label ?lm FILTER(LANG(?lm)='ca')}} GROUP BY ?x"}
out={}
for k,q in Q.items():
    r=urllib.request.Request("https://qlever.dev/api/wikidata",data=urllib.parse.urlencode({"query":P+q}).encode(),headers={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/sparql-results+json"})
    out[k]=[{a:v["value"] for a,v in x.items()} for x in json.load(urllib.request.urlopen(r,timeout=300))["results"]["bindings"]]; print(k,len(out[k]))
(B/"oo-wd2.json").write_text(json.dumps(out,ensure_ascii=False))
