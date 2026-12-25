import json,urllib.request,urllib.parse,time,re
from cataleg import net,EN
def g(u):
    for i in range(10):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"classical-prototype/0.1 (local test)"}),timeout=40))
        except Exception as e: err=e; time.sleep(4+4*i)
    print("ERR",u[:120],err); return {}
from pathlib import Path
P=Path('brut/mes.json'); R=json.loads(P.read_text()) if P.exists() else []
fet={(x['c'],x.get('src') or x.get('titol') or x['en']) for x in R}
for l in open("mes.txt"):
    if l[0]=="#": continue
    p=l.strip().split("|")
    if (p[0],p[2]) in fet: continue
    time.sleep(2)
    if p[1]!="llibre":
        d=g("https://en.wikipedia.org/w/api.php?"+urllib.parse.urlencode(dict(action="query",prop="extracts|langlinks",exintro=1,explaintext=1,lllimit=500,redirects=1,titles=p[2],format="json",formatversion=2)))
        x=(d.get("query",{}).get("pages") or [{}])[0]; e=x.get("extract","")
        if not e: print("NO",p); continue
        ll={y["lang"]:y["title"] for y in x.get("langlinks",[])}; y=re.search(r"\b(19|20)\d\d\b",e)
        R.append(dict(c=p[0],t=p[1],src=p[2],en=x["title"],ca=ll.get("ca"),es=ll.get("es"),any=y and y[0])); print(p[0],p[1],x["title"],"|",ll.get("ca"),"|",ll.get("es"),"|",e[:150].replace("\n"," "))
    else:
        d=g("https://openlibrary.org/search.json?"+urllib.parse.urlencode(dict(title=p[2].split(":")[0],author=p[3],fields="key,title,subtitle,author_name,first_publish_year,edition_count",limit=8)))
        k=sorted(d.get("docs",[]),key=lambda x:-x.get("edition_count",0))
        if not k: print("NO",p); continue
        x=k[0]; R.append(dict(c=p[0],t="llibre",titol=p[2],autor=p[3],key=x["key"],any=x.get("first_publish_year"))); print(p[0],"llibre",p[2],p[3],"->",x["title"],x.get("author_name"),x.get("first_publish_year"))
# Compositors que no són a mes.txt: pel·lícules, sèries i llibres de Wikidata (P921) amb article a la Viquipèdia en català o anglès. No fa cap consulta.
D={c["wd"]:c["id"] for c in json.loads((Path(__file__).parent.parent/"dades.json").read_text())["compositors"]}
amb={l.split("|")[0] for l in open("mes.txt") if l[0]!="#"}
TIP=dict(Q11424="peli",Q506240="peli",Q24862="peli",Q93204="docu",Q5398426="serie",Q571="llibre",Q7725634="llibre",Q47461344="llibre",Q36279="llibre")
tit=lambda u:urllib.parse.unquote(u.split("/wiki/",1)[1]).replace("_"," ")
for r in json.loads(Path("brut/info-sobre.json").read_text()):
    c=D.get(r["c"].rsplit("/",1)[-1]); t=TIP.get(r["t"].rsplit("/",1)[-1]); x="wd:"+r["x"].rsplit("/",1)[-1]
    if not c or c in amb or not t or (c,x) in fet or not(r.get("aca") or r.get("aen")): continue
    fet.add((c,x)); R.append(dict(c=c,t=t,src=x,en=r.get("aen") and tit(r["aen"]),ca=r.get("aca") and tit(r["aca"]),any=(r.get("any") or "")[:4] or None,auto=1)); print(c,t,R[-1]["ca"] or R[-1]["en"])
json.dump(R,open("brut/mes.json","w"),ensure_ascii=False)
