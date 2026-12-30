from simp import *; from chaves import *; import sys,pickle
from multiprocessing import Pool
KW=dict(comp=.2,bend=.3,puxa=.012,ombro=.12)
P_={}
def um(a):
    kind,parte,k=a; p=P_.setdefault(kind,Pano(kind)); c=(ARM if parte=='arm' else LEG)[k]; L=pose_chave(*c,parte); X,AL,M=p.sim(L,hem=parte!='arm',**KW); X=AL+p.alisa(X-AL,6); return a,L,X,AL,M,p.delta(X,M)
if __name__=='__main__':
    kind=sys.argv[1]; parte=sys.argv[2]; ks=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else range(len(ARM if parte=='arm' else LEG))
    with Pool(2) as po: R=po.map(um,[(kind,parte,k) for k in ks],chunksize=1)
    p=Pano(kind); pickle.dump(R,open(f'r_{kind}_{parte}.pkl','wb')); y=1.36 if parte=='arm' else .95
    json.dump([cena(f'{(ARM if parte=="arm" else LEG)[a[2]]} {dirs(L,parte).round(2)}',p,X,M,y) for a,L,X,AL,M,d in R],open('ver.json','w'))
