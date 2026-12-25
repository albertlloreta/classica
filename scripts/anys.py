"""Omple l'any de composició de les obres que no en tenen. Ordre: el que ja hi ha (wp facetes, wd automàtic, ma a mà) → Wikidata (wd) → IMSLP (imslp) → catàleg cronològic (cat, aproximat).
No sobreescriu mai; si una font discrepa més de 5 anys, ho apunta a brut/anys-discrepancies.txt. Font de cada any al camp «af»."""
import json,re,pathlib,collections,statistics
from cataleg import net
from obres import obres,cats
A=pathlib.Path(__file__).parent; B=A/"brut"
CRONO={"mozart":["k"],"schubert":["d"],"c-p-e-bach":["h"],"scarlatti":["k"],"bartok":["sz","bb"],"dvorak":["b"],"debussy":["l"]}
def any_txt(s):
    from facetes import ANTE,MES
    t=re.sub(r"\{\{.*?\}\}|\[\[.*?\]\]","",s or "")
    if ANTE.search(t) and not MES.search(t) and len(set(re.findall(r"\b1[0-9]\d\d\b|\b20[0-2]\d\b",t)))==1: return None,0
    g=re.search(r"\b(\d{4})\s*[–-]\s*(\d{4})\b",t)
    if g and int(g[2])-int(g[1])>15: return None,0
    m=re.search(r"\b(1[0-9]\d\d|20[0-2]\d)\b",s or "")
    if not m: return None,0
    return int(m[1]), int(bool(re.search(r"\b(ca\.?|c\.|circa|before|after|or|\?)|\d0s\b|[–-] ?\d",s,re.I)))
def fi_txt(s,y):
    """Últim any d'un tram («1918-1924», «1760–67», «1842-50»)"""
    m=re.search(r"\b\d{4}\s*[–-]\s*(\d{2,4})\b",s or "")
    if not m or not y: return None
    e=m[1]; e=int(str(y)[:4-len(e)]+e)
    return e if y<=e<=y+40 else None
def clau(t):
    t=re.sub(r"\(.*?\)|,? *\b(?:op|no|nr|bwv|kv?|d|rv|hwv|hob|wq|h|sz|bb|b|l|s|sv|woo|wab|wwv|th|jw|fs|cff)\b\.? ?[\w:./-]*","",t,flags=re.I)
    t=re.sub(r"\bin [a-g](?:[ -](?:flat|sharp|dur|moll))? ?(?:major|minor)?\b|\b(?:major|minor)\b","",t,flags=re.I)
    return net(t)
def aplica(O,C):
    cm={c["id"]:c for c in C}; EN={o["id"]:o["en"] for L in obres().values() for o in L}; dis=[]; st=collections.Counter()
    for o in O:
        if o.get("any") and not o.get("af"): o["af"]="ma"
    dins=lambda o,y: y and int(cm[o["c"]]["neix"])+5<=y<=int(cm[o["c"]].get("mor") or 2030)+1
    def posa(o,y,ap,f,qui="",fi=None):
        if not dins(o,y): st[f+" fora de vida"]+=1; return
        if o.get("any"):
            if not (y-5<=o["any"]<=(fi or y)+5): dis.append((o["c"],o["id"],o["titol"],o["cat"],o["any"],o["af"],y,f,qui))
            return
        o["any"]=y; o["af"]=f; st[f]+=1
        if ap: o["aprox"]=1
    # Wikidata
    W=collections.defaultdict(list)
    for x in json.loads((B/"wd-anys.json").read_text()):
        x["q"]=x["x"].rsplit("/",1)[-1]; x["ks"]=cats(" , ".join(x.get("cat","").split(" | ")+[x.get(k,"") for k in("nen","nmul","nalt")]))
        x["tt"]={clau(x[k]) for k in("nen","nca","nmul","nalt") if x.get(k)}-{""}; W[x["c"].rsplit("/",1)[-1]].append(x)
    for o in O:
        L=W.get(cm[o["c"]].get("wd"),[])
        if not L: continue
        q=set(o.get("wd") or []); en=EN.get(o["id"]) or ""
        r=[x for x in L if x["q"] in q]
        if not r:
            ks={k for k in cats(en+", "+o["cat"].replace("núm.","No.")) if k[0]!="op" or k[2]}
            r=[x for x in L if ks&x["ks"]] if ks else []
        if not r and len(clau(en))>6:
            r=[x for x in L if clau(en) in x["tt"]]
            if len({x["q"] for x in r})>1: r=[]
        ys=sorted({int(x["any"]) for x in r})
        if ys and ys[-1]-ys[0]<=1: posa(o,ys[0],any(int(x["prec"])<9 for x in r),"wd",r[0]["q"])
        elif ys: st["wd ambigu"]+=1
    # IMSLP
    f=B/"imslp-anys.json"; I=json.loads(f.read_text()) if f.exists() else {}; M=json.loads((B/"imslp-casades.json").read_text()) if (B/"imslp-casades.json").exists() else {}
    for o in O:
        p=M.get(o["id"])
        if p and I.get(p):
            y,ap=any_txt(I[p][0]); fi=fi_txt(I[p][0],y)
            if y: posa(o,y,ap,"imslp",p,fi)
            else:   # sense data de composició: l'any de la primera edició (af="ed", la web hi posa «publ.»)
                y,_=any_txt(I[p][1])
                mor=cm[o["c"]].get("mor")
                if y and mor and y>=int(mor): st["ed any de mort o després"]+=1; y=None   # pot ser pòstuma
                if y: posa(o,y,0,"ed",p)
    # Catàlegs cronològics: mediana dels 5 veïns datats més propers pel número
    for c,cl in CRONO.items():
        num=lambda o:[int(re.match(r"\d+",k[1])[0]) for k in cats(EN.get(o["id"],"")+", "+o["cat"]) if k[0] in cl and re.match(r"\d+",k[1])]
        Ob=[o for o in O if o["c"]==c]; ref=[(num(o)[0],o["any"]) for o in Ob if o.get("any") and not o.get("aprox") and o.get("af")!="ed" and num(o)]
        if len(ref)<8: continue
        ref.sort()
        for o in Ob:
            if o.get("any") or not num(o): continue
            n=num(o)[0]; v=sorted(ref,key=lambda r:abs(r[0]-n))[:5]
            if abs(v[0][0]-n)>60: continue
            posa(o,round(statistics.median(y for _,y in v)),1,"cat")
    (B/"anys-discrepancies.txt").write_text("compositor\tobra\ttítol\tcatàleg\tany\tfont\tany nou\tfont nova\tref\n"+"\n".join("\t".join(map(str,d)) for d in dis))
    print("Anys:",dict(st),"; discrepàncies:",len(dis),"; per font:",dict(collections.Counter(o.get("af") for o in O if o.get("any"))))
