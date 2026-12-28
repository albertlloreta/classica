#!/usr/bin/env python3
import urllib.request
"""Una versió de cada obra (obres.py): mira els discos ja baixats i, si no hi és, en busca de nous. Reprèn on era.
Ús: busca-obres.py [compositor ...]"""
import json,re,subprocess,sys,collections,urllib.parse,time,threading
from concurrent.futures import ThreadPoolExecutor
from obres import *; from valida import gris,parts; from cataleg import CERCA
B=A/"brut/obres"; ALB=A/"brut/albums"; B.mkdir(exist_ok=True); ALB.mkdir(exist_ok=True)
BROSSA=re.compile(r"relax|sleep|study|studying|baby|babies|\bspa\b|meditat|karaoke|chill|dinner|yoga|lullab|ringtone|music box|8.?bit|chiptune|synth|marimba|ukulele|for kids|f(?:ü|u)r kinder|for children|dormir|concentrat|reading|midi\b",re.I)
ARR=re.compile(r"\barr\b|\barr\.|arrang|transcri|excerpt|remix|\bedit\b|rehearsal|karaoke|abridged|version for|concerto version|para guitarra|accompaniment|minus one|play.?along|\bfor (guitar|saxophone|brass|accordion|harmonica|recorder quartet)",re.I)
BUIT=set("in no for and or the a of to op from de la le di du des da et y o major minor flat sharp piano voice with vol book orchestra chorus soloists version".split())
fallades=[0]; pany=threading.Lock()
def desa(f,t):
    """Escriptura atòmica: un tall o un restart mai no deixa un JSON a mitges"""
    import os; tmp=f.with_suffix(".tmp"); tmp.write_text(t); os.replace(tmp,f)
PAUSA=float(__import__("os").environ.get("PAUSA","6")); darrera=[0.]
def plega(codi,per):
    import os; print(per,time.strftime("%H:%M"),flush=True); os._exit(codi)
def yd(*a):
    """Una consulta cada PAUSA segons. Si YouTube demana parar, surt amb codi 3; si no hi ha xarxa, espera i surt amb 4."""
    for i in range(6):
        time.sleep(max(0,darrera[0]+PAUSA-time.time())); darrera[0]=time.time()
        try: r=subprocess.run(["yt-dlp",*a],capture_output=True,text=True,timeout=90)
        except subprocess.TimeoutExpired: time.sleep(60); continue
        if "Error 429" in r.stderr or ("not a bot" in r.stderr and '"description"' not in r.stdout): plega(3,"YouTube demana parar")
        if re.search(r"resolve|nodename|timed out|Connection|unreachable|URLError",r.stderr) and not r.stdout.strip(): time.sleep(60); continue
        return r.stdout
    plega(4,"Sense xarxa")
def clau(o):
    """Paraules que han de sortir al títol de la pista si no hi ha número de catàleg"""
    t=re.sub(r'"[^"]*"|\(.*?\)',"",o["en"]); t=re.split(r",(?! no)| for (?!the [Ll]eft)(?=\d|[a-z])|;",t)[0]
    p=net(re.sub(r'^\d+ ','',t)).split(); fort=[x for x in p if x not in BUIT and not x.isdigit()]
    return p,fort
def casa(o,t,nt):
    k={tuple(x) for x in o["cats"]}
    if k:
        mk=t["k"]
        for x in k:
            if x[0]=="op":
                if any(y[0]=="op" and y[1]==x[1] and (not x[2] or y[2]==x[2]) for y in mk): return True
            elif x in mk: return True
        if mk and {y[0] for y in mk}&{x[0] for x in k}: return False
    p,fort=o["cl"]
    if not fort: return False
    w=set(nt.split())
    gen=re.search(r" in [A-G]|no\. \d",o["en"])
    if k and not gen and len(" ".join(fort))<9: return False
    if not gen and len(fort)==1 and len(fort[0])<5: return False
    return (" "+" ".join(p)+" ") in (" "+nt+" ") if len(p)<4 else set(p)-{"the","and","for","of"}<=w
