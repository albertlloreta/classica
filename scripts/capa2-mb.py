#!/usr/bin/env python3
"""Capa 2: obres de MusicBrainz de cada compositor (només les que hi consta com a compositor i que no són part d'una altra). Reprèn. → brut/capa2-mb/<QID>.json"""
import json,urllib.request,urllib.error,time,pathlib
A=pathlib.Path(__file__).parent; O=A/"brut/capa2-mb"; O.mkdir(exist_ok=True)
UA={"User-Agent":"classical-prototype/0.1 (local test)","Accept":"application/json"}
def g(u):
    for i in range(6):
        time.sleep(2.5+i*8)
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
        except Exception as e: print("  reintent",i,e,flush=True)
    raise SystemExit("MusicBrainz no respon")
for r in json.loads((A/"brut/capa2-wd.json").read_text()):
    f=O/(r["wd"]+".json")
    if f.exists() or not r.get("mbid"): continue
    W=[];off=0
    while True:
        d=g(f"https://musicbrainz.org/ws/2/work?artist={r['mbid']}&inc=artist-rels+work-rels&fmt=json&limit=100&offset={off}")
        for w in d["works"]:
            rel=w.get("relations",[])
            if not any(x.get("type")=="composer" and x.get("artist",{}).get("id")==r["mbid"] for x in rel): continue
            if any(x.get("type")=="parts" and x.get("direction")=="backward" for x in rel): continue
            W.append(dict(t=w["title"],tipus=w.get("type"),llengua=(w.get("languages") or [""])[0],mb=w["id"],dis=w.get("disambiguation","")))
        off+=100
        if off>=d["work-count"]: break
    f.write_text(json.dumps(W,ensure_ascii=False)); print(r["nom"],d["work-count"],"→",len(W),flush=True)
print("fet")
