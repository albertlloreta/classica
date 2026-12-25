#!/usr/bin/env python3
"""Any de composició (P571, si no P577) de les obres dels compositors de dades.json, amb catàleg (P528) i noms. → brut/wd-anys.json. Una consulta a QLever."""
import json,urllib.request,urllib.parse,pathlib
A=pathlib.Path(__file__).parent
C=[c["wd"] for c in json.loads((A.parent/"dades.json").read_text())["compositors"] if c.get("wd") and not c.get("recull")]
Q="""PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX p: <http://www.wikidata.org/prop/> PREFIX psv: <http://www.wikidata.org/prop/statement/value/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
SELECT ?x ?c (MIN(?y) AS ?any) (MAX(?pr) AS ?prec) (SAMPLE(?f) AS ?font) (GROUP_CONCAT(DISTINCT ?k;separator=" | ") AS ?cat) (SAMPLE(?en) AS ?nen) (SAMPLE(?ca) AS ?nca) (SAMPLE(?mul) AS ?nmul) (SAMPLE(?alt) AS ?nalt) WHERE{
VALUES ?c{"""+" ".join("wd:"+q for q in C)+"""} ?x wdt:P86 ?c.
{?x p:P571/psv:P571 ?v. BIND("P571" AS ?f)} UNION {?x p:P577/psv:P577 ?v. BIND("P577" AS ?f)}
?v wikibase:timeValue ?d; wikibase:timePrecision ?pr. BIND(YEAR(?d) AS ?y) FILTER(?pr>=8)
OPTIONAL{?x wdt:P528 ?k} OPTIONAL{?x rdfs:label ?en FILTER(LANG(?en)="en")} OPTIONAL{?x rdfs:label ?ca FILTER(LANG(?ca)="ca")} OPTIONAL{?x rdfs:label ?mul FILTER(LANG(?mul)="mul")} OPTIONAL{?x rdfs:label ?alt FILTER(LANG(?alt) IN ("de","fr","it","es","cs","ru"))}
} GROUP BY ?x ?c"""
r=urllib.request.Request("https://qlever.dev/api/wikidata",data=urllib.parse.urlencode({"query":Q}).encode(),headers={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/sparql-results+json"})
d=[{k:v["value"] for k,v in x.items()} for x in json.load(urllib.request.urlopen(r,timeout=300))["results"]["bindings"]]
(A/"brut/wd-anys.json").write_text(json.dumps(d,ensure_ascii=False)); print(len(d),"obres amb data")
