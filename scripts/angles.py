#!/usr/bin/env python3
"""Fa dist/en/: còpia de dist/ amb l'HTML en anglès (lang, títol i metadades) perquè cercadors i xarxes el vegin bé.
La resta de textos els tradueix i18n.js al navegador, que tria l'idioma pel camí /en/."""
import re, shutil, sys
from pathlib import Path

dist = Path(sys.argv[1])
en = dist / 'en'
WEB = 'https://cecilia.allr.cat'
PAGINES = {
    'index.html': ('/', 'Cecília · Classical music sound archive', 'An archive for listening to, comparing and placing classical music in context, from the Middle Ages to the present day, drawing on albums released by record labels.'),
    'radio/index.html': ('/radio/', 'Radio · Cecília', 'Classical music radio around the clock, plus a custom station: choose periods, instruments and composers.'),
}

def posa(html, patro, valor, obligat=True):
    nou, n = re.subn(patro, lambda m: m[1] + valor + m[2], html, count=1)
    if obligat and not n:
        sys.exit(f'angles.py: no trobo {patro}')
    return nou

if en.exists():
    shutil.rmtree(en)
fora = shutil.ignore_patterns('en', 'info', 'prototip*', 'robots.txt', '_headers', 'favicon.ico', 'apple-touch-icon.png', 'LICENSE', 'legal-en.html')
shutil.copytree(dist, en, ignore=fora)
shutil.copy2(dist / 'legal-en.html', en / 'legal.html')

for fitxer, (cami, titol, desc) in PAGINES.items():
    f = en / fitxer
    h = f.read_text()
    h = posa(h, r'(<html lang=")[^"]*(")', 'en')
    h = posa(h, r'(<title>)[^<]*(</title>)', titol)
    h = posa(h, r'(<meta name="description" content=")[^"]*(")', desc, obligat=False)
    for k, v in {'title': titol, 'description': desc, 'image:alt': titol, 'image': WEB + '/img/og-en.jpg?2', 'url': WEB + '/en' + cami, 'locale': 'en_GB'}.items():
        h = posa(h, rf'(<meta property="og:{k}" content=")[^"]*(")', v)
    h = posa(h, r'(<link rel="canonical" href=")[^"]*(")', WEB + '/en' + cami)
    f.write_text(h)
