"""Llista d'obres per compositor (Open Opus + Mompou a mà), amb número de catàleg normalitzat."""
import json,re
from cataleg import *
SIS=r"BWV|KV|Kk|K|D|RV|HWV|WoO|SV|BB|Sz|WAB|WWV|TH|JS|Hess|DLR|TN|B|L|S|H|G|P"
ROM=dict(I=1,V=5,X=10,L=50)
def cats(t):
    """Números de catàleg d'un títol: {('bwv','846'),('op','31','1')}"""
    r=set(); t=t.replace("\xa0"," ")
    for m in re.finditer(r"\b(?:Hob|H)\.? ?([XVI]+[a-z]{0,2}) ?[:.] ?([A-Za-z]{0,2}\d+\w?)",t): r.add(("hob",m[1].lower(),m[2].lower()))
    for m in re.finditer(r"\b[Oo]p(?:us)?\.? ?(posth\.? ?)?(\d+)([a-z]?)\b(?:,? ?(?:[Nn]o\.?|#|/|[Nn]r\.?|núm\.?) ?(\d+))?",t): r.add(("op",m[2]+m[3],m[4] or ""))
    for m in re.finditer(r"\b("+SIS+r")(?: \.|\.)? ?(Anh\.? ?)?(\d+)([a-z]?)(?:/(\d+)\b)?(?: ?[-–] ?(\d+))?(?! ?(?:major|minor|Major|Minor))",t):
        k=m[1].lower().replace("kv","k").replace("kk","k")+("anh" if m[2] else "")   # Kk. = Kirkpatrick (Scarlatti), com K.
        r.add((k,m[3]+m[4],""))
        if m[6] and 0<int(m[6])-int(m[3])<60: r|={(k,str(i),"") for i in range(int(m[3]),int(m[6])+1)}
    return r
MOMPOU="""Impressions íntimes|Teclat|Impresiones intimas
Pessebres|Teclat|Pessebres
Scènes d'enfants|Teclat|Scenes d'enfants
Suburbis|Teclat|Suburbis
Cants màgics|Teclat|Cants magics
Fêtes lointaines|Teclat|Fetes lointaines
Charmes|Teclat|Charmes
Trois variations|Teclat|Trois variations
Dialogues|Teclat|Dialogues
Paisatges|Teclat|Paisajes
Preludis|Teclat|Preludes
Variacions sobre un tema de Chopin|Teclat|Variations sur un theme de Chopin
Souvenirs de l'exposition|Teclat|Souvenirs de l'Exposition
Combat del somni|Veu i piano|Combat del somni
Cantar del alma|Veu i piano|Cantar del alma
Suite compostelana|Instrument sol|Suite compostelana
Improperis|Coral|Improperios"""
_f=A/"brut/capa2-obres.json"; C2=json.loads(_f.read_text()) if _f.exists() else {}
_f3=A/"brut/capa3-obres.json"; C3=json.loads(_f3.read_text()) if _f3.exists() else {}
def obres():
    D=[c for c in EN]; X=json.loads((A/"brut/openopus.json").read_text())["composers"]; R={}
    for c in D:
        x=[x for x in X if x["complete_name"]==OO.get(c)] or [x for x in X if c not in OO and " "+EN[c] in " "+net(x["complete_name"]) and x["complete_name"].split()[0] not in("Johann","Michael","Fanny","Clara","Leopold","Carl","Wilhelm") or c=="bach" and x["complete_name"]=="Johann Sebastian Bach"]
        w=[]; vist={}
        for i in (x[0]["works"] if x else []):
            t=re.sub(r"\s+"," ",i["title"]).strip(" ,"); k=cats(t); kk=frozenset(k) or net(t)
            if kk in vist: continue
            vist[kk]=1; w.append(dict(c=c,en=t,gen=i["genre"],sub=i["subtitle"],imp=int(i["popular"])*2+int(i["recommended"]),cats=sorted(k)))
        if c in C2: w=[dict(c=c,en=o["en"],gen=o["gen"],sub="",imp=0,cats=sorted(cats(o["en"]+(", "+o["cat"] if o.get("cat") else "")))) for o in C2[c]]
        if c=="mompou": w=[dict(c=c,en=a[2],ca=a[0],gen=a[1],sub="",imp=0,cats=[]) for a in (l.split("|") for l in MOMPOU.splitlines())]
        # Capa 3 (2026-12-27): obres que falten, de DOREMUS/MusicBrainz/Wikidata/IMSLP, al final de la llista perquè els ids d'abans no canviïn
        if c in C3:
            ja={frozenset(o["cats"]) or net(o["en"]) for o in w}|{net(o["en"]) for o in w}
            for o in C3[c]:
                k=cats(o["en"]+(", "+o["cat"] if o.get("cat") else ""))
                if (frozenset(k) if k else net(o["en"])) in ja or net(o["en"]) in ja: continue
                ja|={frozenset(k) or net(o["en"]),net(o["en"])}; w.append(dict(c=c,en=o["en"],gen=o["gen"],sub="",imp=0,cats=sorted(k),**({"cat0":o["cat"]} if o.get("cat") and not k else {}),**({"aut":o["aut"]} if o.get("aut") else {})))
        ids={}
        for o in w:
            s=c+"-"+slug(o["en"])[:58].strip("-"); ids[s]=ids.get(s,0)+1; o["id"]=s+("" if ids[s]==1 else f"-{ids[s]}")
        R[c]=w
    return R
