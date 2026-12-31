"""Parteix dades.json per a la web: dades/index.json (lleuger), dades/c/<compositor>.json (detall) i dades/versio.json (hashos).
Ús: python3 scripts/particio.py (el crida build.py després d'escriure dades.json; no toca dades.json).

index.json = {camps, camps_v, compositors, instruments, territoris, generes, af, segells, interprets:[[id,nom,rols,k]], obres:[fila]}
  fila obra (ordre de camps): id (sense el prefix «compositor-»), c (índex a compositors), titol, cat, any, aprox, genere (índex a generes), ins, af (índex a af),
    auto, wd, imp, recull_ordre, v, recull (índex a reculls, null a la posició 0), sencer (1 = el recull sencer),
    atr («atribuïda a», autor que no és al catàleg), e (etapa de l'obra, només a les d'Anònim). Un camp buit val 0 i els 0 del final s'ometen; generes, af i segells tenen null a la posició 0.
  Id sencer de l'obra = compositor.id + "-" + id, o bé l'id sense el «=» si comença per «=» (passa amb unes poques).
  v = llista de versions: [sufix, durada en s, [índexs a interprets], dor, any, segell (índex a segells), reed (1/0), afegit (dies des del 2025-01-01; 0 = desconegut)];
    id sencer de la versió = id sencer de l'obra + "-" + sufix, o bé el sufix sense el «=». Buit = 0, com a les obres.
  interprets: rols = llista dels rols no buits, del més freqüent al menys; k = posició on comença el cognom dins nom
    (ordenar per nom.slice(k)); 0 per als conjunts i els noms d'un sol mot. Si no hi ha rols ni k, la fila acaba al nom.
index.alias = {id sencer vell d'obra: id sencer nou}: obres de recull ajuntades a l'obra del seu autor (només en format Anònim).
reculls.json (i index.reculls) = [{id, nom, anys:[inici,fi], segle, t (índex a territoris), e, obres, wd}].
Format Anònim per defecte (des del 2026-12-25); amb ANONIM=0, dades/ surt amb els reculls com a compositors (format antic).
c/<compositor>.json = {obra_id: {text, movs, grav}} amb grav sencer, igual que a dades.json.
versio.json = {index: hash, c: {compositor: hash}}: la web demana fitxer?v=hash, i el navegador el pot guardar a la memòria cau.
"""
import json, hashlib, pathlib, re, os
from collections import Counter
A = pathlib.Path(__file__).resolve().parent.parent
CO = ["id", "c", "titol", "cat", "any", "aprox", "genere", "ins", "af", "auto", "wd", "imp", "recull_ordre", "v", "recull", "sencer", "atr", "e"] + (["n", "forma", "conc", "foli", "font"] if os.environ.get("FONTS", "1") == "1" else [])
CV = ["sufix", "durada", "interp", "dor", "any", "segell", "reed", "afegit"]
EPOCA = __import__("datetime").date(2025, 1, 1)   # afegit = dies des d'aquesta data


def afegits(O):
    """Data d'entrada de cada versió: brut/afegit.json {obra|vídeo: dies}. Una versió nova hi entra amb la data del fitxer de la cerca
    que la va acceptar (brut/obres o brut/interprets); si no n'hi ha, amb la d'avui. Les que ja hi eren abans de la cerca (fetes a mà,
    archive.org) valen 0: data desconeguda."""
    import datetime, glob
    F = A / "scripts/brut/afegit.json"; L = json.loads(F.read_text()) if F.exists() else None
    primer = L is None; L = L or {}
    font = {}
    for f in glob.glob(str(A / "scripts/brut/obres/*.json")) + glob.glob(str(A / "scripts/brut/interprets/*/*.json")):
        try: r = json.loads(open(f).read())
        except Exception: continue
        if not isinstance(r, dict): continue
        dia = (datetime.date.fromtimestamp(os.path.getmtime(f)) - EPOCA).days
        xs = list((r.get("obres") or {}).values()) if "obres" in r else [r]
        for x in xs:
            for p in (x.get("pistes") or [])[:1]: font[p.get("id")] = min(dia, font.get(p.get("id"), dia))
        for p in r.get("peces") or []: font[p["id"]] = min(dia, font.get(p["id"], dia))
    avui = (datetime.date.today() - EPOCA).days; nous = 0
    for o in O:
        for g in o["grav"]:
            v = (g.get("pistes") or [{}])[0].get("v") or g.get("item") or g["id"]; k = o["id"] + "|" + v
            if k not in L: L[k] = font.get(v, 0 if primer else avui); nous += 1
            g["afegit"] = L[k]
    if nous: F.write_text(json.dumps(L, separators=(",", ":")))

