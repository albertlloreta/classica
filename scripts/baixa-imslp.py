#!/usr/bin/env python3
"""Llista sencera d'obres d'IMSLP (títol, compositor, catàleg) → brut/imslp-obres.json. Una pàgina de 1.000 cada 2 s."""
import json,urllib.request,time,pathlib
B=pathlib.Path(__file__).parent/"brut"; UA={"User-Agent":"classical-prototype/0.1 (local test)"}; R=[]; s=0
while True:
    for i in range(4):
        try: r=json.load(urllib.request.urlopen(urllib.request.Request(f"https://imslp.org/imslpscripts/API.ISCR.php?account=worklist/disclaimer=accepted/sort=id/type=2/start={s}/retformat=json",headers=UA),timeout=90)); break
        except Exception as e: print("reintent",s,e,flush=True); time.sleep(20)
    R+=[dict(t=x["intvals"].get("worktitle",""),c=x["intvals"].get("composer",""),k=x["intvals"].get("icatno",""),u=x["permlink"]) for k,x in r.items() if k.isdigit()]
    if s%20000==0: print(s,len(R),flush=True)
    if not r["metadata"]["moreresultsavailable"]: break
    s+=1000; time.sleep(2)
(B/"imslp-obres.json").write_text(json.dumps(R,ensure_ascii=False)); print("fet",len(R))
