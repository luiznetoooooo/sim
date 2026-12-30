import sys; sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r6'); from clipes import *
from scipy.optimize import least_squares
def palma(p):
    q=solve(dict(P0,**p)); z=fk(q[None],np.array([[p.get('hx',0),hipH,p.get('hz',0)]]))[0]; so=soles(q[None],z[None]).min(); z[:,1]-=so-p.get('y',0) if p.get('hy') is None else hipH-p['hy']; return z[9]+.36*(z[9]-z[8]), z[13]+.36*(z[13]-z[12])
def ik(p,L=None,R=None,w=.0005):
    """leva as palmas a L/R (m, x>0 = esquerda, z = frente), perto da pose inicial"""
    p=dict(P0,**p); x0=np.array([*p['aL'],p['eL'],*p['aR'],p['eR']],float)
    def mk(x): return dict(p,aL=tuple(x[:3]),eL=x[3],aR=tuple(x[4:7]),eR=x[7])
    def f(x):
        l,r=palma(mk(x)); return np.concatenate([(l-np.array(L)) if L is not None else np.zeros(3),(r-np.array(R)) if R is not None else np.zeros(3),(x-x0)*w,[max(0,2-x[3])*.05,max(0,2-x[7])*.05,max(0,x[3]-145)*.05,max(0,x[7]-145)*.05]])
    s=least_squares(f,x0,max_nfev=60); o=mk(s.x); l,r=palma(o); e=[np.linalg.norm(l-L) if L is not None else 0,np.linalg.norm(r-R) if R is not None else 0]
    if max(e)>.03: print('  ik erro',np.round(e,3),np.round(s.x))
    return o
st=dict(sp=(0,0,0),nk=(0,0,0),tL=(4,8,12),tR=(2,8,14),kL=8,kR=6)
def laco(nome,a,b,n=32): authored(nome,[(0,a),(.5,b),(1,a)],n=n,loopact=True)
# placa: braços altos, mãos nos lados da placa
up=dict(st,nk=(-4,0,0),cL=14,cR=14,aL=(150,24,0),aR=(150,24,0),eL=34,eR=34)
laco('placa',ik(up,(.33,1.97,.17),(-.33,1.97,.17)),ik(dict(up,sp=(-1,2,1)),(.34,1.985,.17),(-.32,1.96,.17)))
# troféu no peito, erguido e entregue
ch=dict(st,sp=(-2,0,0),nk=(8,0,0),aL=(38,8,30),aR=(38,8,30),eL=86,eR=86)
TP=((.075,1.10,.36),(-.075,1.10,.36)); laco('trofeu',ik(ch,*TP),ik(dict(ch,sp=(-3,3,0),nk=(12,3,0)),(.075,1.115,.36),(-.075,1.115,.36)))
tu=dict(st,sp=(-7,0,0),nk=(-10,4,0),cR=16,aR=(168,14,0),eR=16,aL=(20,120,0),eL=60)
A=ik(tu,None,(-.20,2.12,.12)); laco('trofeu_alto',dict(A,aL=(14,136,0),eL=22),dict(ik(dict(tu,sp=(-9,0,0)),None,(-.18,2.15,.14)),aL=(0,112,0),eL=52),n=30)
tc=dict(st,sp=(-8,0,0),nk=(-16,0,0),cL=16,cR=16,aL=(160,12,0),aR=(160,12,0),eL=24,eR=24)
laco('taca',ik(tc,(.12,2.10,.16),(-.12,2.10,.16)),ik(dict(tc,sp=(-4,0,0)),(.12,1.98,.24),(-.12,1.98,.24)),n=30)
ex=ik(dict(st,sp=(8,0,0),aL=(62,4,14),aR=(62,4,14),eL=26,eR=26),(.075,1.14,.56),(-.075,1.14,.56)); pe=ik(ch,*TP)
authored('entrega',[(0,pe),(.38,ex),(.55,ex),(.8,ik(dict(st,aR=(20,20,0),aL=(20,20,0),eL=60,eR=60),None,None)),(1,st)],n=36)
authored('recebe',[(0,st),(.36,ex),(.55,ex),(1,pe)],n=36)
# mãos: toque de palmas e abraço curto
bm=ik(dict(st,sp=(3,14,0),aR=(98,10,10),eR=44,cR=8,aL=(4,14,0),eL=26),None,(-.10,1.62,.42)); b0=ik(dict(st,sp=(0,-14,0),aR=(80,44,0),eR=84,cR=6,aL=(10,12,0),eL=26),None,(-.36,1.52,.14))
authored('bate_mao',[(0,st),(.3,b0),(.46,bm),(.54,dict(bm,sp=(4,16,0))),(.74,dict(st,aR=(40,16,0),eR=50)),(1,st)],n=36)
ab=dict(st,h=(5,0,0),sp=(10,0,3),nk=(2,-14,-6),tL=(6,8,10),tR=(-4,8,14))
a1=ik(dict(ab,aR=(96,22,10),eR=52,cR=12,aL=(52,16,20),eL=70),(.02,1.13,.50),(-.03,1.36,.55)); a2=ik(dict(ab,aR=(100,26,10),eR=60,cR=12,aL=(52,16,20),eL=70),(.03,1.14,.48),(-.04,1.41,.62))
ar=dict(st,sp=(4,0,0),aR=(82,38,0),eR=36,cR=8,aL=(44,38,0),eL=40)
authored('abraco',[(0,st),(.18,ar),(.36,a1),(.45,a2),(.54,a1),(.63,a2),(.72,a1),(.86,ar),(1,st)],n=48)
# chamar para o meio com a bola debaixo do braço
hs=dict(sp=(5,0,0),nk=(0,0,0),tL=(4,8,8),tR=(4,8,8),aR=(-4,30,10),eR=72)
authored('bola_vamos',[(0,dict(hs,aL=(28,84,0),eL=20,cL=6,nk=(0,26,0))),(.35,dict(hs,aL=(74,44,0),eL=58,sp=(8,-8,0),nk=(0,16,0))),(.55,dict(hs,aL=(56,8,20),eL=92,sp=(8,-12,0))),(1,dict(hs,aL=(28,84,0),eL=20,cL=6,nk=(0,26,0)))],n=32,loopact=True)
authored('vamos',[(0,dict(hs,aR=(10,18,0),eR=70,aL=(28,84,0),eL=20,cL=6)),(.35,dict(hs,aR=(-14,20,0),eR=80,aL=(74,44,0),eL=58,sp=(8,-8,0))),(.55,dict(hs,aR=(-20,20,0),eR=80,aL=(56,8,20),eL=92,sp=(8,-12,0))),(1,dict(hs,aR=(10,18,0),eR=70,aL=(28,84,0),eL=20,cL=6))],n=32,loopact=True)
# cansaço e tristeza
jo=lambda s,y:dict(h=(38,0,0),sp=(16+s,0,0),nk=(-8+y,y,0),tL=(62,12,8),tR=(56,12,8),kL=32,kR=28,fL=0,fR=0,aL=(74,10,0),aR=(74,10,0),eL=14,eR=14)
def maoj(p):
    q=solve(dict(P0,**p)); z=fk(q[None],np.array([[0,hipH,0]]))[0]; so=soles(q[None],z[None]).min(); k1,k2=z[15]-[0,so,0],z[19]-[0,so,0]; return ik(p,k1+[.0,.08,.075],k2+[.0,.08,.075])
