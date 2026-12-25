#!/usr/bin/env python3
"""Discos Diapason d'Or (brut/diapason.json, de diapason.py) a YouTube Music. Per cada guardó: una cerca d'àlbums, tria l'àlbum
de l'intèrpret guardonat i casa les pistes amb les obres dels seus compositors, amb les funcions de busca-obres.py.
Desa brut/obres-dor/<clau>.json = {dor, text, album, obres:{id obra: versió}} (també buit, per no repetir). Reprèn on era.
Sortida: 0 fet, 3 YouTube protesta, 4 sense xarxa (contracte de bucle.sh). --sec: sense consultes, només ensenya què faria."""
import json,re,sys,hashlib,importlib.util,pathlib,urllib.parse
A=pathlib.Path(__file__).parent
sp=importlib.util.spec_from_file_location("bo",A/"busca-obres.py"); bo=importlib.util.module_from_spec(sp); sp.loader.exec_module(bo)
from cataleg import net,EN
SEC="--sec" in sys.argv
D=A/"brut/obres-dor"; D.mkdir(exist_ok=True)
O=bo.obres()
SOROLL=set("cd dvd sacd lp vol volume oeuvres œuvres works integrale intégrale musique piano violon violoncelle orgue clavecin soprano baryton tenor ténor mezzo direction dir orchestre orchestra ensemble choeur quatuor quartet trio label".split())
SEGELLS=re.compile(r"\b(harmonia mundi|alpha|bis|erato|warner|decca|dg|deutsche grammophon|sony|naïve|naive|ricercar|ramée|ramee|mirare|aparté|aparte|chandos|hyperion|ecm|ondine|accent|glossa|cpo|linn|pentatone|virgin|emi|zig.?zag|ambroisie|evidence|la dolce volta|outhere|arcana|br.klassik|lso live|channel classics|challenge|naxos|onyx|signum|seulétoile|b records|château de versailles|cvs|alia vox|paraty|aeon|klarthe|indésens|fuga libera|audite|hänssler|orfeo|capriccio|myrios|avie|coviello|passacaille|cyprès)\b.*$",re.I)
def clau(x): return hashlib.sha1((x["dor"]+x["text"]).encode()).hexdigest()[:12]
GEN=set(net("""Symphonie Symphonies Sonate Sonates Messe Concerto Concertos Quatuor Quatuors Oeuvres Œuvres Airs Opéra Opera Prix Enregistrement
Intégrale Integrale Pièces Pieces Suites Suite Motets Cantates Lieder Mélodies Chansons Préludes Partitas Variations Livre Projet Cycle Production Archiv Classiques
Chaîne Festival Orchestre Orchestra Philharmonique Symphonique Ensemble Choeur Chœur Quatuor Trio Solistes Radio Live Vol Volume Jeune Talent Débuts Historique
Réédition Concerts Musique Baroque Vocal Instrumental Contemporain Contemporaine Piano Violon Violoncelle Orgue Clavecin Soprano Baryton Ténor Mezzo DVD CD
Diapason Dor Completes Complètes Intégrales Joue Dirige Artistes Incluent Les Le La Des Du De Et The And Of For In Jean Saint Sainte Mineur Majeur Opus Op No BWV""").split())
def parts(x):
    """(paraules d'intèrprets, consulta): noms propis del text que no són del compositor ni genèrics"""
    t=x["text"]
    cat=x.get("cat") or ""
    if cat and t.startswith(cat) and (re.search(r"musique|op[ée]ra|oratorio|piano|violon|violoncelle|concerto|lied|m[ée]lodie|r[ée]cital|baroque|contempor|chorale?|symphon|chambre|archives|historique|r[ée][ée]dition|jeune|d[ée]buts|artiste|soliste|clavecin|orgue|voix|instrumental|vocal|projet|choix|dvd|ancienne|m[ée]di[ée]vale|guitare|quatuor|mahler|prix",cat,re.I) or len(cat.split())>5):
        t=t[len(cat):].lstrip(" :–-")
    t=SEGELLS.sub("",re.sub(r"\(.*?\)|Ø.*$|\d+ CD.*$|«.*?»|\".*?\"","",t))
    noms=set(net(" ".join(EN[c] for c in x["c"])).split())|{"bach","js","jean","sebastien","johann","sebastian"}
    w=[]
    for p in re.findall(r"\b[A-ZÀ-Ý][\w’'-]+",t):
        n=net(p)
        if len(n)>2 and n not in GEN and n not in noms and not re.search(r"\d",n) and not any(n in m or m in n for m in noms): w.append(n)
    w=list(dict.fromkeys(w))
    return w, " ".join([EN[c] for c in x["c"][:2]]+w[:4])
