"""Graella de la ràdio de clàssica (/radio). Mateix model que historia.allr.cat/radio: emissió contínua simulada.

  python3 scripts/radio-graella.py          refà radio/pistes.json i comprova que tot el que hi ha programat existeix
  python3 scripts/radio-graella.py --nova   sorteja una graella nova → radio/graella.json; respecta el que sona i les 24 h següents
  python3 scripts/radio-graella.py --prova  sorteja sense desar res (per veure el recompte)

radio/graella.json = {"inici": segons UNIX, "versions": [[obra_id, versio_id], ...], "items": [[n, segons], ...]}
  n és l'índex dins «versions». La llista es repeteix des d'«inici»; cada navegador calcula què sona amb l'hora:
  posició = (ara - inici) % suma(segons).
  «segons» = durada de totes les pistes + PAUSA (els darrers PAUSA segons de cada entrada són silenci).
radio/pistes.json = {obra_id: {versio_id: [[video_id, segons, m, nom], ...]}}   només les versions programades, pistes en ordre.
  Per saltar al punt exacte: es resten les durades de les pistes fins que el residu cau dins d'una; aquell residu és el segon d'inici del vídeo.
  versio_id és l'«id» de la gravació a dades.json (si n'hi ha dues d'iguals dins la mateixa obra, la segona porta «~2»).
  m = índex del moviment dins «movs» de l'obra (o null): el nom del moviment no depèn de l'ordre.
  nom = títol net de la pista (sense compositor, obra ni catàleg); "" si la versió és d'una sola pista. Serveix quan l'obra no té movs.
radio/obres.json = {"obres": {obra_id: {titol, cat, any, movs:[...], c, v: {versio_id: {interp:[[nom, rol],...], segell, any, dor}}}},
                    "compositors": {id: {nom, curt, neix, mor, etapa}}}   només el que hi ha programat; dor = "AAAA-MM", "AAAAA" o "".
radio/tros/index.json = {"inici", "cicle": segons d'una volta, "trossos": [[t0, t1, "tros/NN.json"], ...]}  t0/t1 = segons des del començament de la volta.
radio/tros/NN.json = {"t0", "items": [[obra_id, versio_id, segons], ...], "pistes", "obres", "compositors"}  (mateixos formats, només d'aquell tros de 7 dies (TROS))
  La pàgina pot llegir només index.json + el tros que toca: posició = (ara - inici) % cicle; el tros amb t0 <= posició < t1; dins, es resten els segons des de t0.
radio/cataleg.json (ràdio a mida, sorteig al navegador) = {"camps": [...], "np": 64, "obres": [[compositor (índex a «compositors»),
    genere (índex a «generes»), ins (índexs a «instruments»), durada mitjana de les versions en s, dor 0/1, any o null], ...],
    "k": [clau curta per fila, paral·lela a «obres»: crc32 de l'obra_id en base 36; estable entre builds, per desar «ja ha sonat»].
    La posició n de la fila és la clau de l'obra a la ràdio a mida (canvia a cada build: no es pot desar a l'usuari; per a enllaços, «id» de la fitxa).
    "compositors": [[id, nom, curt, neix, mor, etapa, territori (índex a «territoris»), dona 0/1], ...], "generes": [...], "instruments": [...], "territoris": [...], "etapes": [...]}
  Totes les obres emissibles (mateixos criteris que la graella). Etapa i territori de l'obra = els del compositor (fora de la fila per pes). Instruments i territoris són les llistes de dades.json (les de l'arxiu).
radio/p/NN.json = {"pistes": {"n": {versio_id: [[video_id, segons, m, nom], ...]}}, "obres": {"n": fitxa + "id" (obra_id) + "k" (clau curta)}, "compositors": {...}}
  Totes les versions vàlides de cada obra; NN = n % np (dos dígits).
radio/falten.json = versions que es podrien emetre però sense durada d'alguna pista (perquè el NAS les mesuri).

Criteris (encàrrec de l'Albert, 2026-12-24):
- Només versions de YouTube (font «yt»: totes han passat «Provided to YouTube» i incrustable a la cerca), cada pista amb durada.
  Obra sencera: fora les versions amb nota de fragment, selecció o arranjament, i les que no tenen tots els moviments de l'obra.
- Durada de l'obra 3–90 min (DURADA); cap òpera.
- Quotes de temps per època (QUOTA). Si una època no té cap obra lliure, aquell tros es reparteix entre les altres.
- Cap obra repetida abans de 30 dies (DESCANS); mai dues obres seguides del mateix compositor.
- Les versions d'una obra s'alternen entre passades; les Diapason d'Or surten primer i dues vegades a la roda (prioritat suau).
- La graella dura fins que han sonat totes les obres (i com a mínim DIES); en tornar a començar també es compleixen DESCANS i el compositor.
"""
import os,json,random,re,sys,time,collections,pathlib,zlib
A=pathlib.Path(__file__).resolve().parent.parent; R=A/os.environ.get("RADIO_DIR","radio")   # RADIO_DIR=radio-anonim per provar el format Anònim sense tocar la ràdio
QUOTA={"medieval":.05,"renaixement":.12,"barroc":.20,"classicisme":.15,"romanticisme":.20,"tarda":.13,"segle-xx":.15}
DIES=0; TROS=7*86400; NP=64; DESCANS=30*86400; DURADA=(3*60,90*60); PAUSA=4
FORA_NOTA=re.compile(r"fragment|selecci|arranjament|hi falta|els tres moviments|^suite\.|orquestraci|versió per a|original per a",re.I)

