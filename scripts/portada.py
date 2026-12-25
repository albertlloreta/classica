"""portada.json: els noms del mapa de la portada. Tots són compositors del catàleg (dades.json):
els que ja es poden escoltar, sempre, i els altres si són prou coneguts (idiomes amb article a la Viquipèdia >= LLINDAR),
a més dels PER_ETAPA més coneguts de cada època, perquè les primeres (Edat mitjana, Renaixement) no quedin buides.
S'ha de tornar a passar si canvien dades.json o mapa.json."""
import json, pathlib, sys
A=pathlib.Path(__file__).parent.parent; LLINDAR=int(sys.argv[1]) if len(sys.argv)>1 else 60; PER_ETAPA=3
M=json.loads((A/'mapa.json').read_text()); D=json.loads((A/'dades.json').read_text())
B=lambda n:json.loads((A/'scripts'/'brut'/(n+'.json')).read_text()); q=lambda u:u.rsplit('/',1)[-1]
# Coneguts: mapa.json (idiomes); si no hi són, idiomes.json; si tampoc, enllaços de Wikidata (oo-wd2.json)
POP={x[5]:x[7] for x in M['comp']}; DI={q(x['x']):int(x['n']) for x in B('idiomes')}
SL={q(x['x']):int(x['fama']) for x in B('oo-wd2')['noms'] if x.get('fama')}
pop=lambda w:POP.get(w) or DI.get(w) or SL.get(w,0)
GRAV={o['c'] for o in D['obres'] if o.get('grav')}
TOP=set()
for e in {c['e'] for c in D['compositors']}:
    TOP|={c['id'] for c in sorted((c for c in D['compositors'] if c['e']==e),key=lambda c:-pop(c['wd']))[:PER_ETAPA]}
L=[]
for c in D['compositors']:
    p=pop(c['wd'])
    if c['id'] not in GRAV and c['id'] not in TOP and p<LLINDAR: continue
    t=c.get('t'); L.append([c['curt'],c['nom'],c['neix'],c['mor'] or 0,-1 if t is None else t,p,c['wd'],c['id'],1 if c['id'] in GRAV else 0])
L.sort(key=lambda x:-x[5])
assert sum(x[8] for x in L)==len(GRAV),'falta algun compositor amb gravacions'
(A/'portada.json').write_text(json.dumps({'terr':M['terr'],'noms':L},ensure_ascii=False,separators=(',',':')))
print(len(L),'noms;',sum(x[8] for x in L),'amb gravacions')
