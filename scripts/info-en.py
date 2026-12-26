"""Versió anglesa d'info.py: munta ../info-en/<compositor>.json amb la mateixa estructura que info/, però amb el text de la Viquipèdia
anglesa primer; si no n'hi ha, català (es llista); si no, res. Res de castellà. Etiquetes (webs, guies, crítiques, llibres i pel·lícules) en anglès
amb etiquetes_en.py. Llegeix les dades brutes del repo principal (../../musica-classica/scripts/brut, només lectura) i brut-en/wiki-en.json
(baixa-en.py). Cal executar-lo amb PYTHONDONTWRITEBYTECODE=1 per no deixar res al repo principal."""
import sys,pathlib
AQ=pathlib.Path(__file__).resolve().parent; M=AQ.parent.parent/"musica-classica"/"scripts"
sys.path.insert(0,str(M)); sys.path.insert(1,str(AQ))
import json,re,urllib.parse,collections
from cataleg import A
from obres import obres,cats
from titols import catala
from traduccions import TITOL
from etiquetes_en import L as ETQ
assert A==M
J=lambda p:json.loads((A/p).read_text()); D=json.loads((A.parent/"dades.json").read_text()); W=J("brut/wiki.json"); WO=J("brut/wiki-obres.json")
_f=AQ/"brut-en/wiki-en.json"; W.update({k:v for k,v in (json.loads(_f.read_text()) if _f.exists() else {}).items() if v.strip() or k not in W})
FALTA=collections.Counter()
def et(s):
    if s in ETQ: return ETQ[s]
    FALTA[s]+=1; return s
url=lambda l,t:f"https://{l}.wikipedia.org/wiki/"+urllib.parse.quote(t.replace(" ","_"),safe="/:,()!'")
IPA="ˈˌːʁəɐɛɔʊɪɡʃʒɑ̥̯θðŋæʌɒɜɲʎçχʏøœɨʉɯɤɘɵɞɐ"
def net_(t):
    t=re.sub(r"\[[^\]]*[ˈˌːʁəɐɛɔʊɪɡʃʒɑ̥̯][^\]]*\]","",t); t=re.sub(r"\{\\displaystyle.*?\}\s*","",t)
    t=re.sub(rf"/[^/\s][^/]*[{IPA}][^/]*/","",t)                     # /brɑːmz/
    t=re.sub(r"\(\s*\?\s*i\s+escolteu-ne[^)]*\)\s*;?","(",t); t=re.sub(r"\(?\s*(?:escolteu-ne la pronunciació en \w+|escolta|escuchar|listen)?\s*\(\?·[^)]*\)\)?","",t)
    t=re.sub(r"\blisten\b\s*","",t)
    t=re.sub(r"\((?:usually )?pronounced[^()]*? as\s*\)","",t); t=re.sub(r",?\s*\bpronounced(?=\s*[;,)])","",t)
    t=re.sub(r"(?<![\w-])(?:[a-zə(][\w()ə]*-[A-Z(]{2,}[\w()ə-]*|(?!MIDI-)[A-Z]{2,}-[a-z][\w()ə-]*)(?![\w-])","",t)   # chy-KOF-skee, BAH-lah-KEER-ef
    t=re.sub(r"(?<![\w-])[^\W\d_]+:\s*(?=[,;)])","",t)
    t=re.sub(r"(?:[A-Z][a-z]+ )?(?:[A-Z][a-z]+|pronunciation|pronounced|IPA): *(?=[;,)])","",t)   # «German: ;» que queda sense la transcripció
    t=re.sub(r"\((?:[A-Z][a-z]+|pronunciation): *; *","(",t); t=re.sub(r"\((?:[A-Z][a-z]+|pronunciation): *\)","",t)
    t=re.sub(r"\(pronunciació en[^()]*\)","",t); t=re.sub(r"\(\(+","(",t)
    for _ in range(3): t=re.sub(r"\(\s*[;,:]?\s*\)","",t); t=re.sub(r"\(\s*[;,:]\s*","(",t); t=re.sub(r"\s*[;,]\s*\)",")",t); t=re.sub(r"[;,]\s*([;,])",r"\1",t)
    t=re.sub(r"[ \t\u00a0]+"," ",t); t=re.sub(r" ([,.;)])",r"\1",t); t=t.replace("( ","(")
    return [p.strip() for p in t.split("\n") if p.strip()]
def parteix(ps,n):
    p=ps[0]
    if len(p)<=n*1.35: return p,ps[1:]
    f=re.split(r"(?<=[a-zà-ÿ0-9»”\")][.!?]) (?=[A-ZÀ-Ý«“\"])",p); v=f[0]; i=1
    while i<len(f) and len(v)+len(f[i])<n: v+=" "+f[i]; i+=1
    r=" ".join(f[i:]); return v,([r] if r else [])+ps[1:]
def text(a,n,mx):
    """Anglès si hi ha article; si no, català; si no, res"""
    for l in("en","ca"):
        t=W.get(f"{l}:{a[l]}","") if l in a else ""
        if not t.strip(): continue
        ps=net_(t)
        if not ps: continue
        while len(ps)>1 and len(ps[0])<220: ps[:2]=[ps[0].rstrip('.')+('. ' if ps[0][-1] in '.)' else ' ')+ps[1]]
        ps[0]=re.sub(r"\s*\(IPA:[^)]*\)","",ps[0]); ps[0]=re.sub(r"\)\.? \(?pronunciació alemanya:[^)]*\)",")",ps[0])
        v,r=parteix(ps,n); s=len(v); q=[]
        for p in r:
            if s>mx: break
            q.append(p); s+=len(p)
        return dict(t=v,mes=q,l=l,u=url(l,a[l]))
    l=next((l for l in("en","ca") if l in a),None)
    return dict(u=url(l,a[l]),l=l) if l else {}