def nom_pista(t,o):
    """Nom del moviment a partir del títol de la pista: «Cantata BWV 124: II. Recitativo» → «II. Recitativo»"""
    t=re.sub(r"\s*[\(\[](?:live|\d{4}\b[^)\]]*remaster[^)\]]*|remaster[^)\]]*|digitally remastered|bonus track)[\)\]]","",t,flags=re.I).strip()
    if ": " in t: t=t.split(": ")[-1] if not re.match(r"^[IVXLC]+\.?$|^\d+\.?$",t.split(": ")[-1].strip()) else t.split(": ",1)[1]
    elif " - " in t and t.split(" - ",1)[1].count(")")<=t.split(" - ",1)[1].count("("): t=t.split(" - ",1)[1]
    t=re.sub(r"\s*\[[^\]]*\]","",t)                                  # [2 Boys], [Allegro]...
    t=re.sub(r"\s*\((?:[^()]*\b(?:boys?|soprano|sopranos|alto|altos|contralto|counter-?tenor|tenor|tenors|bass|baritone|bariton|mezzo|choir|chorus|chor|coro|choeur|"
             r"live|remaster\w*|version|versión|bonus|excerpt)\b[^()]*)\)","",t,flags=re.I)
    t=re.sub(r"\s*[\[(][^\])]*$","",t)                                 # claudàtor o parèntesi obert i tallat
    t=re.sub(r"^([^()]*)\)","\\1",t)                                     # tancament sense obertura
    t=t.strip(" -–,;:")
    Q={'"':'"',"“":"”","«":"»","„":"“"}
    if t[:1] in Q:   # cometes d'obertura: es treuen amb la de tancament, si n'hi ha
        j=t.find(Q[t[0]],1); t=(t[1:j]+t[j+1:] if j>0 else t[1:]).strip()
    t=re.sub(r'\s+"$',"",t).strip()
    if t.count('"')%2: t+='…"'          # títol tallat a la font: es tanca la cita
    return t

d=json.loads((A/"dades.json").read_text())
if os.environ.get("ANONIM","1")=="1":   # format Anònim (com particio.py): reculls → compositor «anonim», etapa a l'obra
    sys.path.insert(0,str(A/"scripts")); import particio; d=particio.anonim(d)
