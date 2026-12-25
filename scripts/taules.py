"""Taules HTML -> llista de (capçalera, files), amb rowspan/colspan desfets. I les llistes <li>."""
from html.parser import HTMLParser
class P(HTMLParser):
    def __init__(s): super().__init__(); s.T=[]; s.pila=[]; s.cel=None; s.no=0; s.li=[]; s.pl=[]; s.sec=""; s.h=None
    def handle_starttag(s,t,a):
        a=dict(a)
        if t in("style","script") or (t=="sup" and "reference" in (a.get("class") or "")): s.no+=1; s.st=getattr(s,"st",[]); s.st.append(t); return
        if t=="span" and "display:none" in (a.get("style") or "").replace(" ",""): s.no+=1; s.st=getattr(s,"st",[]); s.st.append("span"); s.sp=0; return
        if s.no:
            if t==s.st[-1]: s.st.append(t); s.no+=1
            return
        if t=="table": s.pila.append(dict(f=[],sec=s.sec)); 
        elif t=="tr" and s.pila: s.pila[-1]["f"].append([])
        elif t in("td","th") and s.pila and s.pila[-1]["f"]:
            n=lambda k:int(''.join(c for c in (a.get(k) or "1") if c.isdigit()) or 1)
            s.cel=[t,"",n("rowspan"),min(n("colspan"),40)]; s.pila[-1]["f"][-1].append(s.cel)
        elif t=="br" : s.dada(" / ")
        elif t=="li": s.pl.append("")
        elif t in("h2","h3","h4"): s.h=""
    def handle_endtag(s,t):
        if s.no:
            if t==s.st[-1]: s.st.pop(); s.no-=1
            return
        if t=="table" and s.pila: s.T.append(s.pila.pop()); s.cel=None
        elif t in("td","th"): s.cel=None
        elif t=="li" and s.pl: s.li.append((s.sec," ".join(s.pl.pop().split())))
        elif t in("h2","h3","h4") and s.h is not None: s.sec=" ".join(s.h.split()); s.h=None
    def dada(s,d):
        if s.h is not None: s.h+=d
        if s.cel: s.cel[1]+=d
        elif s.pl: s.pl[-1]+=d
    def handle_data(s,d):
        if not s.no: s.dada(d)
def llegeix(h):
    p=P(); p.feed(h); R=[]
    for t in p.T:
        F=[]; pend={}
        for f in t["f"]:
            r=[]; j=0; it=iter(f)
            c=next(it,None)
            while c or j in pend:
                if j in pend:
                    x,n=pend[j]; r.append(x); 
                    if n>1: pend[j]=(x,n-1)
                    else: del pend[j]
                    j+=1; continue
                x=(c[0]," ".join(c[1].split()))
                for k in range(c[3]):
                    r.append(x)
                    if c[2]>1: pend[j]=(x,c[2]-1)
                    j+=1
                c=next(it,None)
            F.append(r)
        F=[f for f in F if f]
        if len(F)>2: R.append((t["sec"],[x[1] for x in F[0]],[[x[1] for x in f] for f in F[1:]]))
    return R,p.li
