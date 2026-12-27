#!/usr/bin/env python3
"""Retrats i biografies de Wikimedia per a compositors i intèrprets. Només fitxers de Wikimedia Commons amb llicència lliure.

  python3 retrats-bios.py compositors        retrats que falten (Wikidata P18, si no la imatge de la Viquipèdia anglesa) -> img/<id>.jpg,
                                             crèdits de tots els retrats -> img/credits.json; bios que falten -> info-c/<id>.json
  python3 retrats-bios.py interprets [MIN]   intèrprets amb MIN versions o més (per defecte 3), de més a menys versions:
                                             Wikidata per nom exacte + ofici musical o formació musical (si n'hi ha més d'un, res)
                                             -> info-i/<slug>.json {ca,en,f} i img/i/<slug>.jpg

Reprèn on era (scripts/brut/wd-interprets.json). Consultes una a una, amb pausa, i respecta Retry-After. No toca YouTube ni dades.json."""
import json, re, sys, time, subprocess, html, urllib.request, urllib.error, urllib.parse, unicodedata, collections, ast, glob, tempfile, pathlib
A = pathlib.Path(__file__).parent; W = A.parent; B = A / "brut"; B.mkdir(exist_ok=True)
H = {"User-Agent": "cecilia-web/1.0 (classical music archive)"}
PAUSA = 1.3; PAUSA_IMG = 10; ULTIMA = [0.0]   # upload.wikimedia.org limita més les baixades d'imatges

def get(u, binari=False):
    for i in range(8):
        espera = ULTIMA[0] + (PAUSA_IMG if binari else PAUSA) - time.time()
        if espera > 0: time.sleep(espera)
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=60); ULTIMA[0] = time.time()
            return (r.read(), r.headers.get("Content-Type", "")) if binari else json.loads(r.read())
        except urllib.error.HTTPError as e:
            ULTIMA[0] = time.time()
            if e.code not in (429, 500, 502, 503, 504): raise
            print("  HTTP", e.code, "Retry-After", e.headers.get("Retry-After"), u[:90], flush=True)
            time.sleep(int(e.headers.get("Retry-After") or 0) or 15 * (i + 1))
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            print("  xarxa:", e, u[:90], flush=True); ULTIMA[0] = time.time(); time.sleep(20 * (i + 1))
    raise SystemExit("Wikimedia continua limitant o no respon")

api = lambda host, **p: get(f"https://{host}/w/api.php?" + urllib.parse.urlencode({"format": "json", "formatversion": 2, **p}))
wurl = lambda l, t: f"https://{l}.wikipedia.org/wiki/" + urllib.parse.quote(t.replace(" ", "_"), safe="/:,()!'")
tros = lambda l, n: [l[i:i + n] for i in range(0, len(l), n)]

def entitats(ids, props="claims|sitelinks", **x):
    R = {}
    for t in tros(sorted(set(ids)), 50):
        R.update(api("www.wikidata.org", action="wbgetentities", ids="|".join(t), props=props, sitefilter="cawiki|enwiki", **x).get("entities", {}))
    return R

def valors(e, p):
    c = [x for x in e.get("claims", {}).get(p, []) if x.get("rank") != "deprecated" and x["mainsnak"].get("datavalue")]
    c.sort(key=lambda x: x.get("rank") != "preferred")
    return [x["mainsnak"]["datavalue"]["value"] for x in c]

def any_(e, p):
    for v in valors(e, p):
        m = re.match(r"[+-](\d+)-", v.get("time", ""))
        if m: return int(m[1])