ALIAS=d.get("alias") or {}   # obres ajuntades a l'obra del seu autor: la graella vella hi apunta
C={c["id"]:c for c in d["compositors"]}
obres={}; falten={}; exc=collections.Counter()
for o in d["obres"]:
    if not o["grav"]: continue
    if o["genere"]=="Òpera": exc["òpera"]+=1; continue
    e=o.get("e") or C.get(o["c"],{}).get("e")   # les obres d'Anònim porten l'etapa a l'obra
    if e not in QUOTA: exc["època desconeguda"]+=1; continue
    vs=[]; vist=collections.Counter(); motiu=None
    movs=o["movs"] if isinstance(o.get("movs"),list) else []
    for g in o["grav"]:
        vist[g["id"]]+=1; vid=g["id"]+("~%d"%vist[g["id"]] if vist[g["id"]]>1 else "")
        if g.get("font")!="yt": motiu=motiu or "no és de YouTube"; continue
        if FORA_NOTA.search(g.get("nota") or ""): motiu=motiu or "fragment o arranjament"; continue
        P=g["pistes"]
        if any(not p.get("v") for p in P): motiu=motiu or "pista sense vídeo"; continue
        if len(movs)>1 and {p.get("m") for p in P}!=set(range(len(movs))): motiu=motiu or "falten moviments"; continue
        if any(not p.get("s") for p in P): falten.setdefault(o["id"],[]).append(vid); motiu=motiu or "sense durada"; continue
        s=sum(p["s"] for p in P)
        if not DURADA[0]<=s<=DURADA[1]: motiu=motiu or ("massa curta" if s<DURADA[0] else "massa llarga"); continue
        vs.append(dict(id=vid,s=s,dor=g.get("dor") or "",p=[[p["v"],p["s"],p.get("m"),nom_pista(p.get("t") or "",o) if len(P)>1 else ""] for p in P],g=g))
    vs0=[v for v in vs if not v["g"].get("igual")]   # una reedició del mateix enregistrament no entra al sorteig (si ja era programada, sona)
    if not vs0: exc[motiu or ("reedició d'una altra versió" if vs else "sense versió")]+=1; continue
    roda=[v for v in vs0 if v["dor"]]+vs0   # Diapason d'Or primer i dues vegades
    obres[o["id"]]=dict(id=o["id"],c=o["c"],e=e,vs={v["id"]:v for v in vs},roda=roda,o=o)

def sorteja(fixos,T=0,pri=None):
    """fixos: [[obra,versio,seg]] que ja sonen; continua fins a DIES i fins que han sonat totes les obres"""
    import heapq
    cops=collections.Counter(); emes=collections.Counter(); out=list(fixos); total=0; ult=None; espera=[]
    for i,v,s in fixos:
        cops[i]+=1; emes[obres[i]["e"] if i in obres else "?"]+=s; total+=s; ult=obres.get(i,{}).get("c")
        if i in obres: heapq.heappush(espera,(total+DESCANS,i))
    fix={i for i,_,_ in fixos}
    nou={k:[i for i,o in obres.items() if o["e"]==k and i not in fix] for k in QUOTA}   # encara no han sonat
    vell={k:[] for k in QUOTA}                                                     # ja han sonat i han passat el descans
    for L in nou.values(): random.shuffle(L)
    buits=collections.Counter()
    def treu(L):
        """una a l'atzar que no sigui del compositor d'abans (o None)"""
        for _ in range(30):
            if not L: return None
            j=random.randrange(len(L))
            if obres[L[j]]["c"]!=ult and pot(L[j]): L[j],L[-1]=L[-1],L[j]; return L.pop()
        return None
    pri=pri or {}; primer=obres.get((fixos or [[None]])[0][0],{}).get("c")
    def pot(i):   # en tornar a començar, la primera passada d'aquesta obra (pri) ha de quedar a DESCANS
        return i not in pri or total+obres[i]["roda"][0]["s"]+PAUSA<=T+pri[i]-DESCANS
    while total<max(DIES*86400,T) or any(nou.values()) or (out and obres.get(out[-1][0],{}).get("c")==(primer or obres[out[0][0]]["c"])):
        while espera and espera[0][0]<=total: _,i=heapq.heappop(espera); vell[obres[i]["e"]].append(i)
        def deute(k): return (QUOTA[k]*total-emes[k])/QUOTA[k]+random.random()
        i=None
        for k in sorted(QUOTA,key=deute,reverse=True):
            i=treu(nou[k]) or treu(vell[k])
            if i: break
            buits[k]+=1
        if not i:   # res lliure enlloc: s'avança fins que se n'allibera una
            total=espera[0][0]; continue
        o=obres[i]; v=o["roda"][cops[i]%len(o["roda"])]
        s=v["s"]+PAUSA; out.append([i,v["id"],s]); emes[o["e"]]+=s; total+=s; ult=o["c"]; cops[i]+=1
        heapq.heappush(espera,(total+DESCANS,i))
    return out,buits

