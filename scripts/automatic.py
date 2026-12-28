"""Suma a dades.json una versió de cada obra trobada per busca-obres.py (brut/obres/*.json)."""
import json,re,collections
from cataleg import *
from obres import obres,cats
from titols import catala
from valida import gris
try: from traduccions import TITOL,SOBRENOM,FORA,MALES,per_regla
except ImportError: TITOL,SOBRENOM,FORA,MALES,per_regla={},{},set(),set(),lambda t:t
ORDRE=dict(bach="bwv",handel="hwv",vivaldi="rv",haydn="hob",mozart="k",schubert="d",monteverdi="sv",liszt="s",wagner="wwv",bruckner="wab",debussy="l")
def cat_text(o):
    if o.get("cat0"): return o["cat0"]   # catàleg donat per la font (capa 3: «Hu 102», «CB 12»…)
    t=o["en"]; from_=ORDRE.get(o["c"])
    if from_=="hob":
        m=re.search(r"\bH(?:ob)?\.? ?([XVI]+\w*) ?[:.] ?([\w-]+)",t)
        if m: return f"Hob. {m[1]}:{m[2]}"
    elif from_:
        m=re.search(r"\b("+{"k":"KV?"}.get(from_,from_.upper())+r")\.? ?(Anh\.? ?)?(\d+\w*(?:/\d+)?(?:-\d+)?)",t)
        if m: return ("KV" if from_=="k" else m[1])+(" Anh." if m[2] else "")+" "+m[3]
    m=re.search(r"\b[Oo]p\.? ?(posth\.? ?)?(\d+\w*)(?:,? ?[Nn]os?\.? ?(\d+\w*(?:-\d+)?))?",t)
    if m: return "Op. "+("pòst. " if m[1] else "")+m[2]+(f" núm. {m[3]}" if m[3] else "")
    m=re.search(r"\b(WoO|Hess|BB|Sz|TH|JS|B|H|G|DLR|TN|M)\.? ?(\d+\w*(?:[:/]\w+)?)",t)
    return f"{m[1]} {m[2]}" if m else ""
def genere(o,ti):
    t=net(ti+" "+o["en"]+" "+o["sub"]); g=o["gen"]
    if g not in("Keyboard","Vocal","Chamber","Stage","Orchestral"): return g
    if g=="Stage": return "Ballet" if "ballet" in t or re.search(r"swan|nutcracker|sleeping beaut|cinderella|romeo|firebird|petrush|rite of|pulcinella|apollo|agon|orpheus|bolt|golden age|prometheus|jeux|tricorn|sombrero|amor brujo|chout|pas d acier|prodigal|stone flower|daphnis|adelaide|mere l oye|fairy|card game|jeu de cartes",t) else "Òpera"
    if g=="Orchestral": return "Simfonia" if re.match(r"(Simfonia|Sinfonia)\b(?! concertant)",ti) else "Concert" if re.match(r"(Concert|Triple|Doble|Simfonia concertant)",ti) else "Orquestra"
    if g=="Keyboard":
        b=[int(x[1][:4].rstrip("abcdefgr")) for x in o["cats"] if x[0]=="bwv" and x[1].rstrip("abcdefgr").isdigit()]
        return "Orgue" if "organ" in t.split() or b and (525<=b[0]<=771 or b[0]>=1090) else "Teclat"
    if g=="Chamber": return "Cambra"
    b=[x for x in o["cats"] if x[0]=="bwv" and re.sub(r"\D","",x[1]) and int(re.sub(r"\D","",x[1]))<=215]
    if b: return "Cantata"
    return "Coral" if re.search(r"chorus|choir|mass|missa|motet|cantata|psalm|requiem|oratorio|anthem|te deum|magnificat|gloria|vesp|salve regina|stabat|kyrie|litan|a cappella|miserere|dixit|beatus|laudate|voices",t) or o["c"] in("bach","bruckner") else "Veu"