def grup(o,al):
    tr=al["p"]; m=[i for i,t in enumerate(tr) if casa(o,t,t["n"])]
    if not m: return None
    if o["gen"]=="Stage" and len(m)>3: return [tr[i] for i in m][:160]
    g=[[m[0]]]
    for a,b in zip(m,m[1:]): g[-1].append(b) if b==a+1 else g.append([b])
    x=max(g,key=len) if len(o["cats"])<3 else m; T=[tr[i] for i in x]
    rom=[re.search(r"(?:^|[:,\-–.] ?|\d )([IVX]{1,5})(?:\.| ?[-–:])",re.sub(r"Hob\.? ?[IVX]+\w*:\d+","",t["t"])) for t in T]; rom=[r[1] for r in rom if r]
    if rom and o["gen"]!="Stage":
        if rom[0]!="I" or len(T)==1: return None
        i1=[i for i,r in enumerate(rom) if r=="I"]
        if len(rom)==len(T) and len(i1)>1 and not (len(o["cats"])>1 or re.match(r"\d|.*s,? ",o["en"])): T=T[:i1[1]]
    return T
def fluix(o,g,al):
    """Només un fragment o un arranjament: serveix si no hi ha res més"""
    if (ARR.search(g[0]["t"]) or ARR.search(al["a"])) and not ARR.search(o["en"]): return "Arranjament."
    if o["gen"]=="Stage" and len(g)<4 and sum(t["s"] for t in g)<2400: return "Fragment."
    n=re.match(r"(\d+) ",o["en"])
    if n and len(g)<.6*int(n[1]) and sum(t["s"] for t in g)<240*int(n[1])*.6: return "Selecció."
    if len(g)==1 and g[0]["s"]<600 and re.search(r"\b(concerto|symphony|quartet|quintet|trio|sonata|suite)\b(?!.*\b(movement|fragment))",o["en"],re.I) and o["c"] not in("vivaldi","monteverdi","bach","handel") and re.search(r"major|minor|no\.",o["en"]): return "Fragment."
    return ""
def album(u):
    k=re.sub(r"\W","",u.split("=")[-1].split("/")[-1]); f=ALB/(k+".json")
    if f.exists(): d=json.loads(f.read_text())
    else:
        try: j=json.loads(yd("--flat-playlist","-J",u))
        except Exception: return None
        if not isinstance(j,dict): return None
        d=dict(id=k,a=(j.get("title") or "").replace("Album - ",""),p=[dict(id=e["id"],t=e.get("title") or "",s=e.get("duration") or 0,c=e.get("channel") or "") for e in j.get("entries",[]) if e])
        desa(f,json.dumps(d,ensure_ascii=False))
    for t in d["p"]: t["k"]=cats(t["t"]); t["n"]=net(t["t"])
    return d
def video(id):
    try: v=json.loads(yd("--skip-download","--ignore-no-formats-error","-J","https://www.youtube.com/watch?v="+id))
    except Exception: return None
    if v.get("playable_in_embed") is None and v.get("description"):
        # Sense dades del reproductor: es pregunta a l'oEmbed oficial (200 = es pot incrustar)
        try: v["playable_in_embed"]=urllib.request.urlopen("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v="+id,timeout=30).status==200
        except Exception: v["playable_in_embed"]=False
    return v
