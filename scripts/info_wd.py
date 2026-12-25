"""Wikidata (via QLever) per a baixa-info.py -> brut/info-*.json"""
import json,urllib.request,urllib.parse,time
from cataleg import A
H={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/sparql-results+json"}
P="""PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX p: <http://www.wikidata.org/prop/> PREFIX ps: <http://www.wikidata.org/prop/statement/> PREFIX pq: <http://www.wikidata.org/prop/qualifier/> PREFIX schema: <http://schema.org/> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> """
def q(s):
    for i in range(4):
        try:
            r=json.load(urllib.request.urlopen(urllib.request.Request("https://qlever.dev/api/wikidata?"+urllib.parse.urlencode(dict(query=P+s)),headers=H),timeout=120))
            return [{k:v["value"] for k,v in b.items()} for b in r["results"]["bindings"]]
        except Exception as e: err=e; time.sleep(4)
    raise SystemExit(f"{err} {getattr(err,'read',lambda:b'')()[:400]}")
D=json.loads((A.parent/"dades.json").read_text()); V=" ".join("wd:"+c["wd"] for c in D["compositors"])
W={"ca":"ca","es":"es","en":"en"}
site=lambda x,l: f"OPTIONAL {{ ?a{l} schema:about {x} ; schema:isPartOf <https://{l}.wikipedia.org/> . }} "
def desa(n,r): (A/f"brut/info-{n}.json").write_text(json.dumps(r,ensure_ascii=False)); print(n,len(r))
import sys
desa("comp",q(f"SELECT ?c ?aca ?aes ?aen ?web WHERE {{ VALUES ?c {{ {V} }} {site('?c','ca')}{site('?c','es')}{site('?c','en')} OPTIONAL {{ ?c wdt:P856 ?web }} }}"))
if sys.argv[1:]==["comp"]: raise SystemExit  # només els articles dels compositors (biografies)
desa("obres",q(f"SELECT ?c ?x ?cat ?aca ?aes ?aen ?nca ?nen WHERE {{ VALUES ?c {{ {V} }} ?x wdt:P86 ?c . OPTIONAL {{ ?x wdt:P528 ?cat }} {site('?x','ca')}{site('?x','es')}{site('?x','en')} OPTIONAL {{ ?x rdfs:label ?nca FILTER(LANG(?nca)='ca') }} OPTIONAL {{ ?x rdfs:label ?nen FILTER(LANG(?nen)='en') }} FILTER(BOUND(?aca)||BOUND(?aes)||BOUND(?aen)) }}"))
desa("sobre",q(f"SELECT ?c ?x ?t ?any ?aca ?aes ?aen ?nca ?nen ?noms WHERE {{ VALUES ?c {{ {V} }} ?x wdt:P921 ?c . ?x wdt:P31 ?t . VALUES ?t {{ wd:Q11424 wd:Q93204 wd:Q24862 wd:Q5398426 wd:Q506240 wd:Q571 wd:Q7725634 wd:Q47461344 wd:Q24869 wd:Q229390 wd:Q36279 wd:Q8261 wd:Q20540385 wd:Q3331189 wd:Q1261214 }} OPTIONAL {{ ?x wdt:P577 ?any }} {site('?x','ca')}{site('?x','es')}{site('?x','en')} OPTIONAL {{ ?x rdfs:label ?nca FILTER(LANG(?nca)='ca') }} OPTIONAL {{ ?x rdfs:label ?nen FILTER(LANG(?nen)='en') }} }}"))
desa("fund",q(f"SELECT ?c ?x ?n ?web WHERE {{ VALUES ?c {{ {V} }} {{ ?x wdt:P138 ?c }} UNION {{ ?x wdt:P547 ?c }} UNION {{ ?x wdt:P921 ?c }} ?x wdt:P856 ?web . ?x rdfs:label ?n FILTER(LANG(?n)='en') }}"))
