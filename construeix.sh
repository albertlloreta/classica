#!/bin/sh
# Fa dist/ amb la web sencera: català a l'arrel, anglès a en/ (scripts/angles.py).
set -e
cd "$(dirname "$0")"
# Retrats que existeixen, perquè la web no en demani cap que no hi és
{ printf '/* Fet per construeix.sh: compositors amb retrat a img/ */\nconst RETRATS=new Set("'
  ls img/*.jpg | sed 's|img/||;s|\.jpg$||' | grep -v '^og' | LC_ALL=C sort | paste -sd' ' - | tr -d '\n'
  printf '".split(" "));\nconst retrat=(id,atributs,mida)=>RETRATS.has(id)?`<img src="img/${mida?mida+"/"+id+".webp":id+".jpg"}" ${mida?`onerror="this.onerror=null;this.src=\047img/${id}.jpg\047" `:""}${atributs}>`:'"''"';\n'; } > .retrats.tmp
cmp -s .retrats.tmp retrats.js && rm .retrats.tmp || mv .retrats.tmp retrats.js
mkdir -p dist
rsync -a --delete --exclude=/en --exclude=/_headers --exclude=/robots.txt \
  --exclude=scripts --exclude=eines --exclude='propostes*' --exclude='maqueta*' --exclude=dist --exclude=src --exclude=dades-anonim --exclude=radio-anonim \
  --exclude=wrangler.jsonc --exclude='*.sh' --exclude=README.md --exclude='.*' --exclude=radio/graella.json --exclude=radio/pistes.json --exclude=/joc --exclude=/app.json --exclude=/Dockerfile --exclude=/dades.json ./ dist/
V=$(cksum < retrats.js | cut -d' ' -f1)
sed "s|retrats\.js?v=0|retrats.js?v=$V|" index.html > dist/index.html
printf 'User-agent: *\nAllow: /\n' > dist/robots.txt
# Imatges a la mida a què es mostren; scripts i estils en paquets amb el hash al nom
python3 eines/imatges.py dist
python3 eines/empaqueta.py dist
# Memòria cau: fonts i paquets (pk-*) amb hash al nom, per sempre; la resta de JS i CSS es revalida; JSON i HTML sempre revalidats (ETag), llevat de dades/index.json i dades/c/*, que es demanen amb ?v=<hash>.
cat > dist/_headers <<'H'
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/en/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/pk-*
  Cache-Control: public, max-age=31536000, immutable
/en/pk-*
  Cache-Control: public, max-age=31536000, immutable
/img/*
  Cache-Control: public, max-age=604800
/en/img/*
  Cache-Control: public, max-age=604800
/*.json
  Cache-Control: no-cache
/dades/index.json
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
/dades/c/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
/en/dades/index.json
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
/en/dades/c/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
/
  Cache-Control: no-cache
/*.html
  Cache-Control: no-cache
/*/
  Cache-Control: no-cache
/prototip-*
  X-Robots-Tag: noindex
H
python3 scripts/angles.py dist
