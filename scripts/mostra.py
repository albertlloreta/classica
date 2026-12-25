"""Mostra per revisar les obres de la cerca: python3 mostra.py"""
import json,random,re,collections,urllib.request,time
d=json.load(open('../dades.json')); nom={c['id']:c['curt'] for c in d['compositors']}
random.seed(5)
import glob,os
R={os.path.basename(f)[:-5]:json.load(open(f)) for f in glob.glob('brut/obres/*.json')}
C=collections.Counter(); 
for k,v in R.items(): C['null' if v is None else type(v).__name__]+=1
print(len(R),C); k=next(k for k,v in R.items() if v); print(k,json.dumps(R[k],ensure_ascii=False)[:500])
nou=[o for o in d['obres'] if o['id'] in R and R[o['id']]]
print('a la web des de la cerca',len(nou),'per compositor',collections.Counter(o['c'] for o in d['obres']).most_common())
en=[o['titol'] for o in d['obres'] if re.search(r"\b(the|for|and|of|with|song|from|major|minor)\b",o['titol'],re.I)]
print('titols anglesos',len(en),en[:60])
t=collections.Counter((o['c'],o['titol'],o.get('cat')) for o in d['obres']); print('duplicades',[x for x,n in t.items() if n>1][:30])
print('sense pistes',sum(1 for o in d['obres'] for g in o['grav'] if not g['pistes']),'sense grav',sum(not o['grav'] for o in d['obres']))
for o in random.sample([o for o in (nou or d['obres']) if o['grav']],45):
    g=o['grav'][0]; print(nom[o['c']],'|',o['titol'],'|',o.get('cat'),'|',{k:v for k,v in g.items() if k not in('pistes','id')} if len(str(g))<900 else str({k:v for k,v in g.items() if k!='pistes'})[:260],'|',len(g['pistes']),[p.get('t',p.get('n')) for p in g['pistes']][:2])
import sys
if '--xarxa' not in sys.argv: sys.exit()   # la prova d'oEmbed toca YouTube: només al NAS o amb permís
p=[(o['titol'],x['v']) for o in nou for g in o['grav'] for x in g['pistes'] if 'v' in x]; m=0; r=random.sample(p,min(300,len(p)))
for a,v in r:
    try: urllib.request.urlopen("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v="+v,timeout=20)
    except Exception as e: m+=1; print('CAU',a,v,e)
    time.sleep(.3)
print('pistes noves',len(p),'provades',len(r),'cauen',m)
