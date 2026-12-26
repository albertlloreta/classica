#!/bin/sh
# Servidor local igual que producció, amb /en/. Refà dist/ quan canvia algun fitxer: només cal recarregar.
# Ús: ./desenvolupa.sh [port]   (per defecte 8797)
set -e
cd "$(dirname "$0")"
PORT="${1:-8797}"
./construeix.sh
MARCA=.wrangler/construit; mkdir -p .wrangler; touch "$MARCA"
( while sleep 1; do
    if [ -n "$(find . \( -name dist -o -name .git -o -name .wrangler -o -name node_modules \) -prune -o -type f -newer "$MARCA" -print | head -1)" ]; then
      touch "$MARCA"; ./construeix.sh || true
    fi
  done ) &
trap 'kill $! 2>/dev/null' EXIT INT TERM
echo "Català:  http://localhost:$PORT/"
echo "English: http://localhost:$PORT/en/"
# --compatibility-date: el workerd local d'aquesta versió de wrangler no arriba a la data de wrangler.jsonc (a producció no importa)
npx wrangler@4.156.0 dev --port "$PORT" --local --compatibility-date 2026-10-30