def dades(o,x,eines):
    interp,ROLP,nomcat,SEG,MORT,mort,CONJ,neteja,sense_obra=eines
    L=[z.strip() for z in x["desc"].split("\n") if z.strip()]; eco=EN[o["c"]]
    no=set(); rols={}
    NR={"Conductor":"direcció","Piano":"piano","Pianist":"piano","Violin":"violí","Cello":"violoncel","Viola":"viola","Soprano":"soprano","Tenor":"tenor","Baritone":"baríton","Bass":"baix","Alto":"contralt","Contralto":"contralt","Mezzo-Soprano":"mezzosoprano","Organ":"orgue","Harpsichord":"clavecí","Guitar":"guitarra","Flute":"flauta","Oboe":"oboè","Clarinet":"clarinet","Horn":"trompa","Trumpet":"trompeta","Bassoon":"fagot","Harp":"arpa","Countertenor":"contratenor","Recorder":"flauta de bec","Fortepiano":"fortepiano"}
    for z in L[2:]:
        m=re.match(r"([A-Z][A-Za-z ,\-/]{2,60}): (.+)",z)
        if not m: continue
        k=m[1].split(",")[0].strip()
        if re.search(r"Lyric|Librett|Author|Writer|Composer|Arrang|Text|Orchestrator|Produc|Engineer|Publisher|Editor|Master|Mixer|Record",m[1]): no.add(net(m[2]))
        elif k in NR or k in("Orchestra","Choir","Chorus","Ensemble"): rols[m[2].strip()]=NR.get(k,"")
    art=[]
    for a in [b for z in L[1].split(" · ")[1:] for b in re.split(r", (?=[A-Z])| & (?=[A-Z][a-z]+ [A-Z])",z)]+list(rols):
        a=a.strip()
        if a and a not in art and eco not in net(a) and (net(a) not in no or a in rols) and net(a) not in("various","various artists","traditional","anonymous","anonim"): art.append(a)
    if not art:
        if o["c"] in("rakhmaninov","bartok","mompou","stravinski","granados","debussy","ravel") and eco in net(L[1].split(" · ",1)[-1]): art=[eco]
        else: return None
    ll=[(a,rols.get(a,"") or ROLP.get(nomcat(a),"")) for a in art]
    orq=o["gen"] in("Orchestral","Stage") and "oncert" not in x["pistes"][0]["t"]
    pes=lambda y:(0 if y[1]=="direcció" and orq else 1 if y[1] and y[1]!="direcció" else 2 if not CONJ(y[0]) else 3)
    if orq or any(y[1]=="direcció" for y in ll): ll.sort(key=pes)
    elif CONJ(ll[0][0]): ll.sort(key=lambda y:CONJ(y[0]) and not re.search(r"quartet|quatuor|trio|quartett",y[0],re.I))
    p=next((z for z in L if z.startswith("℗")),"")
    ARA=__import__("datetime").date.today().year   # un ℗ de l'any vinent (preordre) no val: es passa a «Released on»
    an=[int(y) for y in re.findall(r"\b(19[2-9]\d|20[0-2]\d)\b",p) if int(y)<=ARA] or [int(y) for z in L if z.startswith("Released on") for y in re.findall(r"(\d{4})-",z) if int(y)<=ARA]
    if not an: return None
    seg=re.sub(r",? (GmbH|Ltd|Limited|Inc|LLC|B\.V|S\.A|S\.r\.l|AB\b|Srl).*","",re.sub(r"℗|\(?[PC]\)|\b(19|20)\d\d\b","",p)).strip(" ,.;-")
    if "Warner Classics" in seg or "by Warner" in L[0]: seg="Warner Classics"
    if "Sony" in seg or "Sony" in L[0] or "RCA" in L[0]: seg="RCA Red Seal" if "RCA" in L[0] else "Sony Classical"
    seg={"Harmonia Mundi":"harmonia mundi","Universal International Music":"Philips / Decca","Decca Music Group":"Decca"}.get(seg,SEG.get(seg,seg))
    if len(seg)>34: seg=seg[:34].rsplit(" ",1)[0]
    I=interp(ll)
    if not I: return None
    g=dict(font="yt",any=min(an),segell=seg,interp=I,nota=x.get("nota",""),enllac="https://www.youtube.com/watch?v="+x["pistes"][0]["id"])
    mo=[mort.get(net(i["nom"])) or MORT.get(i["nom"]) for i in I]
    if any(m and min(an)>m+1 for m in mo) or gris(x) and min(an)>1965: g["reed"]=1
    P=x["pistes"]
    if len(P)==1: g["pistes"]=[dict(v=P[0]["id"],s=P[0]["s"],m=0)]
    else:
        tt=[re.sub(r"[\s,.–-]*\.\.\.$","",t) for t in sense_obra(neteja([q["t"] for q in P]))]
        g["propi"]=1; g["pistes"]=[dict(v=q["id"],s=q["s"],m=i,t=tt[i] or "Part") for i,q in enumerate(P)]
    k=re.match(r"(\d+) ",o["en"])
    if k and g["nota"]=="Selecció." and len(P)==1 and P[0]["s"]>=40*int(k[1]): g["nota"]=""
    g["id"]=o["id"]+"-"+I[0]["id"]
    return g
