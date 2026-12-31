"""Llegeix cataleg.txt."""
import pathlib,re,unicodedata
A=pathlib.Path(__file__).parent
# Nom que ha de sortir als crèdits (subcadena, sense accents). Auditoria del 2026-12-25: els crèdits van en castellà, anglès o alemany.
EN={"hildegarda":"hildegard","fletxa-el-vell":"flecha","alfons-x":"alfons","jacquet-de-la-guerre":"jacquet","landini":"landin","satoh":"sato",
    "monteverdi":"monteverdi","vivaldi":"vivaldi","bach":"bach","handel":"handel","haydn":"haydn","mozart":"mozart","beethoven":"beethoven","schubert":"schubert","mendelssohn":"mendelssohn","schumann":"schumann","chopin":"chopin","liszt":"liszt","wagner":"wagner","verdi":"verdi","brahms":"brahms","bruckner":"bruckner","mussorgski":"mussorgsk","txaikovski":"tchaikovsk","dvorak":"dvorak","mahler":"mahler","debussy":"debussy","ravel":"ravel","rakhmaninov":"rachmanin","sibelius":"sibelius","bartok":"bartok","stravinski":"stravinsk","prokofiev":"prokofiev","xostakovitx":"shostakovi","albeniz":"albeniz","granados":"granados","falla":"falla","mompou":"mompou"}
EN0=dict(EN)
# Nom per a la consulta a YouTube Music, quan el de crèdits no serveix per cercar (2026-12-25)
CERCA={"misteri-elx":"misteri d'elx","cant-hispanic":"mozarabic chant","cant-ambrosia":"ambrosian chant","cant-beneventa":"beneventan chant","cant-roma-antic":"old roman chant","cant-a-tenore":"canto a tenore","paghjella":"paghjella","goigs":"goigs","florencia-pluteus":"magnus liber organi","wolfenbuttel-w1":"wolfenbuttel w1","wolfenbuttel-w2":"wolfenbuttel w2","chansonnier-du-roi":"chansonnier du roi","squarcialupi":"squarcialupi codex","reina":"codex reina","ivrea":"codex ivrea","apt":"manuscrit d'apt","trento":"trent codices","cordiforme":"chansonnier cordiforme","lochamer":"lochamer liederbuch","glogauer":"glogauer liederbuch","buxheim":"buxheimer orgelbuch","colombina":"cancionero de la colombina","upsala":"cancionero de upsala","winchester-troper":"winchester troper","eton":"eton choirbook","mulliner":"mulliner book","fitzwilliam":"fitzwilliam virginal book","las-huelgas":"las huelgas","carmina-burana":"carmina burana","calixtinus":"codex calixtinus","montpeller":"codex montpellier","bamberg":"codex bamberg","fauvel":"roman de fauvel","chantilly":"codex chantilly","faenza":"codex faenza","cortona":"laudario di cortona","robertsbridge":"robertsbridge codex","bernat-de-ventadorn":"bernart de ventadorn","raimbaut-de-vaqueiras":"raimbaut de vaqueiras","guiraut-riquier":"guiraut riquier","cerveri-de-girona":"cerveri de girona","giraut-de-bornelh":"guiraut de borneil","folquet-de-marsella":"folquet de marselha","comtessa-de-dia":"comtesse de die","peire-vidal":"peire vidal trobador","gaucelm-faidit":"gaucelm faidit","jaufre-rudel":"jaufre rudel","adam-de-la-halle":"adam de la halle","teobald-de-xampanya":"thibaut de navarre","gace-brule":"gace brule","martin-codax":"martin codax","solage":"solage","felip-el-canceller":"philip the chancellor","hildegarda":"hildegard von bingen","fletxa-el-vell":"mateo flecha","fletxa-el-jove":"mateo flecha el joven","alfons-x":"alfonso x el sabio",
       "jacquet-de-la-guerre":"jacquet de la guerre","landini":"francesco landini","satoh":"somei satoh","sainte-colombe":"sainte-colombe"}
REFA_NOM={"hildegarda","fletxa-el-vell","alfons-x","jacquet-de-la-guerre","landini","satoh"}   # nom de crèdits corregit: es tornen a provar els rebutjos
import json as _j
REG=_j.loads((A/"compositors.json").read_text()) if (A/"compositors.json").exists() else []
for _r in REG: EN.setdefault(_r["id"],_r["eco"])
OO={_r["id"]:_r["oo"] for _r in REG}
ROL=dict(d="direcció",p="piano",v="violí",c="violoncel",g="clavecí",o="orgue",l="viola",s="veu",k="clarinet",q="",trompeta="trompeta")
ALIES={"Mstislav Rostropóvitx":"Mstislav Rostropovich","Serguei Rakhmàninov":"Sergei Rachmaninoff","Quartet Pascal":"Pascal String Quartet","Quartet Budapest":"Budapest String Quartet","Quartet Busch":"Busch Quartet","Pau Casals":"Pablo Casals","Artur Rodziński":"Artur Rodzinski"}
def net(s):
    s=unicodedata.normalize("NFD",str(s).lower().replace("ł","l").replace("ø","o").replace("ß","ss")).encode("ascii","ignore").decode()
    return re.sub(r"[^a-z0-9]+"," ",s).strip()
slug=lambda s: net(s).replace(" ","-")
def llegeix():
    r=[]
    for l in (A/"cataleg.txt").read_text().splitlines():
        if not l or l[0]=="#": continue
        f=l.split("|"); assert len(f)>=11,l
        perf=[tuple(x.rsplit(":",1)) for x in f[-2].split(";") if x]
        arx=[]
        for x in f[-1].split(";"):
            if x: t,p=x.rsplit("/",1); arx.append((t,[tuple(y.rsplit(":",1)) for y in p.split("+")]))
        r.append(dict(c=f[0],id=f[0]+"-"+f[1],titol=f[2],cat="" if f[3]=="-" else f[3],any=int(f[4]),genere=f[5],n=int(f[6]),q=f[7],rx="|".join(f[8:-2]),perf=perf,arx=arx))
    return r
