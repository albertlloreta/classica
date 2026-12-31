# Anònims per font (prova, 2026-12-27; només amb FONTS=1): camps nous als reculls i a les obres anònimes.
# Recull: sig, tipus, on, orig, anys (només si Wikidata dona l'any), tradicio, llengua, vq, wp, img.
# Obra: n (número dins la font, del catàleg), forma (només si el títol diu la paraula), conc (altres reculls amb el mateix títol).
# Dades de Wikidata a brut/reculls-wd.json (wbgetentities). sig i tradicio: taula fixa; si no és establerta, buida.
import html, json, pathlib, re, unicodedata

A = pathlib.Path(__file__).resolve().parent
SIG = {"las-huelgas": "Hu", "montpeller": "Mo", "bamberg": "Ba", "fauvel": "Fauv", "chantilly": "Ch", "faenza": "Fa",
       "carmina-burana": "CB", "old-hall": "OH", "cancionero-palacio": "CMP", "llibre-vermell": "LV", "squarcialupi": "Sq"}
TRAD = {"gregoria": "cant gregorià", "sibilla": "drama litúrgic", "calixtinus": "polifonia primitiva", "carmina-burana": "cançó goliarda",
        "montpeller": "ars antiqua", "bamberg": "ars antiqua", "las-huelgas": "ars antiqua", "fauvel": "ars nova", "chantilly": "ars subtilior",
        "faenza": "ars nova", "robertsbridge": "ars nova", "cortona": "lauda", "llibre-vermell": "ars nova", "old-hall": "polifonia anglesa",
        "cancionero-palacio": "cançoner castellà", "cancionero-medinaceli": "cançoner castellà", "specialnik": "polifonia bohèmia"}
SENSE_ANY = {"misteri-elx","cant-ambrosia","cant-roma-antic","cant-a-tenore","paghjella","goigs"}
TRADICIO = {"gregoria", "sibilla", "misteri-elx", "cant-hispanic", "cant-ambrosia", "cant-beneventa", "cant-roma-antic", "cant-a-tenore", "paghjella", "goigs"}   # tipus «tradicio»; la resta, segons Wikidata
FORMES = [(r"kyrie", "Kyrie"), (r"gloria in excelsis|^gloria\b", "Gloria"), (r"^credo\b|patrem omnipotentem", "Credo"), (r"sanctus", "Sanctus"),
          (r"agnus dei", "Agnus Dei"), (r"benedicamus", "Benedicamus Domino"), (r"^alleluia|^alleluya", "al·leluia"), (r"conductus", "conductus"),
          (r"organum", "organum"), (r"\bmotet", "motet"), (r"virelai", "virelai"), (r"ballata", "ballata"), (r"\bballade\b", "balada"),
          (r"rondeau", "rondeau"), (r"\blai\b", "lai"), (r"estampie|istanpitta|estampida", "estampida"), (r"\blauda\b", "lauda"),
          (r"cantiga", "cantiga"), (r"\bhymn|\bhymnus", "himne"), (r"sequentia|sequence", "seqüència"), (r"villancico", "villancico"),
          (r"\bcaccia\b", "caccia"), (r"madrigal", "madrigal"), (r"magnificat", "Magnificat"), (r"\bcarol\b", "carol"), (r"planctus", "planctus"),
          (r"responsori", "responsori"), (r"antiphon|antifona", "antífona"), (r"introit", "introit")]
FORMES = [(re.compile(a), b) for a, b in FORMES]


CIUTAT = {"Q515", "Q1549591", "Q1637706", "Q200250", "Q5119", "Q22865", "Q15284"}
POBLE = {"Q532", "Q3957", "Q747074", "Q484170", "Q2039348", "Q262166", "Q42744322", "Q1093829", "Q15127012", "Q116457956", "Q13218690"}
REG = {"Q6256", "Q3624078", "Q3336843", "Q82794", "Q1620908", "Q1250464", "Q3024240", "Q417175", "Q5107", "Q10860585", "Q107390"}
PUNT = {"Q8502", "Q44613", "Q1088552", "Q16970", "Q2977", "Q160742"}   # muntanya, monestir, abadia, església, catedral: punt, no regió
GENERIC = {"benedicamus domino", "kyrie", "gloria", "credo", "sanctus", "agnus dei", "alleluia", "magnificat", "kyrie eleison", "deo gratias"}   # títols litúrgics genèrics: no són concordança