def recompte(items,buits=None):
    s=sum(x[2] for x in items); h=collections.Counter()
    for i,_,t in items: h[obres[i]["e"] if i in obres else "?"]+=t
    print(f"Graella: {len(items)} emissions, {s/3600:.0f} h ({s/86400:.0f} dies), {len({x[0] for x in items})} obres diferents de {len(obres)} emissibles")
    for k in QUOTA:
        n=len([o for o in obres.values() if o['e']==k]); hh=sum(min(v['s'] for v in o['vs'].values()) for o in obres.values() if o['e']==k)/3600
        print(f"  {k}: {100*h[k]/s:.1f} % (quota {100*QUOTA[k]:.0f} %) · {n} obres, {hh:.0f} h d'una passada"+(f" · sense obra lliure {buits[k]} cops" if buits and buits[k] else ""))
    print("Excloses:",dict(exc.most_common()))
    print("Versions sense durada (radio/falten.json):",sum(map(len,falten.values())))

def fitxa(i,vids):
    o=obres[i]["o"]; c=C[o["c"]]
    return dict(titol=o["titol"],cat=o.get("cat") or "",any=o.get("any") or "",movs=o["movs"] if isinstance(o.get("movs"),list) else [],
                c=o["c"],v={v:dict(interp=[[x["nom"],x.get("rol") or ""] for x in obres[i]["vs"][v]["g"].get("interp") or []],
                                  segell=obres[i]["vs"][v]["g"].get("segell") or "",any=obres[i]["vs"][v]["g"].get("any") or "",dor=obres[i]["vs"][v]["dor"]) for v in sorted(vids)})
def comp(cs): return {c:dict(nom=C[c]["nom"],curt=C[c]["curt"],neix=C[c].get("neix") or "",mor=C[c].get("mor") or "",etapa=C[c]["e"]) for c in sorted(cs)}
def clau(i):
    """Clau curta i estable de l'obra (no canvia entre builds): crc32 de l'obra_id en base 36"""
    n=zlib.crc32(i.encode()); r=""
    while n: n,x=divmod(n,36); r="0123456789abcdefghijklmnopqrstuvwxyz"[x]+r
    return r or "0"
QI={e:k for k,e in enumerate(QUOTA)}
RCL=d.get("reculls") or []; RI={r["id"]:k for k,r in enumerate(RCL)}
def cua(o):
    "Camps opcionals del final: etapa i territori si no són els del compositor (obres d'Anònim, els del recull), i recull"
    r=(o["o"].get("recull") or {}).get("id"); rr=RCL[RI[r]] if r in RI else None
    t=rr["t"] if rr and o["c"]=="anonim" and rr.get("t") is not None else None
    x=[QI[o["e"]] if o["e"]!=C[o["c"]].get("e") else None,t,RI.get(r)]
    while x and x[-1] is None: x.pop()
    return x
def a_mida(dump):
    """Ràdio a mida: catàleg de totes les obres emissibles + fitxes repartides en NP fitxers"""
    G=sorted({o["o"]["genere"] for o in obres.values()}); gi={g:k for k,g in enumerate(G)}
    files=collections.defaultdict(lambda:dict(pistes={},obres={}))
    files_c=collections.defaultdict(set); rows=[]
    cs=sorted({o["c"] for o in obres.values()}); ci={c:k for k,c in enumerate(cs)}
    for n,(i,o) in enumerate(sorted(obres.items())):
        x=o["o"]; vs=o["vs"]; m=re.match(r"\d{3,4}",str(x.get("any") or "")); k=n%NP
        rows.append([ci[o["c"]],gi[x["genere"]],x.get("ins") or [],round(sum(v["s"] for v in vs.values())/len(vs)),
                     int(any(v["dor"] for v in vs.values())),int(m[0]) if m else None]+cua(o))
        f=files[k]; f["pistes"][str(n)]={v:vs[v]["p"] for v in vs}; f["obres"][str(n)]=dict(fitxa(i,vs.keys()),id=i,k=clau(i)); files_c[k].add(o["c"])
    K=[clau(i) for i in sorted(obres)]
    if len(set(K))!=len(K): raise SystemExit("Claus curtes repetides: cal allargar clau()")
    dump(R/"cataleg.json",dict(k=K,camps=["compositor","genere","ins","durada","dor","any","etapa","territori","recull"],np=NP,obres=rows,
         compositors=[[c,C[c]["nom"],C[c]["curt"],C[c].get("neix") or "",C[c].get("mor") or "",C[c]["e"],C[c].get("t"),1 if C[c].get("dona") else 0] for c in cs],
         reculls=[[r["id"],r["nom"]] for r in RCL],generes=G,instruments=d["instruments"],territoris=d["territoris"],etapes=list(QUOTA)))
    P=R/"p"; P.mkdir(exist_ok=True)
    for f in P.glob("*.json"): f.unlink()
    for k,f in files.items(): dump(P/f"{k:02d}.json",dict(f,compositors=comp(files_c[k])))

