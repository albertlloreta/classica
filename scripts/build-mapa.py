#!/usr/bin/env python3
"""Genera mapa.json (cronologia amb mapa de calor) a partir de scripts/brut/ (Wikidata i Open Opus)."""
import json,pathlib,unicodedata,math,collections,re
A=pathlib.Path(__file__).parent; J=lambda n:json.loads((A/"brut"/(n+".json")).read_text())
q=lambda u:u.rsplit("/",1)[-1]; nom=lambda x:x.get("nca") or x.get("nmul") or x.get("nen") or x.get("nalt")
net=lambda s:re.sub(r"[^a-z]+"," ",unicodedata.normalize("NFD",s.lower()).encode("ascii","ignore").decode()).strip()
T=[("Països Catalans",""),("Espanya i Portugal","ES PT"),("França","FR MC"),("Itàlia","IT VA SM MT"),("Àustria i Suïssa","AT CH LI"),("Alemanya","DE"),("Països Baixos i Bèlgica","NL BE LU"),("Illes Britàniques","GB IE"),("Nòrdics i bàltics","DK NO SE FI IS EE LV LT FO"),("Polònia, Ucraïna i Rússia","PL UA RU BY SU"),("Centre i sud-est d'Europa","CZ SK HU RO BG GR RS HR SI BA MK AL ME MD XK CY"),("Amèrica","US CA MX CU PR DO HT GT HN NI CR PA SV JM TT BB CO VE EC PE BO CL AR UY PY BR GY SR CW AW BZ BS"),("Àsia, Àfrica i Oceania",None)]
ISO={i:n for n,(_,l) in enumerate(T) if l for i in l.split()}
LL={q(x["x"]):x for x in J("llocs")}; CAT={q(x["x"]) for x in J("catalans")}; PA={q(x["x"]):x["q"].split() for x in J("paisos")}
def terr(i):
    if i in CAT: return 0
    if "Q29999" in PA.get(i,[]): return ISO["NL"]
    for k in("naix","nac"):
        l=LL.get(i,{}).get(k,"").split()
        if l:
            c=collections.Counter(ISO.get(p,12) for p in l if p!="SU") or {9:1}
            return min(c,key=lambda t:(-c[t],t==12))
    return -1
OO={}
for c in (c for c in J("openopus")["composers"] if c["birth"]): OO[(net(c["complete_name"]).split()[-1],int(c["birth"][:4]))]=(int(c["popular"] or 0),int(c["recommended"] or 0),len(c["works"]))
def oo(x):
    for n in(x.get("nen"),x.get("nmul"),x.get("nca")):
        for w in net(n or "").split():
            for d in(0,-1,1):
                r=OO.get((w,int(x["neix"])+d))
                if r: return r
