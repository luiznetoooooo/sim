import sys; sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r6'); from clipes import *
st=dict(sp=(4,0,0),nk=(0,0,0),tL=(8,8,10),tR=(-2,8,14),kL=12,kR=8,aL=(2,14,4),aR=(2,14,4),eL=30,eR=30)
def u(**k): return dict(st,**k)
L3=lambda nm,a,b,c=None,**k: authored(nm,[(0,a),(.36,b),(.7,c or b),(1,a)],loopact=True,**k)
# do chão: apoia a mão, um joelho, de pé
f0=dict(hy=.24,h=(74,0,12),sp=(8,0,0),nk=(-34,8,0),tL=(26,8,8),kL=60,fL=34,tR=(8,8,8),kR=24,fR=42,aL=(104,34,0),aR=(98,38,0),eL=48,eR=54)
f1=dict(hy=.42,h=(48,0,4),sp=(18,0,0),nk=(-34,6,0),tL=(88,12,8),kL=112,fL=6,tR=(12,10,8),kR=74,fR=44,aL=(78,24,0),aR=(88,24,0),eL=16,eR=14)
f2=dict(hy=.56,h=(26,-6,0),sp=(24,6,0),nk=(-30,0,0),tL=(86,10,6),kL=98,fL=-10,tR=(-6,10,8),kR=92,fR=46,aL=(48,20,10),aR=(20,28,0),eL=70,eR=40)
f3=dict(h=(20,0,0),sp=(18,0,0),nk=(-24,0,0),tL=(54,9,8),kL=62,fL=-16,tR=(-10,9,10),kR=40,fR=26,aL=(10,24,0),aR=(24,24,0),eL=40,eR=48)
authored('br_levanta',[(0,f0),(.26,f1),(.52,f2),(.78,f3),(1,u(sp=(8,0,0),nk=(-6,0,0),aL=(-4,20,0),aR=(-4,20,0),eL=34,eR=34))],n=36)
# testa a testa: peito para a frente, queixo recolhido, braços para trás
t=dict(h=(5,0,0),sp=(12,0,0),nk=(9,0,0),tL=(20,7,8),kL=22,fL=-4,tR=(-14,7,16),kR=14,fR=6,aL=(-20,24,-4),aR=(-18,24,-4),eL=36,eR=34,cL=-2,cR=-2)
authored('br_testa',[(0,t),(.25,dict(t,sp=(15,3,0),nk=(8,-3,2),aL=(-26,28,-4),aR=(-14,24,-4))),(.55,dict(t,sp=(10,0,1),nk=(12,2,-2),aL=(-16,24,-4),aR=(-24,28,-4),eR=42)),(.8,dict(t,sp=(14,-3,0),nk=(8,3,0))),(1,t)],n=36,loopact=True)
# empurrão no peito: arma, solta o corpo e volta (contato ~0,34 a 0,56)
e0=dict(h=(2,0,0),sp=(4,0,0),nk=(-2,0,0),tL=(10,7,8),kL=16,tR=(-6,7,14),kR=14,aL=(30,20,14),aR=(30,20,14),eL=100,eR=100)
e1=dict(h=(2,0,0),sp=(-4,0,0),nk=(4,0,0),tL=(12,7,8),kL=22,tR=(-8,7,14),kR=22,aL=(26,26,18),aR=(26,26,18),eL=122,eR=122,cL=4,cR=4)
e2=dict(h=(10,0,0),sp=(10,0,0),nk=(-8,0,0),tL=(34,7,6),kL=34,fL=-8,tR=(-18,7,14),kR=14,fR=18,aL=(76,10,14),aR=(76,10,14),eL=44,eR=44)
e3=dict(h=(14,0,0),sp=(16,0,0),nk=(-16,0,0),tL=(42,7,6),kL=44,fL=-12,tR=(-26,7,14),kR=12,fR=30,aL=(86,12,8),aR=(86,12,8),eL=8,eR=8,cL=4,cR=4)
authored('br_empurra',[(0,e0),(.2,e1),(.36,e2),(.52,e3),(.68,dict(e3,sp=(14,0,0),aL=(74,16,4),aR=(74,16,4),eL=22,eR=22)),(1,dict(st,sp=(8,0,0),nk=(-6,0,0),aL=(6,24,-6),aR=(6,24,-6),eL=36,eR=36))],n=34)
# quem leva: o peito afunda, a cabeça chicoteia, os braços abrem para equilibrar
q0=u(sp=(8,0,0)); q1=u(h=(-6,0,0),sp=(16,0,0),nk=(16,0,0),aL=(58,28,0),aR=(56,30,0),eL=34,eR=34,cL=6,cR=6)
q2=u(h=(-9,0,0),sp=(-6,6,0),nk=(-10,0,0),aL=(38,64,-12),aR=(30,58,-12),eL=40,eR=44,cL=6,cR=6); q3=u(h=(4,0,0),sp=(14,-4,0),nk=(-8,0,0),aL=(6,48,-8),aR=(14,40,-8),eL=48,eR=44)
authored('br_tranco',[(0,q0),(.14,q1),(.36,q2),(.68,q3),(1,u(sp=(8,0,0),nk=(-4,0,0),aL=(-4,22,0),aR=(-4,22,0),eL=34,eR=34))],n=34)
# dedo em riste, cobrando
x=u(sp=(9,-8,0),nk=(-6,6,0),aR=(74,12,2),eR=26,aL=(-10,20,0),eL=34,cR=3)
L3('br_xinga',x,dict(x,sp=(13,-14,0),aR=(82,8,2),eR=8),dict(x,sp=(8,-4,0),nk=(-4,4,3),aR=(66,20,6),eR=62,aL=(8,30,-20),eL=52),n=34)
# "não fiz nada": braços abertos, palmas para cima
n=u(sp=(-2,0,0),nk=(-4,0,0),aL=(26,38,-52),aR=(26,38,-52),eL=66,eR=66,cL=8,cR=8)
L3('br_nada',n,dict(n,sp=(4,4,0),nk=(2,-6,4),aL=(34,48,-56),aR=(34,48,-56),eL=54,eR=54,cL=14,cR=14),dict(n,aL=(20,32,-48),aR=(24,34,-48),eL=76,eR=72,cL=4,cR=4),n=36)
# calma: palmas à frente, na altura do peito
c=u(sp=(4,0,0),aL=(44,22,8),aR=(44,22,8),eL=84,eR=84); L3('br_calma',c,dict(c,aL=(34,24,8),aR=(34,24,8),eL=72,eR=72,sp=(8,0,0)),c,n=34)
# segura por trás / contém pela frente / quem é segurado força para a frente
s=u(h=(2,0,0),sp=(8,0,0),nk=(-2,8,0),aL=(70,14,24),aR=(60,20,24),eL=50,eR=50,cL=3,cR=3); L3('br_segura',s,dict(s,sp=(4,3,0)),dict(s,sp=(10,-3,0)),n=30)
k=u(sp=(14,0,0),nk=(-12,0,0),aL=(74,14,10),aR=(74,14,10),eL=42,eR=42,cL=3,cR=3); L3('br_contem',k,dict(k,sp=(18,3,0),eL=34),dict(k,sp=(12,-3,0),eR=34),n=30)
p=u(h=(6,0,0),sp=(16,-14,0),nk=(-14,8,0),aR=(88,10,0),eR=14,aL=(-24,30,0),eL=40,cR=6); L3('br_puxa',p,dict(p,sp=(20,-6,-4),aR=(80,18,4),eR=40),dict(p,sp=(12,-18,2),aR=(94,8,0),eR=6),n=32)
# reclama com o juiz: mão no peito, braços abertos
r=u(sp=(4,0,0),nk=(-8,0,0),aL=(30,46,-54),aR=(30,46,-54),eL=48,eR=48,cL=10,cR=10); authored('br_reclama',[(0,r),(.2,dict(r,sp=(10,4,0),aL=(44,60,-56),aR=(40,56,-56),eL=26,eR=28)),(.42,dict(r,sp=(4,-4,0),nk=(-4,0,5),aR=(40,6,58),eR=112,aL=(26,40,-50),eL=60)),(.62,dict(r,sp=(8,-2,0),aR=(42,4,60),eR=108,aL=(34,52,-54),eL=40)),(.82,dict(r,sp=(0,4,0),nk=(-12,0,-4))),(1,r)],n=44,loopact=True)
# juiz: apito à boca; separa de braços abertos; tira o cartão do bolso do peito e ergue
z=u(sp=(2,0,0),aL=(0,12,4),eL=22); authored('jz_apito',[(0,dict(z,aR=(4,12,4),eR=30)),(.28,dict(z,nk=(4,0,0),aR=(66,26,34),eR=132)),(.75,dict(z,nk=(4,0,0),aR=(66,26,34),eR=132)),(1,dict(z,aR=(10,14,4),eR=36))],n=30)
j=u(sp=(4,0,0),nk=(-2,0,0),aL=(26,72,-10),aR=(26,72,-10),eL=16,eR=16,cL=4,cR=4); L3('jz_separa',j,dict(j,sp=(6,8,0),aL=(20,78,-10),aR=(34,66,-10)),dict(j,sp=(3,-8,0),aL=(34,66,-10),aR=(20,78,-10)),n=34)
b=dict(z,sp=(4,0,0),nk=(16,0,0),aR=(30,18,52),eR=118)
authored('jz_cartao',[(0,dict(z,aR=(6,12,6),eR=34)),(.22,b),(.34,dict(b,aR=(26,20,50),eR=122)),(.5,dict(z,sp=(2,-4,0),nk=(0,0,0),aR=(84,24,10),eR=66,cR=6)),(.64,dict(z,sp=(-3,-6,0),nk=(-4,0,0),aR=(22,166,0),eR=8,cR=16)),(1,dict(z,sp=(-3,-6,0),nk=(-3,0,0),aR=(18,168,0),eR=5,cR=17))],n=44)
# camisa: braços cruzados na barra e puxa; gira no alto; joga
a=u(sp=(10,0,0),nk=(18,0,0),aL=(26,-6,58),aR=(26,-6,58),eL=54,eR=54)
authored('ca_tira',[(0,u()),(.3,a),(.45,dict(a,sp=(14,0,0),aL=(22,-6,60),aR=(22,-6,60),eL=58,eR=58)),(.72,dict(a,sp=(-2,0,0),nk=(8,0,0),aL=(96,26,56),aR=(96,26,56),eL=106,eR=106,cL=10,cR=10)),(1,dict(a,sp=(-10,0,0),nk=(-4,0,0),aL=(150,24,30),aR=(150,24,30),eL=74,eR=74,cL=16,cR=16))],n=34)
g=u(sp=(-4,0,0),nk=(-12,0,0),aL=(20,60,-10),eL=30,cR=14)
authored('ca_gira',[(0,dict(g,aR=(30,150,0),eR=30)),(.25,dict(g,sp=(-4,-4,-3),aR=(0,142,0),eR=36,aL=(26,70,-10))),(.5,dict(g,aR=(-14,158,0),eR=30)),(.75,dict(g,sp=(-4,4,3),aR=(14,170,0),eR=22,aL=(14,54,-10))),(1,dict(g,aR=(30,150,0),eR=30))],n=28,loopact=True)
authored('ca_joga',[(0,dict(g,aR=(20,150,0),eR=30)),(.3,dict(st,h=(-4,-22,0),sp=(-12,-16,0),nk=(-4,24,0),tL=(20,8,8),kL=16,tR=(-10,8,14),kR=26,aR=(-44,60,0),eR=60,aL=(66,30,0),eL=30,cR=4)),(.52,dict(st,h=(4,10,0),sp=(2,14,0),nk=(-14,-10,0),tL=(26,8,8),kL=24,tR=(-22,8,14),kR=16,fR=24,aR=(96,60,0),eR=20,aL=(10,34,0),eL=40,cR=14)),(.68,dict(st,h=(10,18,0),sp=(12,16,0),nk=(-22,-16,0),tL=(24,8,8),kL=26,tR=(-26,8,14),kR=20,fR=30,aR=(118,20,0),eR=8,aL=(-10,30,0),eL=44,cR=12)),(1,u(sp=(-2,0,0),nk=(-14,0,0),aR=(30,70,0),eR=40,aL=(20,60,0),eL=40))],n=36)
N=[k for k in CL if k[:3] in('br_','jz_','ca_')]
if __name__=='__main__': salva(*N)
