import json,numpy as np
d=json.load(open('dump.json')); J=np.array(d['J'][0])
print({k:{n:(len(a['position'])//3,len(a['index'])//3) for n,a in g.items()} for k,g in d['geo'].items()})
a0=(J[8]-J[7]);a0/=np.linalg.norm(a0)
t0=np.array([0,-1,0.])
P=[];Q=[]
for c,fr in d['pose'].items():
    for i,m in enumerate(fr):
        M=np.array(m).reshape(-1,4,4).transpose(0,2,1)[:,:3,:3]
        for arm,sg in((7,1),(11,-1)):
            v=M[3].T@M[arm]@(a0*[sg,1,1]); P.append((c,i,sg,v*[sg,1,1]))
        for leg,sg in((14,1),(18,-1)):
            v=M[0].T@M[leg]@t0; Q.append((c,i,sg,v*[sg,1,1]))
def km(V,k,seed=0):
    r=np.random.default_rng(seed); C=[V[0]]
    for _ in range(k-1): C.append(V[np.argmin(np.max(V@np.array(C).T,1))])
    C=np.array(C)
    for _ in range(40):
        l=np.argmax(V@C.T,1); C=np.array([V[l==j].mean(0) if (l==j).any() else C[j] for j in range(k)]); C/=np.linalg.norm(C,axis=1)[:,None]
    return C,l
for nm,X,k in(('arm',P,10),('leg',Q,7)):
    V=np.array([x[3] for x in X]); C,l=km(V,k); print(nm,len(V))
    for j in range(k):
        e=np.degrees(np.arccos(np.clip(V[l==j]@C[j],-1,1))); b=np.argmax(V@C[j]); print(C[j].round(2),(l==j).sum(),'raio',e.max().round(),X[b][:3], sorted(set(X[i][0] for i in np.where(l==j)[0]))[:9])
