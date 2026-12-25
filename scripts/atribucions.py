"""Autors de les peces dels reculls (aprovat per l'Albert i la coordinació, 2026-12-25). Sense consultes.
Cada entrada: (compositor del catàleg o None, nom de l'autor, font, treu_recull).
  - compositor del catàleg: l'obra hi passa (i, si ja hi té una obra amb el mateix títol, s'hi ajunta; l'id vell queda d'àlies).
  - None: es queda a Anònim amb atr = nom.
  - treu_recull: la peça no és del manuscrit (és d'un disc que en barreja d'altres).
Fonts:
  W  = es.wikipedia.org, «Cancionero de Palacio», taula «Listado completo de obras» (wikitext baixat el 2026-12-25; títol
       i autor comprovats per programa: només les coincidències exactes, sense accents ni puntuació).
  MB = MusicBrainz, release 04a592c9-adae-46aa-ae7f-f66e1b0d11e8 (Gothic Voices, «Echoes of an Old Hall», Linn 2021),
       compositor de cada pista. Old Hall és un manuscrit anglès: les peces de Dufay, Binchois, Lymburgia i Haucourt no en són.
  T  = el títol de la mateixa pista diu el manuscrit d'origen.
"""
W, MB, T = "es.wikipedia: Cancionero de Palacio", "MusicBrainz 04a592c9 (Echoes of an Old Hall)", "títol de la pista"

# Per id d'obra
ATR = {
    "cancionero-palacio-ay-triste-que-vengo": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-amor-con-fortuna": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-fata-la-parte": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-los-sospiros-no-sosiegan": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-daca-bailemos-carillo": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-qu-es-de-ti-desconsolado": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-senora-de-hermosura": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-pues-que-jamas-olvidaros": ("juan-del-encina", "Juan del Encina", W, 0),
    # Aquestes quatre coincideixen amb W normalitzant l'ortografia (h- inicial, y/i), acceptat per la coordinació:
    "cancionero-palacio-oy-comamos-y-bebamos": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-pedro-i-bien-te-quiero": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-si-habra-en-este-baldres": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-si-amor-pone-las-escalas": ("juan-del-encina", "Juan del Encina", W, 0),
    "cancionero-palacio-callen-todas-las-galanas": (None, "Pedro de Lagarto", W, 0),
    "cancionero-palacio-tir-alla-que-non-quiero": (None, "Alonso", W, 0),
    "cancionero-palacio-aquella-mora-garrida": (None, "Gabriel Mena", W, 0),
    "cancionero-palacio-por-las-sierras-de-madrid": (None, "Francisco de Peñalosa", W, 0),
    "cancionero-palacio-pues-bien-para-esta": (None, "Garcimuñoz", W, 0),
    "cancionero-palacio-o-desdichado-de-mi-instrumental": (None, "Badajoz", W, 0),
    "cancionero-palacio-dos-anades-madre": (None, "Juan de Anchieta", W, 0),
    "cancionero-palacio-ave-color-vini-clari-instrumental": (None, "Juan Ponce", W, 0),
    "cancionero-palacio-o-voy-instrumental": (None, "Roma", W, 0),
    "las-huelgas-cum-sint-difficilia-salomoni-tria-notre-dame-conductus-mss-f": (None, "", T, 1),
}

# Per vídeo de la primera pista (Old Hall: hi ha títols repetits al mateix disc)
ATRV = {
    "J0-_eNSu5F4": (None, "Matheus de Sancto Johanne", MB, 0),
    "WxZ4J9mck9s": (None, "Thomas Damett", MB, 0),
    "y9Kbhgmw__A": (None, "John Cooke", MB, 0),
    "8HF_QZnjmGg": (None, "John Cooke", MB, 0),
    "80xTc2PFDJ0": (None, "Leonel Power", MB, 0),
    "tA88brrbKAo": (None, "John Forest", MB, 0),
    "Ll2SzjQxQg0": (None, "Johannes de Lymburgia", MB, 1),
    "K_qAEcMO5jg": ("dufay", "Guillaume Dufay", MB, 1),
    "Td9TqbTkAAo": (None, "Leonel Power", MB, 0),
    "_AEuhCFDtLQ": ("dufay", "Guillaume Dufay", MB, 1),
    "qe1sH50aeuA": (None, "Johannes Haucourt", MB, 1),
    "UP5MK2O0C0E": ("binchois", "Gilles Binchois", MB, 1),
    "uNKDPoTxU2U": ("binchois", "Gilles Binchois", MB, 1),
    "Mv8uuyPylGs": (None, "Thomas Damett", MB, 0),
    "Mcb6BsO0TOc": (None, "Pycard", MB, 0),
}


def de(o):
    "Atribució d'una obra: per id, o per la primera pista si totes les versions coincideixen"
    if o["id"] in ATR: return ATR[o["id"]]
    if any(len(g.get("pistes") or []) != 1 for g in o.get("grav", [])): return None   # una peça és una pista (el disc sencer, no)
    a = {ATRV.get((g.get("pistes") or [{}])[0].get("v")) for g in o.get("grav", [])}
    return a.pop() if len(a) == 1 else None


def cognom(nom):
    return nom.split()[-1] if nom else ""