def desa_pistes(items,inici=None):
    P={}; U=collections.defaultdict(set)
    for i,v,_ in items:
        if i not in obres or v not in obres[i]["vs"]: raise SystemExit(f"Programada i ja no és a les dades (o ja no es pot emetre): {i} / {v}")
        P.setdefault(i,{})[v]=obres[i]["vs"][v]["p"]; U[i].add(v)
    dump=lambda f,x:f.write_text(json.dumps(x,ensure_ascii=False,separators=(",",":")))
    dump(R/"pistes.json",P)
    dump(R/"obres.json",dict(obres={i:fitxa(i,U[i]) for i in U},compositors=comp({obres[i]["c"] for i in U})))
    (R/"falten.json").write_text(json.dumps(falten,ensure_ascii=False,indent=0))
    a_mida(dump)
    # Per trossos de TROS (7 dies): cada tros del cicle porta tot el que la pàgina necessita (no cal baixar res més)
    if inici is None: return
    M=R/"tros"; M.mkdir(exist_ok=True)
    for f in M.glob("*.json"): f.unlink()
    cicle=sum(x[2] for x in items); T=[]; t=0; k=0; tros=[]
    def tanca(t0,tros,k):
        u=collections.defaultdict(set)
        for i,v,_ in tros: u[i].add(v)
        dump(M/f"{k:02d}.json",dict(t0=t0,items=tros,pistes={i:{v:P[i][v] for v in u[i]} for i in u},obres={i:fitxa(i,u[i]) for i in u},compositors=comp({obres[i]["c"] for i in u})))
        T.append([t0,t0+sum(x[2] for x in tros),f"tros/{k:02d}.json"])
    t0=0
    for x in items:
        if t-t0>=TROS: tanca(t0,tros,k); k+=1; t0=t; tros=[]
        tros.append(x); t+=x[2]
    tanca(t0,tros,k)
    dump(M/"index.json",dict(inici=inici,cicle=cicle,trossos=T))

R.mkdir(exist_ok=True); g=R/"graella.json"
def llegeix():
    G=json.loads(g.read_text()); V=G["versions"]; G["items"]=[[ALIAS.get(V[k][0],V[k][0]),V[k][1],t] for k,t in G["items"]]; return G
if "--nova" in sys.argv or "--prova" in sys.argv:
    ara=int(time.time()); inici=ara; conserva=[]
    if g.exists():
        G=llegeix(); cicle=sum(x[2] for x in G["items"]); t=ara-((ara-G["inici"])%cicle); i=0
        while t+G["items"][i][2]<=ara: t+=G["items"][i][2]; i+=1
        inici=t
        while t<ara+86400: conserva.append(G["items"][i]); t+=G["items"][i][2]; i=(i+1)%len(G["items"])
    random.seed(ara); it1,_=sorteja(conserva); T=sum(x[2] for x in it1)
    pri={}; t=0
    for i,_,x in it1:
        if t>DESCANS: break
        pri.setdefault(i,t); t+=x
    random.seed(ara); items,buits=sorteja(conserva,T,pri); recompte(items,buits)
    if "--nova" in sys.argv:
        desa_pistes(items,inici)
        V=sorted({(i,v) for i,v,_ in items}); n={x:k for k,x in enumerate(V)}
        g.write_text(json.dumps(dict(inici=inici,versions=V,items=[[n[(i,v)],t] for i,v,t in items]),ensure_ascii=False,separators=(",",":")))
else:
    if not g.exists(): raise SystemExit("No hi ha graella: --nova")
    G=llegeix(); desa_pistes(G["items"],G["inici"]); recompte(G["items"])
