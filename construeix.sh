#!/bin/sh
# Fa dist/ amb la web sencera: català a l'arrel, anglès a en/ (scripts/angles.py).
set -e
cd "$(dirname "$0")"
# Retrats que existeixen, perquè la web no en demani cap que no hi és
{ printf '/* Fet per construeix.sh: compositors amb retrat a img/ */\nconst RETRATS=new Set("'
  ls img/*.jpg | sed 's|img/||;s|\.jpg$||' | grep -v '^og' | LC_ALL=C sort | paste -sd' ' - | tr -d '\n'
  printf '".split(" "));\nconst retrat=(id,atributs)=>RETRATS.has(id)?`<img src="img/${id}.jpg" ${atributs}>`:'"''"';\n'; } > .retrats.tmp
cmp -s .retrats.tmp retrats.js && rm .retrats.tmp || mv .retrats.tmp retrats.js
mkdir -p dist
rsync -a --delete --exclude=/en --exclude=/_headers --exclude=/robots.txt \
  --exclude=scripts --exclude='propostes*' --exclude='maqueta*' --exclude=dist --exclude=src --exclude=dades-anonim --exclude=radio-anonim \
  --exclude=wrangler.jsonc --exclude='*.sh' --exclude=README.md --exclude='.*' --exclude=radio/graella.json --exclude=radio/pistes.json --exclude=/joc --exclude=/app.json --exclude=/Dockerfile --exclude=/dades.json ./ dist/
V=$(cksum < retrats.js | cut -d' ' -f1)
sed "s|retrats\.js?v=0|retrats.js?v=$V|" index.html > dist/index.html
printf 'User-agent: *\nAllow: /\n' > dist/robots.txt
# Memòria cau: fonts amb hash al nom, per sempre; JS i CSS un dia (pujar ?v= a l'HTML en canviar-los); JSON i HTML sempre revalidats (ETag).
cat > dist/_headers <<'H'
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/en/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/*.js
  Cache-Control: public, max-age=86400
/*.css
  Cache-Control: public, max-age=86400
/img/*
  Cache-Control: public, max-age=604800
/en/img/*
  Cache-Control: public, max-age=604800
/*.json
  Cache-Control: no-cache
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