CURT={"M":("MusicWeb","https://musicwebinternational.com/masterwork-idx/"),"B":("BBC Music Magazine","https://www.classical-music.com/"),"G":("Gramophone","https://www.gramophone.co.uk/")}
R=[]; GUIA=collections.defaultdict(list)
for l in (A/"ressenyes.txt").read_text().splitlines():
    if not l or l[0]=="#": continue
    m,u,e,c,k=l.split("|",4); n,b=CURT[m]; x=dict(m=n,u=b+u+("/" if m=="M" else ""),e=et(e or("Índex de crítiques" if m=="M" else "Guia de l'obra" if "/works/" in u else "Guia de discos")))
    if k=="*": GUIA[c].append(x); continue
    if k[0]=="~": R.append((c,re.compile(k[1:],re.I),None,x))
    else: R.append((c,None,{t for y in k.split(";") if y[0]!="~" for t in map(tuple,cats(y))},x)); extra=[y for y in k.split(";") if y[0]=="~"]; R+=[(c,re.compile(y[1:],re.I),None,x) for y in extra]
OB=collections.defaultdict(dict); BIO=collections.defaultdict(dict)
for r in J("brut/info-comp.json"):
    for l in("ca","en"):
        if "a"+l in r: BIO[r["c"].rsplit("/",1)[-1]].setdefault(l,urllib.parse.unquote(r["a"+l].split("/wiki/",1)[1]).replace("_"," "))
T={}
for c,l in obres().items():
    for o in l:
        t=o.get("ca") or catala(o["en"])[0]; T[o["id"]]=(c,[TITOL.get(t,t),o["en"]],{tuple(k) for k in o["cats"]})
for o in D["obres"]:
    T[o["id"]]=(o["c"],[o["titol"],re.sub(r",? «.*","",o["titol"])],{tuple(k) for k in cats(re.sub(r"\bnúm\.","no.",o["cat"]))}|T.get(o["id"],(0,0,set()))[2])
for i,(c,ts,ks) in T.items():
    r=[]
    for rc,rx,rk,x in R:
        if rc==c and (rx and any(rx.search(re.sub(r",.*$","",t)) for t in ts) or rk and rk&ks) and x not in r: r.append(x)
    d=text(WO[i],420,1500) if i in WO else {}
    if r: d["r"]=r
    if d: OB[c][i]=d
mes=collections.defaultdict(list); NOMS=dict(peli="Pel·lícula",docu="Documental",serie="Sèrie",llibre="Llibre")
for m in J("brut/mes.json"):
    if m.get("en") in("Testimony (disambiguation)","Ludwig van Beethoven"): continue
    if m["t"]=="llibre" and m.get("key"): x=dict(q=et("Llibre"),n=m["titol"],d=m["autor"],u="https://openlibrary.org"+m["key"])
    else:
        l=next(l for l in("en","ca","es") if m.get(l)); x=dict(q=et(NOMS[m["t"]]),n=re.sub(r" \((?:[^)]*(?:film|pel·lícula|película)[^)]*)\)$","",m[l]),d={"Chopin: Desire for Love":"2002"}.get(m.get("en")) or (re.search(r"\((\d{4}) film",m.get("en") or "") or [0,m["any"]])[1],u=url(l,m[l]))
    if all(x["u"]!=y["u"] for y in mes[m["c"]]): mes[m["c"]].append(x)
webs=collections.defaultdict(list)
for l in (A/"webs.txt").read_text().splitlines():
    c,u,n=l.split("|"); webs[c].append(dict(n=ETQ.get(n,n),u=u))
P=AQ.parent/"info-en"; P.mkdir(exist_ok=True)
NOMES=set(sys.argv[1:]); B=collections.Counter(); CA=[]; CAP=[]
TRAD_BIO={"blancafort": {"t": "Manuel Blancafort i de Rosselló (La Garriga, 12 August 1897 – Barcelona, 8 January 1987) was one of the most important Catalan composers of the 20th century, with a significant and internationally recognised symphonic output. He received the Creu de Sant Jordi in 1982 and the Gold Medal of Barcelona City Council in 1986.", "mes": ["His personal archive is held at the Biblioteca de Catalunya (National Library of Catalonia)."], "tl": "en"}, "benguerel": {"t": "Xavier Benguerel i Godó (Barcelona, 9 February 1931 – 10 August 2017) was a Catalan composer, the son of the writer Xavier Benguerel i Llobet (Premi d'Honor de les Lletres Catalanes, 1988). He worked in every musical genre, from intimate pieces to opera.", "mes": [], "tl": "en"}}  # biografies sense article anglès, traduïdes del català (es manté l'enllaç a la Viquipèdia en català)
for c in D["compositors"]:
    if NOMES and c["id"] not in NOMES: continue
    i=c["id"]; b=text(BIO[c["wd"]],600,6000); b.update(TRAD_BIO.get(i,{})) if b.get("l")=="ca" else None; B[b.get("l","cap") if "t" in b else "cap"]+=1
    if b.get("l")=="ca" and "t" in b: CA.append(i)
    if "t" not in b: CAP.append(i)
    (P/f"{i}.json").write_text(json.dumps(dict(bio=b,webs=webs[i],mes=mes[i],guies=GUIA[i],obres=OB[i]),ensure_ascii=False,separators=(",",":")))
ids={o["id"] for o in D["obres"]}; V=[x for c in OB.values() for i,x in c.items() if i in ids]
print("obres a la web amb text",sum("t" in x for x in V),"de",len(ids),collections.Counter(x["l"] for x in V if "t" in x))
print("biografies",dict(B),"\n  en català:",CA,"\n  sense text:",CAP)
print("etiquetes sense traduir",dict(FALTA))
