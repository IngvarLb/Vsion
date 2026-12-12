#!/bin/sh
# vieV-Website lokal starten: doppelklicken, der Browser oeffnet sich.
cd "$(dirname "$0")"
PORT=8089
( sleep 1; open "http://localhost:$PORT/" ) &
# server.py liefert auch Teilabrufe aus: die grossen Videos im Kopfbereich brauchen sie fuer die Dauerschleife
exec python3 server.py "$PORT"
