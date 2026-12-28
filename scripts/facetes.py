"""Any i instruments de cada obra. Els anys surten de brut/llistes/ (baixa-anys.py), pel número de catàleg o pel títol.
build.py crida aplica(O,C). Sol, fa un informe: python3 facetes.py"""
import json,re,collections
from obres import *
from taules import llegeix
DATA=[r"^compos|^date of|^origination|^date completed|^year|^date$|^completion|^period|^end$",r"premi"]
COL={"k1":"k","k6":"k6","hwv":"hwv","s.":"s","l¹":"l","b.":"b","op.":"op","opus":"op","opus number":"op","op. number":"op","sz.":"sz","bb":"bb","wab":"wab","wwv":"wwv","sv number":"sv","sv":"sv","bwv":"bwv","d / utd":"d","d / '51":"d51","rv":"rv"}
ANTE=re.compile(r"or (?:earlier|before)|\bby\b|before|not later|prior to|terminus|\(before\)",re.I)
MES=re.compile(r"\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\d{1,2}/\d{1,2}/1|\d{1,2}\.\d{1,2}\.1",re.I)
def any_(t,c):
    """-> (any, aproximat) d'un text de data"""
    t=re.sub(r"(\d{4}) ?[–-] ?(\d\d)(?!\d)",lambda m:m[1]+"–"+m[1][:2]+m[2],re.sub(r"\[[^\]]*\]","",t))
    t=re.split(r"\b(?:rev|arr|orch|pub|rewr|later|repub)",t)[0]
    # «1750 or earlier», «by 1791», «before 1750» sense dia ni mes: només és un límit, no un any
    if ANTE.search(t) and not MES.search(t) and len(set(re.findall(r"(?<!\d)1[5-9]\d\d(?!\d)",t)))==1: return None
    y=[int(x) for x in re.findall(r"(?<!\d)(1[5-9]\d\d)(?!\d)",t)]
    y=[x for x in y if c["neix"]+4<=x<=c["mor"]+1]
    if not y: return None
    a=y[0]; m=re.search(r"(1[5-9]\d\d)\D{0,22}?(?:–|-|and|to|or|/)\D{0,22}?(1[5-9]\d\d)",t)
    if m and int(m[1])==a and int(m[2]) in y and int(m[2])>=a: a=int(m[2]); ample=a-int(m[1])
    else: ample=0
    if ample>15: return None   # tram massa ample («1708–1750»): no és un any útil
    return a,bool(ample>3 or re.search(r"\bc\.|\bca\b|circa|\?|prior|before|after|prob|poss|between|\bby\b|late|early",t,re.I))
def neta(t):
    t=re.sub(r"\(.*?\)|\"|“|”","",t); t=re.split(r" / |, for |; | for (?=[a-z\d])|, Op",t)[0]; return net(t).strip()
