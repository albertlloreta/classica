#!/usr/bin/env python3
"""Baixa compositors, obres i intèrprets de Wikidata (CC0) a scripts/brut/. Salta el que ja hi és. Fa servir QLever, mirall públic de Wikidata (el servei oficial no aguanta aquestes consultes)."""
import urllib.request,urllib.parse,json,time,pathlib
B=pathlib.Path(__file__).parent/"brut"
L='OPTIONAL{?x rdfs:label ?ca FILTER(LANG(?ca)="ca")} OPTIONAL{?x rdfs:label ?en FILTER(LANG(?en)="en")} OPTIONAL{?x rdfs:label ?mul FILTER(LANG(?mul)="mul")}'
S='(SAMPLE(?ca) AS ?nca) (SAMPLE(?en) AS ?nen) (SAMPLE(?mul) AS ?nmul)'
Q={
"compositors":"SELECT ?x (MIN(YEAR(?b)) AS ?neix) (MIN(YEAR(?d)) AS ?mor) (SAMPLE(?sl) AS ?fama) (SAMPLE(?m) AS ?mb) (SAMPLE(?i) AS ?imslp) (GROUP_CONCAT(DISTINCT ?iso;separator=' ') AS ?pais) "+S+" WHERE{?x wdt:P839 ?i; wdt:P106 wd:Q36834; wikibase:sitelinks ?sl. OPTIONAL{?x p:P569/psv:P569 ?v. ?v wikibase:timeValue ?b; wikibase:timePrecision ?pr. FILTER(?pr>=8)} OPTIONAL{?x wdt:P570 ?d} OPTIONAL{?x wdt:P434 ?m} OPTIONAL{?x wdt:P27/wdt:P297 ?iso} "+L+"} GROUP BY ?x",
"obres":"SELECT ?x ?c (MIN(YEAR(?d)) AS ?any) (SAMPLE(?sl) AS ?fama) (SAMPLE(?k) AS ?cat) (SAMPLE(?alt) AS ?nalt) "+S+" WHERE{?c wdt:P839 ?i. ?x wdt:P86 ?c; wikibase:sitelinks ?sl. {?x p:P571/psv:P571 ?v} UNION {?x p:P577/psv:P577 ?v} UNION {?x p:P1191/psv:P1191 ?v} ?v wikibase:timeValue ?d; wikibase:timePrecision ?pr. FILTER(?pr>=9) OPTIONAL{?x wdt:P528 ?k} OPTIONAL{?x rdfs:label ?alt FILTER(LANG(?alt) IN ('it','fr','de','es'))} MINUS{?x wdt:P31/wdt:P279* wd:Q2431196} MINUS{?x wdt:P31/wdt:P279* wd:Q27968055} "+L+"} GROUP BY ?x ?c",
"obres-total":"SELECT (COUNT(DISTINCT ?x) AS ?n) WHERE{?c wdt:P839 ?i. ?x wdt:P86 ?c.}",
"interprets":"SELECT ?x (MIN(YEAR(?b)) AS ?neix) (MIN(YEAR(?d)) AS ?mor) (SAMPLE(?sl) AS ?fama) (SAMPLE(?m) AS ?mb) (GROUP_CONCAT(DISTINCT STRAFTER(STR(?o),'entity/');separator=' ') AS ?ofici) "+S+" WHERE{VALUES ?o{wd:Q158852 wd:Q486748 wd:Q1259917 wd:Q13219637 wd:Q2865819 wd:Q765778} ?x wdt:P106 ?o; wdt:P434 ?m; wikibase:sitelinks ?sl; wdt:P569 ?b. FILTER(?sl>=3) FILTER(YEAR(?b)>=1830) {?x wdt:P136 wd:Q9730} UNION {?x wdt:P106 wd:Q158852} UNION {?x wdt:P106 wd:Q2865819} UNION {?x wdt:P106 wd:Q765778} OPTIONAL{?x wdt:P570 ?d} MINUS{VALUES ?g{wd:Q8341 wd:Q37073 wd:Q11399 wd:Q83440 wd:Q211573 wd:Q9759 wd:Q11401} ?x wdt:P136 ?g} MINUS{VALUES ?j{wd:Q15981151 wd:Q806349} ?x wdt:P106 ?j} "+L+"} GROUP BY ?x",
"llocs":"SELECT ?x (GROUP_CONCAT(DISTINCT ?i1;separator=' ') AS ?naix) (GROUP_CONCAT(DISTINCT ?i2;separator=' ') AS ?nac) WHERE{{?x wdt:P839 ?i; wdt:P106 wd:Q36834} UNION {?x wdt:P434 ?m; wdt:P106/wdt:P279* wd:Q639669. ?x wdt:P569 ?b} OPTIONAL{?x wdt:P19/wdt:P17/wdt:P297 ?i1} OPTIONAL{?x wdt:P27/wdt:P297 ?i2}} GROUP BY ?x",
"catalans":"SELECT DISTINCT ?x WHERE{VALUES ?t{wd:Q5705 wd:Q5720 wd:Q5765 wd:Q107356467 wd:Q12709 wd:Q228} ?x wdt:P106/wdt:P279* wd:Q639669; wdt:P19 ?l. ?l wdt:P131* ?t.}",
"paisos":"SELECT ?x (GROUP_CONCAT(DISTINCT STRAFTER(STR(?p),'entity/');separator=' ') AS ?q) WHERE{{?x wdt:P839 ?i; wdt:P106 wd:Q36834} UNION {VALUES ?o{wd:Q158852 wd:Q486748 wd:Q1259917 wd:Q13219637 wd:Q2865819 wd:Q765778} ?x wdt:P106 ?o; wdt:P434 ?m} ?x wdt:P19/wdt:P17 ?p} GROUP BY ?x",
"generes":"SELECT ?x (GROUP_CONCAT(DISTINCT STRAFTER(STR(?g),'entity/');separator=' ') AS ?q) WHERE{VALUES ?o{wd:Q158852 wd:Q486748 wd:Q1259917 wd:Q13219637 wd:Q2865819 wd:Q765778} ?x wdt:P106 ?o; wdt:P434 ?m; wdt:P136 ?g} GROUP BY ?x",
"idiomes":"SELECT ?x (COUNT(DISTINCT ?w) AS ?n) WHERE{{?x wdt:P106 wd:Q36834} UNION {VALUES ?o{wd:Q158852 wd:Q486748 wd:Q1259917 wd:Q13219637 wd:Q2865819 wd:Q765778} ?x wdt:P106 ?o; wdt:P434 ?m} ?a schema:about ?x; schema:isPartOf ?w. ?w wikibase:wikiGroup 'wikipedia'.} GROUP BY ?x",
"sexe":"SELECT ?x (GROUP_CONCAT(DISTINCT STRAFTER(STR(?s),'entity/');separator=' ') AS ?q) WHERE{{?x wdt:P106 wd:Q36834} UNION {VALUES ?o{wd:Q158852 wd:Q486748 wd:Q1259917 wd:Q13219637 wd:Q2865819 wd:Q765778} ?x wdt:P106 ?o; wdt:P434 ?m} ?x wdt:P21 ?s} GROUP BY ?x",
"regions":"SELECT DISTINCT ?x ?t WHERE{VALUES ?t{wd:Q5705 wd:Q5720 wd:Q5765 wd:Q107356467 wd:Q12709 wd:Q228} ?x wdt:P106/wdt:P279* wd:Q639669; wdt:P19 ?l. ?l wdt:P131* ?t.}",
"compositors-pc":"SELECT ?x (MIN(YEAR(?b)) AS ?neix) (MIN(YEAR(?d)) AS ?mor) (SAMPLE(?sl) AS ?fama) (SAMPLE(?i) AS ?imslp) (GROUP_CONCAT(DISTINCT STRAFTER(STR(?g),'entity/');separator=' ') AS ?gen) (GROUP_CONCAT(DISTINCT STRAFTER(STR(?o),'entity/');separator=' ') AS ?ofici) "+S+" WHERE{VALUES ?t{wd:Q5705 wd:Q5720 wd:Q5765 wd:Q107356467 wd:Q12709 wd:Q228} ?x wdt:P106 wd:Q36834; wdt:P19 ?l; wikibase:sitelinks ?sl. ?l wdt:P131* ?t. ?a schema:about ?x; schema:isPartOf <https://ca.wikipedia.org/>. ?x p:P569/psv:P569 ?v. ?v wikibase:timeValue ?b; wikibase:timePrecision ?pr. FILTER(?pr>=8) OPTIONAL{?x wdt:P570 ?d} OPTIONAL{?x wdt:P839 ?i} OPTIONAL{?x wdt:P136 ?g} OPTIONAL{?x wdt:P106 ?o} "+L+"} GROUP BY ?x",
"orquestres":"SELECT (COUNT(DISTINCT ?x) AS ?n) WHERE{?x wdt:P31/wdt:P279* wd:Q42998}",
}
P="PREFIX schema: <http://schema.org/> PREFIX p: <http://www.wikidata.org/prop/> PREFIX psv: <http://www.wikidata.org/prop/statement/value/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> "
ultim=0
for n,q in Q.items():
    f=B/(n+".json")
    if f.exists(): continue
    for intent in range(2):
        time.sleep(max(0,5-(time.time()-ultim))) if ultim else None
        try:
            r=urllib.request.Request("https://qlever.dev/api/wikidata",data=urllib.parse.urlencode({"query":P+q}).encode(),headers={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/sparql-results+json"})
            d=json.load(urllib.request.urlopen(r,timeout=200))["results"]["bindings"]; ultim=time.time()
            f.write_text(json.dumps([{k:v["value"] for k,v in x.items()} for x in d],ensure_ascii=False)); print(n,len(d),flush=True); break
        except Exception as e: ultim=time.time(); print(n,"intent",intent,(e.read()[:400] if hasattr(e,'read') else str(e)),flush=True)
