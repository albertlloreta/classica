#!/usr/bin/env python3
"""Cerca inversa per intèrpret: el canal oficial a YouTube (artista o «Topic»), la pestanya Releases, cada àlbum.
Les pistes que casen amb obres nostres (grup/prova/fluix de busca-obres.py) es desen com a versions; les que no, com a obres proposades.
brut/interprets/<slug>/canal.json, albums.json, <àlbum>.json = {album,u,any,obres:{id: versió},proposades:[...]}. Mai trepitja res. Reprèn on era.
Sortida: 0 fet, 3 YouTube protesta, 4 sense xarxa (contracte de bucle.sh). --sec: sense consultes, només ensenya què faria."""
from ferm import ferm,unics,neta,peces_ok,CORS_GREG,GREG_MES
import json,re,sys,importlib.util,pathlib,urllib.parse,collections
A=pathlib.Path(__file__).parent
sp=importlib.util.spec_from_file_location("bo",A/"busca-obres.py"); bo=importlib.util.module_from_spec(sp); sp.loader.exec_module(bo)
from cataleg import net,EN,slug,REFA_NOM
SEC="--sec" in sys.argv
HILDEGARD=["Anonymous 4","Oxford Camerata","Ensemble für frühe Musik Augsburg","Vox Animae"]   # 2026-12-25, amb prioritat
INTERPRETS=HILDEGARD+["Jordi Savall","Hespèrion XXI","La Capella Reial de Catalunya","Le Concert des Nations","The Tallis Scholars","The Hilliard Ensemble",
 "Huelgas Ensemble","Gothic Voices","The Orlando Consort","Sequentia","Stile Antico","Graindelavoix","La Colombina","Capella de Ministrers","Cor de Cambra del Palau de la Música Catalana"]+sorted(CORS_GREG)
D=A/"brut/interprets"; D.mkdir(exist_ok=True)
O=bo.obres(); DD=json.loads((A.parent/"dades.json").read_text()); cm={c["id"]:c for c in DD["compositors"]}
# Noms dels compositors i dels manuscrits en diverses llengües (els de diapason.py)
WN=json.loads((A/"brut/noms-compositors.json").read_text()) if (A/"brut/noms-compositors.json").exists() else {}
NOMS=collections.defaultdict(set)
for c in DD["compositors"]:
    for n in {EN.get(c["id"],""),net(c.get("curt",""))}:   # cognoms
        if len(n)>4 and not c.get("recull"): NOMS[n].add(c["id"])
    for n in {net(c["nom"])}|{net(l) for l in WN.get(c.get("wd"),[]) if "," not in l}:   # noms complets (no «Cognom, Nom»)
        if len(n)>4 and (len(n.split())>1 or c.get("recull")): NOMS[n].add(c["id"])
AMB={k for k,v in NOMS.items() if len(v)>1}
DEF={"schumann":"schumann","mendelssohn":"mendelssohn","scarlatti":"scarlatti","marcello":"marcello","strauss":"strauss"}   # homònims: el principal, tret que el títol digui una altra cosa
QUAL=[(r" fanny | hensel ","fanny-mendelssohn","mendelssohn"),(r" clara ","clara-schumann","schumann"),(r" alessandro scarlatti ","alessandro-scarlatti","scarlatti"),(r" alessandro marcello ","alessandro-marcello","marcello"),
      (r" johann strauss| j strauss| strauss ii | strauss jr| walzer| polka","johann-strauss-fill","strauss")]
for c,ps in bo.RECULLS.items(): pass
def compositors(t,titol=False):
    """Compositors que anomena un títol; amb titol=True (el de l'àlbum), si no n'anomena cap, també pel nom d'una obra del catàleg"""
    T=t; t=" "+net(t.replace("æ","ae").replace("œ","oe"))+" "
    r={c for n,ids in NOMS.items() if n not in AMB and (" "+n+" ") in t for c in ids}
    for n,c in DEF.items():
        if (" "+n+" ") in t: r.add(c)
    for q,c,d in QUAL:
        if re.search(q,t) and d in r: r.discard(d); r.add(c)
    r|={c for c,rx in bo.RECULLS.items() if rx.search(t)}
    if not r and titol:   # cap compositor al títol de l'àlbum: obres del catàleg amb aquest títol
        lat=lambda x:re.sub(r"v(?=[mnst]\b)|(?<=[aeiou])v(?=[aeiou])","u",x)   # llatí: Officivm → Officium
        k=" "+lat(bo.net(re.sub(r"\(.*?\)","",T).replace("æ","ae").replace("Æ","Ae").replace("œ","oe")))+" "
        r|={c for c,L in O.items() for o in L for e in [lat(bo.net(re.sub(r"\(.*?\)|,.*","",o["en"])).strip())] if len(e)>12 and (" "+e+" ") in k}
    if re.search(r" bach ",t) and not re.search(r" (?:c p e|carl philipp emanuel|j c|johann christian|w f|wilhelm friedemann) bach ",t): r.add("bach")
    return sorted(r)