def llistes(c):
    """{clau de catàleg: (any, aprox)}, {títol: (any, aprox)}"""
    K={}; N={}; mal=set()
    def posa(D,k,v):
        if k in D and D is N and abs(D[k][0]-v[0])>2: mal.add(k)
        if k not in D or (v[0]<D[k][0] and not v[1]) or (D[k][1] and not v[1]): D[k]=v
    for f in sorted((A/"brut/llistes").glob(c["id"]+"-*.html")):
        T,L=llegeix(f.read_text())
        for sec,H,F in T:
            h=[net(x).strip() if "¹" not in x and "/" not in x else x.lower() for x in H]; h0=[x.lower().replace("’","'").strip() for x in H]
            if "vte" in "".join(h0)[:4] or "catalogue" in h0 and c["id"]!="sibelius": continue
            di=[i for p in DATA for i,x in enumerate(h0) if re.search(p,x)]
            ti=[i for i,x in enumerate(h0) if re.search(r"title|^name|^work$|^composition$|translation",x)]
            ci=[(i,COL[x]) for i,x in enumerate(h0) if x in COL]
            if c["id"]=="bruckner": ci=[(i,"wab") for i,x in enumerate(h0) if x=="id"]
            if "hob" in "".join(h0): ci=[(i,"hob") for i,x in enumerate(h0) if x.startswith("hob")]
            if not di and c["id"]=="wagner": di=ti
            for r in F:
                r=r+[""]*(len(H)-len(r)); v=next((v for i in di for v in [any_(r[i],c)] if v),None)
                tit=[r[i] for i in ti if r[i]]
                if not v or not tit: continue
                ks=set()
                for i,x in ci:
                    z=r[i].strip()
                    if x=="hob":
                        z=re.sub(r"^Hob\.? ?","",z); m=re.match(r"([XVI]+[a-z]?) ?: ?([a-z]{0,2}\d+\w?)",z)
                        if m: ks.add(("hob",m[1].lower(),m[2].lower()))
                    elif x=="op":
                        m=re.match(r"(?:Op\.? ?)?(\d+)([a-z]?)(?:(?: ?/ ?|,? ?No\.? ?)(\d+))?$",z)
                        if m: ks.add(("op",m[1]+m[2],m[3] or ""))
                    else:
                        m=re.match(r"(?:[A-Z]+\.? ?)?0*(\d+)([a-z]?)\b",z)
                        g=re.match(r"0*(\d+) ?[–-] ?(\d+)$",z)
                        if g and x in("d","d51"): continue
                        if m: ks.add((x,m[1]+m[2],""))
                        if g and 0<int(g[2])-int(g[1])<60: ks|={(x,str(n),"") for n in range(int(g[1]),int(g[2])+1)}
                if c["id"] in("brahms","beethoven","sibelius"): ks|=cats(" ".join(r[:1] if c["id"]!="sibelius" else [r[3]]))
                for k in ks: posa(K,k,v)
                for t in tit:
                    n=neta(t)
                    if len(n)>5: posa(N,n,v)
        for sec,t in L:
            if len(t)>400 or t.startswith("^") or re.match(r"\d+(\.\d+)* ",t): continue
            m=re.search(r"\((?:[^()]*?\b)?((?:c\. ?|ca\. ?|composed |between |by |after |before )?[^()]*1[5-9]\d\d[^()]*)\)",t)
            if not m or re.search(r"spurious|publish|arr\.|revis",t[:m.end()],re.I): continue
            v=any_(m[1],c)
            if not v: continue
            for k in cats(re.sub(r"Hoboken(?: No\.)?","Hob.",t[:m.start()] if not re.search(r"Hoboken",t) else t)): posa(K,k,v)
            n=neta(re.sub(r"^(?:Op\. ?\d+\w?[:,]?|No\. ?\d+[:,]?) *","",t[:m.start()]))
            if len(n)>5: posa(N,n,v)
    gen=re.compile(r"^(?:\d+ )?(?:sonata|symphony|piano sonata|string quartet|waltz|mazurka|polonaise|nocturne|prelude|fugue|song|songs|lied|lieder|minuet|allegro|andante|adagio|presto|duet|duets|trio|quartet|etude|study|march|rondo|scherzo|variations|variation|piece|pieces|allegretto|andantino|moderato|impromptu|dance|dances|overture|suite|fantasy|romance|canon|menuet|mass|kyrie|motet|concerto|divertimento|cantata|chorale|hymn|aria|ave maria|salve regina)(?: in [a-g].*| no \d+)?$")
    return K,{k:v for k,v in N.items() if k not in mal and not gen.match(k)}
TECLAT="Piano i altres teclats"
import json as _j, pathlib as _p
try: P870=set(_j.loads((_p.Path(__file__).resolve().parent/"brut/wd-p870-clavecí.json").read_text()))
except FileNotFoundError: P870=set()
try: P870O=set(_j.loads((_p.Path(__file__).resolve().parent/"brut/wd-p870-orgue.json").read_text()))
except FileNotFoundError: P870O=set()
ORGUE_FIX={"saint-saens-symphony-no-3-in-c-minor-op-78-organ","byrd-fantasia-in-g-major-mb61-voluntary-for-my-lady-neville","messiaen-apparition-de-l-eglise-eternelle-i-8","messiaen-diptyque-i-3","messiaen-l-ascension-4-meditations-i-12a","messiaen-la-nativite-du-seigneur-9-meditations-i-14","messiaen-le-banquet-celeste-i-1","messiaen-le-corps-glorieux-7-brief-visions-i-20","messiaen-livre-d-orgue-i-38","messiaen-livre-du-saint-sacrement-i-53","messiaen-meditations-sur-le-mystere-de-la-sainte-trinite-i-49","messiaen-messe-de-la-pentecote-i-36","messiaen-monodie-i-45a","messiaen-offrande-au-saint-sacrement","messiaen-prelude","messiaen-verset-pour-la-fete-de-la-dedicace-i-44"}   # obres d'orgue sense font automàtica: llista de la coordinació (2026-12-28)
SENSE_COR={"birtwistle-refrains-and-choruses-for-wind-quintet","rautavaara-a-soldier-s-mass-for-wind-ensemble-op-40"}
GEN={"bach-quodlibet-for-chorus-and-continuo-bwv-524":"Veu","schnittke-concerto-for-choir":"Coral",
     "johann-strauss-fill-klug-gretelein-waltz-for-chorus-and-orchestra-op-462":"Veu i orquestra","korngold-tomorrow-for-alto-chorus-and-orchestra-op-33":"Veu i orquestra"}   # gènere vocal que la font donava instrumental