J = dict(ensure_ascii=False, separators=(",", ":"))


def retalla(f):
    f = [0 if x in (None, "", []) else x for x in f]
    while f and f[-1] == 0: f.pop()
    return f


def taula():
    l, ix = [None], {}
    def get(x):
        if x in (None, ""): return 0
        if x not in ix: ix[x] = len(l); l.append(x)
        return ix[x]
    return l, get


GRUP = re.compile(r"(?i)orch|orq|orkest|filharm|philharm|symphon|sinfoni|simfon|chor|coro|\bcor\b|choeur|chœur|choir|singer|voices|"
    r"ensemb|quart|quatuor|cuarteto|\btri[oó]\b|quintet|consort|\bband|banda|kammer|soloist|players|acad|capell|kapell|cappella|collegium|"
    r"schola|musica|musique|music\b|concert|camerata|opera|kantorei|baroque|barock|barroc|virtuos|\bthe\b|coral|vocal|solist|armoni|musikverein|/|^(il|la|le|les|el|i|die|der|das|l'|lo|los|las|gli)\b|"
    r"staatskap|gewandhaus|harmon|radio|rundfunk|festival|nacional|national|society|filarm|cantor|ars\b|"
    r"\bnova\b|antiqu|antiga|duo\b|\bdúo|sextet|octet|septet|wind|brass|strings|cordes|cuerda|sonat|tafel|\bart\b|scholars|sixteen|kings|clerks")
PART = {"van", "von", "de", "del", "della", "delle", "di", "da", "du", "des", "der", "den", "ten", "ter", "dos", "das", "do", "y", "i", "le", "la", "zu", "af", "st.", "mc"}
SUF = {"jr", "jr.", "sr", "sr.", "ii", "iii", "iv"}


def cognom(nom):
    "Posició on comença el cognom dins nom (0 si és un conjunt o un sol mot), per ordenar per nom.slice(k)."
    w = re.sub(r"\s*\(.*", "", nom).split()
    if len(w) < 2 or "," in nom or GRUP.search(nom): return 0
    i = len(w) - 1
    while i > 1 and w[i].lower().strip(",") in SUF: i -= 1
    while i > 1 and w[i - 1].lower() in PART: i -= 1
    return len(" ".join(w[:i])) + 1


def escriu(p, s):
    p.parent.mkdir(parents=True, exist_ok=True)
    b = s.encode()
    if not p.exists() or p.read_bytes() != b: p.write_bytes(b)
    return hashlib.sha1(b).hexdigest()[:8]


# Reculls → «Anònim» (aprovat per l'Albert, 2026-12-25). Compositor «anonim» sense dates; cada obra d'un recull porta recull={id,nom},
# e (etapa del recull) si és d'Anònim, sencer=1 si és el recull sencer; si l'autor és conegut (ATR), passa al compositor del catàleg,
# o es queda a Anònim amb atr («atribuïda a»). Els ids de les obres no canvien (porten el prefix del recull).
# Autors: atribucions.py (amb fonts). Si l'obra passa a un compositor que ja té una obra amb el mateix títol, les versions s'hi
# ajunten i l'id vell queda a index.alias = {id vell: id nou}, perquè els enllaços no es trenquin.
from atribucions import de as atribucio