# ---------- Text (mateix tractament que info.py: neteja, ajunta paràgrafs curts, talla per frase) ----------
def net_(t):
    t = re.sub(r"\[[^\]]*[ˈˌːʁəɐɛɔʊɪɡʃʒɑ̥̯][^\]]*\]", "", t); t = re.sub(r"\{\\displaystyle.*?\}\s*", "", t)
    t = re.sub(r"\(\s*\?\s*i\s+escolteu-ne[^)]*\)\s*;?", "(", t); t = re.sub(r"\(?\s*(?:escolteu-ne la pronunciació en \w+|escolta|escuchar|listen)?\s*\(\?·[^)]*\)\)?", "", t)
    t = re.sub(r"\((?:[A-Z][a-z]+|pronunciation): *; *", "(", t); t = re.sub(r"\((?:[A-Z][a-z]+|pronunciation): *\)", "", t)
    t = re.sub(r"\(pronunciació en[^()]*\)", "", t); t = re.sub(r"\(\(+", "(", t); t = re.sub(r"\(\s*[;,:]?\s*\)", "", t); t = re.sub(r"\(\s*[;,:]\s*", "(", t)
    t = re.sub(r"[ \t\u00a0]+", " ", t); t = re.sub(r" ([,.;)])", r"\1", t); t = t.replace("( ", "(")
    return [p.strip() for p in t.split("\n") if p.strip()]

def parteix(ps, n):
    p = ps[0]
    if len(p) <= n * 1.35: return p, ps[1:]
    f = re.split(r"(?<=[a-zà-ÿ0-9»”\")][.!?]) (?=[A-ZÀ-Ý«“\"])", p); v = f[0]; i = 1
    while i < len(f) and len(v) + len(f[i]) < n: v += " " + f[i]; i += 1
    r = " ".join(f[i:]); return v, ([r] if r else []) + ps[1:]

def bio(l, titol, t, n=600, mx=3000):
    ps = net_(t or "")
    if not ps or len(" ".join(ps)) < 60: return None
    while len(ps) > 1 and len(ps[0]) < 220: ps[:2] = [ps[0].rstrip('.') + ('. ' if ps[0][-1] in '.)' else ' ') + ps[1]]
    ps[0] = re.sub(r"\s*\(IPA:[^)]*\)", "", ps[0])
    v, r = parteix(ps, n); s = len(v); q = []
    for p in r:
        if s > mx: break
        q.append(p); s += len(p)
    return dict(t=v, mes=q, l=l, u=wurl(l, titol))

def intros(l, titols):
    """Introducció en text pla de cada article (20 per consulta)"""
    R = {}
    for t in tros(sorted(set(titols)), 20):
        d = api(f"{l}.wikipedia.org", action="query", prop="extracts", exintro=1, explaintext=1, exlimit=20, redirects=1, titles="|".join(t))
        q = d.get("query", {}); m = {x["from"]: x["to"] for x in q.get("redirects", [])}
        pg = {p["title"]: p.get("extract", "") for p in q.get("pages", [])}
        for x in t: R[x] = pg.get(m.get(x, x), "")
    return R

# ---------- Imatges de Commons ----------
LLIURE = re.compile(r"public domain|^pd\b|cc0|cc[ -]by|gfdl|^fal\b|free art|attribution|copyrighted free use|no restrictions", re.I)
NOLLIURE = re.compile(r"\bnc\b|\bnd\b|non-?commercial|no derivative|fair use|non-free", re.I)
HOSTS = ("https://upload.wikimedia.org/", "https://thumb.wikimedia.org/")   # fitxers i miniatures de Wikimedia
TIPUS = {"image/jpeg", "image/png", "image/webp", "image/tiff"}

def neta_html(s, mx=120):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or "")); s = re.sub(r"\s+", " ", s).strip()
    return s if len(s) <= mx else s[:mx - 1].rstrip() + "…"

def commons(fitxers, amplada):
    """{nom: dict(src, mime, a, l, lu, u)} només si és a Commons, amb llicència lliure i format d'imatge acceptat"""
    R = {}
    for t in tros(sorted(set(fitxers)), 50):
        pags = {}; norm = {}; cont = {}
        while True:   # l'API talla imageinfo quan la resposta és gran: cal seguir «continue»
            d = api("commons.wikimedia.org", action="query", prop="imageinfo", iiprop="url|mime|extmetadata", iiurlwidth=amplada,
                    iiextmetadatafilter="LicenseShortName|Artist|LicenseUrl|Credit", titles="|".join("File:" + x for x in t), **cont)
            q = d.get("query", {}); norm.update({x["to"]: x["from"] for x in q.get("normalized", [])})
            for p in q.get("pages", []):
                if p.get("imageinfo") or p["title"] not in pags: pags[p["title"]] = p
            if "continue" not in d: break
            cont = d["continue"]
        for p in pags.values():
            ii = (p.get("imageinfo") or [None])[0]
            if p.get("missing") or not ii: continue
            nom = norm.get(p["title"], p["title"])[5:]
            m = ii.get("extmetadata", {}); lic = neta_html(m.get("LicenseShortName", {}).get("value", ""), 60)
            if not lic or NOLLIURE.search(lic) or not LLIURE.search(lic): print("  llicència no acceptada:", nom, "|", lic); continue
            if ii.get("mime") not in TIPUS: continue
            src = (ii.get("thumburl") or ii.get("url") or "").split("?")[0]
            if not src or not src.startswith(HOSTS): continue
            R[nom] = dict(src=src, a=neta_html(m.get("Artist", {}).get("value", "")), l=lic, lu=m.get("LicenseUrl", {}).get("value", ""), u=ii.get("descriptionurl", ""))
    return R

