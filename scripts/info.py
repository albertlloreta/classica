"""Munta ../info/<compositor>.json: biografia, webs, llibres i pel·lícules, guies de discos, i text i ressenyes de cada obra.
Fonts: brut/wiki.json, brut/wiki-obres.json, brut/mes.json, webs.txt, ressenyes.txt. No fa cap consulta."""
import json,re,urllib.parse,collections
from cataleg import A
from obres import obres,cats
from titols import catala
from traduccions import TITOL
J=lambda p:json.loads((A/p).read_text()); D=json.loads((A.parent/"dades.json").read_text()); W=J("brut/wiki.json"); WO=J("brut/wiki-obres.json")
url=lambda l,t:f"https://{l}.wikipedia.org/wiki/"+urllib.parse.quote(t.replace(" ","_"),safe="/:,()!'")
def net_(t):
    t=re.sub(r"\[[^\]]*[ˈˌːʁəɐɛɔʊɪɡʃʒɑ̥̯][^\]]*\]","",t); t=re.sub(r"\{\\displaystyle.*?\}\s*","",t)
    t=re.sub(r"\(\s*\?\s*i\s+escolteu-ne[^)]*\)\s*;?","(",t); t=re.sub(r"\(?\s*(?:escolteu-ne la pronunciació en \w+|escolta|escuchar|listen)?\s*\(\?·[^)]*\)\)?","",t)
    t=re.sub(r"\((?:[A-Z][a-z]+|pronunciation): *; *","(",t); t=re.sub(r"\((?:[A-Z][a-z]+|pronunciation): *\)","",t)
    t=re.sub(r"\(pronunciació en[^()]*\)","",t); t=re.sub(r"\(\(+","(",t); t=re.sub(r"\(\s*[;,:]?\s*\)","",t); t=re.sub(r"\(\s*[;,:]\s*","(",t)
    t=re.sub(r"[ \t\u00a0]+"," ",t); t=re.sub(r" ([,.;)])",r"\1",t); t=t.replace("( ","(")
    return [p.strip() for p in t.split("\n") if p.strip()]
def parteix(ps,n):
    """(visible, resta): talla per final de frase"""
    p=ps[0]
    if len(p)<=n*1.35: return p,ps[1:]
    f=re.split(r"(?<=[a-zà-ÿ0-9»”\")][.!?]) (?=[A-ZÀ-Ý«“\"])",p); v=f[0]; i=1
    while i<len(f) and len(v)+len(f[i])<n: v+=" "+f[i]; i+=1
    r=" ".join(f[i:]); return v,([r] if r else [])+ps[1:]
def text(a,n,mx):
    """Català si hi ha article; si no, anglès; si no, res (decisió de l'Albert: res de castellà)"""
    for l in("ca","en"):
        t=W.get(f"{l}:{a[l]}","") if l in a else ""
        if not t.strip(): continue
        ps=net_(t)
        while len(ps)>1 and len(ps[0])<220: ps[:2]=[ps[0].rstrip('.')+('. ' if ps[0][-1] in '.)' else ' ')+ps[1]]
        ps[0]=re.sub(r"\s*\(IPA:[^)]*\)","",ps[0]); ps[0]=re.sub(r"\)\.? \(?pronunciació alemanya:[^)]*\)",")",ps[0])
        v,r=parteix(ps,n); s=len(v); q=[]
        for p in r:
            if s>mx: break
            q.append(p); s+=len(p)
        return dict(t=v,mes=q,l=l,u=url(l,a[l]))
    l=next((l for l in("ca","en") if l in a),None)
    return dict(u=url(l,a[l]),l=l) if l else {}
CURT={"M":("MusicWeb","https://musicwebinternational.com/masterwork-idx/"),"B":("BBC Music Magazine","https://www.classical-music.com/"),"G":("Gramophone","https://www.gramophone.co.uk/")}
R=[]; GUIA=collections.defaultdict(list)
for l in (A/"ressenyes.txt").read_text().splitlines():
    if not l or l[0]=="#": continue
    m,u,e,c,k=l.split("|",4); n,b=CURT[m]; x=dict(m=n,u=b+u+("/" if m=="M" else ""),e=e or("Índex de crítiques" if m=="M" else "Guia de l'obra" if "/works/" in u else "Guia de discos"))
    if k=="*": GUIA[c].append(x); continue
    if k[0]=="~": R.append((c,re.compile(k[1:],re.I),None,x))
    else: R.append((c,None,{t for y in k.split(";") if y[0]!="~" for t in map(tuple,cats(y))},x)); extra=[y for y in k.split(";") if y[0]=="~"]; R+=[(c,re.compile(y[1:],re.I),None,x) for y in extra]
