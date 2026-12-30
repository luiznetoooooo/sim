"""Autoria de clipes. Rodar com $S/m/ve/bin/python. Uso num script seu:
  import sys; sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r6'); from clipes import *
  authored('nome',[(0,dict(...)),(1,dict(...))],n=30[,loopact=True]); salva('nome')      # cria/troca clipe
  C=le(); q,h,m=C['jog']; ...altera q (n,22,4)...; grava({'jog':(q,h,m)})                # edita clipe existente
Parâmetros de pose: ver P0/solve em r3/animacoes/gen.py (aL=(flexão,abdução,rotação), eL=cotovelo, cL=clavícula, tL/kL/fL perna, sp tronco, nk pescoço, h quadril, y altura extra).
grava() relê o arquivo sob trava, então vários agentes podem usar ao mesmo tempo. Exemplos: r4/gen2.py"""
import sys,json,base64,fcntl
sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r3/animacoes'); _a=sys.argv; sys.argv=['x']
from gen import *; from anim import *
sys.argv=_a
F='/tmp/claude-0/s/508990973152/scratchpad/e2/jogo/js/assets/player-anim.js'; K='ASSETS.playerAnim = '
def _le():
    s=open(F).read(); i=s.index(K); A=json.loads(s[i+len(K):].rstrip().rstrip(';')); raw=base64.b64decode(A['b64']); C={}
    for k,m in A['clips'].items():
        n=m['n']; C[k]=((np.frombuffer(raw,np.int16,n*88,m['o']).reshape(n,22,4)/32767.).copy(),(np.frombuffer(raw,np.int16,n*3,m['o']+n*176).reshape(n,3)/10000.).copy(),m)
    return s[:i],C
def le(): return _le()[1]
def grava(novos):
    with open('/tmp/claude-0/s/508990973152/scratchpad/r6/clipes.lock','w') as L:
        fcntl.flock(L,fcntl.LOCK_EX); H,C=_le(); C.update(novos); b=bytearray(); M={}
        for k,(q,h,m) in C.items():
            m=dict(m); m['o']=len(b); m['n']=len(q); b+=np.round(np.clip(q,-1,1)*32767).astype(np.int16).tobytes()+np.round(h*10000).astype(np.int16).tobytes(); M[k]=m
        t=H+K+json.dumps(dict(clips=M,b64=base64.b64encode(bytes(b)).decode()),separators=(',',':'))+';\n'
        import os; open(F+'.tmp','w').write(t); os.replace(F+'.tmp',F); print('gravado',list(novos),len(b)//1024,'KB')
def salva(*nomes): grava({k:(CL[k]['q'],CL[k]['h'],dict(n=len(CL[k]['q']),loop=bool(CL[k]['loop'] or CL[k].get('loopact')))) for k in nomes})
def glob(q):
    L=q2m(q); G=L.copy()
    for j in range(1,22): G[:,j]=np.einsum('nij,njk->nik',G[:,PAR[j]],L[:,j])
    return G