def ordena(als,w):
    """Àlbums amb algun intèrpret al títol o als canals de les pistes, de més a menys coincidències"""
    r=[]
    for a in als:
        txt=net(a["a"]+" "+" ".join({t["c"] for t in a["p"]}))
        n=sum(1 for p in set(w) if re.search(r"\b"+re.escape(p)+r"\b",txt))
        if n: r.append((-n,len(r),a))
    return [a for _,_,a in sorted(r)]
from diapason_any import tard,limit,anys,cobertes
R=[x for x in json.loads((A/"brut/diapason.json").read_text()) if x.get("c")]
fet_q={}   # la mateixa consulta (un guardó que surt a les dues fonts) no es repeteix
fets=0
for x in R:
    f=D/(clau(x)+".json")
    if f.exists():
        r=json.loads(f.read_text())
        dolent=r.get("obres") and (tard(r.get("album"),r["obres"],x["dor"],x["text"]) or cobertes(x["text"],x["c"],r["obres"],O)==set())
        if not dolent and "motiu" in r: continue
        if not dolent and not r.get("obres"): continue
        if not dolent:   # fet abans del control d'obra: es retalla a les obres cobertes, sense tornar a cercar
            cob=cobertes(x["text"],x["c"],r["obres"],O)
            if cob: r["obres"]={k:r["obres"][k] for k in cob}
            r["motiu"]=None; bo.desa(f,json.dumps(r,ensure_ascii=False)); continue
        print("REFÉS (disc posterior al guardó)",x["dor"],r.get("album"),flush=True)
    w,q=parts(x)
    if SEC: print(x["dor"],x["c"],"→",q,"| intèrprets:",w[:6]); continue
    if q in fet_q: bo.desa(f,json.dumps(dict(fet_q[q],dor=x["dor"],text=x["text"],font=x["font"]),ensure_ascii=False)); continue
    if len(w)<1: bo.desa(f,json.dumps(dict(dor=x["dor"],text=x["text"],font=x["font"],album=None,obres={},nota="sense intèrpret"),ensure_ascii=False)); continue
    us=bo.yd("--flat-playlist","--playlist-items","1-4","--print","%(url)s","https://music.youtube.com/search?q="+urllib.parse.quote(q)+"#albums").split()
    als=[a for u in us[:3] for a in [bo.album(u)] if a and a["p"] and not bo.BROSSA.search(a["a"])]
    res={}; al=None; L=limit(x["dor"]); motiu="sense disc" if not als else "sense intèrpret al disc"
    prim=lambda o:cobertes(x["text"],x["c"],{o["id"]:1},O)!=set()   # primer les obres que anomena el guardó
    for al in ordena(als,w):
        if any(int(y)>L for y in re.findall(r"\b(20\d\d|19\d\d)\b",al["a"])): motiu="any"; continue
        res={}; no=set(); intents=0
        for c in x["c"]:
            for o in sorted(O.get(c,[]),key=lambda o:not prim(o)):
                if intents>=12: break
                o["cl"]=bo.clau(o); g=bo.grup(o,al)
                if not g: continue
                intents+=1; v=bo.prova(o,al,g,no)
                if v and not bo.fluix(o,g,al):
                    res[o["id"]]=v
                    if tard(al["a"],{0:v},x["dor"],x["text"]): res={}; break
            else: continue
            break
        if not res: motiu="any" if intents else "cap obra casada"; continue
        if tard(al["a"],res,x["dor"],x["text"]): motiu="any"; res={}; continue
        cob=cobertes(x["text"],x["c"],res,O)
        if cob is not None and not cob: motiu="obra"; res={}; continue
        if cob: res={k:res[k] for k in cob}
        motiu=None; break
    if not res: al=None
    bo.desa(f,json.dumps(dict(dor=x["dor"],text=x["text"],font=x["font"],album=al["a"] if al else None,obres=res,motiu=motiu),ensure_ascii=False))
    fet_q[q]=dict(album=al["a"] if al else None,obres=res,motiu=motiu); fets+=1; print("DOR",x["dor"],x["c"],"→",(al or {}).get("a"),"|",len(res),"obres",flush=True)
import collections
st=collections.Counter()
for g in D.glob("*.json"):
    r=json.loads(g.read_text()); st["vàlids" if r.get("obres") else "descartats per "+r["motiu"] if r.get("motiu") in("any","obra") else "sense disc"]+=1
print("DOR fet",fets,"| recompte:",dict(st),flush=True); sys.exit(0)