def prova_r(o,al,g,no):
    """prova() de busca-obres, però diu per què falla (per al log i per revisar)"""
    v=bo.prova(o,al,g,no)
    if v: return v,""
    k=(al["id"],g[0]["id"])
    return None,("fitxa no vàlida (sense «Provided to YouTube», no incrustable o sense el compositor als crèdits)" if k in no else "sense fitxa")
def canal(nom):
    """El canal oficial: un resultat de canal amb el mateix nom (o «Nom - Topic»)"""
    f=D/slug(nom)/"canal.json"
    if f.exists(): return json.loads(f.read_text())
    out=bo.yd("--flat-playlist","--playlist-items","1-8","--print","%(url)s\t%(title)s\t%(channel_follower_count)s",
              "https://www.youtube.com/results?search_query="+urllib.parse.quote(nom)+"&sp=EgIQAg%3D%3D")
    best=None
    for l in out.splitlines():
        u,t,*_=l.split("\t")+["",""]
        if net(re.sub(r" - topic$","",t,flags=re.I))==net(nom) or net(re.sub(r"^the ","",t,flags=re.I))==net(re.sub(r"^the ","",nom,flags=re.I)):
            best=dict(u=u,t=t,topic=t.lower().endswith("topic")); break
    r=best or {}; f.parent.mkdir(exist_ok=True); bo.desa(f,json.dumps(r,ensure_ascii=False)); return r
def albums(nom,ca):
    """Àlbums de l'intèrpret: /releases del canal; si no n'hi ha (els «Topic» sovint no en tenen), les llistes d'àlbum
    (OLAK5uy_) de /playlists; si encara en surten pocs, la cerca d'àlbums de YouTube Music («font: cerca», es filtra pel canal de les pistes).
    Una llista buida d'una versió anterior no compta com a feta: es torna a provar (marca albums-v2)."""
    f=D/slug(nom)/"albums.json"; m=D/slug(nom)/"albums-v2"
    if f.exists() and (json.loads(f.read_text()) or m.exists()): return json.loads(f.read_text())
    L=[]; vist=set()
    def suma(out,font,nomes_olak=False):
        for l in out.splitlines():
            u,t,*_=l.split("\t")+[""]
            k=u.split("list=")[-1]
            if not u.strip() or k in vist or (nomes_olak and "OLAK5uy_" not in u): continue
            vist.add(k); L.append(dict(u=u,t=t,font=font))
    if ca:
        suma(bo.yd("--flat-playlist","--print","%(url)s\t%(title)s",ca["u"].rstrip("/")+"/releases"),"releases")
        if not L: suma(bo.yd("--flat-playlist","--print","%(url)s\t%(title)s",ca["u"].rstrip("/")+"/playlists"),"playlists",True)
    if len(L)<5:
        suma(bo.yd("--flat-playlist","--playlist-items","1-60","--print","%(url)s\t%(title)s","https://music.youtube.com/search?q="+urllib.parse.quote(nom)+"#albums"),"cerca")
    f.parent.mkdir(exist_ok=True); bo.desa(f,json.dumps(L,ensure_ascii=False)); m.touch(); return L
def meu(nom,al):
    """Un àlbum trobat per cerca és de l'intèrpret si alguna pista ve del seu canal (o del seu «Topic»)"""
    n=net(re.sub(r"^the ","",nom,flags=re.I))
    return any(n in net(t.get("c") or "") for t in al["p"])
def proposa(al,res,cs):
    """Pistes que no han casat, agrupades per obra: el prefix abans de «:» o « - » (moviments d'una missa → una obra)"""
    usades={t["id"] for v in res.values() for t in v["pistes"]}; G=collections.OrderedDict()
    for t in al["p"]:
        if t["id"] in usades: continue
        tit=re.sub(r"\s*\((?:live|remaster\w*|\d{4}).*?\)","",t["t"],flags=re.I)
        cap=re.split(r":\s+| - (?=[IVX]+\.|\d+\.|[A-Z])",tit,maxsplit=1)[0].strip()
        G.setdefault(cap,[]).append(dict(id=t["id"],t=t["t"],s=t["s"]))
    return [dict(titol=k,c=compositors(k) or cs or [],pistes=v) for k,v in G.items()]
def peces(al):
    """Peces d'un disc de manuscrit: títol net i número del recull (CLH 12, LV 3...) si la pista el porta"""
    r=[]
    for n,t in enumerate(al["p"]):
        tt=re.sub(r"^[^:]{3,60}:\s*(?:[IVXLC]+\.|\d+\.)?\s*","",t["t"]).strip()
        num=re.search(r"\b(CLH|LV|CMP|OH)\.? ?(\d+\w?)\b",t["t"])
        tt=re.sub(r"\s*\((?:[^()]*\b(?:CLH|LV|CMP|OH)\b[^()]*|prose[^()]*|conductus[^()]*|motet[^()]*)\)","",tt,flags=re.I).strip(" -–")
        r.append(dict(ordre=n+1,titol=tt,num=(num[1]+" "+num[2]) if num else "",id=t["id"],s=t["s"]))
    return r
