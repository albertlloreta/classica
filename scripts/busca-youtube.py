#!/usr/bin/env python3
"""Busca a YouTube Music el disc de cada intèrpret de cataleg.txt i el desa a brut/yt/ID.json (reprèn on era).
Només accepta la gravació si hi consten l'intèrpret i el compositor i el nombre de moviments quadra."""
import json,re,subprocess,urllib.parse,sys
from concurrent.futures import ThreadPoolExecutor
from cataleg import *
from valida import motiu as dubte,gris
B=A/"brut/yt"; B.mkdir(parents=True,exist_ok=True)
def yd(*a):
    try: return subprocess.run(["yt-dlp","--no-warnings",*a],capture_output=True,text=True,timeout=120).stdout
    except subprocess.TimeoutExpired: return ""
def grups(tr,o):
    rx=re.compile(r"\b(?:"+o["rx"]+")"); m=[i for i,t in enumerate(tr) if rx.search(net(t["t"]))]
    if not m: return None
    if o["n"]==0 and o["genere"] in("Òpera","Coral") or o["n"]==0 and len(m)>12: return [tr[i] for i in m][:160]
    g=[[m[0]]]
    for a,b in zip(m,m[1:]): g[-1].append(b) if b==a+1 else g.append([b])
    if o["n"]==0: return [tr[i] for i in max(g[:3],key=len)]
    for x in g:
        if len(x)==o["n"] or (len(x)%o["n"]==0 and len(x)>o["n"]): return [tr[i] for i in x[:o["n"]]]
    return [tr[i] for i in m] if len(m)==o["n"] else None
def feina(x):
    o,(nom,rol)=x; f=B/(o["id"]+"--"+slug(nom)+".json")
    if f.exists(): return
    en=ALIES.get(nom,nom); ids=[]
    for q in(en+" "+o["q"],o["q"]+" "+en.split()[-1]+" complete"):
        for u in yd("--flat-playlist","--playlist-items","1-8","--print","%(url)s","https://music.youtube.com/search?q="+urllib.parse.quote(q)+"#albums").split():
            if u not in ids: ids.append(u)
        if len(ids)>=5: break
    mot="cap disc"; bons=[]; llarg=o["n"]==0 and o["genere"] in("Òpera","Coral")
    for u in ids[:9]:
        try: d=json.loads(yd("--flat-playlist","-J",u))
        except Exception: continue
        tr=[dict(id=e["id"],t=e.get("title") or "",s=e.get("duration") or 0,c=e.get("channel") or "") for e in d.get("entries",[]) if e]
        if o["id"]=="bach-suites-violoncel": tr.sort(key=lambda t:int((re.search(r"bwv 10(\d\d)",net(t["t"])) or [0,0])[1]))
        g=grups(tr,o)
        if not g: mot="moviments"; continue
        try: v=json.loads(yd("--skip-download","--ignore-no-formats-error","-J","https://www.youtube.com/watch?v="+g[0]["id"]))
        except Exception: mot="vídeo"; continue
        de=v.get("description") or ""
        if not v.get("playable_in_embed") or "Provided to YouTube" not in de: mot="no incrustable"; continue
        x=dict(album=(d.get("title") or "").replace("Album - ",""),desc=de[:1800],pistes=g)
        m=dubte(o,nom,rol,x)
        if m: mot=m; continue
        bons.append(x)
        if not gris(x) and (not llarg or len(bons)==3): break
    net_=[b for b in bons if not gris(b)] or bons
    if net_: f.write_text(json.dumps(max(net_,key=lambda b:sum(p["s"] for p in b["pistes"])) if llarg else net_[0],ensure_ascii=False)); print("OK",f.stem,flush=True)
    elif ids: f.write_text("null"); print("--",f.stem,mot,flush=True)
    else: print("??",f.stem,"sense resposta",flush=True)
if __name__=="__main__":
    T=[(o,p) for o in llegeix() for p in o["perf"]]; print(len(T),"gravacions per buscar",flush=True)
    with ThreadPoolExecutor(6) as e: list(e.map(feina,T))
    print("fet")
