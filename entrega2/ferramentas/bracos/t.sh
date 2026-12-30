# t.sh saida.png W H NC COLS 'JSON linhas'  (OLD=1 usa old/)
S=/tmp/claude-0/s/508990973152/scratchpad/r6/bracos; f=$S/_$$.js; echo "window.LINHAS=$6;window.NC=$4;window.COLS=$5;window.CLOSE=${CLOSE:-1};window.DIST=${DIST:-3.1};" > $f; cat $S/tira.js >> $f; node $S/shot.js $S/$1 $f $2 $3; rm $f