def buida(o,c,cm,Wc,num,tit,usats):
    """Obra del catàleg sense cap gravació trobada"""
    t,nom=(o["ca"],"") if o.get("ca") else catala(o["en"]); t=TITOL.get(t,per_regla(t)); nom=SOBRENOM.get(nom,nom)
    if not cats(o["en"]) and net(t) in tit[c]: return None
    tit[c].add(net(t)); ct=cat_text(o)
    if nom and len(nom)<70: t+=f", «{nom}»"
    r=dict(id=o["id"],c=c,titol=t,cat=ct,genere=genere(o,t),text="",movs=[],grav=[],auto=1)
    if o["imp"]: r["imp"]=o["imp"]
    enllaca(r,ct,t,c,cm,Wc,num)
    while r["id"] in usats: r["id"]+="-b"
    usats.add(r["id"]); return r
def enllaca(r,ct,t,c,cm,Wc,num):
    w=[w for w in Wc.get(cm[c].get("wd"),[]) if ct and w.get("cat") and num(w["cat"])==num(ct)] or [w for w in Wc.get(cm[c].get("wd"),[]) if not ct and len(net(t))>6 and net(re.sub("«.*","",t)) in(net(w.get("nca") or ""),net(w.get("nen") or ""))]
    if w:
        r["wd"]=sorted({y["x"].rsplit("/",1)[-1] for y in w})[:2]
        an=min(int(y["any"]) for y in w)
        if cm[c]["neix"]+4<an<=(cm[c]["mor"] or 2100)+1: r["any"]=an; r["af"]="wd"