def net(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", s)).strip()


def base(t):   # títol sense parèntesis ni folis, per trobar la mateixa peça en dos reculls
    t = re.sub(r"\([^()]*\)|\[[^\]]*\]", " ", t or "")
    return net(re.split(r"\s[-–:]\s", t)[0])


def aplica(d, RC):
    W = json.loads((A / "brut/reculls-wd.json").read_text()); E, L = W["E"], W["L"]; ENT = {**W.get("R", {}), **{k: v for k, v in W.get("T", {}).items() if not k.startswith("-")}}; T = W.get("T", {})
    Q = W.get("Q") or {"query": {"pages": {}}}; nrm = {x["to"]: x["from"] for x in Q["query"].get("normalized", [])}; CR = {}
    for pg in Q["query"]["pages"].values():
        ii = (pg.get("imageinfo") or [{}])[0]; m = ii.get("extmetadata", {})
        g = lambda k: html.unescape(re.sub(r"<[^>]+>", "", (m.get(k) or {}).get("value", ""))).strip()
        CR[nrm.get(pg["title"], pg["title"])[5:].replace("_", " ")] = dict(a=g("Artist") or g("Credit"), l=g("LicenseShortName"), lu=g("LicenseUrl"), u=ii.get("descriptionurl", ""))
    vals = lambda e, p: [c["mainsnak"].get("datavalue", {}).get("value") for c in e.get("claims", {}).get(p, [])]
    lab = lambda e, p: [L.get(v["id"]) for v in vals(e, p) if isinstance(v, dict) and v.get("id") and L.get(v["id"])]
    uniq = lambda xs: list(dict.fromkeys(x for x in xs if x))
    try: ZONA = json.loads((A / "brut/tradicions-zona.json").read_text())
    except FileNotFoundError: ZONA = {}
    for r in d["reculls"]:
        e = E.get(r.get("wd") or "", {}); i = r["id"]
        tip = [net(x) for x in lab(e, "P31")]
        r["sig"] = SIG.get(i, "")
        r["tipus"] = "tradicio" if i in TRADICIO else "manuscrit" if any(re.search(r"manuscri|codex|codi|canconer", x) for x in tip) else ""
        lca = lambda k: ((ENT.get(k, {}).get("labels") or {}).get("ca") or {}).get("value")
        p31 = lambda k: {v["id"] for v in vals(ENT.get(k, {}), "P31") if isinstance(v, dict)}
        coord = lambda k: next(([round(v["latitude"], 4), round(v["longitude"], 4)] for v in vals(ENT.get(k, {}), "P625") if isinstance(v, dict)), None)
        ids = [v["id"] for p_ in ("P276", "P195") for v in vals(e, p_) if isinstance(v, dict) and v.get("id")]
        ins = [k for k in dict.fromkeys(ids) if not CIUTAT & p31(k)]
        ins = [k for k in ins if lca(k)][:1]
        r["on"] = [lca(k) for k in ins]   # només la institució principal, amb etiqueta catalana; si no n'hi ha, buit
        og = [v["id"] for p_ in ("P1071", "P291") for v in vals(e, p_) if isinstance(v, dict) and v.get("id")]
        ll = RC.get(i, {}).get("lloc")
        if not og and ll: og = [k for k, x in T.items() if not k.startswith("-") and (x.get("sitelinks", {}).get("cawiki") or {}).get("title") == ll]
        r["orig"] = [lca(k) or ll for k in og[:1]] or ([ll] if ll else [])
        r["coord"] = None
        if og and coord(og[0]):
            r["coord"] = coord(og[0])
            if REG & p31(og[0]): r["coord_reg"] = 1   # país o regió: aproximada
        elif ins and coord(ins[0]): r["coord"] = coord(ins[0]); r["coord_on"] = 1
        a = []
        for v in vals(e, "P571"):
            if isinstance(v, dict) and v.get("precision", 0) >= 8:
                y = int(v["time"][1:5]); a += [y, y + (9 if v["precision"] == 8 else 0)]
        a += [int(v["time"][1:5]) for p_ in ("P1319", "P1326") for v in vals(e, p_) if isinstance(v, dict) and v.get("precision", 0) >= 8]
        r["anys"] = [min(a), max(a)] if a else None
        r["dig"] = next((v for p_ in ("P953", "P6108") for v in vals(e, p_) if isinstance(v, str)), "")
        r["diamm"] = ""   # Wikidata no té cap identificador DIAMM per a aquests reculls
        r["sig_arx"] = next((v for v in vals(e, "P217") if isinstance(v, str)), "")
        if i in SENSE_ANY: r["segle"] = None   # l'any de capa 2 només serveix per ordenar: cap font en dona la data
        r["tradicio"] = uniq(lab(e, "P136"))   # només Wikidata (gènere o moviment); res de classificació nostra
        r["llengua"] = uniq(lab(e, "P407"))
        sl = e.get("sitelinks", {})
        r["vq"] = (sl.get("cawiki") or {}).get("title", ""); r["wp"] = (sl.get("enwiki") or {}).get("title", "")
        if i in ZONA and ZONA[i]: r["zona"] = ZONA[i]   # llocs concrets de Wikidata (P2341/P276/P131/P495 amb P625); països sencers, no
        r["img"] = next((v for v in vals(e, "P18") if isinstance(v, str) and not v.lower().endswith(".pdf")), "")
        r["img_c"] = CR.get(r["img"].replace("_", " ")) if r["img"] else None   # crèdit de Commons: {a, l, lu, u}
    AT = {}
    try:
        for rc, en, au in json.loads((A / "brut/mss-atr.json").read_text()): AT[(rc, net(en))] = re.sub(r"\s*\[[^\]]*\]", "", au).strip()
    except FileNotFoundError: pass
    NUM = {}
    try:
        for rc in json.loads((A / "brut/manuscrits.json").read_text())["reculls"]:
            for pc in rc["peces"]:
                if pc.get("num"): NUM.setdefault((rc["id"], base(pc["en"])), pc["num"])
    except FileNotFoundError: pass
    try: FO = json.loads((A / "brut/fonts-obres.json").read_text())
    except FileNotFoundError: FO = {}
    for o in d["obres"]:   # obres amb autor conegut que també són en un recull: font = [ids de recull]
        f = FO.get(o["c"])
        if f:
            k = f.get(base(o.get("en") or o["titol"])) or f.get(base(o["titol"]))
            if k: o["font"] = sorted(set(k))
    O = [o for o in d["obres"] if o.get("recull")]
    for o in O:   # ubicació dins el manuscrit («Folio 119 verso - 120 recto»): fora del títol, al camp foli
        m = re.search(r"\s*\((?:folio|fol\.?|f\.)\s*([^()]*)\)", o["titol"], re.I)
        if m:
            o["foli"] = m[1].strip(); o["titol"] = (o["titol"][:m.start()] + o["titol"][m.end():]).strip()
            if o.get("movs"): o["movs"] = [re.sub(r"\s*\((?:folio|fol\.?|f\.)\s*[^()]*\)", "", x, flags=re.I).strip() for x in o["movs"]]
    per = {}
    for o in O:
        b = re.sub(r"\b[ivx]+$", "", base(o["titol"])).strip()
        if not o.get("sencer") and o["recull"]["id"] not in TRADICIO and b not in GENERIC and len(b.split()) > 1: per.setdefault(base(o["titol"]), set()).add(o["recull"]["id"])
    for o in O:
        c = o.get("cat") or ""
        if re.match(r"^[A-Z][A-Za-z]* \d", c): o["n"] = c
        elif NUM.get((o["recull"]["id"], base(o["titol"]))): o["n"] = NUM[(o["recull"]["id"], base(o["titol"]))]
        t = net(o["titol"])
        o["forma"] = next((b for a, b in FORMES if a.search(t)), None)
        k = per.get(base(o["titol"])) or set()
        o["conc"] = None if o["recull"]["id"] in TRADICIO else sorted(k - {o["recull"]["id"]}) or None
        a = AT.get((o["recull"]["id"], net(o.get("en") or o["titol"])))
        if a and not o.get("atr"): o["atr"] = a   # «atribuïda a», nom en text tal com el dona la font
