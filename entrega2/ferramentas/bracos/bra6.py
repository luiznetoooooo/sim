"""Braços dos clipes. bra6.py dev -> grava em dev/player-anim.js; bra6.py vale -> grava no jogo."""
from braclib import *; import clipes
def velho():  # sempre parte dos clipes de antes desta rodada (idempotente)
    f=clipes.F; clipes.F=AQ+'old/player-anim.js'; c=clipes.le(); clipes.F=f; return c
O=velho(); novo={}
def pernas(q):
    G=glob(q); return (G[:,14]@tdir(14))[:,2]-(G[:,18]@tdir(18))[:,2]
def fase(q):  # ângulo do ciclo: 0 = perna esquerda toda à frente
    s=pernas(q); n=len(s); c=(s*np.exp(-2j*np.pi*np.arange(n)/n)).sum(); return 2*np.pi*np.arange(n)/n+np.angle(c)
def osc(th,back,front,skew=0.,vale=0.):
    """1º valor = braço todo atrás, 2º = todo à frente; vale: extra no meio da descida (indo para trás)"""
    c=.5+.5*np.cos(th+skew*np.sin(th)); return back+(front-back)*c+vale*np.clip(np.sin(th),0,None)**2
def frente(q,pit=1.):  # tronco com só parte da inclinação: braço solto pende pela gravidade
    out=[]
    for g in vis(q)[:,3]:
        z=g[:,2]; R=Ry(np.degrees(np.arctan2(z[0],z[2]))); out.append(R@Ro.from_rotvec(Ro.from_matrix(R.T@g).as_rotvec()*pit).as_matrix())
    return np.array(out)
def marcha(k,f,a,w,e,p,lag=0.,skew=0.,evale=0.,wf=(2,2),wd=(0,0),c=(0,0),cf=(0,0),pit=1.,assim=1.,d=3):
    q=O[k][0]; t=fase(q); A=[]
    for i,l in enumerate((np.pi,0.)):
        th=t+l-lag; s=(1 if i else -1)*assim
        A.append(dict(f=osc(th,f[0],f[1]+s,skew),a=osc(th,*a)+.5*s,w=osc(th,*w),e=osc(th-.25,e[0],e[1],0,evale)+1.5*s,p=osc(th,*p),d=d,wf=osc(th-.5,*wf),wd=osc(th-.5,*wd),c=osc(th,*c),cf=osc(th,*cf)))
    novo[k]=(poe(q,A[0],A[1],frente(q,pit)),O[k][1],O[k][2])
# caminhada: pêndulo quase no plano sagital, sai do ombro; cotovelo só acompanha
marcha('stroll',(-15,9),(9,9),(3,6),(13,25),(0,0),lag=.12,wf=(2,5),pit=.35)
marcha('walk',(-20,13),(9,9),(3,6),(14,30),(0,0),lag=.12,wf=(2,5),pit=.35)
# trote e corrida: cotovelo perto de 90°, mão do bolso ao peito, ao lado do tronco
marcha('jog',(-40,14),(14,13),(-4,4),(80,86),(6,8),lag=.1,skew=.12,evale=-9,wf=(2,5),c=(-1,2),cf=(-4,5),pit=.7)
marcha('jog2',(-47,21),(15,13),(-5,5),(83,92),(6,8),lag=.08,skew=.12,evale=-12,wf=(2,5),c=(-1,3),cf=(-5,6),pit=.7)
marcha('sprint',(-58,37),(16,13),(-6,7),(88,104),(4,6),lag=.05,skew=.1,evale=-20,wf=(1,3),c=(0,4),cf=(-6,7),pit=.8)
marcha('back',(-22,6),(20,17),(4,10),(44,52),(6,6),wf=(2,4),pit=.5)
def lateral():
    q=O['side'][0]; t=fase(q); mk=lambda s:dict(f=4+7*s*np.cos(t),a=30+4*np.cos(t),w=2,e=38-5*s*np.cos(t),p=6,d=3,wf=4); novo['side']=(poe(q,mk(-1),mk(1),frente(q,.5)),)+O['side'][1:]
lateral()
def parado(k,f=0,a=8.5,w=9,e=15,p=0,res=1.,dif=1.,pit=.15,cl=0):
    q=O[k][0]; n=len(q); r=(1-np.cos(2*np.pi*np.arange(n)/n))/2*res
    mk=lambda s:dict(f=f+s*dif*1.5,a=a+.8*r+s*dif*.6,w=w+s*dif,e=e+1.5*s*dif+1.2*r,p=p,d=2,wf=2,wd=0,c=cl+1.4*r); novo[k]=(poe(q,mk(1),mk(-1),frente(q,pit)),)+O[k][1:]
parado('idle',f=-7,e=17); parado('pose',f=-5)
def conserta(k,p=4,amin=11.,wmax=12.,**kw):
    """mantém o gesto (flexão, abertura, cotovelo) e tira a torção do antebraço"""
    q=O[k][0]; m=med(q); A=[]
    for S in 'ED':
        x=m[S]; f=np.degrees(np.unwrap(np.radians(x['flex']))); a=x['abd']; a=a+np.clip(amin-a,0,99)*np.clip(1-np.abs(f)/70,0,1)
        A.append(dict(f=f,a=a,w=np.minimum(x['rot'],wmax),e=x['cot'],p=p,d=2,wf=kw.get('wf',4),c=c_de(q,S)))
    novo[k]=(poe(q,A[0],A[1]),)+O[k][1:]
def c_de(q,S):  # elevação da clavícula que já estava no clipe
    L=q2m(q[:,6 if S=='E' else 10]); return np.degrees(np.arctan2(L[:,1,0],L[:,0,0]))*(1 if S=='E' else -1)
for k in 'burst brake pass pass2 shoot shoot2 lob control tackle header sola dom_lado dom_alto coxa peito'.split(): conserta(k)
for k in 'hold hold_side wave point ask'.split(): conserta(k,p=2,amin=9,wmax=99)
def palmas():  # as mãos se encontram na linha média, na altura do peito, sem cruzar
    q=O['clap'][0]; n=len(q); t=2*np.pi*np.arange(n)/n; alvo=2.2+11*(.5-.5*np.cos(t))**.8; ws=np.arange(0,60,2.); base=dict(f=40,a=12,e=84,p=2,d=0,wf=-4)
    T=[med(poe(q[:1],dict(base,w=w),dict(base,w=w)))['E']['lin'][0] for w in ws]; w=np.interp(-alvo,-np.array(T),ws); A=dict(base,w=w,a=12+3*(alvo-2.2)/11); novo['clap']=(poe(q,A,A),)+O['clap'][1:]
palmas()
def cruzados():
    q=O['listen'][0]; r=(1-np.cos(2*np.pi*np.arange(len(q))/len(q)))/2; novo['listen']=(poe(q,dict(f=20+r,a=13,w=66,e=88,p=14,wf=6,c=r),dict(f=31+r,a=13,w=66,e=93,p=14,wf=6,c=r)),)+O['listen'][1:]
cruzados()
if __name__=='__main__':
    m=sys.argv[1]
    if m=='dev':
        import shutil; shutil.copy(clipes.F,AQ+'dev/player-anim.js'); clipes.F=AQ+'dev/player-anim.js'
    if m!='med': clipes.grava(novo)
    for k in (sys.argv[2:] or novo): print(res(k,novo[k][0]))