def suma_auto(C,O,cm,Wc,eines):
    num=lambda s: re.sub(r"\bkv?\b","k",net(s)); JA=collections.defaultdict(set); tit=collections.defaultdict(set); usats={o["id"] for o in O}
    for o in O:
        JA[o["c"]]|=cats(o["cat"].replace("–","-")); tit[o["c"]].add(net(re.sub("«.*?»","",o["titol"])))
    vist={}; st=collections.Counter(); nou=[]
    # Dues obres amb la mateixa primera pista (2026-12-26): se la queda la primera del catàleg, tret que una altra tingui el número de catàleg al títol de la pista i la primera no
    def nota(o,x):
        tp=net(x["pistes"][0]["t"])
        n=sum(1 for k in cats(o["en"]) if re.search(r"\b"+re.escape(k[1])+r"\b",tp) and (not k[2] or re.search(r"\b"+re.escape(k[2])+r"\b",tp)))
        w={y for y in net(re.sub(r"\(.*?\)","",o["en"])).split() if len(y)>2 and not y.isdigit() and y not in ("the","and","for","major","minor","with","der","die","das","und")}
        m=sum(y[:5] in tp for y in w); return (n, m/len(w) if w else 0, m)
    millor={}
    for c,L in obres().items():
        for o in L:
            if o["id"] in FORA or o["id"] in MALES or any(tuple(k) in JA[c] for k in o["cats"]): continue
            f=A/"brut/obres"/(o["id"]+".json")
            if not f.exists(): continue
            x=json.loads(f.read_text())
            if not x or not x.get("pistes"): continue
            k=(c,x["pistes"][0]["id"]); v=nota(o,x)
            if k not in millor or (v[0] and not millor[k][0][0]) or (not v[0] and not millor[k][0][0] and v[1]>=millor[k][0][1]+0.5): millor[k]=(v,o["id"])
    for c,L in obres().items():
        for o in L:
            if o["id"] in MALES and not any(tuple(k) in JA[c] for k in o["cats"]): st["gravació dolenta (sense versió)"]+=1; nou.append(buida(o,c,cm,Wc,num,tit,usats)); continue   # l'obra es queda al catàleg
            if o["id"] in FORA: continue
            f=A/"brut/obres"/(o["id"]+".json")
            if any(tuple(k) in JA[c] for k in o["cats"]): st["ja hi era"]+=1; continue
            x=json.loads(f.read_text()) if f.exists() else None
            if not x: st["sense buscar" if not f.exists() else "no trobada"]+=1; nou.append(buida(o,c,cm,Wc,num,tit,usats)); continue
            t,nom=(o["ca"],"") if o.get("ca") else catala(o["en"]); t=TITOL.get(t,per_regla(t)); nom=SOBRENOM.get(nom,nom)
            if not cats(o["en"]) and net(t) in tit[c]: st["títol repetit"]+=1; continue
            k=(c,x["pistes"][0]["id"])
            if k in vist or millor.get(k,(0,o["id"]))[1]!=o["id"]: st["mateixa pista"]+=1; nou.append(buida(o,c,cm,Wc,num,tit,usats)); continue
            g=dades(o,x,eines)
            if not g: st["sense crèdits"]+=1; nou.append(buida(o,c,cm,Wc,num,tit,usats)); continue
            vist[k]=1; tit[c].add(net(t)); ct=cat_text(o)
            if nom and len(nom)<70: t+=f", «{nom}»"
            r=dict(id=o["id"],c=c,titol=t,cat=ct,genere=genere(o,t),text="",movs=[t] if len(x["pistes"])==1 else [],grav=[g],auto=1)
            w=[w for w in Wc.get(cm[c].get("wd"),[]) if ct and w.get("cat") and num(w["cat"])==num(ct)] or [w for w in Wc.get(cm[c].get("wd"),[]) if not ct and len(net(t))>6 and net(re.sub("«.*","",t)) in(net(w.get("nca") or ""),net(w.get("nen") or ""))]
            if w:
                r["wd"]=sorted({y["x"].rsplit("/",1)[-1] for y in w})[:2]
                an=min(int(y["any"]) for y in w)
                if cm[c]["neix"]+4<an<=(cm[c]["mor"] or 2100)+1: r["any"]=an; r["af"]="wd"
            while r["id"] in usats: r["id"]+="-b"
            usats.add(r["id"]); nou.append(r); st["afegides"]+=1
    nou=[r for r in nou if r]; O+=nou; print("Automàtiques:",dict(st),"; sense gravació:",sum(not r["grav"] for r in nou))
    suma_dor(O,eines)
    suma_interprets(O,eines)