def instruments(o,x):
    """Instruments principals: del títol original, del tipus d'obra i de qui toca"""
    g=o["genere"]; z=lambda s:re.sub(r'"[^"]*"|«[^»]*»',"",s); t=net(z(x["en"]+" "+x["sub"]) if x else "")+" "+net(z(o["titol"])); S=set()
    W=lambda p:re.search(r"\b(?:"+p+r")\b",t)
    if W(r"violins?|violi|violí|violins|viol") : S.add("Violí")
    if W(r"violas?|viola d amore"): 
        if "baryton" not in t and "(viola)" not in o["titol"]: S.add("Viola")
    if W(r"cellos?|violoncellos?|violoncels?|violoncelli"): S.add("Violoncel")
    for p,n in((r"flutes?|flauta|flautes|recorders?|piccolo","Flauta"),(r"oboes?","Oboè"),(r"clarinets?","Clarinet"),(r"bassoons?|fagots?","Fagot"),(r"horns?|trompa|trompes","Trompa"),(r"trumpets?|trompeta|trompetes|trombones?","Trompeta i trombó"),(r"guitars?|guitarra|lutes?|mandolins?|mandolina|llaut","Guitarra, llaüt i mandolina"),(r"harps?|arpa","Arpa"),(r"organ|orgue","Orgue"),(r"pianos?|harpsichords?|keyboards?|clavier|teclat|clavecí|claveci|pianoforte",TECLAT)):
        if W(p): S.add(n)
    if W(r"string (quartet|quintet|sextet|octet)|quartets? de corda|quintets? de corda|sextets? de corda|octet de corda"): S|={"Violí","Viola","Violoncel"}
    if W(r"string trio|trio de corda"): S|={"Violí","Viola","Violoncel"}
    if W(r"piano trios?|keyboard trios?|trios? amb piano"): S|={TECLAT,"Violí","Violoncel"}
    if W(r"piano (quartet|quintet)s?|quartets? amb piano|quintets? amb piano"): S|={TECLAT,"Violí","Viola","Violoncel"}
    if W(r"(violin|cello|viola|flute|clarinet) sonatas?|sonatas? per a (violi|violoncel|viola|flauta|clarinet)") and not W(r"unaccompanied|solo|sol"): S.add(TECLAT)
    if g=="Teclat": S={TECLAT}
    if g=="Orgue": S={"Orgue"}
    if g in("Òpera","Cantata","Veu","Veu i piano","Veu i orquestra"): S.add("Veu")
    # «cor» no és «nel cor più» ni «cor anglais»; una missa per a orgue o una transcripció per a teclat no porta cor (2026-12-27)
    if g in("Coral","Cantata") or (g not in("Teclat","Orgue") and o["id"] not in SENSE_COR and W(r"chorus|choruses|choir|(?<!nel )cor(?! anglais| angles| ingles)|motets?|mass|missa")): S.add("Cor")
    if g in("Simfonia","Orquestra","Concert","Ballet","Òpera","Veu i orquestra") or W(r"orchestra|orquestra"): S.add("Orquestra")
    if g=="Veu i piano": S.add(TECLAT)
    if g in("Cambra","Veu","Instrument sol","Concert"):
        R={"violí":"Violí","viola":"Viola","violoncel":"Violoncel","flauta":"Flauta","flauta de bec":"Flauta","oboè":"Oboè","clarinet":"Clarinet","fagot":"Fagot","trompa":"Trompa","trompeta":"Trompeta i trombó","guitarra":"Guitarra, llaüt i mandolina","arpa":"Arpa","orgue":"Orgue"}
        for p in (o["grav"][0]["interp"] if o["grav"] else []):
            if g=="Concert": break
            if p["rol"] in("piano","fortepiano","clavecí"): S.add(TECLAT)
            elif g!="Veu" and p["rol"] in R: S.add(R[p["rol"]])
    # Clavecí (2026-12-28): pel títol, per Wikidata (P870 = clavecí) o perquè alguna versió el toca. «Piano i altres teclats» només
    # si alguna versió es toca amb un altre teclat o l'obra és per a piano.
    V=o.get("grav") or []; ab=lambda v:any(p["rol"]=="clavecí" for p in v.get("interp") or [])
    wd=o.get("wd"); wd=set(wd if isinstance(wd,list) else [wd] if wd else [])
    if W(r"harpsichords?|clavecins?|cembalos?|clavicembalo|clavicembal|claveci") or wd&P870 or any(ab(v) for v in V):
        S.add("Clavecí")
        if TECLAT in S and not W(r"piano|pianoforte|fortepiano") and not any(not ab(v) and any(p["rol"] in("piano","fortepiano") for p in v.get("interp") or []) or (g=="Teclat" and not ab(v)) for v in V): S.discard(TECLAT)
    # Orgue (2026-12-28), mateix criteri: títol, Wikidata (P870 = orgue) o una versió amb organista. «Piano i altres teclats» fora,
    # tret que alguna versió es toqui amb piano o el títol ho digui.
    ao=lambda v:any(p["rol"]=="orgue" for p in v.get("interp") or [])
    if W(r"organ|organs|orgue|orgues|organo|organi|orgel\w*|voluntary|voluntaries") or wd&P870O or any(ao(v) for v in V) or o["id"] in ORGUE_FIX:
        S.add("Orgue")
        if TECLAT in S and not W(r"piano|pianoforte|fortepiano") and not any(any(p["rol"] in("piano","fortepiano") for p in v.get("interp") or []) for v in V): S.discard(TECLAT)
    return S
