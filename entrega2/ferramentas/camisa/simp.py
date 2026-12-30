"""Caimento por pose: a camisa ajustada (dump.json) é simulada como pano sobre o corpo, em poses-chave de braço e de coxa.
Guarda, por vértice, o deslocamento no espaço de repouso que leva o skinning linear até o pano simulado."""
import json,sys,numpy as np
from scipy.spatial import cKDTree
C='/tmp/claude-0/s/508990973152/scratchpad/r6/camisa/'
D=json.load(open(C+'dump.json')); J=np.array(D['J'][0]); PAR=D['par']; NB=22; FB=30; NX=30
B=dict(np.load(C+'corpo.npz'))
def qR(R): # matriz -> quaternion
    w=np.sqrt(max(0,1+np.trace(R)))/2
    if w>1e-3: return np.array([(R[2,1]-R[1,2])/(4*w),(R[0,2]-R[2,0])/(4*w),(R[1,0]-R[0,1])/(4*w),w])
    A=(R+np.eye(3))/2; i=np.argmax(np.diag(A)); a=A[:,i]/np.sqrt(A[i,i]); return np.r_[a,0]
def Rq(q):
    x,y,z,w=q/np.linalg.norm(q); return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def sm01(x): x=np.clip(x,0,1); return x*x*(3-2*x)
def locais(m): # matrizes do jogo -> rotações locais
    M=np.array(m).reshape(-1,4,4).transpose(0,2,1); return [M[j,:3,:3] if PAR[j]<0 else M[PAR[j],:3,:3].T@M[j,:3,:3] for j in range(NB)]
HALF=[(22,3,7),(23,3,11),(24,0,14),(25,0,18)]
def ossos(L): # FK + ossos do pano, igual a computeBones
    G=np.zeros((NB,3,3)); P=np.zeros((NB,3)); M=np.zeros((NX,4,4)); M[:,3,3]=1
    for j in range(NB):
        p=PAR[j]
        if p<0: G[j]=L[j]; P[j]=J[j]
        else: G[j]=G[p]@L[j]; P[j]=P[p]+G[p]@(J[j]-J[p])
        M[j,:3,:3]=G[j]; M[j,:3,3]=P[j]-G[j]@J[j]
    for o,a,b in HALF:
        qa,qb=qR(G[a]),qR(G[b]); R=Rq(qa+(qb if qa@qb>=0 else -qb)); M[o,:3,:3]=R; M[o,:3,3]=P[b]-R@J[b]
    for i in range(2):
        t=14+4*i; up=M[0,:3,1]@M[t,:3,1]; fw=-(M[0,:3,2]@M[t,:3,1]); d=.08*sm01(np.arccos(np.clip(up,-1,1))/1.4); o=.034*np.clip(fw/.7,-1,1)
        for h in range(2):
            s=24+i if h else t; m=26+i+2*h; M[m]=M[s]; M[m,:3,3]+=M[t,:3,2]*o-M[t,:3,1]*d*(.7 if h else 1)
    return M
def bl(M,W): return np.einsum('vb,bij->vij',W,M)
def ap(A,X): return np.einsum('vij,vj->vi',A[:,:3,:3],X)+A[:,:3,3]
def malha(kind,lod=0,v=0):
    g=[x for k,x in D['geo'][f'{kind}{lod}_{v}'].items() if 'low' in k][0]
    X=np.array(g['position']).reshape(-1,3); U=np.array(g['uv']).reshape(-1,2); S=np.array(g['skinIndex']).reshape(-1,4); W=np.array(g['skinWeight']).reshape(-1,4)/255; I=np.array(g['index']).reshape(-1,3); N=np.array(g['normal']).reshape(-1,3)/127
    n=json.loads(open(C+'n.json').read())[f'{kind}{lod}']; WW=np.zeros((len(X),NX)); S=np.where(S<NB,S,S-FB)
    for q in range(4): np.add.at(WW,(np.arange(len(X)),S[:,q]),W[:,q])
    return X,U,WW,I,N,n
