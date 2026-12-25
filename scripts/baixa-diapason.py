#!/usr/bin/env python3
"""Baixa els articles «Diapason d'or pour…» de diapasonmag.fr (llista a brut/diapason-mag/urls.txt, del mapa del web). Poc a poc, reprèn."""
import urllib.request,pathlib,time,re
A=pathlib.Path(__file__).parent/"brut/diapason-mag"
for u in (A/"urls.txt").read_text().split():
    f=A/(re.sub(r"\W","_",u.rsplit("/",1)[-1])[:120])
    if f.exists(): continue
    try: f.write_bytes(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"classical-prototype/0.1 (local test)"}),timeout=60).read())
    except Exception as e: print("error",u,e)
    time.sleep(5)
print("fet",len(list(A.glob("*html"))))
