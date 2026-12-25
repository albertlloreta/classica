#!/bin/bash
# A poc a poc, HORES hores (6 si no es diu res). Para a la tercera protesta de YouTube.
cd "$(dirname "$0")"; fi=$(date -v+${HORES:-6}H +%s); pausa=${PAUSA0:-6}; talls=0
echo "començo $(date +%H:%M)"
while [ "$(date +%s)" -lt "$fi" ]; do
  PAUSA=$pausa perl -e 'alarm shift; exec @ARGV' $(( fi-$(date +%s) )) python3 busca-obres.py; c=$?
  [ $c = 0 ] && break
  if [ $c = 3 ]; then talls=$((talls+1)); [ $talls -ge 3 ] && echo "tres talls: plego" && break; pausa=$((pausa*2)); echo "tall $talls: espero 90 min, pausa $pausa s"; sleep 5400
  elif [ $c = 4 ]; then sleep 600; else echo "surt amb codi $c"; break; fi
done
for i in 1 2 3; do python3 build.py > brut/build.log 2>&1 && break; sleep 30; done; tail -3 brut/build.log; echo "final $(date +%H:%M)"