RECULLS={"llibre-vermell":r"llibre vermell|libre vermell|vermell de montserrat","las-huelgas":r"las huelgas|huelgas codex|codex huelgas|codice de las huelgas","cancionero-palacio":r"cancionero (?:musical )?de palacio","cancionero-medinaceli":r"medinaceli",
 "carmina-burana":r"carmina burana|codex buranus","calixtinus":r"calixtinus","montpeller":r"montpellier codex|codex montpellier|codex de montpellier|manuscrit de montpellier","bamberg":r"bamberg codex|codex bamberg|codex de bamberg",
 "fauvel":r"roman de fauvel","chantilly":r"chantilly codex|codex chantilly|manuscrit de chantilly|chantilly manuscript","faenza":r"faenza codex|codex faenza|codice faenza|codice di faenza",
 "cortona":r"laudario di cortona|laudario de cortona|cortona laudario","robertsbridge":r"robertsbridge",
 "florencia-pluteus":r"pluteus|magnus liber|florence manuscript|codex florence","wolfenbuttel-w1":r"wolfenbuttel (?:w ?1|677)\b|\bw1\b","wolfenbuttel-w2":r"wolfenbuttel (?:w ?2|1099)\b|\bw2\b","chansonnier-du-roi":r"chansonnier du roi|manuscrit du roi","squarcialupi":r"squarcialupi codex|codex squarcialupi|codice squarcialupi","reina":r"codex reina|reina codex|codice reina|manuscrit reina","ivrea":r"ivrea codex|codex ivrea|codice di ivrea|codex d ivrea","apt":r"manuscrit d apt|codex apt|apt manuscript|manuscrit apt","trento":r"trent codices|trent codex|codici di trento|codice di trento|trienter codices|codex trent","cordiforme":r"cordiforme","lochamer":r"lochamer|locheimer","glogauer":r"glogauer","buxheim":r"buxheim","colombina":r"colombina","upsala":r"cancionero de upp?sala|upp?sala songbook|villancicos de diversos autores","winchester-troper":r"winchester troper|winchester tropes","eton":r"eton choir ?book","mulliner":r"mulliner book","fitzwilliam":r"fitzwilliam virginal",
 "misteri-elx":r"misteri d ?elx|misterio de elche|mystere d elche|mystery of elche|festa d elx","cant-hispanic":r"mozarabic chant|chant mozarabe|canto mozarabe|misa mozarabe|messe mozarabe|mossarab|canto hispanico|chant hispanique|hispanic chant|liturgia hispana","cant-ambrosia":r"ambrosian chant|chant ambrosien|canto ambrosiano|eglise milanaise|rito ambrosiano","cant-beneventa":r"beneventan chant|chant beneventain|canto beneventano|cathedrale de benevento|beneventan","cant-roma-antic":r"old roman chant|chant vieux romain|vieux romain|eglise de rome|old roman liturgical|canto romano antico","cant-a-tenore":r"cantu a tenore|canto a tenore|tenores de |tenores di |tenore de |tenore di |polyphonies de sardaigne","paghjella":r"paghjell|paghiell","goigs":r"\bgoigs\b|\bgotxs\b|\bgoyts\b",
 "old-hall":r"old hall","specialnik":r"specialnik","sibilla":r"sibil|sibyl","gregoria":r"gregorian|gregorien|gregoriano|gregoria"}
RECULLS={k:re.compile(v) for k,v in RECULLS.items()}
muts=[0]
def prova(o,al,g,no):
    k=(al["id"],g[0]["id"])
    if k in no: return None
    v=video(g[0]["id"])
    muts[0]=0 if v and v.get('description') else muts[0]+1
    if muts[0]>=6: plega(3,'YouTube no dona fitxes')
    if not v: return None
    de=v.get("description") or ""; eco=EN[o["c"]]
    if not v.get("playable_in_embed") or "Provided to YouTube" not in de: no.add(k); return None
    L,art,rols=parts(de); comp=[net(b) for a,b in rols if "Composer" in a]
    ok=any(eco in x for x in comp) if comp else eco in net(" ".join(art)+" "+(L[1] if len(L)>1 else "")+" "+al["a"])
    if o["c"] in RECULLS: ok=RECULLS[o["c"]].search(net(al["a"]+" "+de)) is not None   # manuscrits: anònims, es reconeixen pel nom del recull
    if not ok and o["c"] in RECULLS and o.get("aut") and comp:   # peça amb autor que no és al catàleg: n'hi ha prou que el disc el doni com a compositor
        k_=net(o["aut"]); ok=any(k_ in x or (len(k_.split()[-1])>4 and k_.split()[-1] in x and k_.split()[0] in x) for x in comp)
    if ok and o["c"]=="carmina-burana" and "orff" in net(al["a"]+" "+de): ok=False   # la cantata d'Orff no és el manuscrit
    if ok and o["c"]=="bach" and comp and re.search(r"emanuel|christian bach|friedemann|christoph",comp[0]): ok=False
    if ok and o["c"]=="verdi" and "monteverdi" in net(" ".join(comp+art)+" "+al["a"]): ok=False
    if ok and o["c"]=="haydn" and comp and "michael" in comp[0]: ok=False
    if ok and not [a for a in art if eco not in net(a) and net(a)] and o["c"] not in("rakhmaninov","bartok","mompou","stravinski"): ok=False
    if not ok: no.add(k); return None
    return dict(album=al["a"],desc=de[:1800],pistes=[{x:t[x] for x in("id","t","s","c")} for t in g])
