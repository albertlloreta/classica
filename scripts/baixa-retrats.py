#!/usr/bin/env python3
"""Retrats de Wikimedia (miniatura de la Viquipèdia anglesa) -> img/ID.jpg i brut/retrats.json"""
import urllib.request,urllib.error,urllib.parse,json,subprocess,time
from cataleg import A
N=dict(monteverdi="Claudio Monteverdi",vivaldi="Antonio Vivaldi",handel="George Frideric Handel",haydn="Joseph Haydn",schubert="Franz Schubert",mendelssohn="Felix Mendelssohn",schumann="Robert Schumann",liszt="Franz Liszt",wagner="Richard Wagner",verdi="Giuseppe Verdi",brahms="Johannes Brahms",bruckner="Anton Bruckner",mussorgski="Modest Mussorgsky",txaikovski="Pyotr Ilyich Tchaikovsky",dvorak="Antonín Dvořák",mahler="Gustav Mahler",ravel="Maurice Ravel",rakhmaninov="Sergei Rachmaninoff",sibelius="Jean Sibelius",bartok="Béla Bartók",stravinski="Igor Stravinsky",prokofiev="Sergei Prokofiev",xostakovitx="Dmitri Shostakovich",albeniz="Isaac Albéniz",granados="Enrique Granados",falla="Manuel de Falla",mompou="Federico Mompou")
H={"User-Agent":"classical-prototype/0.1 (local test)"}
def g(u):
    for i in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code!=429: raise
            time.sleep(int(e.headers.get("Retry-After") or 0) or 20*(i+1))
    raise SystemExit("Wikimedia continua limitant")
R={}
for k,t in N.items():
    f=A.parent/"img"/(k+".jpg")
    d=json.loads(g("https://en.wikipedia.org/api/rest_v1/page/summary/"+urllib.parse.quote(t.replace(" ","_"))))
    u=(d.get("originalimage") or {}).get("source"); R[k]=u
    if not u or "/wikipedia/commons/" not in u: print(k,"NO lliure",u); continue
    if not f.exists():
        o=f.with_suffix(".orig"); o.write_bytes(g(d["thumbnail"]["source"].split("?")[0] if "thumbnail" in d else u)); subprocess.run(["sips","-s","format","jpeg","-s","formatOptions","75","-Z","800",str(o),"--out",str(f)],capture_output=True); o.unlink(); time.sleep(4)
(A/"brut/retrats.json").write_text(json.dumps(R,indent=1)); print(len(R))
