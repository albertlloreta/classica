"""Colors de les etapes: mateixa claror i saturació, només canvia el to (OKLCH). Escriu ../etapes.css i comprova el contrast."""
import math,json,pathlib
TO=dict(medieval=55,renaixement=190,barroc=82,classicisme=140,romanticisme=32,tarda=318)
TO["segle-xx"]=240
NIV=dict(fons=(.85,.024),fons2=(.79,.031),ratlla=(.67,.038),suau=(.405,.036),clar=(.83,.05),mig=(.70,.074),fort=(.50,.08))
def hexa(L,C,h):
    a,b=C*math.cos(math.radians(h)),C*math.sin(math.radians(h))
    l,m,s=(L+.3963377774*a+.2158037573*b)**3,(L-.1055613458*a-.0638541728*b)**3,(L-.0894841775*a-1.291485548*b)**3
    r=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]
    assert all(-.004<x<1.004 for x in r),(L,C,h,r)
    r=[min(1,max(0,x)) for x in r]
    return "#"+"".join(f"{round(255*(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055)):02x}" for x in r)
def lum(h):
    v=[int(h[i:i+2],16)/255 for i in(1,3,5)]; v=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v]
    return .2126*v[0]+.7152*v[1]+.0722*v[2]
def con(a,b): a,b=sorted((lum(a),lum(b)),reverse=True); return (a+.05)/(b+.05)
css="/* Generat per scripts/colors.py */\n"
for e,h in TO.items():
    c={k:hexa(*v,h) for k,v in NIV.items()}
    css+=f".e-{e}{{"+";".join(f"--{k}:{v}" for k,v in c.items())+"}\n"
    print(e,c,"text",round(con("#14233a",c["fons"]),1),"suau",round(con(c["suau"],c["fons"]),1),"suau/fons2",round(con(c["suau"],c["fons2"]),1),"vermell",round(con("#b3261e",c["fons"]),1),"tinta/mig",round(con("#14233a",c["mig"]),1),"barra",round(con(c["fort"],c["fons"]),1))
(pathlib.Path(__file__).parent.parent/"etapes.css").write_text(css)
