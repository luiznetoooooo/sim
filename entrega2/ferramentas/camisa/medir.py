from simp import *; import pickle
from chaves import *
def pesos(M,p):
    w=np.zeros(32); a0=(J[8]-J[7])/np.linalg.norm(J[8]-J[7])
    for g in range(4):
        arm=g<2; sg=-1 if g%2 else 1; P=M[3 if arm else 0,:3,:3]; b=(7 if arm else 14)+4*(g%2); d=a0*[sg,1,1] if arm else np.array([0,-1.,0]); r=a0 if arm else np.array([0,-1.,0]); K=np.array(kA if arm else kL); k=18 if arm else 30
        x=(P.T@M[b,:3,:3]@d)*[sg,1,1]; e=np.exp(k*(K@x-1)); t=e.sum()+np.exp(k*(r@x-1)); o=g*10 if arm else 20+(g-2)*6; w[o:o+len(K)]=e/t
    return w
for kind in('shirt','long'):
    p=Pano(kind); R={q:pickle.load(open(f'r_{kind}_{q}.pkl','rb')) for q in('arm','leg','legR')}; kA=[dirs(r[1],'arm') for r in R['arm']]; kL=[dirs(r[1],'leg') for r in R['leg']]
    x,y=p.X[:,0],p.X[:,1]; fore=p.W[:,8]+p.W[:,9]+p.W[:,12]+p.W[:,13]; mA=sm01(np.abs(x)/.06)*sm01((y-1.0)/.15)*(1-sm01((fore-.15)/.6) if kind=='long' else 1); mL=1-sm01((y-1.1)/.12)
    A=np.array([r[5]*mA[:,None] for r in R['arm']]); Lg=np.array([r[5]*mL[:,None] for r in R['leg']]); Rg=np.array([r[5]*mL[:,None] for r in R['legR']]); dx=x>0; qs=sm01((x+.05)/.1)
    c=(p.X[p.E[:,0]]+p.X[p.E[:,1]])/2; ax=(np.hypot(np.abs(c[:,0])-.2,c[:,1]-1.33)<.1); res=[[],[],[],[]]; tr=p.slv<.3
    for cl,fr in D['pose'].items():
        for i in range(0,16,4):
            M=ossos(locais(fr[i])); w=pesos(M,p); B0=bl(M,p.W); a=w[20:26].sum(); b=w[26:32].sum()
            d=np.where(dx[:,None],np.tensordot(w[:10],A,1),np.tensordot(w[10:20],A,1))+np.tensordot(w[20:26],Lg,1)*(1-b*(1-qs))[:,None]+np.tensordot(w[26:32],Rg,1)*(1-a*qs)[:,None]
            BX=ap(bl(M,p.BW),p.BX); BN=normais(BX,p.BT)
            for k,Y in enumerate((ap(B0,p.X),ap(B0,p.X+d))):
                l=np.linalg.norm(Y[p.E[:,0]]-Y[p.E[:,1]],axis=1)/p.L; res[k].append(np.percentile(l[ax],98))
                n=0
                for sel,cv in((p.barm,p.slv>.6),(~p.barm,p.slv<.3)):
                    t=cKDTree(BX[sel]); dd,j=t.query(Y[cv]); s=((Y[cv]-BX[sel][j])*BN[sel][j]).sum(1); n+=((s<-.004)&(dd<.06)).sum()
                res[2+k].append(100*n/p.nv)
    f=lambda a:(round(float(np.mean(a)),2),round(float(np.percentile(a,95)),2)); print(kind,'estica axila p98 (média, p95 dos quadros): antes',f(res[0]),'depois',f(res[1]),'| % vértices dentro do corpo: antes',f(res[2]),'depois',f(res[3]))
