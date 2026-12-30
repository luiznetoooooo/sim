# corpo inteiro (MakeHuman CC0, variante 0) no espaço do jogo, com os pesos dos 22 ossos
import sys,json,numpy as np; sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/m')
from prep import *
v=curl(build(**V[0])); w=weights(); P=joints(v)
UB=np.zeros(22); UB[[3,6,7,8,9,10,11,12,13]]=1; UB[2]=.55; UB[1]=.12
def warp(x,wt):
    s=wt@UB; o=x.copy(); o[:,0]-=np.sign(x[:,0])*np.minimum(np.abs(x[:,0]),2.21)*.16*s; return o
v=warp(v,w); P=warp(P,np.eye(22))
C='/tmp/claude-0/s/508990973152/scratchpad/r6/camisa/'
J=np.array(json.load(open(C+'dump.json'))['J'][0]); s=np.linalg.norm(J[8]-J[7])/np.linalg.norm(P[8]-P[7]); t=(J-P*s).mean(0); print('escala',s,'erro',np.abs(P*s+t-J).max())
F=[f for f,g in zip(bfv,bfg) if g=='body']; T=[]
for f in F: T.append(f[:3]); 
for f in F:
    if len(f)>3: T.append([f[0],f[2],f[3]])
T=np.array(T); X=v*s+t; ok=(X[T][:,:,1].min(1)>.35)&(X[T][:,:,1].max(1)<1.62)&(np.abs(X[T][:,:,0]).max(1)<.55); T=T[ok]; u=np.unique(T); m=np.full(len(X),-1); m[u]=range(len(u))
np.savez(C+'corpo.npz',X=X[u],W=w[u],T=m[T],J=J); print(len(u),len(T))
print(np.c_[range(22),(P*s+t-J).round(3)])
