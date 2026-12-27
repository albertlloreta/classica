#!/usr/bin/env python3
"""Text de la Viquipèdia i imatge de Commons de cada recull (manuscrit o cançoner d'obres anònimes).
  python3 reculls-wiki.py [reculls.json]   (per defecte dades-anonim/reculls.json)
  -> info-r/<id>.json {ca,en,f}   (ca i en: introducció de l'article, com info-c; f: crèdit de la imatge)
  -> img/r/<id>.jpg               (només si el fitxer és a Commons amb llicència lliure)
Fa servir les funcions de retrats-bios.py (pausa i Retry-After)."""
import json, sys, pathlib, importlib.util
A = pathlib.Path(__file__).parent; W = A.parent
s = importlib.util.spec_from_file_location("rb", A / "retrats-bios.py"); rb = importlib.util.module_from_spec(s); s.loader.exec_module(rb)
R = json.loads((W / (sys.argv[1] if len(sys.argv) > 1 else "dades-anonim/reculls.json")).read_text())
tl = {"ca": {r["id"]: r["vq"] for r in R if r.get("vq")}, "en": {r["id"]: r["wp"] for r in R if r.get("wp")}}
tx = {l: rb.intros(l, tl[l].values()) for l in tl}
im = rb.commons([r["img"] for r in R if r.get("img")], 800)
D = W / "info-r"; D.mkdir(exist_ok=True); (W / "img" / "r").mkdir(parents=True, exist_ok=True); fets = 0
for r in R:
    d = {l: b for l in ("ca", "en") if r["id"] in tl[l] and (b := rb.bio(l, tl[l][r["id"]], tx[l].get(tl[l][r["id"]]), 700, 3000))}
    f = im.get(r.get("img") or "")
    if f and rb.baixa(f["src"], W / "img" / "r" / f"{r['id']}.jpg", 800, 82): d["f"] = {k: f[k] for k in ("a", "l", "lu", "u")}
    if d: (D / f"{r['id']}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":"))); fets += 1
    print(r["id"], "ca" in d, "en" in d, "f" in d, flush=True)
print("info-r escrits:", fets, "de", len(R))