def solda(X):
    _,first,inv=np.unique(np.round(X,6),axis=0,return_index=True,return_inverse=True); return first,inv.ravel()
def normais(X,T):
    n=np.zeros_like(X); f=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
def cores(E,nv): # coloração das arestas para Gauss-Seidel
    used=[set() for _ in range(nv)]; c=np.zeros(len(E),int)
    for i,(a,b) in enumerate(E):
        k=0
        while k in used[a] or k in used[b]: k+=1
        c[i]=k; used[a].add(k); used[b].add(k)
    return [np.where(c==k)[0] for k in range(c.max()+1)]
class Pano:
    def __init__(s,kind):
        s.kind=kind; X,U,W,I,N,n=malha(kind); s.n=n; s.Xf=X[:n]; s.first,s.inv=solda(X[:n]); s.X=X[:n][s.first]; s.W=W[:n][s.first]; T=I[(I<n).all(1)]; T=s.inv[T]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; s.T=T; nv=len(s.X)
        e={}
        for t in T:
            for k in range(3):
                a,b,c=t[k],t[(k+1)%3],t[(k+2)%3]; e.setdefault((min(a,b),max(a,b)),[]).append(c)
        s.E=np.array(list(e)); s.L=np.linalg.norm(s.X[s.E[:,0]]-s.X[s.E[:,1]],axis=1); bd=[v for v in e.values() if len(v)==2 and v[0]!=v[1]]; s.Be=np.array(bd); s.BL=np.linalg.norm(s.X[s.Be[:,0]]-s.X[s.Be[:,1]],axis=1)
        s.cE=cores(s.E,nv); s.cB=cores(s.Be,nv); s.borda=np.unique([v for k,x in e.items() if len(x)==1 for v in k])
        # colisores: calção (pesos do jogo) e corpo
        low=np.arange(n,len(X)); lo=(U[low,0]<46080)&(X[low,1]>.6)&(X[low,1]<.9); T2=I[(I>=n).all(1)]; m=np.full(len(X),-1); q=low[lo]; m[q]=range(len(q)); T2=m[T2]; T2=T2[(T2>=0).all(1)]; s.CX=X[q]; s.CW=W[q]; s.CT=T2; s.Cn=N[q]
        bw=np.zeros((len(B['X']),NX)); bw[:,:NB]=B['W']
        # ombro e coxa do corpo com o osso de meio giro: o colisor não murcha
        for o,a,b in HALF:
            p=[1,2,3,b-1] if o<24 else [0]; wa=bw[:,b].copy(); wb=bw[:,p].sum(1); mi=np.minimum(wa,wb); bw[:,b]-=mi; bw[:,p]-=bw[:,p]*(mi/np.maximum(wb,1e-9))[:,None]; bw[:,o]+=2*mi
        s.BX=B['X']; s.BW=bw; s.BT=B['T']; w=bw; armw=w[:,[7,8,9,11,12,13]].sum(1)+.5*w[:,[22,23]].sum(1); s.barm=armw>.5
        W_=s.W; s.slv=W_[:,[7,8,9,11,12,13]].sum(1)+.5*W_[:,[22,23]].sum(1)
        y=s.X[:,1]; x=np.abs(s.X[:,0]); s.pin=np.clip(1-np.hypot(x/.13,(y-1.5)/.05*(y<1.5))+.35,0,1)*(s.slv<.1); s.pin[(y>1.475)&(x<.1)]=1
        s.nv=nv; s.margin()
        a=J[7]; dl=J[8]-J[7]; dl=dl/np.linalg.norm(dl); r=np.c_[x,s.X[:,1:]]-a; al=r@dl; up=(r-al[:,None]*dl)@np.array([-dl[1],dl[0],0]); s.along=al; s.punho=sm01((al-.10)/.09); s.topo=sm01((up-.02)/.05)*sm01((.13-al)/.09)*(s.pin<.01)
        # o corpo encolhe onde a camisa em repouso já o corta
        for _ in range(4):
            SN=normais(s.X,s.T); BN=normais(s.BX,s.BT); d,i=cKDTree(s.X).query(s.BX,k=4); w=1/(d+1e-3)**2; w/=w.sum(1)[:,None]; sd=(np.einsum('vkj,vkj->vk',s.BX[:,None]-s.X[i],SN[i])*w).sum(1); f=np.where((d[:,0]<.05),np.clip(sd+.007,0,.04),0); f[s.BX[:,1]>1.47]*=0
            s.BX=s.BX-np.einsum('vk,vkj->vj',w,SN[i])*f[:,None]*.7
    def margin(s): # folga em repouso: nunca pedir mais que ela
        s.mg=np.full(s.nv,.006)
    def colide(s,P,col,ks=1.):
        for tree,XX,NN,idx,mg in col:
            d,i=tree.query(P[idx],k=3); w=1/(d+1e-3)**2; w/=w.sum(1)[:,None]; sd=(np.einsum('vkj,vkj->vk',P[idx][:,None]-XX[i],NN[i])*w).sum(1); n=np.einsum('vk,vkj->vj',w,NN[i]); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
            f=np.where(sd<mg,np.minimum(mg-sd,.03),0)*(ks[idx])*(d[:,0]<.1); P[idx]+=n*f[:,None]; s.cont[idx]|=f>0
    def sim(s,L0,passos=60,assenta=70,it=12,g=-6.,str_=1.05,comp=.35,bend=.12,puxa=.02,ombro=.1,verb=False,hem=False,enc=0.,manga=0.):
        ax=np.exp(-(((np.abs(s.X[:,0])-.21)/.10)**2+((s.X[:,1]-1.31)/.10)**2))*(1-sm01((s.along-.05)/.08)); fL=1-enc*np.clip((ax[s.E[:,0]]+ax[s.E[:,1]])*.75,0,1); fB=1-enc*np.clip((ax[s.Be[:,0]]+ax[s.Be[:,1]])*.75,0,1)
        I3=np.eye(3); q=[qR(R) for R in L0]
        def pose(t):
            L=[Rq(np.r_[0,0,0,1]*(1-t)*(1 if a[3]>=0 else -1)+a*t) if not np.allclose(a,[0,0,0,1]) else I3 for a in q]; return ossos(L)
        rest=ossos([I3]*NB); X=s.X.copy(); Xp=X.copy(); dt=1/60; A0=bl(rest,s.W)
        torso=np.where(s.slv<.75)[0]; braco=np.where(s.slv>.25)[0]; baixo=np.where(s.X[:,1]<1.02)[0]
        ALVO=ap(A0,s.X)
        for k in range(passos+assenta):
            M=pose(sm01(min(1,(k+1)/passos))); AL=ap(bl(M,s.W),s.X); mov=AL-ALVO; ALVO=AL
            BX=ap(bl(M,s.BW),s.BX); BN=normais(BX,s.BT); CX=ap(bl(M,s.CW),s.CX); CN=normais(CX,s.CT)
            col=[(cKDTree(BX[~s.barm]),BX[~s.barm],BN[~s.barm],torso,.006),(cKDTree(BX[s.barm]),BX[s.barm],BN[s.barm],braco,.007),(cKDTree(CX),CX,CN,baixo,.005)]
            V=(X-Xp)*(.93 if k<passos else .86); mv=np.linalg.norm(V,axis=1); V*=np.minimum(1,.02/np.maximum(mv,1e-9))[:,None]
            Xp=X.copy(); X=X+V*.6+mov*.55; X[:,1]+=g*dt*dt; s.cont=np.zeros(s.nv,bool)
            pk=(s.pin+puxa*(s.pin<.01)*(1-s.slv)*(1 if not hem else np.clip((s.X[:,1]-1.0)/.12,0,1))+ombro*s.topo+manga*s.punho)[:,None]; w=1-.98*s.pin
            for i in range(it):
                X+=(ALVO-X)*pk
                for E,LL,cs,st,co in((s.E,s.L*fL,s.cE,1.,comp),(s.Be,s.BL*fB,s.cB,bend*.7,bend)):
                    for c in cs:
                        a,b=E[c,0],E[c,1]; d=X[a]-X[b]; l=np.linalg.norm(d,axis=1); r=LL[c]; e=np.where(l>r*str_,(l-r*str_)*st,np.where(l<r,(l-r)*co,0)) if st==1. else np.where(l>r,(l-r)*st,(l-r)*co)
                        wa,wb=w[a],w[b]; f=(e/np.maximum(l,1e-9)/(wa+wb))[:,None]*d; X[a]-=f*wa[:,None]; X[b]+=f*wb[:,None]
                if i%3==2 or i==it-1: s.colide(X,col,1-np.clip(ax*1.6,0,1) if enc>.2 else np.ones(s.nv))
            # atrito: onde encosta, anda com o corpo
            s_=s.cont; Xp[s_]+= (X[s_]-Xp[s_])*.5
            if verb and k%30==0: print(k,np.abs(X-Xp).max())
        s.M=M; s.col=col; s.livre=1-np.clip(ax*1.6,0,1) if enc>.2 else np.ones(s.nv); return X,AL,M
    def alisa(s,V,n,f=.5): # média com os vizinhos
        import scipy.sparse as sp
        a=np.r_[s.E[:,0],s.E[:,1]]; b=np.r_[s.E[:,1],s.E[:,0]]; A=sp.csr_matrix((np.ones(len(a)),(a,b)),shape=(s.nv,s.nv)); A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
        for _ in range(n): V=V*(1-f)+(A@V)*f
        return V
    def delta(s,X,M,n=0,AL=None): # n: alisa a diferença para o skinning, no espaço da pose
        if n: X=AL+s.alisa(X-AL,n)
        A=bl(M,s.W); return np.linalg.solve(A[:,:3,:3],(X-A[:,:3,3])[:,:,None])[:,:,0]-s.X