DI={q(x["x"]):int(x["n"]) for x in J("idiomes")}; SX={q(x["x"]):x["q"].split() for x in J("sexe")}
def sexe(i): l=SX.get(i,[]); return 0 if l==["Q6581097"] else 1 if l==["Q6581072"] else 2
REG=["Catalunya","País Valencià","Illes Balears","Catalunya Nord","Andorra"]; RQ=dict(Q5705=0,Q5720=1,Q5765=2,Q107356467=2,Q12709=3,Q228=4)
R={q(x["x"]):RQ[q(x["t"])] for x in J("regions")}
# Famosos sobretot per una altra cosa: hi són, però el seu nom surt al mapa després dels altres
ALTRES=set("Q882 Q9554 Q5879 Q9358 Q7241 Q6527 Q17892 Q38370 Q41408 Q41223 Q14277 Q44403 Q33550 Q80823 Q123386 Q163366 Q83158 Q3816 Q49325 Q4295 Q184565 Q939 Q150494 Q178698 Q51884 Q107288 Q183074 Q52926 Q47595 Q1060796 Q22714 Q28480 Q76738 Q212890 Q51513 Q15001 Q57236 Q268166 Q273334 Q57619 Q164106 Q57307 Q57428 Q76938 Q158255 Q160441 Q229875 Q2361757 Q117184901".split())
"""Compositors dels Països Catalans amb article en català: fora els de pop, cançó d'autor, etc."""
CLA=set("Q1413570 Q148163 Q1344 Q9730 Q9734 Q612024 Q8361 Q189201 Q1326777 Q216860 Q9748 Q1546995 Q207378".split())
NOCL=set("Q177220 Q488205 Q753110 Q855091 Q130857 Q2252262 Q15981151 Q806349 Q33999 Q1415090 Q12377274 Q55960555 Q2526255 Q28389 Q183945".split())
FORM=set("Q158852 Q765778 Q1198887 Q1076502 Q14915627 Q1231865 Q486748 Q1259917 Q13219637 Q1350157".split())
SI=set("""Hèctor Parra i Esteve|Josep Maria Guix|Llorenç Barber i Colomer|Llorenç Balsach i Peig|Feliu Gasull i Altisent|Albert Garcia i Demestres|Francisco Coll García|Octavi Rumbau Masgrau|César Cano Forrat|Bruno Giner|David Padrós i Montoriol|Tomàs Peire Serrate|Bernat Pomar Pomar|Constança Capdeville|José Evangelista|Jep Nuix i Julivert|Miquel Roger Casamada|Andrés Valero Castells|Óscar Navarro González|Jaume Torrent i Rius|Josep Vila i Casañas|Helena Cánovas|Joan Pineda i Sirvent|Francisco Fleta Polo|Bartomeu Calatayud Cerdà|Carlos de Castellarnau|Xavier Richart Peris|Josep Maria Pladevall i Fontanet|Javier Santacreu i Cabrera|Lula Romero|Estanislao Marco|Antoni Tolmos i Tena|Josep Lluís Berenguer Moreno""".split("|")); NO=set("Manu Guix|Jesús Glück Sarasibar|Mike Ribas|Enric Herrera|Marco Mezquida|Jaume Picas i Guiu".split("|"))
def classic(x):
    if nom(x) in SI: return True
    if nom(x) in NO: return False
    g=set(x.get("gen","").split()); o=set(x.get("ofici","").split())
    if "imslp" in x or g&CLA: return True
    if g or o&NOCL: return int(x["neix"])<1860
    return int(x["neix"])<1930 or bool(o&FORM)
obres_n=collections.Counter(q(o["c"]) for o in J("obres"))
C=[];OOids=set();fora=0
_c=J("compositors"); _t={q(x["x"]) for x in _c}; _pc=[x for x in J("compositors-pc") if q(x["x"]) not in _t]
for x in _c+[x for x in _pc if classic(x)]:
    i=q(x["x"]);n=nom(x)
    if not n or "neix" not in x or int(x["neix"])<1000: fora+=1; continue
    t=terr(i)
    if t<0: fora+=1; continue
    o=oo(x); 
    if o: OOids.add(i)
    p=(400+600*o[0]+250*o[1] if o else 0)+9*math.sqrt(obres_n[i])+.35*int(x["fama"])
    if t==0 and i not in R: t=ISO["ES"]
    C.append([n,int(x["neix"]),int(x["mor"]) if "mor" in x else 0,t,round(p),i,x.get("imslp",""),DI.get(i,0),sexe(i),R.get(i,-1) if t==0 else -1])
