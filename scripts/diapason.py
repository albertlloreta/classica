#!/usr/bin/env python3
"""Diapason d'Or: llegeix brut/diapason-wp.json (de l'Année, Viquipèdia fr) i brut/diapason-mag/*.html (diapasonmag.fr),
els normalitza i els creua amb dades.json → brut/diapason.json. Compositors que no tenim → brut/diapason-fora.txt."""
import json,re,html,pathlib,collections
from cataleg import net
from obres import obres,cats
A=pathlib.Path(__file__).parent; B=A/"brut"
MESOS=dict(janvier=1,fevrier=2,mars=3,avril=4,mai=5,juin=6,juillet=7,aout=8,septembre=9,octobre=10,novembre=11,decembre=12)
R=[]
for x in json.loads((B/"diapason-wp.json").read_text()):
    x["text"]=re.sub(r"<[^>]+>","",(x["cat"]+" : " if x["cat"] else "")+x["text"]); R.append(x)
for f in sorted((B/"diapason-mag").glob("*html")):
    s=f.read_text(errors="ignore"); i=s.find("<h1"); t=re.sub(r"<script.*?</script>|<style.*?</style>","",s[i:],flags=re.S)
    t=html.unescape(re.sub(r"<[^>]+>","\n",t)); L=[l.strip() for l in t.split("\n") if l.strip()]
    tit=L[0]
    if not re.search(r"diapason d.or",tit,re.I) or re.search(r"hi-?fi|coffret.*offrir",tit,re.I): continue
    ref=next((L[j-1] if L[j].startswith("Ø") and j else L[j] for j in range(len(L)) if re.match(r"Ø ?\d{4}",L[j]) or re.search(r"Ø ?\d{4}",L[j])),"")
    pub=re.search(r'article:published_time" content="(\d{4})-(\d\d)',s)
    mm=re.search(r"daté (?:de |d.)(\w+) (\d{4})",net(t).replace("dat ","daté ")) or re.search(r"dat[ée]e? (?:de |d.)([a-zéû]+) (\d{4})",t,re.I)
    m=MESOS.get(net(mm[1]).replace(" ","")) if mm else None
    dor=f"{mm[2]}-{m:02d}" if m else (f"{pub[1]}-{pub[2]}" if pub else "")
    R.append(dict(font="diapasonmag",dor=dor,cat="",text=(ref or tit),titol=tit,u=f.name))
D=json.loads((A.parent/"dades.json").read_text()); cm={c["id"]:c for c in D["compositors"]}
from cataleg import EN
NOMS={}
for c in D["compositors"]:
    for n in {EN.get(c["id"],""),net(c.get("curt","")),net(c["nom"].split()[-1])}:
        if len(n)>3: NOMS.setdefault(n,set()).add(c["id"])
WN=json.loads((B/"noms-compositors.json").read_text())
for c in D["compositors"]:
    for l in WN.get(c.get("wd"),[]):
        n=net(l).split()
        if len(n)>=1 and len(n[-1])>4: NOMS.setdefault(n[-1],set()).add(c["id"])
        if len(n)>=2: NOMS.setdefault(" ".join(n),set()).add(c["id"])
AMB={k for k,v in NOMS.items() if len(v)>1}   # bach, strauss, scarlatti...
FR=[(r"symphonies?",'symphony'),(r"concertos? pour piano",'piano concerto'),(r"concertos? pour violon",'violin concerto'),(r"quatuors?",'string quartet'),(r"sonates? pour piano",'piano sonata'),(r"sonates?","sonata"),(r"requiem","requiem"),(r"messe","mass")]
fora=collections.Counter(); ok=0
for x in R:
    t=net(x["text"]+" "+x.get("titol",""))
    if re.search(r"palmar[eè]s|c[ée]r[ée]monie|d[ée]couvrez",x["text"],re.I): x["c"]=[]; x["ks"]=[]; continue
    t=re.sub(r"\b(?:britten sinfonia|monteverdi choir|orchestre (?:national )?(?:mozart|haydn)|mozarteum|haydn ensemble|beethoven academie|bach collegium|collegium vocale|chapelle rhenane)\b"," ",t)
    ext=[]
    if re.search(r"\b(?:c ?p ?e|carl philipp emanuel)\b bach",t): ext.append("c-p-e-bach")
    t=re.sub(r"\b(?:j ?c|c ?p ?e|w ?f|johann christian|carl philipp emanuel|wilhelm friedemann|johann christoph) bach\b"," ",t)
    if re.search(r"\b(?:r|richard) strauss\b",t): ext.append("strauss")
    t=re.sub(r"\b(?:quatuor|quartet|ensemble|trio|choeur|chœur|orchestre|academie|collegium|consort|duo) \w+"," ",t)
    cs=sorted({c for n,ids in NOMS.items() if n not in AMB and len(n)>4 and re.search(r"\b"+re.escape(n)+r"\b",t) for c in ids if not cm[c].get("recull") and c!="alfons-x"})
    if re.search(r"\bbach\b",t): cs.append("bach")
    cs+=ext
    if "scarlatti" in t: cs.append("alessandro-scarlatti" if "alessandro" in t else "scarlatti")
    x["c"]=sorted(set(c for c in cs if c in cm))
    x["ks"]=sorted(cats(x["text"]))
    if x["c"]: ok+=1
    else: fora[x["text"][:80]]+=1
(B/"diapason.json").write_text(json.dumps(R,ensure_ascii=False,indent=0))
(B/"diapason-fora.txt").write_text("\n".join(f"{k}" for k in fora))
print(len(R),"guardons;",collections.Counter(x["font"] for x in R),"; amb compositor nostre",ok,"; sense",len(fora))
print("sense data",sum(1 for x in R if not x["dor"]),"; compositors per guardó",collections.Counter(len(x["c"]) for x in R))