def compositor(c,obs):
    meus=[]; vistos=set(); no=set(); n=[0,0,0]; t0=time.time(); eco=EN[c]; F=A/f"brut/albums-{c}.json"
    def afegeix(u):
        if u in vistos: return None
        a=album(u); vistos.add(u)
        if fet_: desa(F,json.dumps(sorted(vistos)))
        if a and a["p"] and not BROSSA.search(a["a"]): meus.append(a); return a
    fet_=[]
    if F.exists():
        for u in json.loads(F.read_text()): afegeix(u)
    fet_.append(1)
    for o in obs:
        f=B/(o["id"]+".json")
        if f.exists() or any(tuple(x) in JA[c] for x in o['cats']): continue
        o["cl"]=clau(o); r=None; res=None
        def mira(als,maxim=3):
            q=[(a,g) for a in als for g in [grup(o,a)] if g]
            q.sort(key=lambda x:(eco not in net(x[0]["a"]),-min(len(x[1]),12)))
            for a,g in q[:maxim]:
                x=prova(o,a,g,no)
                if not x: continue
                q_=fluix(o,g,a)
                if q_: x['nota']=q_
                if q_ or gris(x): res_.append(x); continue
                return x
        res_=[]; r=mira(meus); de="cau"
        if not r:
            de="nou"; nom=re.sub(r'[";].*',"",o["en"])
            nc={"tchaikovsk":"tchaikovsky","mussorgsk":"mussorgsky","stravinsk":"stravinsky","rachmanin":"rachmaninoff","shostakovi":"shostakovich"}.get(eco,eco)
            nc=o.get("aut") or CERCA.get(c,nc)   # peces de recull amb autor: es cerca per l'autor
            cerca=lambda q:yd("--flat-playlist","--playlist-items","1-5","--print","%(url)s","https://music.youtube.com/search?q="+urllib.parse.quote(nc+" "+q)+"#albums").split()
            us=cerca(nom) or cerca(" ".join(o["cl"][0]))
            for u in us:
                a=afegeix(u)
                if a: r=mira([a])
                if r: break
            if not us: 
                n[2]+=1
        res_.sort(key=lambda x:(x.get('nota','')!='',x.get('nota')!='Selecció.',-len(x['pistes']))); r=r or (res_[0] if res_ else None)
        desa(f,json.dumps(r,ensure_ascii=False)); n[0 if r else 1]+=1
        if sum(n[:2])%25==0: desa(F,json.dumps(sorted(vistos))); print(f"{c} {sum(n[:2])}/{len(obs)} trobades {n[0]} discos {len(meus)} {time.time()-t0:.0f}s",flush=True)
    desa(F,json.dumps(sorted(vistos)))
    if sum(n): print(f"FET {c}: {n[0]} trobades, {n[1]} no, {n[2]} cerques buides, {len(meus)} discos, {time.time()-t0:.0f}s",flush=True)
JA={c:set() for c in EN}
for x in json.loads((A.parent/"dades.json").read_text())["obres"]:
    if not x.get("auto"):
        k=cats(re.sub("–","-",x["cat"])); JA[x["c"]]|={y for y in k if not(y[0]=="op" and not y[2] and x["c"] in("beethoven","haydn"))}
if __name__=="__main__":
    O=obres(); GRANS=["bach","mozart","vivaldi","schubert","handel","liszt","haydn","sibelius"]; petits=[c for c in sorted(O,key=lambda c:len(O[c])) if c not in GRANS]
    PR=A/"brut/prioritat.json"
    if PR.exists():   # ordre de prioritat.py: tandes de 500, dins de cada tanda agrupades per compositor
        P=json.loads(PR.read_text()); rang={i:n for n,(i,_) in enumerate(P)}
        for t in range(0,len(P),500):
            print("== tanda",t//500+1,"de",(len(P)+499)//500,time.strftime("%H:%M"),flush=True)
            per=collections.OrderedDict()
            for i,c in P[t:t+500]: per.setdefault(c,set()).add(i)
            for c,ids in per.items():
                if c in O: compositor(c,sorted([o for o in O[c] if o["id"] in ids],key=lambda o:rang[o["id"]]))
        print("TOT FET",flush=True); sys.exit(0)
    for tanda,cs,fil in(("conegudes",petits+GRANS,lambda o:o["imp"]>0),("resta dels compositors pendents",petits,lambda o:1),("resta dels grans",GRANS,lambda o:1)):
        print("==",tanda,time.strftime("%H:%M"),flush=True)
        for c in cs: compositor(c,[o for o in O[c] if fil(o)])
    print("TOT FET",flush=True)
