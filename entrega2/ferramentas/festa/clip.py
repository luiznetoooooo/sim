import sys; sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r6'); from clipes import *
from scipy.optimize import minimize
def V(**p): d=dict(P0); d.update(p); return d
def mao(p,lado,alvo,cot=None,x0=(40,40,20,90)):
    """ajusta o braço para o punho cair em 'alvo' (relativo à cabeça)"""
    j=9 if lado=='L' else 13
    def f(x):
        q=dict(p); q['a'+lado]=tuple(x[:3]); q['e'+lado]=x[3]; G=solve(V(**q)); Z=fk(G[None],np.zeros((1,3)))[0]
        e=((Z[j]-Z[5]-np.array(alvo))**2).sum()*400+((x[2]/90)**2)*.3+max(0,x[3]-138)**2*.01+max(0,-x[3])**2
        if cot is not None: e+=((Z[j-1]-Z[5]-np.array(cot))**2).sum()*60
        return e
    r=minimize(f,x0,method='Nelder-Mead',options=dict(maxiter=4000,xatol=.05,fatol=1e-5)); print(lado,r.x.round(1),round(r.fun,3)); return tuple(r.x[:3]),r.x[3]
st=dict(sp=(2,0,0),nk=(-6,0,0),tL=(4,8,10),tR=(2,8,12),kL=8,kR=6)
def u(**k): return dict(st,**k)
a=u(sp=(4,8,-3),nk=(-10,-4,0),aR=(22,96,-72),eR=98,cR=6,aL=(-14,20,-6),eL=72)
b=u(sp=(-3,-8,4),nk=(-20,4,0),aR=(20,158,-30),eR=10,cR=17,aL=(26,18,-6),eL=84,cL=2)
authored('fe_punho',[(0,a),(.3,b),(.46,dict(b,aR=(24,150,-34),eR=26)),(.74,dict(a,sp=(3,6,-2))),(1,a)],n=32,loopact=True)
a=u(sp=(-8,3,0),nk=(-26,0,0),aR=(12,164,0),eR=6,cR=16,aL=(24,138,0),eL=22,cL=12)
authored('fe_dedo',[(0,a),(.5,dict(a,sp=(-11,-4,0),nk=(-30,0,0),aR=(18,156,0),eR=14,aL=(18,148,0),eL=10)),(1,a)],n=30,loopact=True)
o=u(sp=(5,-14,5),nk=(6,-14,10))
fR,eR=mao(o,'R',(-.22,-.11,.06),(-.38,-.22,.10),(30,70,0,130))
o=dict(o,aR=fR,eR=eR,cR=8)
authored('fe_orelha',[(0,dict(o,aL=(28,40,-30),eL=34)),(.28,dict(o,sp=(7,-18,6),aL=(52,62,-40),eL=58)),(.5,dict(o,sp=(4,-12,4),aL=(28,42,-30),eL=30)),(.76,dict(o,sp=(7,-20,7),nk=(8,-18,12),aL=(54,64,-40),eL=62)),(1,dict(o,aL=(28,40,-30),eL=34))],n=44,loopact=True)
a=u(sp=(12,0,0),nk=(-14,0,0),aL=(26,40,-50),aR=(26,40,-50),eL=42,eR=42,cL=-3,cR=-3)
b=u(sp=(-9,0,0),nk=(-12,0,0),aL=(50,88,-78),aR=(50,88,-78),eL=62,eR=62,cL=15,cR=15)
authored('fe_chama',[(0,a),(.36,b),(.5,dict(b,sp=(-10,0,0),aL=(54,96,-78),aR=(54,96,-78),eL=52,eR=52)),(.86,dict(a,sp=(11,4,0))),(1,a)],n=36,loopact=True)
a=u(sp=(4,8,5),nk=(-6,14,6),aL=(20,84,10),eL=34,cL=10,aR=(40,46,-10),eR=108)
authored('fe_ombro',[(0,a),(.35,dict(a,sp=(0,4,6),aR=(26,136,0),eR=40,aL=(24,88,10))),(.6,dict(a,sp=(3,6,5),aR=(34,100,-6),eR=90)),(1,a)],n=36,loopact=True)
g=dict(h=(12,0,0),sp=(12,0,0),nk=(-14,0,0),tL=(40,10,8),tR=(38,10,8),kL=58,kR=56,fL=-14,fR=-14,aL=(30,56,-10),aR=(34,60,-10),eL=88,eR=84,cL=2,cR=2)
t=dict(h=(0,0,0),sp=(-5,0,0),nk=(-14,0,0),tL=(4,8,8),tR=(2,8,8),kL=6,kR=6,fL=30,fR=30,aL=(30,122,0),aR=(30,130,0),eL=50,eR=40,cL=12,cR=12,y=.03)
authored('fe_pulinho',[(0,g),(.2,t),(.42,dict(t,y=.33,tL=(24,10,8),kL=52,tR=(6,9,8),kR=40,sp=(-3,5,0),aL=(18,146,0),aR=(18,154,0),eL=20,eR=14)),(.66,dict(t,y=.05,tL=(12,8,8),kL=16,tR=(10,8,8),kR=16,fL=20,fR=20,aL=(28,112,0),aR=(28,118,0),eL=58,eR=50)),(.82,dict(g,tL=(34,10,8),kL=50,tR=(32,10,8),kR=48)),(1,g)],n=32,loopact=True)
r0=dict(h=(8,0,0),sp=(6,8,0),nk=(-8,0,0),tL=(34,6,6),kL=16,fL=-4,tR=(-10,6,6),kR=76,fR=24,aL=(-30,18,0),eL=80,aR=(24,18,0),eR=92)
r1=dict(h=(6,0,0),sp=(4,-4,0),nk=(-12,0,0),tL=(4,6,6),kL=30,fL=-14,tR=(36,6,6),kR=92,fR=10,aL=(20,22,0),eL=84,aR=(-34,24,0),eR=80)
r2=dict(h=(2,4,0),sp=(-4,-10,0),nk=(-16,0,0),tL=(-28,6,6),kL=10,fL=38,tR=(78,6,6),kR=98,fR=14,aL=(44,30,0),eL=78,aR=(30,84,0),eR=104,cR=8,y=.02)
r3=dict(h=(-4,8,0),sp=(-12,10,0),nk=(-14,0,0),tL=(-16,8,6),kL=52,fL=34,tR=(64,8,6),kR=88,fR=18,aL=(24,34,0),eL=80,aR=(22,160,0),eR=6,cR=18,y=.52)
r4=dict(h=(2,2,0),sp=(4,4,0),nk=(-12,0,0),tL=(-8,8,6),kL=48,fL=24,tR=(34,7,6),kR=20,fR=4,aL=(10,40,0),eL=70,aR=(34,104,0),eR=56,y=.12)
r5=dict(h=(10,0,0),sp=(12,-4,0),nk=(-12,0,0),tL=(10,7,6),kL=74,fL=10,tR=(28,7,6),kR=34,fR=-10,aL=(20,30,0),eL=78,aR=(36,48,0),eR=84)
r6=dict(h=(8,0,0),sp=(8,-6,0),nk=(-8,0,0),tL=(40,6,6),kL=66,fL=0,tR=(-22,6,6),kR=22,fR=30,aL=(-20,20,0),eL=80,aR=(26,20,0),eR=86)
authored('fe_salto',[(0,r0),(.09,r1),(.19,r2),(.42,r3),(.50,dict(r3,y=.50,eR=16)),(.68,r4),(.78,r5),(.92,r6),(1,dict(r6,tL=(44,6,6),kL=40))],n=48)
k2=dict(hy=.47,h=(-8,0,0),sp=(-8,0,0),nk=(-16,0,0),tL=(2,17,6),tR=(2,17,6),kL=114,kR=114,fL=48,fR=48,aL=(26,58,-14),aR=(26,58,-14),eL=108,eR=108)
authored('fe_ergue',[(0,k2),(.28,dict(hy=.52,h=(14,0,0),sp=(16,0,0),nk=(-16,0,0),tL=(74,10,6),kL=96,fL=-4,tR=(-2,12,6),kR=100,fR=44,aL=(34,34,0),aR=(20,36,0),eL=60,eR=60)),(.6,dict(h=(20,0,0),sp=(16,0,0),nk=(-18,0,0),tL=(58,9,8),kL=66,fL=-18,tR=(-4,9,8),kR=58,fR=24,aL=(20,40,0),aR=(16,44,0),eL=40,eR=40)),(1,dict(st,sp=(-4,0,0),nk=(-12,0,0),aL=(22,74,0),aR=(22,78,0),eL=22,eR=22,cL=6,cR=6))],n=36)
a=u(sp=(17,0,0),nk=(30,4,0),aL=(-8,13,-8),aR=(-10,13,-8),eL=14,eR=16,cL=-3,cR=-3)
authored('sad3',[(0,a),(.5,dict(a,sp=(20,3,0),nk=(34,-6,0),aL=(-12,13,-8),aR=(-6,13,-8))),(1,a)],n=20,loopact=True)
c=dict(hy=.44,h=(22,0,0),sp=(34,0,0),nk=(20,0,0),tL=(26,15,6),tR=(26,15,6),kL=118,kR=118,fL=46,fR=46,aL=(84,14,0),eL=14,aR=(84,16,0),eR=30)
hi=dict(c,sp=(20,8,0),nk=(6,0,0),aR=(104,40,0),eR=112); lo=dict(c,sp=(38,-6,0),nk=(24,0,0),aR=(74,16,0),eR=12)
authored('gk_chao',[(0,c),(.14,hi),(.22,lo),(.36,hi),(.44,lo),(.62,dict(c,sp=(42,0,0),nk=(34,0,0),aR=(70,18,0),eR=24)),(.85,dict(c,sp=(41,0,0),nk=(32,5,0))),(1,c)],n=60,loopact=True)
salva('fe_punho','fe_dedo','fe_orelha','fe_chama','fe_ombro','fe_pulinho','fe_salto','fe_ergue','sad3','gk_chao')

import fcntl,os
with open('/tmp/claude-0/s/508990973152/scratchpad/r6/clipes.lock','w') as L:
    fcntl.flock(L,fcntl.LOCK_EX); t=open(F).read(); H,C2=t[:t.index(K)],le()
    if C2.pop('fe_nome',None) is not None:
        b=bytearray(); M={}
        for k,(q,h,m) in C2.items(): m=dict(m); m['o']=len(b); m['n']=len(q); b+=np.round(np.clip(q,-1,1)*32767).astype(np.int16).tobytes()+np.round(h*10000).astype(np.int16).tobytes(); M[k]=m
        open(F+'.tmp','w').write(H+K+json.dumps(dict(clips=M,b64=base64.b64encode(bytes(b)).decode()),separators=(',',':'))+';\n'); os.replace(F+'.tmp',F); print('sem fe_nome',len(M))