laco('maos_joelho',maoj(jo(0,0)),maoj(jo(7,10)),n=40)
sc=lambda n,b:dict(hy=.115,h=(-20,0,0),sp=(44+b,0,0),nk=(n,0,0),tL=(118,16,6),tR=(112,18,6),kL=98,kR=88,fL=0,fR=0,aL=(70,16,0),aR=(70,16,0),eL=30,eR=30)
def maos(p):
    q=solve(dict(P0,**p)); z=fk(q[None],np.array([[0,p['hy'],0]]))[0]; return ik(p,z[15]+[-.10,.01,.13],z[19]+[.10,.0,.14])
laco('senta_chao',maos(sc(22,0)),maos(sc(6,-6)),n=48)
ci=lambda y,n:dict(st,sp=(2,y,0),nk=(n,-y,0),aL=(-14,42,30),aR=(-14,42,30),eL=96,eR=96)
def quad(p):
    return ik(p,(.215,1.02,.16),(-.215,1.02,.16))
laco('maos_cintura',quad(ci(0,8)),quad(ci(5,14)),n=48)
mc=lambda y:dict(st,sp=(-4,y,0),nk=(10,y,0),cL=10,cR=10,aL=(120,58,30),aR=(120,58,30),eL=128,eR=128)
laco('maos_cabeca',ik(mc(0),(.085,1.80,.0),(-.085,1.80,.0)),ik(dict(mc(7),nk=(18,7,0)),(.085,1.785,.035),(-.085,1.785,.035)),n=36)
# palmas no alto para a torcida; técnico
pa=lambda x,s:ik(dict(st,sp=(-5,s,0),nk=(-6,0,0),cL=12,cR=12,aL=(142,10,20),aR=(142,10,20),eL=54,eR=54),(x,1.92,.27),(-x,1.92,.27)); laco('palmas_alto',pa(.17,3),pa(.02,3),n=16)
rc=dict(st,sp=(6,0,0),nk=(-6,0,0)); r1=dict(rc,sp=(-4,0,0),nk=(-10,0,0),aL=(36,62,-30),aR=(36,62,-30),eL=36,eR=36,cL=14,cR=14); r0=dict(rc,aL=(18,18,0),aR=(18,18,0),eL=54,eR=54)
authored('reclama',[(0,r0),(.2,r1),(.45,dict(r1,sp=(-2,12,0),nk=(-8,14,0))),(.62,dict(r0,sp=(10,4,0),nk=(12,0,0))),(.8,dict(r0,aR=(60,6,30),eR=100,nk=(14,0,0))),(1,r0)],n=60,loopact=True)
# aquecendo na beira: saltinhos soltos
aq=lambda y,s:dict(sp=(4,2*s,0),y=y,tL=(14-6*s,7,8),tR=(14+6*s,7,8),kL=26-10*s if y==0 else 18,kR=26+10*s if y==0 else 18,fL=26 if y else 6,fR=26 if y else 6,aL=(14+8*s,16,0),aR=(14-8*s,16,0),eL=52,eR=52)
authored('aquece',[(0,aq(0,1)),(.25,aq(.07,0)),(.5,aq(0,-1)),(.75,aq(.07,0)),(1,aq(0,1))],n=32,loopact=True)
N=['placa','trofeu','trofeu_alto','taca','entrega','recebe','bate_mao','abraco','bola_vamos','vamos','maos_joelho','senta_chao','maos_cintura','maos_cabeca','palmas_alto','reclama','aquece']
if __name__=='__main__': salva(*N)