def espelha(L,de,para): # rotações locais de um lado para o outro
    F=np.diag([-1,1,1.]); 
    for a,b in zip(de,para): L[b]=F@L[a]@F
def pose_chave(clip,i,lado,parte):
    La=locais(D['pose'][clip][i]); L=[np.eye(3)]*NB; E_=list(range(6,10)); Dd=list(range(10,14)); PE=list(range(14,18)); PD=list(range(18,22))
    if parte=='arm':
        src=E_ if lado>0 else Dd
        for j in src: L[j]=La[j]
        espelha(L,src,Dd if lado>0 else E_)
    else:
        src=PE if lado>0 else PD
        F=np.diag([-1,1,1.])
        for a,b in zip(src,PE): L[b]=La[a] if lado>0 else F@La[a]@F
    if parte=='legR': # a mesma pose na outra perna
        for a,b in zip(PE,PD): L[b]=F@L[a]@F; L[a]=np.eye(3)
    return L
def dirs(L,parte):
    if parte=='arm': a=J[8]-J[7]; a=a/np.linalg.norm(a); return L[6]@L[7]@a
    return L[18 if parte=='legR' else 14]@np.array([0,-1.,0])
def cena(nome,p,X,M,y=1.32):
    BX=ap(bl(M,p.BW),p.BX); CX=ap(bl(M,p.CW),p.CX)
    return dict(nome=nome,y=y,m=[dict(p=X.round(4).ravel().tolist(),i=p.T.ravel().tolist(),c='#3f62c8'),dict(p=BX.round(4).ravel().tolist(),i=p.BT.ravel().tolist(),c='#b98a68'),dict(p=CX.round(4).ravel().tolist(),i=p.CT.ravel().tolist(),c='#eeeeee')])