fets=0; GR0=bo.RECULLS["gregoria"]; GRX=re.compile(GR0.pattern+GREG_MES)
for nom in INTERPRETS:
    bo.RECULLS["gregoria"]=GRX if nom in CORS_GREG else GR0   # mots clau de més només per als cors de gregorià
    if SEC:
        print(nom,"→",slug(nom),"| compositors de prova:",compositors("Llibre Vermell de Montserrat - Cantigas de Santa Maria (Alfonso X) · Dufay: Missa"),flush=True); continue
    ca=canal(nom)
    if not ca: print("SENSE CANAL",nom,"(es prova la cerca d'àlbums)",flush=True)
    for x in albums(nom,ca):
        k=re.sub(r"\W","",x["u"].split("list=")[-1])[-40:]; f=D/slug(nom)/(k+".json")
        if f.exists():
            r=json.loads(f.read_text())
            # Hildegarda: fins al 2026-12-25 els crèdits «Hildegard von Bingen» no casaven (eco «hildegarda»): es torna a provar
            refa=any(any(i.startswith(k+"-") for k in REFA_NOM) and str(m).startswith("fitxa no") for i,m in (r.get("motius") or {}).items()) and not r.get("refet_noms")
            refa=refa or nom in CORS_GREG and r.get("motius")=={"-":"compositor no detectat"} and GRX.search(net(r.get("album","")))
            if (r.get("v")==3 or r.get("obres")) and not refa: continue   # els buits de versions anteriors es tornen a provar (l'àlbum ja és a la memòria cau)
        al=bo.album(x["u"])
        if al and al["p"] and x.get("font")=="cerca" and not meu(nom,al):
            bo.desa(f,json.dumps(dict(v=3,album=al["a"],u=x["u"],interpret=nom,obres={},motius={"-":"no és de l'intèrpret"},proposades=[]),ensure_ascii=False)); continue
        if not al or not al["p"]: bo.desa(f,json.dumps(dict(album=x["t"],u=x["u"],obres={},proposades=[]),ensure_ascii=False)); continue
        cs=sorted(set(compositors(al["a"],True))|{c for t in al["p"] for c in compositors(t["t"])})
        res={}; no=set(); intents=0; motius={} if cs else {"-":"compositor no detectat"}; sencer={}
        for c in cs:
            for o in O.get(c,[]):
                if intents>=15: break
                o["cl"]=bo.clau(o); g=bo.grup(o,al)
                if not g and c in bo.RECULLS and len(O[c])==1: g=al["p"]; sencer[o["id"]]=c   # el manuscrit sencer és una sola obra: tot el disc
                if not g: continue
                if o["id"] not in sencer: g=neta(o,g)
                if not g: continue
                if o["id"] not in sencer and not ferm(o,g,al["a"]): motius[o["id"]]="casament fluix"; continue
                intents+=1; v,m=prova_r(o,al,g,no)
                if v and bo.fluix(o,g,al): m="fragment o arranjament: "+bo.fluix(o,g,al)
                if v and not m: res[o["id"]]=v
                else: motius[o["id"]]=m
        if cs and not intents: motius["-"]="cap pista casa"
        for i in unics(res,{o["id"]:o for L in O.values() for o in L}): motius[i]="ambigua"; res.pop(i)
        an=None
        if res: an=min((int(y) for v in res.values() for y in re.findall(r"(?:Released on: |℗ ?)(\d{4})",v["desc"])),default=None)
        bo.desa(f,json.dumps(dict(v=3,refet_noms=1,album=al["a"],u=x["u"],interpret=nom,any=an,c=cs,obres=res,motius=motius,proposades=[] if any(i in res for i in sencer) else proposa(al,res,cs),
                 peces=[dict(recull=sencer[i],**p) for i in sencer if i in res and peces_ok(sencer[i],nom,cs) for p in peces(al)]),ensure_ascii=False))
        fets+=1; print("INT",nom,"|",al["a"][:60],"|",len(res),"obres","| no:",collections.Counter(motius.values()).most_common(2) if motius else "",flush=True)
st=collections.Counter()
for g in D.glob("*/*.json"):
    if g.name in("canal.json","albums.json"): continue
    r=json.loads(g.read_text()); st["àlbums"]+=1; st["versions"]+=len(r.get("obres") or {}); st["proposades"]+=len(r.get("proposades") or [])
print("INT fet",fets,"| recompte:",dict(st),flush=True); sys.exit(0)
