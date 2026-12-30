# deltas por pose -> js/assets/player-cloth.js (int16, só a faixa de vértices que cada grupo usa)
from simp import *; import pickle,base64,sys
from chaves import *
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/s/508990973152/scratchpad/e2/jogo/js/assets/player-cloth.js'
bufs=[]; off=0; man={}
def put(a):
    global off; b=a.tobytes(); b+=b'\0'*(-len(b)%4); bufs.append(b); o=off; off+=len(b); return o
dA=[]; dL=[]
for kind in('shirt','long'):
    p=Pano(kind); R={q:pickle.load(open(f'r_{kind}_{q}.pkl','rb')) for q in('arm','leg','legR')}
    if not dA: dA=[dirs(r[1],'arm').round(4).tolist() for r in R['arm']]; dL=[dirs(r[1],'leg').round(4).tolist() for r in R['leg']]
    x,y=p.X[:,0],p.X[:,1]; fore=p.W[:,8]+p.W[:,9]+p.W[:,12]+p.W[:,13]
    mA=sm01(np.abs(x)/.06)*sm01((y-1.0)/.15); mA*=1-sm01((fore-.02)/.35) if kind=='long' else 1
    mL=1-sm01((y-1.1)/.12); DD=[r[5]*mA[:,None] for r in R['arm']]+[r[5]*mL[:,None] for r in R['leg']]+[r[5]*mL[:,None] for r in R['legR']]
    Q=np.array(DD); print(kind,'max',np.abs(Q).max((1,2)).round(3)); N0=normais(p.X,p.T); man[kind]=[]
    for lod in range(3):
        X,U,W,I,N,n=malha(kind,lod); X=X[:n]; N=N[:n]
        if lod==0: d=Q[:,p.inv]
        else:
            t=cKDTree(p.X); dd,i=t.query(X,k=10); ok=(np.einsum('vkj,vj->vk',N0[i],N)>.1)+1e-4; w=ok/(dd+.002)**2; w[:,6:]*=.2; w/=w.sum(1)[:,None]; d=np.einsum('vk,svkj->svj',w,Q[:,i])
            # vértices no mesmo ponto recebem o mesmo valor
            f,inv=solda(X); c=np.bincount(inv); d=np.stack([np.stack([np.bincount(inv,d[s,:,j])/c for j in range(3)],1)[inv] for s in range(len(d))])
        a=np.round(np.clip(d,-.4,.4)/.4*32767).astype(np.int16); na=len(ARM); ia=np.where(np.abs(a[:na]).max((0,2))>8)[0]; il=np.where(np.abs(a[na:]).max((0,2))>8)[0]
        man[kind].append(dict(n=int(n),a=[len(ia),put(ia.astype(np.uint16)),put(a[:na][:,ia])],l=[len(il),put(il.astype(np.uint16)),put(a[na:][:,il])]))
b=b''.join(bufs); open(OUT,'w').write('// Gerado offline (r6/camisa): caimento da camisa por pose, simulado como pano sobre o corpo. Formas em metros, no espaço de repouso.\nwindow.ASSETS = window.ASSETS || {};\nASSETS.playerCloth = {man:'+json.dumps(dict(q=.4,arm=dA,leg=dL,m=man),separators=(',',':'))+',\nb64:"'+base64.b64encode(b).decode()+'"};\n'); print(len(b)//1024,'KB')
