#!/bin/sh
# Publica classica.allr.cat (Worker classica). Copia a dist/ només la web i la ràdio, i després wrangler deploy.
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
rsync -a --exclude=scripts --exclude='propostes*' --exclude='maqueta*' --exclude=dist --exclude=src --exclude=dades-anonim --exclude=radio-anonim \
  --exclude=wrangler.jsonc --exclude=desplega.sh --exclude='.*' --exclude=radio/graella.json --exclude=radio/pistes.json --exclude=/joc --exclude=/app.json --exclude=/Dockerfile --exclude=/dades.json ./ dist/
printf 'User-agent: *\nDisallow: /\n' > dist/robots.txt
# Memòria cau: fonts amb hash al nom, per sempre; JS i CSS un dia (pujar ?v= a l'HTML en canviar-los); JSON i HTML sempre revalidats (ETag).
cat > dist/_headers <<'H'
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/*.js
  Cache-Control: public, max-age=86400
/*.css
  Cache-Control: public, max-age=86400
/img/*
  Cache-Control: public, max-age=604800
/*.json
  Cache-Control: no-cache
/
  Cache-Control: no-cache
/*.html
  Cache-Control: no-cache
/*/
  Cache-Control: no-cache
H
npx wrangler@4.156.0 deploy "$@"
