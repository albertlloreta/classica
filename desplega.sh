#!/bin/sh
# Publica cecilia.allr.cat (Worker classica, només fitxers estàtics): fa dist/ i després wrangler deploy.
set -e
cd "$(dirname "$0")"
rm -rf dist
./construeix.sh
npx wrangler@4.156.0 deploy "$@"
