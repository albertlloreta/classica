#!/usr/bin/env python3
"""Ajunta els <script src> i els <link rel=stylesheet> seguits de cada pàgina en un paquet per tipus (pk-<hash>.js, pk-<hash>.css,
a l'arrel de dist/). El nom canvia amb el contingut: el navegador el pot guardar per sempre i ja no cal pujar ?v= a mà.
Només a dist/. Ho crida construeix.sh abans de scripts/angles.py (que en copia el resultat a en/)."""
import re, sys, hashlib
from pathlib import Path
DIST = Path(sys.argv[1])
PAGINES = ['index.html', 'radio/index.html']
ETIQ = re.compile(r'<script src="([^"]+)"></script>|<link rel="stylesheet" href="([^"]+)">')

def local(u):
    return not re.match(r'^(https?:)?//', u)

def fes(pag):
    f = DIST / pag; h = f.read_text(); dir_ = f.parent
    pre = '../' * pag.count('/')
    n = 0; res = []
    # trams de tags seguits (només espais entre ells) del mateix tipus
    tags = list(ETIQ.finditer(h))
    k = 0
    while k < len(tags):
        m = tags[k]; tipus = 'js' if m.group(1) else 'css'
        grup = [m]; j = k + 1
        while j < len(tags):
            t = tags[j]; tt = 'js' if t.group(1) else 'css'
            if tt != tipus or h[grup[-1].end():t.start()].strip(): break
            grup.append(t); j += 1
        urls = [(g.group(1) or g.group(2)) for g in grup]
        if len(grup) > 1 and all(local(u) for u in urls):
            parts = []
            for u in urls:
                p = (dir_ / u.split('?')[0]).resolve()
                txt = p.read_text()
                parts.append(f'/* {p.relative_to(DIST.resolve())} */\n' + txt + ('\n;' if tipus == 'js' else '') + '\n')
            cos = ''.join(parts)
            nom = f'pk-{hashlib.sha1(cos.encode()).hexdigest()[:12]}.{tipus}'
            (DIST / nom).write_text(cos)
            etq = f'<script src="{pre}{nom}"></script>' if tipus == 'js' else f'<link rel="stylesheet" href="{pre}{nom}">'
            res.append((grup[0].start(), grup[-1].end(), etq)); n += 1
        k = j
    for a, b, etq in reversed(res):
        h = h[:a] + etq + h[b:]
    f.write_text(h)
    return n

tot = sum(fes(p) for p in PAGINES)
print('paquets:', tot)
