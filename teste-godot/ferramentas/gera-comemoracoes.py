import sys,json,base64; sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r3/animacoes'); sys.argv=['x']
import gen; from gen import *; from anim import *
s=open('anim-antes.js').read(); H=s[:s.index('ASSETS.playerAnim = ')]; A=json.loads(s[s.index('ASSETS.playerAnim = ')+20:].rstrip().rstrip(';')); raw=base64.b64decode(A['b64']); C={}
for k,m in A['clips'].items():
    n=m['n']; q=np.frombuffer(raw,np.int16,n*88,m['o']).reshape(n,22,4)/32767.; h=np.frombuffer(raw,np.int16,n*3,m['o']+n*176).reshape(n,3)/10000.; C[k]=(q.copy(),h.copy(),m)
def glob(q):
    L=q2m(q); G=L.copy()
    for j in range(1,22): G[:,j]=np.einsum('nij,njk->nik',G[:,PAR[j]],L[:,j])
    return G
def arms(k,w,mid,amp,ab,tw,e0,de,cl=0):
    q,h,m=C[k]; G=glob(q); zl=(G[:,14]@tdir(14))[:,2]; zr=(G[:,18]@tdir(18))[:,2]; s=zl-zr; s=(s-s.mean())/np.abs(s-s.mean()).max()
    f=np.fft.rfft(s); f[2:]=0; s=np.fft.irfft(f,len(s)); s/=np.abs(s).max(); P=[]
    for x in s: P.append(solve(vecp(aR=(mid+amp*x,ab,tw+6*x),aL=(mid-amp*x,ab,tw-6*x),eR=e0+de*x,eL=e0-de*x,cL=cl-2*x,cR=cl+2*x)))
    N=tolocal(np.array(P)); 
    for j in range(6,14):
        y=N[:,j].copy(); sg=np.sign((y*q[:,j]).sum(1)); sg[sg==0]=1; y*=sg[:,None]
        for i in range(1,len(y)):
            if y[i]@y[i-1]<0: y[i]*=-1
        z=q[:,j].copy()
        for i in range(len(z)):
            if z[i]@y[i]<0: z[i]*=-1
        r=z*(1-w)+y*w; q[:,j]=r/np.linalg.norm(r,axis=1,keepdims=True)
