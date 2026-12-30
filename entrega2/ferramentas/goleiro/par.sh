#!/bin/bash
# par.sh <js> <dif> <N total> : 2 processos com sementes diferentes, soma
cd $(dirname $0); H=$((${3}/2)); for i in 1 2; do JSR=$PWD/$1/ V=1 SD=$((i*101)) NB=$((i*100000)) node humano.js $2 $H > /tmp/par_$$_$i & done; wait
node -e '
const fs=require("fs"),T={};for(const i of [1,2])for(const l of fs.readFileSync("/tmp/par_'$$'_"+i,"utf8").split("\n")){const m=l.match(/^d\d (.{24}) n\s+(\d+) gol\s+(\d+)% def\s+(\d+)% fora\s+(\d+)% bloq\s+(\d+)% sobra\s+(\d+)%/);if(!m)continue;const k=m[1].trim(),n=+m[2],t=T[k]=T[k]||[0,0,0,0,0];t[0]+=n;for(let j=0;j<4;j++)t[j+1]+=n*m[3+j]/100}
const f=process.env.F?new RegExp(process.env.F):/./;for(const k in T){const t=T[k];if(f.test(k))console.log(k.padEnd(26),String(t[0]).padStart(5)," gol/def/fora/bloq ",t.slice(1).map(x=>String(Math.round(x/t[0]*100)).padStart(3)).join(" "))}'
rm /tmp/par_$$_*
