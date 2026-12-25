#!/usr/bin/env python3
"""Comprova que totes les pistes encara es poden escoltar (Internet Archive i YouTube)."""
import json,urllib.request,pathlib
from concurrent.futures import ThreadPoolExecutor
d=json.load(open(pathlib.Path(__file__).parent.parent/"dades.json"))
def prova(x):
    g,p=x
    try:
        if "u" in p:
            r=urllib.request.urlopen(urllib.request.Request(p["u"],headers={"Range":"bytes=0-1"}),timeout=60)
            return None if r.status==206 and "audio" in r.headers["Content-Type"] else (g,p,r.status)
        urllib.request.urlopen("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v="+p["v"],timeout=30)
    except Exception as e: return (g,p,str(e))
t=[(g["id"],p) for o in d["obres"] for g in o["grav"] for p in g["pistes"]]
with ThreadPoolExecutor(6) as ex: r=[x for x in ex.map(prova,t) if x]
for x in r: print("CAU",*x)
print(len(t)-len(r),"de",len(t),"pistes bé")
