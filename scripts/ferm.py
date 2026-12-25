"""Casament ferm per a la cerca per intèrpret: el disc no s'ha buscat per a aquesta obra, i un mot genèric
(«concerto», «suite», «musette»...) no basta. Sense consultes."""
import re
# Cors de cant gregorià (decisió de l'Albert, 2026-12-25): només dels seus discos, i si l'únic compositor és «gregoria», les pistes
# es converteixen en peces del recull gregoria. Dels altres intèrprets, un disc «gregorià» no fa peces (sovint són recopilacions).
CORS_GREG={"Schola Hungarica","Choeur des moines de l'Abbaye Saint-Pierre de Solesmes","Coro de Monjes del Monasterio de Santo Domingo de Silos",
 "Choralschola der Wiener Hofburgkapelle","Schola Gregoriana Pragensis","Ensemble Organum","Schola Antiqua of Chicago"}
GREG_MES=r"|graduale romanum|plain ?chant|liber usualis"   # mots clau de més, només per als discos dels CORS_GREG
# Títols genèrics de l'ordinari: no s'ajunten entre discos; el títol porta el nom del disc (decisió de l'Albert, 2026-12-25)
GENERIC=re.compile(r"^(?:kyrie(?: eleison)?|gloria(?: in excelsis(?: deo)?)?|credo|sanctus|agnus dei|alleluia|alleluja|halleluja|benedicamus domino|ite missa est|deo gratias|gloria patri)"
                   r"(?: (?:[ivxlc]+|\d+|mass [ivxlc]+|missa [ivxlc]+|ad libitum|ad lib))*$")
def peces_ok(recull,interpret,cs):
    if recull=="sibilla": return False
    if recull=="gregoria": return interpret in CORS_GREG and list(cs)==["gregoria"]
    return True
from obres import net,cats
BUIT=set("in no for and or the a of to op from de la le di du des da et y o major minor flat sharp piano voice with vol book orchestra chorus soloists version en il lo el los las les der die das und".split())
GEN=set("""concerto concerti concertos concert suite suites sonata sonate sonatas sinfonia symphony symphonie quartet quartetto quintet trio motet motets mass missa messe
prelude prelude preludio fugue fuga passacaille passacaglia chaconne ciaccona musette menuet minuet gavotte sarabande gigue courante allemande aria air airs overture ouverture
fantasia fantaisie fantasy toccata canzona canzone pavane pavan galliard gaillarde gallarda rondo rondeau march marche dance danse danza pieces piece pièces song songs chanson chansons lied lieder
magnificat kyrie gloria credo sanctus agnus dei benedictus te deum psalm salmo lamento lament madrigal madrigali villancico romance tiento variations divisions ground""".split())
def _k(x,y): return x[0]==y[0]=="op" and x[1]==y[1] and (not x[2] or y[2]==x[2]) or (x[0]!="op" and x==y)
def ferm(o,pistes,album=""):
    ks={tuple(x) for x in o["cats"]}; tk=[tuple(c) for p in pistes for c in cats(p["t"])]
    if ks and any(_k(x,y) for x in ks for y in tk): return True
    if ks and {y[0] for y in tk}&{x[0] for x in ks}: return False          # la pista porta un altre número del mateix catàleg
    t=re.sub(r'"[^"]*"|“[^”]*”|\(.*?\)',"",o["en"]); t=re.split(r",(?! no)| for (?=\d|[a-z])|;",t)[0]
    w=[x for x in net(re.sub(r"^\d+ ","",t)).split() if x not in BUIT and not x.isdigit() and len(x)>2]
    fort=[x for x in w if x not in GEN]
    if not fort: return False
    tot=" "+net(" ".join(p["t"] for p in pistes)+" "+album)+" "
    return all(" "+x+" " in tot for x in fort)
def unics(V,per):
    """Dues obres o més amb la mateixa primera pista: només es queden les que hi casen pel número de catàleg"""
    from collections import defaultdict
    g=defaultdict(list)
    for i,x in V.items(): g[x["pistes"][0]["id"]].append(i)
    fora=set()
    for p0,L in g.items():
        if len(L)<2: continue
        bo=[i for i in L if per.get(i) and per[i]["cats"] and ferm(dict(per[i],en=""),V[i]["pistes"])]
        fora|=set(L)-set(bo if len(bo)==1 else [])
    return fora
MISSA=re.compile(r"\b(missa|mass|messe|messa)\b",re.I)
def neta(o,pistes):
    """Un motet o una cançó no s'emporta les pistes de la missa feta sobre ell (Missa «Praeter rerum seriem», Mass for 4 voices: Qui tollis... miserere)"""
    return pistes if MISSA.search(o["en"]) else [p for p in pistes if not MISSA.search(p["t"])]