def vecp(**p): d=dict(P0); d.update(p); return d
arms('walk',.6,2,16,12,2,24,8); arms('jog',1,-10,30,17,-6,80,8); arms('jog2',1,-10,38,18,-6,86,8); arms('sprint',.85,-8,52,17,-6,90,10)
for k in('burst',):pass
# comemorações
CL.clear(); st=dict(sp=(-3,0,0),nk=(-6,0,0),tL=(4,9,12),tR=(2,9,14),kL=8,kR=6,cL=4,cR=4)
run=dict(sp=(4,0,0),nk=(-6,0,0),tL=(4,8,8),tR=(4,8,8))
authored('fe_aviao',[(0,dict(run,sp=(6,6,12),aL=(6,74,0),aR=(6,96,0),eL=10,eR=8,cL=4,cR=8)),(.5,dict(run,sp=(6,-6,-12),aL=(6,96,0),aR=(6,74,0),eL=8,eR=10,cL=8,cR=4)),(1,dict(run,sp=(6,6,12),aL=(6,74,0),aR=(6,96,0),eL=10,eR=8,cL=4,cR=8))],n=32,loopact=True)
sk=dict(st,sp=(-10,0,0),nk=(-24,0,0),cL=14,cR=14); authored('fe_ceu',[(0,dict(sk,aL=(22,152,0),aR=(24,156,0),eL=12,eR=8)),(.5,dict(sk,sp=(-13,0,0),nk=(-28,0,0),aL=(12,162,0),aR=(16,150,0),eL=6,eR=14)),(1,dict(sk,aL=(22,152,0),aR=(24,156,0),eL=12,eR=8))],n=32,loopact=True)
# vibra: agacha, puxa os punhos e grita
v0=dict(st,sp=(-2,0,0),nk=(-10,0,0),aL=(34,62,-14),aR=(34,62,-14),eL=100,eR=100,cL=8,cR=8); v1=dict(h=(14,0,0),sp=(20,0,0),nk=(-26,0,0),tL=(50,18,14),tR=(30,18,14),kL=62,kR=52,fL=-10,fR=-6,aL=(4,36,-8),aR=(4,36,-8),eL=112,eR=112,cL=-2,cR=-2)
authored('fe_vibra',[(0,v0),(.22,v1),(.42,dict(v1,aL=(16,38,-8),aR=(16,38,-8),sp=(17,4,0))),(.6,dict(v1,aL=(0,36,-8),aR=(0,36,-8),sp=(22,-4,0))),(.8,dict(v0,sp=(4,0,0))),(1,v0)],n=48,loopact=True)
# soco no ar: corre, salta com o joelho e soca
a0=dict(st,sp=(4,0,0),aL=(20,14,10),aR=(-24,18,0),eL=80,eR=84)
cr=dict(h=(14,0,0),sp=(16,-10,0),nk=(-20,0,0),tL=(46,8,8),tR=(38,8,8),kL=74,kR=70,fL=-16,fR=-16,aL=(30,20,10),aR=(-46,20,0),eL=70,eR=70)
up_=dict(h=(-6,8,0),sp=(-10,12,0),nk=(-16,0,0),tL=(74,8,4),kL=92,fL=18,tR=(-16,6,6),kR=26,fR=34,aL=(20,30,16),eL=86,aR=(24,164,0),eR=8,cR=16,y=.46)
authored('fe_soco',[(0,a0),(.16,cr),(.34,up_),(.46,dict(up_,y=.40,aR=(34,146,0),eR=34)),(.6,dict(cr,sp=(12,6,0),aR=(60,24,10),eR=90,aL=(20,24,10),eL=80)),(.8,dict(st,sp=(-4,0,0),nk=(-10,0,0),aR=(34,40,-8),aL=(26,40,-8),eR=104,eL=104)),(1,a0)],n=44,loopact=True)
# escudo: bate no peito e abre o braço para a torcida
b0=dict(st,aL=(44,2,60),eL=112,aR=(20,64,0),eR=20,sp=(-4,-8,0),nk=(-8,-6,0)); b1=dict(b0,aL=(34,12,52),eL=104)
b2=dict(st,aL=(44,2,60),eL=112,aR=(36,72,0),eR=30,sp=(-6,6,0),nk=(-12,8,0))
authored('fe_escudo',[(0,b0),(.14,b1),(.28,b0),(.42,b1),(.56,b2),(.78,dict(b2,aR=(24,80,0),eR=12)),(1,b0)],n=44,loopact=True)
# joelho: escorrega e abre os braços
r0=dict(h=(8,0,0),sp=(6,0,0),nk=(-6,0,0),tL=(46,8,8),kL=60,tR=(-14,6,6),kR=50,fR=20,aL=(-30,20,6),aR=(36,18,10),eL=80,eR=86)
k0=dict(hy=.50,h=(-4,0,0),sp=(4,0,0),nk=(-6,0,0),tL=(6,14,6),tR=(6,14,6),kL=104,kR=104,fL=46,fR=46,aL=(30,40,0),aR=(30,40,0),eL=50,eR=50)
k1=dict(hy=.45,h=(-16,0,0),sp=(-20,0,0),nk=(-22,0,0),tL=(2,17,6),tR=(2,17,6),kL=114,kR=114,fL=48,fR=48,aL=(16,78,0),aR=(16,78,0),eL=18,eR=18,cL=8,cR=8)
k2=dict(k1,hy=.47,h=(-8,0,0),sp=(-8,0,0),nk=(-16,0,0),aL=(26,58,-14),aR=(26,58,-14),eL=108,eR=108)
authored('fe_joelho',[(0,r0),(.12,k0),(.26,k1),(.56,dict(k1,sp=(-23,0,0),aL=(20,86,0),aR=(20,86,0))),(.72,k2),(.82,dict(k2,aL=(10,50,-14),aR=(10,50,-14))),(1,k2)],n=52)
# abraço dos companheiros
ab=dict(h=(8,0,0),sp=(12,0,0),nk=(4,14,8),tL=(20,10,8),tR=(-4,8,10),kL=22,kR=16,aL=(84,24,34),aR=(74,28,40),eL=52,eR=58,cL=6,cR=6)
authored('fe_abraco',[(0,ab),(.5,dict(ab,sp=(15,5,0),aL=(80,24,36),aR=(82,28,38),y=.05)),(1,ab)],n=24,loopact=True)
for k,c in CL.items(): m=dict(n=len(c['q']),loop=bool(c['loop'] or c.get('loopact'))); C[k]=(c['q'],c['h'],m)
for k in('cele1','cele2','cele3'): pass
b=bytearray(); M={}
for k,(q,h,m) in C.items():
    m=dict(m); m['o']=len(b); m['n']=len(q); b+=np.round(np.clip(q,-1,1)*32767).astype(np.int16).tobytes()+np.round(h*10000).astype(np.int16).tobytes(); M[k]=m
open(sys.argv[1] if len(sys.argv)>1 else '/home/user/sim/futebol-arcade/js/assets/player-anim.js','w').write(H+'ASSETS.playerAnim = '+json.dumps(dict(clips=M,b64=base64.b64encode(bytes(b)).decode()),separators=(',',':'))+';\n'); print(len(b)//1024,'KB',len(M))
