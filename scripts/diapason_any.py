"""Control d'any dels discos Diapason d'Or (busca-diapason.py i el build)"""
import re
def limit(dor): return int(dor.lstrip("A")[:4])+1
def anys(v):
    """Anys de la fitxa de YouTube: «Released on: AAAA» i «℗ AAAA»"""
    d=v.get("desc") or ""
    return [int(y) for y in re.findall(r"(?:Released on: |℗ ?)(\d{4})",d)]
REED=re.compile(r"r[ée][ée]dition|historique|archives|coffret|remaster|intégrale|integrale|collection|complete|\d+ ?CD|\bEMI\b.*complets",re.I)
def tard(al_nom,res,dor,text=""):
    """El disc no és el del guardó: posterior ( el més antic dels anys de les fitxes, o un «AAAA Sessions» al títol, passa de l'any del guardó + 1) o, si no és una reedició, de més de 4 anys abans"""
    L=limit(dor)
    if any(int(y)>L for y in re.findall(r"\b(20\d\d|19\d\d)\b",al_nom or "")): return True
    ys=[min(anys(v)) for v in res.values() if anys(v)]
    if not ys: return False
    if min(ys)>L: return True
    # també massa antic: el guardó és d'un disc nou, tret de les reedicions i els enregistraments històrics
    return not REED.search(text) and max(ys)<L-3

# ---- Control d'obra: el disc ha de contenir alguna de les obres que anomena el guardó ----
FR=[(r"concertos? pour piano","piano concerto"),(r"concertos? pour violon(?!celle)","violin concerto"),(r"concertos? pour violoncelle","cello concerto"),
    (r"concertos? brandebourgeois","brandenburg concerto"),(r"suites? pour violoncelle","cello suite"),(r"sonates? (?:et partitas? )?pour violon seul","violin sonata|violin partita"),
    (r"sonates? pour violon","violin sonata"),(r"sonates? pour violoncelle","cello sonata"),(r"sonates? pour piano","piano sonata"),(r"sonates? pour clavecin","sonata"),
    (r"quatuors? (?:a|à) cordes|quatuors?","string quartet"),(r"quintettes?","quintet"),(r"symphonies?","symphony"),(r"passion selon saint matthieu","st matthew passion"),
    (r"passion selon saint jean","st john passion"),(r"oratorio de noel","christmas oratorio"),(r"messe","mass"),(r"requiem","requiem"),(r"cantates?","cantata"),
    (r"motets?","motet"),(r"preludes?","prelude"),(r"nocturnes?","nocturne"),(r"etudes?","etude"),(r"ballades?","ballade"),(r"variations goldberg","goldberg variations"),
    (r"art de la fugue","art of fugue"),(r"vepres","vespers"),(r"madrigaux","madrigal"),(r"mazurkas?","mazurka"),(r"valses?","waltz"),(r"quatre saisons","four seasons"),
    (r"saisons","seasons"),(r"la creation","creation"),(r"clavier bien tempere","well tempered"),(r"partitas?","partita"),(r"sonates?","sonata"),(r"concertos?","concerto"),
    (r"trios?","trio"),(r"lieder","lied|song"),(r"melodies","song|melod"),(r"airs? d.opera","aria"),(r"ouvertures?","overture"),(r"danses?","dance")]
GENERIC=set("pour avec dans sont cette leurs leur entre comme apres avant chez sous orchestre philharmonique symphonique ensemble choeur quatuor direction piano violon violoncelle soprano baryton tenor mezzo complete completes integrale oeuvres works music musique major minor flat sharp suite suites clavecin pieces mineur majeur bemol diese recital disque album volume".split())
def demana(text,c_ids,O):
    """Què anomena el guardó: (catàlegs, tipus+número, paraules de títol); tot buit = cap obra concreta"""
    from obres import cats
    from cataleg import net
    t=net(text); K={tuple(k) for k in cats(text)}
    T=[]
    for fr,en in FR:
        for m in re.finditer(r"\b(?:"+fr+r")\b(?: (?:n|no|nos|numero) ?(\d+)(?: (?:et|&) (\d+))?)?",t):
            T.append((en,[n for n in m.groups() if n])); t=t[:m.start()]+" "*(m.end()-m.start())+t[m.end():]
    tit=set()
    for c in c_ids:
        ws={w for o in O.get(c,[]) for w in net(o["en"]).split() if len(w)>4 and w not in GENERIC}
        tit|={w for w in t.split() if w in ws and len(w)>4 and w not in GENERIC}
    return K,T,tit
def cobertes(text,c_ids,res,O,al_nom=""):
    """Obres de res que el guardó cobreix; None si el guardó no anomena cap obra concreta"""
    from obres import cats
    from cataleg import net
    K,T,tit=demana(text,c_ids,O)
    if not (K or T or tit): return None
    per={o["id"]:o for c in c_ids for o in O.get(c,[])}; r=set()
    for i in res:
        o=per.get(i)
        if not o: continue
        e=net(o["en"])
        if K and K&{tuple(k) for k in o["cats"]}: r.add(i); continue
        if any(any(re.search(r"\b"+alt,e) and (not ns or any(re.search(r"\bno "+n+r"\b",e) for n in ns)) for alt in en.split("|")) for en,ns in T): r.add(i); continue
        if tit and tit&set(e.split()): r.add(i)
    return r