def suma_dor(O,eines):
    """Versions Diapason d'Or (brut/obres-dor/, de busca-diapason.py): marca grav[].dor ("AAAA-MM" o "A"+AAAA) i, si el disc no hi era, l'afegeix"""
    D=A/"brut/obres-dor"
    if not D.exists(): return
    OB=obres(); per={o["id"]:o for L in OB.values() for o in L}; st=collections.Counter()
    for f in sorted(D.glob("*.json")):
        r=json.loads(f.read_text())
        from diapason_any import tard
        if r.get("obres") and tard(r.get("album"),r["obres"],r["dor"],r.get("text","")): st["disc no del guardó (any)"]+=1; continue
        from diapason_any import cobertes
        cs=sorted({per[i]["c"] for i in r.get("obres") or {} if i in per})
        cob=cobertes(r.get("text",""),cs,r.get("obres") or {},OB) if r.get("obres") else None
        if cob is not None and not cob: st["disc no del guardó (obra)"]+=1; continue
        if cob: r["obres"]={k:v for k,v in r["obres"].items() if k in cob}
        for i,x in (r.get("obres") or {}).items():
            o=per.get(i)
            if not o: st["obra desconeguda"]+=1; continue
            ks={tuple(k) for k in o["cats"]}
            t=next((y for y in O if y["c"]==o["c"] and (y["id"]==i or y["id"]==i+"-b")),None) or (next((y for y in O if y["c"]==o["c"] and ks&cats(y["cat"].replace("–","-"))),None) if ks else None)
            if not t: st["sense obra a dades"]+=1; continue
            g=dades(o,x,eines)
            if not g: st["sense crèdits"]+=1; continue
            p0=x["pistes"][0]["id"]; ja=next((v for v in t["grav"] if (any(p.get("v")==p0 for p in v.get("pistes") or []) or p0 in (v.get("enllac") or ""))),None)
            v=ja or g
            if not v.get("dor") or r["dor"].startswith("A"): v["dor"]=r["dor"]
            if not ja: t["grav"].append(g); st["versió nova"]+=1
            else: st["ja hi era, marcada"]+=1
    print("Diapason d'Or:",dict(st))