def baixa(src, desti, mida, qualitat):
    """Baixa la imatge a una carpeta temporal buida i la passa a JPEG amb sips"""
    if not src.startswith(HOSTS): return False
    t0 = time.time(); dades, ct = get(src, binari=True)
    if time.time() - t0 > 30: print(f"  baixada lenta: {time.time() - t0:.0f} s", src[-60:], flush=True)
    if ct.split(";")[0].strip() not in TIPUS or len(dades) > 25_000_000: return False
    with tempfile.TemporaryDirectory(dir=B) as d:
        o = pathlib.Path(d) / "orig"; o.write_bytes(dades); f = pathlib.Path(d) / "sortida.jpg"
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", str(qualitat), "-Z", str(mida), str(o), "--out", str(f)], capture_output=True)
        if not f.exists() or f.stat().st_size < 2000: return False
        desti.parent.mkdir(parents=True, exist_ok=True); f.replace(desti)
    return True

credit = lambda x: {k: x[k] for k in ("a", "l", "lu", "u") if x.get(k)}

# ---------- Compositors ----------
NO_RETRAT = {"tippett", "cererols", "cabezon", "giulio-caccini", "isaac", "pachelbel"}   # la imatge de Wikidata no és un retrat (placa, catedral, portada, escena), revisat a mà
def compositors():
    D = json.loads((W / "dades.json").read_text()); C = [c for c in D["compositors"] if c.get("wd") and not c.get("anonim") and not c.get("recull")]
    E = entitats([c["wd"] for c in C]); CR = json.loads((W / "img/credits.json").read_text()) if (W / "img/credits.json").exists() else {}
    vell = json.loads((B / "retrats.json").read_text()) if (B / "retrats.json").exists() else {}
    tria = {}
    for c in C:
        e = E.get(c["wd"], {}); f = W / "img" / (c["id"] + ".jpg")
        if f.exists():   # retrat d'abans (baixa-retrats.py): el fitxer de Commons surt de l'adreça desada
            u = vell.get(c["id"]) or ""
            m = re.search(r"/wikipedia/commons/(?:thumb/)?[0-9a-f]/[0-9a-f]{2}/([^/?]+)", u)
            if m: tria[c["id"]] = [urllib.parse.unquote(m[1])]
            continue
        if c["id"] in NO_RETRAT: continue
        tria[c["id"]] = valors(e, "P18")[:1]
    # Sense P18: la imatge principal de l'article anglès (només si és a Commons; commons() ho comprova)
    sense = {c["id"]: e["sitelinks"]["enwiki"]["title"] for c in C if c["id"] not in NO_RETRAT and not tria.get(c["id"]) and (e := E.get(c["wd"], {})).get("sitelinks", {}).get("enwiki")}
    for t in tros(list(sense.items()), 40):
        d = api("en.wikipedia.org", action="query", prop="pageimages", piprop="name", redirects=1, titles="|".join(x for _, x in t))
        q = d.get("query", {}); m = {x["from"]: x["to"] for x in q.get("redirects", [])}; pg = {p["title"]: p.get("pageimage") for p in q.get("pages", [])}
        for i, x in t:
            if pg.get(m.get(x, x)): tria[i] = [pg[m.get(x, x)].replace("_", " ")]
    IM = commons([v[0] for v in tria.values() if v], 960); nous = 0   # mides de miniatura estàndard de Wikimedia (960, 500): les altres es limiten
    for c in C:
        v = tria.get(c["id"]); x = IM.get(v[0]) if v else None
        if not x: continue
        f = W / "img" / (c["id"] + ".jpg")
        if not f.exists():
            if not baixa(x["src"], f, 800, 75): print("  no s'ha pogut baixar", c["id"]); continue
            nous += 1; print("retrat", c["id"], "|", v[0], "|", x["l"], flush=True)
        CR[c["id"]] = credit(x)
    (W / "img/credits.json").write_text(json.dumps(dict(sorted(CR.items())), ensure_ascii=False, separators=(",", ":")))
    print("retrats nous:", nous, "· amb crèdit:", len(CR), "· sense retrat:", [c["id"] for c in C if not (W / "img" / (c["id"] + ".jpg")).exists()])
    # Bios que falten: info/<id>.json sense bio.t -> info-c/<id>.json amb el text català i l'anglès (la web tria)
    falta = [c for c in C if not (W / "info" / (c["id"] + ".json")).exists() or not json.loads((W / "info" / (c["id"] + ".json")).read_text()).get("bio", {}).get("t")]
    escriu_bios({c["id"]: E.get(c["wd"], {}) for c in falta}, W / "info-c", 600, 6000)

