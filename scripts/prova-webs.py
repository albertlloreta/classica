import re,html,subprocess
from concurrent.futures import ThreadPoolExecutor
def f(l):
    c,u,n=l.split("|"); r=subprocess.run(["curl","-sL","-m","25","--compressed","-A","Mozilla/5.0 (compatible; classical-prototype/0.1)","-w","\n%{http_code} %{url_effective}",u],capture_output=True).stdout.decode("utf8","replace")
    t=re.search(r"<title[^>]*>(.*?)</title>",r,re.S|re.I); return f"{r.rsplit(chr(10),1)[-1][:90]} | {html.unescape(t[1]).strip()[:70] if t else '-'} | {n} {u}"
with ThreadPoolExecutor(8) as ex: print("\n".join(ex.map(f,open("webs.txt").read().split("\n")[:-1])))
