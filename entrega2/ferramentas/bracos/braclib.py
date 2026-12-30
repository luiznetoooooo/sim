"""Braço anatômico: autoria e medida. Tudo no que se VÊ (já com o CLAV que o código soma no ombro)."""
import sys,os; sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r6')
_o=sys.stdout; sys.stdout=open(os.devnull,'w'); from clipes import *; sys.stdout=_o
AQ='/tmp/claude-0/s/508990973152/scratchpad/r6/bracos/'
HJ=json.load(open(AQ+'hand.json')); JV=np.array(HJ['J']); CLAV=np.degrees(.13)
nz=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
def _n8(s):  # antebraço e mão "desdobrados": cotovelo aberto no eixo real da dobra, polegar para a frente
    c=7 if s>0 else 11; f=nz(NEU[c]@tdir(c+1)); return minrot(f,np.array([0,-1.,0]))@NEU[c]
N8={1:_n8(1),-1:_n8(-1)}
def vis(q):  # giros globais como na tela
    L=q2m(q).copy(); L[:,6]=Rz(-CLAV)@L[:,6]; L[:,10]=Rz(CLAV)@L[:,10]; G=L.copy()
    for j in range(1,22): G[:,j]=np.einsum('nij,njk->nik',G[:,PAR[j]],L[:,j])
    return G
def twist(M):  # componente em y
    return np.degrees(np.arctan2(M[...,0,2]-M[...,2,0],M[...,0,0]+M[...,2,2]))
def med(q,V=0):
    G=vis(q); J=JV[V]; n=len(q); P=np.zeros((n,22,3)); P[:,0]=J[0]
    for j in range(1,22): P[:,j]=P[:,PAR[j]]+G[:,PAR[j]]@(J[j]-J[PAR[j]])
    X=nz(P[:,7]-P[:,11]); Y=P[:,4]-P[:,0]; Z=nz(np.cross(X,Y)); Y=np.cross(Z,X); o={}
    for S,sg,c in(('E',1,6),('D',-1,10)):
        h=HJ['H'][V][0 if sg>0 else 1]; T=G[:,3]; B=G[:,c+1]@NEU[c+1].T; u=np.einsum('nji,nj->ni',T,B@np.array([0,-1.,0]))
        fl=np.degrees(np.arcsin(np.clip(u[:,2],-1,1))); ab=np.degrees(np.arctan2(u[:,0]*sg,-u[:,1]))
        F0=np.array([Rz(sg*a)@Rx(-f) for a,f in zip(ab,fl)]); rot=-sg*twist(np.einsum('nji,njk->nik',F0,np.einsum('nji,njk->nik',T,B)))
        F=G[:,c+2]@N8[sg].T; f=np.einsum('nji,nj->ni',B,F@np.array([0,-1.,0])); e=np.degrees(np.arctan2(np.hypot(f[:,0],f[:,2]),-f[:,1])); dob=np.degrees(np.arctan2(-f[:,0]*sg,f[:,2]))
        E0=np.array([Rx(-x) for x in e]); H=G[:,c+3]@N8[sg].T
        pf=-sg*twist(np.einsum('nji,njk->nik',E0,np.einsum('nji,njk->nik',B,F))); w=np.einsum('nji,njk->nik',F,H); pm=-sg*twist(w); wv=w@np.array([0,-1.,0]); pul=np.degrees(np.arccos(np.clip(-wv[:,1],-1,1)))
        M=P[:,c+3]+G[:,c+3]@(np.array(h['mid'])-J[c+3]); d=M-P[:,0]; thumb=G[:,c+3]@np.array(h['X']); palm=G[:,c+3]@np.array(h['N'])
        hx=(d*X).sum(1)*sg-np.abs(J[7][0]); # lateral, além do ombro (m); 
        o[S]=dict(flex=fl,abd=ab,rot=rot+dob*0,dob=dob,cot=e,pro=pf+pm,pul=pul,lat=hx*100,lin=(d*X).sum(1)*sg*100,fre=(d*Z).sum(1)*100,alt=(d*Y).sum(1)*100,polF=(thumb*Z).sum(1),polM=-(thumb*X).sum(1)*sg,palM=-(palm*X).sum(1)*sg,palT=-(palm*Z).sum(1))
    return o
def poe(q,L,R,frame=None):
    """escreve ossos 6..13. L/R: dict com arrays: f flexão, a abdução, w rotação interna, e cotovelo, p pronação, d carga (valgo), wf punho p/ palma, wd punho p/ polegar, c clavícula.  frame: 'peito' ou giros (n,3,3)"""
    G=vis(q); n=len(q); T=G[:,3] if frame is None else frame; q=q.copy(); I=np.eye(3)
    for D,sg,c in((L,1,6),(R,-1,10)):
        g=lambda k,x=0.: np.broadcast_to(np.asarray(D.get(k,x),float),(n,))
        f,a,w,e,p,d,wf,wd,cl,cf=[g(k) for k in('f','a','w','e','p','d','wf','wd','c','cf')]
        for i in range(n):
            C=G[i,3]@Rz(sg*(cl[i]-CLAV))@Ry(-sg*cf[i]); B=T[i]@Rz(sg*a[i])@Rx(-f[i])@Ry(-sg*w[i]); F=B@Rz(sg*d[i])@Rx(-e[i]); A=F@Ry(-sg*p[i]*.55); H=F@Ry(-sg*p[i])@Rx(-wd[i])@Rz(-sg*wf[i])
            g7=B@NEU[c+1]; g8=A@N8[sg]; g9=H@N8[sg]
            Ls=np.array([Rz(sg*cl[i])@I,C.T@g7,g7.T@g8,g8.T@g9]); Ls[0]=Rz(sg*CLAV)@G[i,3].T@C; q[i,c:c+4]=m2q(Ls)
        for j in range(c,c+4):
            for i in range(1,n):
                if q[i,j]@q[i-1,j]<0: q[i,j]*=-1
    return q
def res(k,q,V=0):
    m=med(q,V); return '\n'.join(f'{k:9s}{S} '+' '.join(f'{n}[{v.min():.2f},{v.max():.2f}]' if n[:3] in('pol','pal') else f'{n}[{v.min():.0f},{v.max():.0f}]' for n,v in m[S].items()) for S in 'ED')
if __name__=='__main__':
    C=le()
    for k in sys.argv[1:] or sorted(C): print(res(k,C[k][0]))
