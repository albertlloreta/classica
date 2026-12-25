#!/usr/bin/env python3
"""Busca a Wikidata (QLever) els compositors d'Open Opus: QID, nom en català, anys i llocs. Desa brut/oo-wd.json."""
import json,urllib.request,urllib.parse,pathlib
B=pathlib.Path(__file__).parent/"brut"
oo=json.loads((B/"openopus.json").read_text())["composers"]
noms=set()
for c in oo:
    n=c["complete_name"]; noms|={n,n.replace(" Des "," des "),n.replace(" De "," de "),c["name"]}
V=" ".join(json.dumps(n,ensure_ascii=False)+"@en" for n in sorted(noms))
Q="""PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
SELECT ?x ?n (SAMPLE(?sl) AS ?fama) (MIN(YEAR(?b)) AS ?neix) (MIN(YEAR(?d)) AS ?mor) (SAMPLE(?ca) AS ?nca) (SAMPLE(?ln) AS ?lneix) (SAMPLE(?lm) AS ?lmor) WHERE {
VALUES ?n {"""+V+"""} {?x rdfs:label ?n} UNION {?x skos:altLabel ?n}
?x wdt:P106 ?o. VALUES ?o {wd:Q36834 wd:Q1415090 wd:Q486748 wd:Q639669 wd:Q158852 wd:Q765778 wd:Q1622272 wd:Q16145150}
?x wikibase:sitelinks ?sl.
OPTIONAL{?x wdt:P569 ?b} OPTIONAL{?x wdt:P570 ?d}
OPTIONAL{?x rdfs:label ?ca FILTER(LANG(?ca)="ca")}
OPTIONAL{?x wdt:P19 ?l1. ?l1 rdfs:label ?ln FILTER(LANG(?ln)="ca")}
OPTIONAL{?x wdt:P20 ?l2. ?l2 rdfs:label ?lm FILTER(LANG(?lm)="ca")}
} GROUP BY ?x ?n"""
r=urllib.request.Request("https://qlever.dev/api/wikidata",data=urllib.parse.urlencode({"query":Q}).encode(),headers={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/sparql-results+json"})
d=json.load(urllib.request.urlopen(r,timeout=300))["results"]["bindings"]
(B/"oo-wd.json").write_text(json.dumps([{k:v["value"] for k,v in x.items()} for x in d],ensure_ascii=False)); print(len(d))