# Compositors del catàleg (compositors.json) que la consulta de Wikidata no va portar: hi entren amb les mateixes dades locals (llocs, idiomes, sexe). Els reculls anònims no hi van: no tenen naixement.
_ja={c[5] for c in C}
for x in json.loads((A/"compositors.json").read_text()):
    i=x.get("wd","")
    if not i or i in _ja or x.get("recull") or not x.get("neix") or int(x["neix"])<1000: continue
    t=terr(i)
    if t<0: fora+=1; continue
    if t==0 and i not in R: t=ISO["ES"]
    y={"nca":x["nom"],"neix":x["neix"]}; o=oo(y)
    if o: OOids.add(i)
    C.append([x["nom"],int(x["neix"]),int(x["mor"]) if x.get("mor") and int(x["mor"])>int(x["neix"]) else 0,t,round((400+600*o[0]+250*o[1] if o else 0)+9*math.sqrt(obres_n[i])+.35*DI.get(i,0)),i,"",DI.get(i,0),sexe(i),R.get(i,-1) if t==0 else -1]); _ja.add(i)
C.sort(key=lambda c:(-c[7]*(.1 if c[5] in ALTRES else 1),-c[4])); pos={c[5]:k for k,c in enumerate(C)}
W=[];vist=set();sense=0
for x in J("obres"):
    k=pos.get(q(x["c"])); n=nom(x)
    if k is None or "any" not in x: continue
    a=int(x["any"]);c=C[k]
    if not n or not(c[1]+5<=a<=(c[2]+1 if c[2] else 2026)): sense+=1; continue
    if (q(x["x"])) in vist: continue
    vist.add(q(x["x"])); W.append([n,a,k,round(int(x["fama"])*(3 if c[4]>=400 else .6)+min(c[4],1200)/25+(15 if c[4]>=1000 else 0)),q(x["x"])])
W.sort(key=lambda w:-w[3])
G={q(x["x"]):set(x["q"].split()) for x in J("generes")}
OK={"Q9730","Q1344","Q9734","Q207378","Q8361","Q1546995"} # clàssica, òpera, simfonia...
FORA={"Edward Heath","Frederic IX de Dinamarca","David Ogden Stiers","Tarja Turunen","Lila Downs","Ravi Shankar","Tori Amos","Theodor Adorno","Ennio Morricone","Anatoli Solovyanenko","Ezra Miller","Sufjan Stevens","Nino Rota","Howard Shore","Joe Hisaishi","Bernard Herrmann","Ludwig Göransson","Max Steiner","Miklós Rózsa","Noël Coward","Franz Lehár","Deanna Durbin","Amilcare Ponchielli","Arthur Sullivan","Airat Ichmouratov","Liberace"}
TOCAVEN={"Q131861","Q152505","Q156193","Q1268","Q7304"} # Rakhmàninov, Bernstein, Boulez...
OF={"Q158852":"direcció","Q486748":"piano","Q1259917":"violí","Q13219637":"violoncel","Q2865819":"òpera","Q765778":"orgue"}
I=[]
for x in J("interprets"):
    i=q(x["x"]);n=nom(x);g=G.get(i,set())
    if not n or n in FORA or (g and not g&OK) or (oo(x) and i not in TOCAVEN): continue
    t=terr(i)
    if t<0: continue
    I.append([n,int(x["neix"]),int(x["mor"]) if "mor" in x else 0,t,int(x["fama"]),i,", ".join(OF[o] for o in x["ofici"].split() if o in OF),DI.get(i,0),sexe(i),R.get(i,-1) if t==0 else -1])
I.sort(key=lambda c:-c[7])
REG=[r for k,r in enumerate(REG) if any(c[9]==k for c in C+I)]  # les buides són al final (Andorra)
(A.parent/"mapa.json").write_text(json.dumps(dict(terr=[t[0] for t in T],reg=REG,comp=C,obres=W,interp=I),ensure_ascii=False,separators=(",",":")))
print(len(C),"compositors (fora",fora,"),",len(W),"obres (descartades",sense,"),",len(I),"intèrprets; Open Opus trobats",len(OOids))
print([c[0] for c in C[:50]]);print([(w[0],w[1],C[w[2]][0]) for w in W[:50]]);print([c[0] for c in I[:90]])
for k,t in enumerate(T): print(t[0],sum(c[3]==k for c in C),sum(C[w[2]][3]==k for w in W),sum(c[3]==k for c in I))
