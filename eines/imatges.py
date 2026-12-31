#!/usr/bin/env python3
"""Imatges a la mida a què es mostren, només a dist/ (els originals no es toquen). Ho crida construeix.sh.
img/m/<id>.webp  retrat petit de compositor (llistes, Explorador, graella): costat llarg 360 px
img/p/<id>.webp  retrat de la fitxa del compositor: costat llarg 420 px
img/i/<id>.jpg   foto d'intèrpret: costat llarg 440 px (en el lloc)
img/r/<id>.jpg   imatge de recull: costat llarg 720 px (en el lloc)
img/epoques/m/<id>.webp   època a 800 px d'amplada (rajoles de la portada)
Memòria cau a .cache-img/ per no refer res que no hagi canviat."""
import os, sys, subprocess, hashlib, shutil
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
ARREL = Path(__file__).resolve().parent.parent
DIST = Path(sys.argv[1]) if len(sys.argv) > 1 else ARREL / 'dist'
CAU = ARREL / '.cache-img'

def feina():
    for f in sorted((ARREL / 'img').glob('*.jpg')):
        if f.name.startswith('og'): continue
        yield f, DIST / 'img/m' / (f.stem + '.webp'), 'webp', 360
        yield f, DIST / 'img/p' / (f.stem + '.webp'), 'webp', 420
    for d, mida in (('i', 440), ('r', 720)):
        for f in sorted((ARREL / 'img' / d).glob('*.jpg')):
            yield f, DIST / 'img' / d / f.name, 'jpg', mida
    for f in sorted((ARREL / 'img/epoques').glob('*.webp')):
        yield f, DIST / 'img/epoques/m' / f.name, 'webp', 800

def mides(f):
    o = subprocess.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', str(f)], capture_output=True, text=True).stdout.split()
    return int(o[-3]), int(o[-1])
amplada = lambda f: mides(f)[0]
alcada = lambda f: mides(f)[1]

def fes(t):
    src, dst, fmt, mida = t
    st = src.stat()
    clau = hashlib.sha1(f'{src}|{st.st_size}|{int(st.st_mtime)}|{fmt}|{mida}|3'.encode()).hexdigest()
    c = CAU / (clau + '.' + fmt)
    if not c.exists():
        tmp = c.with_suffix('.tmp.' + fmt)
        if fmt == 'webp':
            r = subprocess.run(['nice', '-n', '10', 'cwebp', '-quiet', '-q', '78', *(['-resize', str(mida), '0'] if 'epoques' in str(src) else ['-resize', *( [str(mida), '0'] if amplada(src) >= alcada(src) else ['0', str(mida)] )]), str(src), '-o', str(tmp)])
        else:
            r = subprocess.run(['nice', '-n', '10', 'sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '72', '-Z', str(mida), str(src), '--out', str(tmp)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if r.returncode or not tmp.exists(): return 'error', src
        # si no guanya res (ja era petita), es queda l'original
        if fmt == src.suffix[1:] and tmp.stat().st_size >= st.st_size: tmp.unlink(); shutil.copy2(src, c)
        else: tmp.rename(c)
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(c, dst)
    return 'ok', src

CAU.mkdir(exist_ok=True)
L = list(feina())
with ThreadPoolExecutor(3) as ex:
    res = list(ex.map(fes, L))
err = [str(s) for r, s in res if r == 'error']
print(f'imatges: {len(L) - len(err)} a mida' + (f', {len(err)} amb error: ' + ', '.join(err[:5]) if err else ''))
