from simp import *; import time
p=Pano('shirt'); print(p.nv,len(p.E),len(p.cE),'pin',(p.pin>0).sum(),'folga do corpo:')
t=cKDTree(p.BX); N=normais(p.BX,p.BT); d,i=t.query(p.X); sd=((p.X-p.BX[i])*N[i]).sum(1); print(np.percentile(sd,[0,1,5,25,50,75,100]).round(4),(sd<0).sum())
b=time.time(); X,AL,M=p.sim(pose_chave('fe_ceu',8,1,'arm'),verb=True); print(time.time()-b); d=p.delta(X,M); print(np.abs(d).max(0),np.linalg.norm(X-AL,axis=1).max())
r=np.linalg.norm(X[p.E[:,0]]-X[p.E[:,1]],axis=1)/p.L; r0=np.linalg.norm(AL[p.E[:,0]]-AL[p.E[:,1]],axis=1)/p.L; print('estica',np.percentile(r,[1,50,99,100]),np.percentile(r0,[1,50,99,100]))
np.save('d_t1.npy',d)
json.dump([cena('lbs',p,AL,M),cena('pano',p,X,M),cena('repouso',p,p.X,ossos([np.eye(3)]*NB))],open('ver.json','w'))
bad=np.argsort(-r)[:200]; print(p.X[p.E[bad,0]].round(2)[:12])
