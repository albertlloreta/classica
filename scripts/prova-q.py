"""Una consulta solta a QLever: python3 prova-q.py 'SELECT ...'"""
import sys,json,urllib.request,urllib.parse,re
P=re.search(r'^P="(.*)"$',open("baixa-wikidata.py").read(),re.M)[1]
r=urllib.request.Request("https://qlever.dev/api/wikidata",data=urllib.parse.urlencode({"query":P+sys.argv[1]}).encode(),headers={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/sparql-results+json"})
for x in json.load(urllib.request.urlopen(r,timeout=200))["results"]["bindings"]: print({k:v["value"] for k,v in x.items()})