us=collections.Counter(); OB=collections.defaultdict(dict); BIO=collections.defaultdict(dict)
for r in J("brut/info-comp.json"):
    for l in("ca","en"):
        if "a"+l in r: BIO[r["c"].rsplit("/",1)[-1]].setdefault(l,urllib.parse.unquote(r["a"+l].split("/wiki/",1)[1]).replace("_"," "))
T={}
for c,l in obres().items():
    for o in l:
        t=o.get("ca") or catala(o["en"])[0]; T[o["id"]]=(c,[TITOL.get(t,t),o["en"]],{tuple(k) for k in o["cats"]})
for o in D["obres"]:  # dades.json escriu «Op. 59 núm. 1», que cats() no entén: es passa a «no.» i se sumen els números que ja venien d'obres()
    T[o["id"]]=(o["c"],[o["titol"],re.sub(r",? «.*","",o["titol"])],{tuple(k) for k in cats(re.sub(r"\bnúm\.","no.",o["cat"]))}|T.get(o["id"],(0,0,set()))[2])
for i,(c,ts,ks) in T.items():
    r=[]
    for rc,rx,rk,x in R:
        if rc==c and (rx and any(rx.search(re.sub(r",.*$","",t)) for t in ts) or rk and rk&ks) and x not in r: r.append(x); us[x["u"]]+=1
    d=text(WO[i],420,1500) if i in WO else {}
    if r: d["r"]=r
    if d: OB[c][i]=d
mes=collections.defaultdict(list); NOMS=dict(peli="Pel·lícula",docu="Documental",serie="Sèrie",llibre="Llibre")
for m in J("brut/mes.json"):
    if m.get("en") in("Testimony (disambiguation)","Ludwig van Beethoven"): continue
    if m["t"]=="llibre" and m.get("key"): x=dict(q="Llibre",n=m["titol"],d=m["autor"],u="https://openlibrary.org"+m["key"])
    else:
        l=next(l for l in("ca","en","es") if m.get(l)); x=dict(q=NOMS[m["t"]],n=re.sub(r" \((?:[^)]*(?:film|pel·lícula|película)[^)]*)\)$","",m[l]),d={"Chopin: Desire for Love":"2002"}.get(m.get("en")) or (re.search(r"\((\d{4}) film",m.get("en") or "") or [0,m["any"]])[1],u=url(l,m[l]))
    if all(x["u"]!=y["u"] for y in mes[m["c"]]): mes[m["c"]].append(x)
webs=collections.defaultdict(list)
for l in (A/"webs.txt").read_text().splitlines():
    c,u,n=l.split("|"); webs[c].append(dict(n=n,u=u))
P=A.parent/"info"; P.mkdir(exist_ok=True)
import sys; NOMES=set(sys.argv[1:])  # python3 info.py beethoven: només reescriu aquestes fitxes
for c in D["compositors"]:
    if NOMES and c["id"] not in NOMES: continue
    i=c["id"]; b=text(BIO[c["wd"]],600,6000)
    (P/f"{i}.json").write_text(json.dumps(dict(bio=b,webs=webs[i],mes=mes[i],guies=GUIA[i],obres=OB[i]),ensure_ascii=False,separators=(",",":")))
ids={o["id"] for o in D["obres"]}; V=[x for c in OB.values() for i,x in c.items() if i in ids]
print("a la web: amb text",sum("t" in x for x in V),"amb ressenyes",sum("r" in x for x in V),"de",len(ids),collections.Counter(x["l"] for x in V if "t" in x),"| KB",sum(f.stat().st_size for f in P.glob("*.json"))//1024)
if not NOMES: print("biografia",collections.Counter(json.loads((P/f"{c['id']}.json").read_text())["bio"].get("l","cap") if "t" in json.loads((P/f"{c['id']}.json").read_text())["bio"] else "cap" for c in D["compositors"]),"sense",[c["id"] for c in D["compositors"] if "t" not in json.loads((P/f"{c['id']}.json").read_text())["bio"]])
print("sense webs",[c["id"] for c in D["compositors"] if not webs[c["id"]]],"sense mes",[c["id"] for c in D["compositors"] if not mes[c["id"]]],"sense guia",[c["id"] for c in D["compositors"] if not GUIA[c["id"]]])
print("regles sense obra",[x["u"].split("/",3)[3] for _,_,_,x in R if not us[x["u"]]]); print("regles amb moltes",[(u.rsplit("/",2)[-2:],n) for u,n in us.items() if n>6])
