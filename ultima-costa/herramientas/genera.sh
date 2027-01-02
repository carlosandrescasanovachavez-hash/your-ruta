#!/bin/sh
# Esculpe los personajes y deja ../pers.bin. Requiere: pip install numpy scipy scikit-image; npm i meshoptimizer
set -e; cd "$(dirname "$0")"; L="arriero caleuche imbunche camanchaca pincoya"
for p in $L; do python3 def.py $p; done
node simp.mjs $L; gzip -9nf pers.bin; mv pers.bin.gz ../pers.bin; for p in $L; do rm -f $p.raw $p.json; done
