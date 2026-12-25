#!/usr/bin/env python3
"""Mostra en directe què va trobant busca-obres.py. Només llegeix fitxers: no fa cap consulta ni frena la cerca. Ctrl+C per sortir."""
import json,time,sys
from cataleg import A
from obres import obres
N={o["id"]:o for L in obres().values() for o in L}; B=A/"brut/obres"; LOG=A/"brut/nit.log"
t0=(A/"nit.sh").stat().st_mtime; vist=set(); ok=no=0; pos=0
def linia(f):
    global ok,no
    try: d=json.loads(f.read_text())
    except ValueError: return False
    o=N.get(f.stem); t=o["en"] if o else f.stem; c=o["c"] if o else ""
    h=time.strftime("%H:%M:%S",time.localtime(f.stat().st_mtime))
    if d: ok+=1; q=(d["desc"].split("\n")+[""]*3)[2].split(" · ")[1:3]; r="trobada   "+", ".join(q)[:50]
    else: no+=1; r="no trobada"
    print(f"{h}  {c:<12}{t[:52]:<54}{r}   [{ok} sí, {no} no]",flush=True); return True
try:
    while True:
        nous=sorted((f for f in B.glob("*.json") if f.name not in vist and f.stat().st_mtime>t0),key=lambda f:f.stat().st_mtime)
        for f in nous:
            if linia(f): vist.add(f.name)
        s=LOG.read_text() if LOG.exists() else ""
        if len(s)<pos: pos=0
        for l in s[pos:].splitlines():
            if not l.startswith(("WARNING","ERROR")) and l.strip(): print("---",l,flush=True)
        pos=len(s)
        if "--un-cop" in sys.argv: break
        time.sleep(2)
except KeyboardInterrupt: pass