def escriu_bios(ents, carpeta, n, mx, extra=None):
    tl = {l: {i: e["sitelinks"][l + "wiki"]["title"] for i, e in ents.items() if e.get("sitelinks", {}).get(l + "wiki")} for l in ("ca", "en")}
    tx = {l: intros(l, tl[l].values()) for l in tl}; fets = 0
    for i in ents:
        d = {l: b for l in ("ca", "en") if i in tl[l] and (b := bio(l, tl[l][i], tx[l].get(tl[l][i]), n, mx))}
        d.update((extra or {}).get(i, {}))
        if not d: continue
        carpeta.mkdir(exist_ok=True); (carpeta / f"{i}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":"))); fets += 1
    print(carpeta.name, "escrits:", fets, "de", len(ents))

# ---------- Intèrprets ----------
def n_(s):
    s = re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode()).strip()
    return re.sub(r"^the ", "", s)

MUSICA = re.compile(r"music|pian|violin|cell|conduct|singer|soprano|tenor|bariton|bass|mezzo|contralto|alto\b|counterten|organist|harpsichord|guitar|flaut|flute|oboe|oboist|clarinet|bassoon|trumpet|horn|harp|viol|lut|compos|choir|choral|vocal|recorder|gamb|percussion|accordion|keyboard|cantor|kapellmeister|chorus|trombon|tubist|saxophon|cornett|sackbut|fortepian|theorbo|chant", re.I)
GRUP = re.compile(r"orchestr|choir|chorus|ensemble|quartet|quintet|trio\b|sextet|octet|consort|musical group|band\b|schola|capella|cappella|chorale|philharmoni|sinfonia|singers|musical duo", re.I)