def suma_interprets(O,eines):
    from ferm import ferm,unics,neta,peces_ok,GENERIC
    RECULLS_={'misteri-elx','cant-hispanic','cant-ambrosia','cant-beneventa','cant-roma-antic','cant-a-tenore','paghjella','goigs','florencia-pluteus','wolfenbuttel-w1','wolfenbuttel-w2','chansonnier-du-roi','squarcialupi','reina','ivrea','apt','trento','cordiforme','lochamer','glogauer','buxheim','colombina','upsala','winchester-troper','eton','mulliner','fitzwilliam','carmina-burana','calixtinus','montpeller','bamberg','fauvel','chantilly','faenza','cortona','robertsbridge','llibre-vermell','las-huelgas','cancionero-palacio','cancionero-medinaceli','old-hall','specialnik','sibilla','gregoria'}
    """Versions de la cerca per intèrpret (brut/interprets/*/, de busca-interprets.py): s'afegeixen a l'obra si el disc no hi era. Les proposades no entren."""
    D=A/"brut/interprets"
    if not D.exists(): return
    OB=obres(); per={o["id"]:o for L in OB.values() for o in L}; st=collections.Counter()
    from traduccions import MALES as _M
    for f in sorted(D.glob("*/*.json")):
        if f.name in("canal.json","albums.json"): continue
        r=json.loads(f.read_text()); fora=unics(r.get("obres") or {},per)
        for i,x in (r.get("obres") or {}).items():
            o=per.get(i)
            if not o or i in _M: st["obra desconeguda o a MALES"]+=1; continue
            if i in fora: st["ambigua (la mateixa pista per a diverses obres)"]+=1; continue
            if o["c"] not in RECULLS_: x=dict(x,pistes=neta(o,x["pistes"]))
            if not x["pistes"]: st["casament fluix (mot genèric o un altre número)"]+=1; continue
            if o["c"] not in RECULLS_ and not ferm(o,x["pistes"],r.get("album","")): st["casament fluix (mot genèric o un altre número)"]+=1; continue
            ks={tuple(k) for k in o["cats"]}
            t=next((y for y in O if y["c"]==o["c"] and (y["id"]==i or y["id"]==i+"-b")),None) or (next((y for y in O if y["c"]==o["c"] and ks&cats(y["cat"].replace("–","-"))),None) if ks else None)
            if not t: st["sense obra a dades"]+=1; continue
            p0=x["pistes"][0]["id"]
            if any(any(p.get("v")==p0 for p in v.get("pistes") or []) or p0 in (v.get("enllac") or "") for v in t["grav"]): st["ja hi era"]+=1; continue
            g=dades(o,x,eines)
            if not g: st["sense crèdits"]+=1; continue
            t["grav"].append(g); st["versió nova"]+=1
        st["proposades (no entren)"]+=len(r.get("proposades") or [])
        # Peces d'un disc de manuscrit (decisió de l'Albert, 2026-12-23): obres del recull, amb el seu número
        # Disc amb el mateix títol repetit més de dues vegades (decisió de l'Albert, 2026-12-26): no se separa en peces, només queda el disc sencer
        from atribucions import ATRV
        rep=collections.Counter(net(pc["titol"] or "")+"|"+str((ATRV.get(pc["id"]) or [None,None])[1]) for pc in r.get("peces") or [])   # amb l'autor atribuït (Old Hall) ja no és repetit
        if rep and max(rep.values())>2: st["disc amb títols repetits: no se separa"]+=1; continue
        for pc in r.get("peces") or []:
            c=pc["recull"]
            if not peces_ok(c,r.get("interpret"),r.get("c") or []): continue   # sibilla mai; gregoria només dels cors de CORS_GREG
            base=next((v for i,v in (r.get("obres") or {}).items() if per.get(i,{}).get("c")==c),None)
            if not base or not pc["titol"]: continue
            if c=="gregoria" and GENERIC.match(net(pc["titol"])): pc=dict(pc,titol=pc["titol"]+" ("+re.sub(r"\s*[\(\[].*","",r.get("album") or "").strip()+")")   # genèric: una obra per disc
            nt=net(pc["titol"]); t=next((y for y in O if y["c"]==c and net(re.sub("«.*?»","",y["titol"]))==nt),None)
            # Una peça del mateix disc no s'afegeix a una obra que ja té una versió del disc (2026-12-25): obra nova, «(Autor)» o «II»
            disc={p["id"] for p in r.get("peces") or []}
            if t and any(p.get("v") in disc for v in t["grav"] for p in v.get("pistes") or []) and not any(p.get("v")==pc["id"] for v in t["grav"] for p in v.get("pistes") or []):
                from atribucions import ATRV,cognom
                a=ATRV.get(pc["id"]); k=2
                tt=pc["titol"]+" ("+cognom(a[1])+")" if a and a[1] else None
                while not tt or any(y["c"]==c and y["titol"]==tt for y in O):
                    if tt and a: a=None; k=2
                    tt=pc["titol"]+" "+(["","","II","III","IV","V","VI","VII","VIII","IX","X"][k] if k<11 else str(k)); k+=1   # sense sostre: abans VI es repetia i el bucle no acabava
                pc=dict(pc,titol=tt); t=next((y for y in O if y["c"]==c and y["titol"]==tt),None)
            x=dict(base,pistes=[dict(id=pc["id"],t=pc["titol"],s=pc["s"],c="")])
            if t:
                if any(any(p.get("v")==pc["id"] for p in v.get("pistes") or []) for v in t["grav"]): continue
                o=per.get(t["id"]) or dict(id=t["id"],c=c,en=pc["titol"],gen="Vocal",sub="",imp=0,cats=[])
                g=dades(o,x,eines)
                if g: t["grav"].append(g); st["peça de recull: versió nova"]+=1
                continue
            o=dict(id=c+"-"+slug(pc["titol"])[:60],c=c,en=pc["titol"],gen="Vocal",sub="",imp=0,cats=[])
            g=dades(o,x,eines)
            if not g: st["peça de recull sense crèdits"]+=1; continue
            ids={y["id"] for y in O}
            while o["id"] in ids: o["id"]+="-b"
            O.append(dict(id=o["id"],c=c,titol=pc["titol"],cat=pc["num"],genere=next((y["genere"] for y in O if y["c"]==c),"Veu"),text="",movs=[pc["titol"]],grav=[g],auto=1,recull_ordre=pc["ordre"]))
            st["peça de recull: obra nova"]+=1
    print("Per intèrpret:",dict(st))
