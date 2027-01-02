#!/bin/sh
# Esculpe los autos y deja ../autos.bin. Requiere lo mismo que genera.sh
set -e; cd "$(dirname "$0")"; L="camioneta cuatro citycar furgon rcamioneta rcuatro rcitycar rfurgon"
for p in $L; do python3 autos.py $p; done
node simpa.mjs $L; gzip -9nf autos.bin; mv autos.bin.gz ../autos.bin; for p in $L; do rm -f $p.raw $p.json; done
