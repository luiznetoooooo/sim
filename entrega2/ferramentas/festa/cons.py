import sys; modo=sys.argv[1]; sys.argv=['x']
sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r6/bracos'); import bra6, clipes
A='/tmp/claude-0/s/508990973152/scratchpad/r6/festa/'
clipes.F=A+'antes-conserta.js'; C=clipes.le()      # sempre do clipe sem conserto: nunca aplica duas vezes
L='fe_dedo fe_chama fe_ombro fe_pulinho sad3 fe_salto fe_ergue fe_aviao fe_ceu fe_joelho fe_abraco'.split(); N={}
for k in L: bra6.O[k]=C[k]; bra6.conserta(k,amin=9); N[k]=bra6.novo[k]
clipes.F=A+'old/player-anim.js' if modo=='dev' else '/home/user/sim/futebol-arcade/js/assets/player-anim.js'
if len(sys.argv)>9: pass
S=[k for k in L if k not in open(A+'fora.txt').read().split()]; clipes.grava({k:N[k] for k in S})