def interprets(minim):
    ix = json.loads((W / "dades/index.json").read_text()); P = {p[0]: p[1] for p in ix["interprets"]}
    N = collections.Counter(); ANYS = collections.defaultdict(list)
    for f in glob.glob(str(W / "dades/c/*.json")):
        for o in json.loads(pathlib.Path(f).read_text()).values():
            for g in (o.get("grav", []) if isinstance(o, dict) else []):
                for p in g.get("interp", []):
                    N[p["id"]] += 1
                    if g.get("any"): ANYS[p["id"]].append(g["any"])
    # Catàleg de músics de Wikidata que ja tenim (brut/interprets.json): nom -> Q
    CAT = collections.defaultdict(set)
    for w in json.loads((B / "interprets.json").read_text()) if (B / "interprets.json").exists() else []:
        for k in ("nca", "nen", "nmul"):
            if w.get(k): CAT[n_(w[k])].add(w["x"].rsplit("/", 1)[1])
    t = (A / "amplia.py").read_text(); m = re.search(r"^ORQ=(\{.*\})\s*$", t, re.M); ORQ = collections.defaultdict(list)
    for en, ca in (ast.literal_eval(m[1]) if m else {}).items(): ORQ[ca].append(en)
    def variants(nom):
        v = [nom] + ORQ.get(nom, [])[:2]
        m = re.match(r"^(.*), (L'|La|Le|Les|Il|I|The|Die|Der|Das|El|Els|Los|Las)$", nom)
        if m: v.append(m[2] + ("" if m[2].endswith("'") else " ") + m[1])
        elif not re.match(r"(?i)the ", nom) and GRUP.search(nom): v.append("The " + nom)
        return v
    CF = B / "wd-interprets.json"; K = json.loads(CF.read_text()) if CF.exists() else {}
    ETQ = K.setdefault("_etiquetes", {})
    def etiquetes(qs):
        f = [q for q in set(qs) if q not in ETQ]
        for q, e in entitats(f, props="labels", languages="en").items(): ETQ[q] = e.get("labels", {}).get("en", {}).get("value", "")
    llista = [s for s, c in N.most_common() if c >= minim and s in P]
    print(f"intèrprets amb {minim}+ versions: {len(llista)}; ja mirats: {sum(1 for s in llista if s in K)}", flush=True)
    for lot in tros([s for s in llista if s not in K], 40):
        cands = {}
        for s in lot:
            nom = P[s]; c = set(CAT.get(n_(nom), set()))
            if len(c) != 1:
                c = set()
                for v in variants(nom):
                    for l in ("en", "ca") if v == nom else ("en",):
                        r = api("www.wikidata.org", action="wbsearchentities", search=v, language=l, uselang="en", type="item", limit=10)
                        c |= {x["id"] for x in r.get("search", []) if n_(x.get("match", {}).get("text", "")) in {n_(y) for y in variants(nom)}}
                        if c: break
                    if c: break
            cands[s] = c
        E = entitats([q for c in cands.values() for q in c])
        etiquetes([v["id"] for e in E.values() for p in ("P31", "P106") for v in valors(e, p) if isinstance(v, dict) and "id" in v])
        for s in lot:
            bons = []; anys = ANYS.get(s) or []
            for q in cands[s]:
                e = E.get(q, {}); p31 = {v["id"] for v in valors(e, "P31") if "id" in v}
                if "Q5" in p31:
                    if not any(MUSICA.search(ETQ.get(v["id"], "")) for v in valors(e, "P106") if "id" in v): continue
                    na = any_(e, "P569")
                    if na and anys and min(anys) < na + 8: continue
                elif any(GRUP.search(ETQ.get(x, "")) for x in p31):
                    fu = any_(e, "P571")
                    if fu and anys and min(anys) < fu - 1: continue
                else: continue
                bons.append(q)
            K[s] = dict(q=bons[0]) if len(bons) == 1 else dict(q=None, amb=bons) if bons else dict(q=None)
        # Bios i fotos del lot
        ok = {s: K[s]["q"] for s in lot if K[s].get("q")}
        fot = {s: valors(E[q], "P18")[:1] for s, q in ok.items()}
        IM = commons([v[0] for v in fot.values() if v], 500); fotos = {}
        for s, v in fot.items():
            x = IM.get(v[0]) if v else None
            if x and baixa(x["src"], W / "img/i" / f"{s}.jpg", 480, 72): fotos[s] = dict(f=credit(x)); K[s]["foto"] = 1
        escriu_bios({s: E[q] for s, q in ok.items()}, W / "info-i", 600, 3000, fotos)
        for s in fotos:   # foto sense text: també cal el fitxer
            if not (W / "info-i" / f"{s}.json").exists(): (W / "info-i" / f"{s}.json").write_text(json.dumps(fotos[s], ensure_ascii=False, separators=(",", ":")))
        CF.write_text(json.dumps(K, ensure_ascii=False))
        fets = [s for s in llista if s in K]
        print(time.strftime("%H:%M"), f"{len(fets)}/{len(llista)} · amb Q {sum(1 for s in fets if K[s].get('q'))} · ambigus {sum(1 for s in fets if K[s].get('amb'))} · fotos {sum(1 for s in fets if K[s].get('foto'))}", flush=True)

if __name__ == "__main__":
    if sys.argv[1:2] == ["compositors"]: compositors()
    elif sys.argv[1:2] == ["interprets"]: interprets(int(sys.argv[2]) if len(sys.argv) > 2 else 3)
    else: print(__doc__)