ORD=[TECLAT,"Orgue","Clavecí","Violí","Viola","Violoncel","Guitarra, llaüt i mandolina","Arpa","Flauta","Oboè","Clarinet","Fagot","Trompa","Trompeta i trombó","Veu","Cor","Orquestra"]
def aplica(O,C,informe=False):
    X={o["id"]:o for L in obres().values() for o in L}; st=collections.defaultdict(collections.Counter); dif=[]
    for c in C:
        K,N=llistes(c)
        for o in O:
            if o["c"]!=c["id"]: continue
            x=X.get(re.sub("-b$","",o["id"])); ks={tuple(k) for k in x["cats"]} if x else cats(o["cat"].replace("–","-"))
            cand=[]
            fort=[k for k in ks if k[0]!="op"] ; dop=[k for k in ks if k[0]=="op"]
            for k in fort+dop:
                v=K.get(k) or (K.get(("k6",k[1],"")) if k[0]=="k" else None) or (K.get(("d51",k[1],"")) if k[0]=="d" else None) or (K.get(("op",k[1],"")) if k[0]=="op" and k[2] else None) or (K.get((k[0],k[1].rstrip("abcdefg"),"")) if k[0]!="op" else None)
                if v: cand.append(v); 
            if not cand:
                for t in ([x["en"]] if x else [])+[o["titol"]]:
                    if neta(t) in N: cand.append(N[neta(t)]); break
            v=max(cand) if len(cand)>1 and len(ks)>3 else cand[0] if cand else None
            if o.get("any"):
                st[c["id"]]["ja"]+=1
                if v and abs(v[0]-o["any"])>3: dif.append((c["id"],o["titol"],o["cat"],o["any"],v,"auto" if o.get("auto") else "a mà"))
                elif v: st[c["id"]]["coincideix"]+=1
            elif v:
                o["any"]=v[0]; o["af"]="wp"; st[c["id"]]["nou"]+=1
                if v[1]: o["aprox"]=1
            else: st[c["id"]]["sense"]+=1
            if x and x["imp"]: o["imp"]=x["imp"]
            o["genere"]=GEN.get(o["id"],o["genere"]); o["ins"]=[ORD.index(i) for i in sorted(instruments(o,x),key=ORD.index)]
    if informe:
        for c in st: print(c,dict(st[c]))
        print("TOTAL amb any",sum(1 for o in O if o.get("any")),"de",len(O)); print("DISCREPÀNCIES",len(dif)); [print("  ",*d) for d in dif]
if __name__=="__main__":
    d=json.loads((A.parent/"dades.json").read_text()); import random
    aplica(d["obres"],d["compositors"],True); random.seed(2)
    print(collections.Counter(ORD[i] for o in d["obres"] for i in o["ins"]))
    for o in random.sample(d["obres"],30): print(o["c"],"|",o["titol"],"|",o["cat"],"|",o.get("any"),"c." if o.get("aprox") else "","|",o["genere"],[ORD[i] for i in o["ins"]])
