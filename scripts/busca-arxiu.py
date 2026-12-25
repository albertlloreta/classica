#!/usr/bin/env python3
"""Resol les gravacions d'Internet Archive de cataleg.txt contra brut/arxiu.json -> brut/ia.json"""
import json,re,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from cataleg import *
X=json.loads((A/"brut/arxiu.json").read_text())
TI={"bach":["bach"],"txaikovski":["tchaikovsky"],"mussorgski":["moussorgsky","mussorgsky"],"rakhmaninov":["rachmaninoff"],"handel":["handel"]}
def troba(o,t,ps):
    r=[]
    for x in X:
        n=net(x["title"]); tot=net(str(x.get("creator"))+" "+re.sub("<[^>]+>"," ",str(x.get("description")))+" "+x["title"])
        if not any(n.startswith(c) or c in n[:20] for c in TI.get(o["c"],[EN[o["c"]]])): continue
        if net(t) not in n: continue
        if o['id'].startswith('rakhmaninov') and not all(net(ALIES.get(p,p)).split()[-1] in net(x.get('creator')) for p,_ in ps): continue
        if all(net(ALIES.get(p,p)).split()[0 if rr=="q" else -1] in tot for p,rr in ps): r.append(x)
    return sorted(r,key=lambda x:(len(x["title"]),-x.get("downloads",0)))
def feina(a):
    o,(t,ps)=a; c=troba(o,t,ps)
    if not c: return print("SENSE",o["id"],t,ps)
    x=c[0]
    d=json.load(urllib.request.urlopen("https://archive.org/metadata/"+x["identifier"],timeout=90))
    raw=d["metadata"].get("description"); raw="\n".join(raw) if isinstance(raw,list) else str(raw)
    lin=[re.sub(r"\s+"," ",l.replace("&amp;","&").replace("&nbsp;"," ")).strip() for l in re.split(r"<br[^>]*>|</?div[^>]*>|</?p[^>]*>|\n",raw)]; lin=[re.sub("<[^>]+>","",l) for l in lin if l]
    de=" ".join(lin)
    def seg(v):
        s=0.
        for y in str(v).split(":"): s=s*60+float(y)
        return round(s)
    fs=sorted((f for f in d["files"] if f["name"].lower().endswith(".mp3")),key=lambda f:f["name"])
    an=re.search(r"[Rr]ecorded[^.]{0,60}?(19[0-5]\d|196[0-2])",de)
    an=int(an[1]) if an else int(d["metadata"].get("year") or (d["metadata"].get("date") or "0")[:4] or 0)
    return dict(o=o["id"],item=x["identifier"],any=an,interp=ps,lin=lin[:25],titol=x["title"],n=o["n"],pistes=[dict(u="https://archive.org/download/"+x["identifier"]+"/"+urllib.parse.quote(f["name"]),s=seg(f.get("length") or 0),t=f.get("title") or f["name"]) for f in fs])
T=[(o,a) for o in llegeix() for a in o["arx"]]
with ThreadPoolExecutor(5) as e: r=[x for x in e.map(feina,T) if x]
(A/"brut/ia.json").write_text(json.dumps(r,ensure_ascii=False))
print(len(r),'gravacions')