def anonim(d):
    C, O = d["compositors"], d["obres"]
    RC = {c["id"]: c for c in C if c.get("recull")}
    tn = lambda s: re.sub(r"[^a-z0-9]+", " ", __import__("unicodedata").normalize("NFKD", s).encode("ascii", "ignore").decode().lower()).strip()
    alias, fora = {}, set()
    for o in O:
        r = RC.get(o["c"])
        if not r: continue
        o["recull"] = dict(id=r["id"], nom=r["nom"])
        if o["titol"] == r["nom"]: o["sencer"] = 1
        a = atribucio(o)
        if a and a[3]: o.pop("recull", None)
        if a and a[0]:
            o["c"] = a[0]; t = tn(re.sub(r"\s*\([^()]*\)$", "", o["titol"]))
            u = next((y for y in O if y["c"] == a[0] and y is not o and (tn(y["titol"]) == t or tn(y["titol"]).startswith(t + " "))), None)
            if u: u["grav"] += o["grav"]; alias[o["id"]] = u["id"]; fora.add(id(o))
        else:
            o["c"] = "anonim"; o["e"] = r["e"]
            if a and a[1]: o["atr"] = a[1]
    O[:] = [o for o in O if id(o) not in fora]; d["alias"] = alias
    d["reculls"] = [dict(id=r["id"], nom=r["nom"], anys=[r.get("neix"), r.get("mor")], segle=(r["neix"] - 1) // 100 + 1 if r.get("neix") else None,
                         t=r.get("t"), e=r["e"], obres=sum(1 for o in O if (o.get("recull") or {}).get("id") == r["id"]), wd=r.get("wd")) for r in RC.values()]
    if os.environ.get("FONTS", "1") == "1": __import__("fonts").aplica(d, RC)
    d["compositors"] = [c for c in C if not c.get("recull")] + [dict(id="anonim", nom="Anònim", curt="Anònim", e="", text="", imp=0)]
    return d


def main():
    d = json.loads((A / "dades.json").read_text()); afegits(d["obres"])
    surt(anonim(d) if os.environ.get("ANONIM", "1") == "1" else d, A / os.environ.get("DADES_DIR", "dades"))   # format Anònim per defecte des del 2026-12-25; ANONIM=0, l'antic


def surt(d, D):
    C, O = d["compositors"], d["obres"]
    ci = {c["id"]: i for i, c in enumerate(C)}
    RC = d.get("reculls") or []; ri = {r["id"]: i + 1 for i, r in enumerate(RC)}
    gen, g_ = taula(); af, a_ = taula(); seg, s_ = taula()
    interp, ii, rols = [], {}, {}
    files, det = [], {}
    for o in O:
        vs = []
        for g in o["grav"]:
            ix = []
            for p in g["interp"]:
                if p["id"] not in ii: ii[p["id"]] = len(interp); interp.append([p["id"], p["nom"]])
                ix.append(ii[p["id"]])
                if p.get("rol"): rols.setdefault(p["id"], Counter())[p["rol"]] += 1
            vid = g["id"][len(o["id"]) + 1:] if g["id"].startswith(o["id"] + "-") else "=" + g["id"]
            vs.append(retalla([vid, sum(x.get("s") or 0 for x in g["pistes"]), ix,
                               g.get("dor"), g.get("any"), s_(g.get("segell")), 1 if g.get("reed") else 0, g.get("afegit")]))
        oid = o["id"][len(o["c"]) + 1:] if o["id"].startswith(o["c"] + "-") else "=" + o["id"]
        files.append(retalla([oid, ci[o["c"]], o["titol"], o.get("cat"), o.get("any"),
                              1 if o.get("aprox") else 0, g_(o.get("genere")), o.get("ins"), a_(o.get("af")),
                              o.get("auto"), o.get("wd"), o.get("imp"), o.get("recull_ordre"), vs,
                              ri.get((o.get("recull") or {}).get("id"), 0), o.get("sencer"), o.get("atr"), o.get("e")] + ([o.get("n"), o.get("forma"), o.get("conc"), o.get("foli"), o.get("font")] if os.environ.get("FONTS", "1") == "1" else [])))
        det.setdefault(o["c"], {})[o["id"]] = dict(text=o.get("text", ""), movs=o.get("movs", []), grav=o["grav"])
    interp = [retalla([i, n, [r for r, _ in rols[i].most_common()] if i in rols else 0, cognom(n)]) for i, n in interp]
    idx = dict(camps=CO, camps_v=CV, compositors=C, instruments=d["instruments"], territoris=d["territoris"],
               reculls=[None] + RC, alias=d.get("alias") or {}, generes=gen, af=af, segells=seg, interprets=interp, obres=files)
    ver = dict(index=escriu(D / "index.json", json.dumps(idx, **J)), c={})
    for c, x in det.items(): ver["c"][c] = escriu(D / "c" / (c + ".json"), json.dumps(x, **J))
    for p in (D / "c").glob("*.json"):
        if p.stem not in det: p.unlink()
    if RC: ver["reculls"] = escriu(D / "reculls.json", json.dumps(RC, **J))
    elif (D / "reculls.json").exists(): (D / "reculls.json").unlink()
    escriu(D / "versio.json", json.dumps(ver, **J))
    print("particio:", D.name, len(files), "obres,", len(det), "fitxers de compositor")


if __name__ == "__main__": main()
