#!/usr/bin/env python3
"""Llista les digitalitzacions de F. Reeder i Bob Varney (78 rpm, abans del 1963) d'Internet Archive -> brut/arxiu.json"""
import urllib.request,urllib.parse,json,pathlib
r=[];vist=set()
for q in ['description:"transfer by F. Reeder"','identifier:*NEWTRANSFER* OR identifier:*NewTransfer*','creator:"Bob Varney"']:
    p=1
    while True:
        u="https://archive.org/advancedsearch.php?"+urllib.parse.urlencode({"q":"("+q+") AND mediatype:audio","rows":500,"page":p,"output":"json"})+"".join("&fl[]="+f for f in("identifier","title","creator","year","description","downloads"))
        d=json.load(urllib.request.urlopen(u,timeout=90))["response"]
        for x in d["docs"]:
            if x["identifier"] not in vist: vist.add(x["identifier"]);r.append(x)
        print(q,p,len(d["docs"]),d["numFound"])
        if p*500>=d["numFound"]: break
        p+=1
(pathlib.Path(__file__).parent/"brut/arxiu.json").write_text(json.dumps(r,ensure_ascii=False))
