#!/bin/sh
# Servidor local amb el Worker (src/worker.js) davant dels fitxers del repositori: /en/… funciona com a producció.
# Ús: ./desenvolupa.sh [port]   (per defecte 8797). Substitueix «python3 -m http.server», que no coneix el prefix /en/.
set -e
cd "$(dirname "$0")"
PORT="${1:-8797}"
echo "Català:  http://localhost:$PORT/"
echo "English: http://localhost:$PORT/en/"
# --compatibility-date: el workerd local d'aquesta versió de wrangler no arriba a la data de wrangler.jsonc (a producció no importa)
# --host: wrangler dev agafa el primer host de «routes» (classica.allr.cat), i el Worker el redirigiria a cecilia.allr.cat
exec npx wrangler@4.156.0 dev --assets ./ --port "$PORT" --local --compatibility-date 2026-10-30 --host cecilia.allr.cat
