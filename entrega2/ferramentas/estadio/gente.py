import bpy, json, subprocess, sys, os, math
import numpy as np
D='/tmp/claude-0/s/508990973152/scratchpad/estadio/mh/m'
def git(p): return subprocess.run(['git','-C',D,'show','HEAD:makehuman/data/'+p],capture_output=True,text=True,check=True).stdout
MODE=sys.argv[1]; OUT=sys.argv[2]; ARG=sys.argv[3:]
V=[];F={};g=None
for l in git('3dobjs/base.obj').splitlines():
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g=l[2:].strip()
    elif l.startswith('f '): F.setdefault(g,[]).append([int(t.split('/')[0])-1 for t in l.split()[1:]])
V=np.array(V)
_t={}
def tgt(n):
    if n not in _t:
        d=np.zeros_like(V)
        for l in git('targets/macrodetails/'+n+'.target').splitlines():
            if l and l[0]!='#':
                a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
        _t[n]=d
    return _t[n]
SK=json.loads(git('rigs/default.mhskel')); B=SK['bones']; J=SK['joints']
W=json.loads(git('rigs/default_weights.mhw'))['weights']
order=[]
def add(b):
    if b in order: return
    if B[b]['parent']: add(B[b]['parent'])
    order.append(b)
for b in B: add(b)
idx={b:i for i,b in enumerate(order)}
WM=np.zeros((len(V),len(order)))
for b,l in W.items():
    for v,w in l: WM[v,idx[b]]=w
WM/=np.maximum(WM.sum(1,keepdims=True),1e-6)
def grp(pat): return WM[:,[i for b,i in idx.items() if any(b.startswith(p) for p in pat)]].sum(1)
wArm=grp(['upperarm','lowerarm','wrist','finger','metacarpal']); wLow=grp(['lowerarm','wrist','finger','metacarpal'])
def minrot(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b
    if c<-0.999: 
        ax=np.cross(a,[1,0,0.1]); ax/=np.linalg.norm(ax); return 2*np.outer(ax,ax)-np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def rot(ax,deg):
    a=math.radians(deg); ax=np.array(ax,float); ax/=np.linalg.norm(ax)
    K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def pose(P,spec,Q=None):
    H=lambda b,k:P[J[b+'____'+k]].mean(0)
    G={}
    for b in order:
        p=B[b]['parent']; h=H(b,'head')
        R,T=G[p] if p else (np.eye(3),np.zeros(3))
        nh=R@h+T; NR=R
        if b in spec:
            s=spec[b]
            if isinstance(s,np.ndarray): NR=s@R
            else:
                d=R@(H(b,'tail')-h); NR=minrot(d,np.array(s,float))@R
        G[b]=(NR,nh-NR@h)
    RR=np.stack([G[b][0] for b in order]); TT=np.stack([G[b][1] for b in order])
    return np.einsum('vb,bij,vj->vi',WM,RR,P if Q is None else Q,optimize=True)+WM@TT
def LR(n,l,r=None):
    if r is None: r=(-l[0],l[1],l[2])
    return {n+'.L':l,n+'.R':r}
def arms(up,lo,upr=None,lor=None,clav=0):
    d={}; d.update(LR('upperarm01',up,upr)); d.update(LR('lowerarm01',lo,lor))
    if clav: d['clavicle.L']=rot([0,0,1],clav); d['clavicle.R']=rot([0,0,1],-clav)
    return d
def sit(sp=.18,ln=8):
    d={}; d.update(LR('upperleg01',(sp,-.12,1))); d.update(LR('lowerleg01',(.03,-1,-.05))); d.update(LR('foot',(.15,-.35,1)))
    d['spine05']=rot([1,0,0],ln); d['spine03']=rot([1,0,0],ln*.6); d['neck01']=rot([1,0,0],-ln*1.1); return d
def stand(w=.08): 
    d={}; d.update(LR('upperleg01',(w,-1,.02))); d.update(LR('lowerleg01',(w*.5,-1,-.03))); return d
rng=np.random.default_rng(5)
def poses(pi):
    r=np.random.default_rng(pi*7+1); j=lambda s=.08:r.normal(0,s)
    tw=rot([0,1,0],r.uniform(-26,26)); hd=rot([0,1,0],r.uniform(-25,25))@rot([0,0,1],r.uniform(-7,7))
    L=[]
    a=arms((.28+j(),-1,.25),(-.15+j(),-.35,1)); L.append({**sit(.2,10),**a})
    if pi%3==0: a=arms((.22,-1,.35),(-.72,.25+j(),.62))
    elif pi%3==1: a=arms((.3,-.9,.7),(-.4,-.15,1)); 
    else: a=arms((.25,-1,.2),(-.9,.05,.45),(-.3,-1,.45),(.1,.95,.35))
    L.append({**sit(.24,20 if pi%3==1 else 5),**a})
    if pi%4==0: a=arms((.3,-1,.22),(-1,.12,.42),(-.3,-1,.3),(1,.05,.5))
    elif pi%4==1: a=arms((.2+j(),-1,.0),(.05,-1,.25))
    elif pi%4==2: a=arms((.55,-1,-.1),(-.55,-.7,.35),(-.2,-1,.05),(-.05,-1,.3))
    else: a=arms((.22,-1,.1),(-.3,-.75,.6))
    L.append({**stand(-.04),**a})
    h=r.uniform(-.05,.35)
    L.append({**stand(-.03),**arms((.5,-.75,.6),(-.15,h+.35,.9))})
    L.append({**stand(-.03),**arms((.35,-.75,.65),(-.62,h+.35,.75))})
    s=r.uniform(.25,.6)
    L.append({**stand(.0),**arms((s+.15,1,.12),(s*.4+j(),1,.1),clav=22),'neck01':rot([1,0,0],-8)})
    if pi%2: a=arms((.35,1,.2),(-.05,1,.25),(-.35,-1,.2),(.1,-.4,1))
    else: a=arms((.4,-.9,.2),(-.2,.1,1),(-.75,.85,.2),(.15,1,.15))
    L.append({**stand(-.02),**a,'spine03':rot([0,0,1],5 if pi%2==0 else -5)})
    k=pi%4
    if k==0: a=arms((.75,.75,.15),(-.1,1,.1),clav=16)                     # cachecol
    elif k==1: a=arms((.35,-.6,.8),(-.45,.75,.55))                          # celular
    elif k==2: a=arms((.85,.62,.1),(-.85,.45,-.1),clav=14)               # mãos na cabeça
    else: a=arms((.9,.5,.2),(.25,1,.15),clav=10)                         # braços abertos
    L.append({**stand(-.02),**a})
    H=lambda s=0:arms((.95+j(.04),.60,-.05),(-.92,.42+s,.05),clav=14)
    L.append({**sit(.22,16),**H()})
    L.append({**stand(-.03),**H(),'neck01':rot([1,0,0],r.uniform(-12,14))})
    L.append({**stand(-.02),**arms((.62,-.62,.62),(-.50,.62,.46)),'neck01':rot([1,0,0],-6)})
    if pi%2: a=arms((.24,-1,.35),(-1,.10,.36),(-.24,-1,.30),(1,.16,.44))
    else: a=arms((.25,-1,.1),(-.15,-.8,.5),(-.55,.05,1),(-.12,.12,1))
    L.append({**stand(.02),**a})
    L.append({**stand(.02),**arms((.62,.35,.5),(-.12,1,.1),(-.45,-.8,.2),(.25,.45,.9)),'spine03':rot([1,0,0],-5)})
    L.append({**stand(.05),**arms((.62,-.62+j(),.5),(.52,.72,.45))})
    w={}; w.update(LR('upperleg01',(.03,-1,.32),(-.03,-1,-.22))); w.update(LR('lowerleg01',(.0,-1,.0),(-.0,-1,-.42)))
    L.append({**w,**arms((.2,-1,-.35),(.05,-.9,.12),(-.2,-1,.3),(-.03,-.85,.55)),'neck01':rot([1,0,0],16),'_back':1})
    if pi%3==2: a=arms((.38,.85,.45),(-.42,.95,.25))
    else: a=arms((.55,.45,.45),(-.02,1,.2),(-.28,-1,.2),(.15,-.8,.5))
    L.append({**stand(0),**a})
    for i,d in enumerate(L):
        if d.pop('_back',0): d['root']=rot([0,1,0],180+r.uniform(-25,25)); d['head']=hd; continue
        d['root']=tw if i>1 else rot([0,1,0],r.uniform(-6,6)); d['head']=hd
    return L
# pessoas: sexo, idade, etnia, peso, cabelo, barba, pele, calça, camisa
PE=[('male','young','caucasian','average','short',0,(.72,.49,.36)),('male','young','african','average','short',1,(.24,.135,.085)),
('male','young','caucasian','maxweight','short',1,(.62,.40,.28)),('female','young','caucasian','average','long',0,(.74,.52,.40)),
('male','young','african','maxweight','cap',0,(.36,.21,.135)),('male','old','caucasian','average','grey',0,(.72,.48,.36)),
('male','young','caucasian','minweight','cap',1,(.52,.33,.22)),('female','young','african','average','long',0,(.33,.19,.12)),
('male','young','african','minweight','short',0,(.45,.275,.18)),('male','child','caucasian','average','short',0,(.64,.43,.31)),
('male','young','caucasian','average','bald',1,(.66,.44,.32)),('female','old','caucasian','average','bob',0,(.70,.48,.37)),
('male','young','african','average','cap',1,(.20,.11,.07)),('female','young','caucasian','minweight','blond',0,(.78,.56,.44)),
('male','old','african','maxweight','grey',0,(.30,.175,.115)),('male','young','asian','average','short',0,(.68,.47,.34)),
('female','young','african','maxweight','cap',0,(.28,.16,.10)),('male','young','caucasian','average','grey',1,(.60,.39,.28)),
('female','young','asian','average','bob',0,(.70,.49,.36)),('female','child','african','average','bob',0,(.40,.24,.155)),('male','young','african','average','bald',1,(.15,.085,.055))]
PANT=[(.045,.065,.13),(.02,.02,.025),(.06,.09,.17),(.05,.07,.14),(.03,.03,.035),(.20,.16,.11),(.02,.022,.03),(.045,.06,.12),(.16,.15,.14),(.02,.025,.06),(.04,.055,.1),(.08,.07,.075),(.12,.10,.08),(.09,.13,.22),(.05,.05,.055),(.03,.04,.08),(.03,.03,.04),(.10,.11,.13),(.30,.30,.31),(.10,.15,.26),(.16,.13,.09)]
SHORTS={2,6,8,9,12,16,20}
def nrm(P,f):
    N=np.zeros_like(P); q=np.array(f); n=np.cross(P[q[:,2]]-P[q[:,0]],P[q[:,3]]-P[q[:,1]])
    for k in range(4): np.add.at(N,q[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def smooth(P,f,it,mask=None):
    q=np.array(f); e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); e=np.concatenate([e,e[:,::-1]])
    c=np.zeros(len(P)); np.add.at(c,e[:,0],1); u=c>0; P=P.copy()
    for _ in range(it):
        S=np.zeros_like(P); np.add.at(S,e[:,0],P[e[:,1]]); P[u]=.5*P[u]+.5*S[u]/c[u,None]
    return P
body=F['body']; tights=[f for k in F if k=='helper-tights' for f in F[k]]; hairf=F['helper-hair']; eyes=F['helper-l-eye']+F['helper-r-eye']
def person(pi):
    sex,age,eth,wt,hair,beard,skin=PE[pi]
    P=V.copy()+tgt(f'{eth}-{sex}-{age}')
    ws='averageweight' if wt=='average' else wt
    P+=tgt(f'universal-{sex}-{age}-averagemuscle-{ws}')*(1 if ws!='maxweight' else .85)
    if ws=='maxweight': P+=tgt(f'universal-{sex}-{age}-averagemuscle-averageweight')*.15
    jt=lambda b,k='head':P[J[b+'____'+k]].mean(0)
    hip=jt('upperleg01.L')[1]; knee=jt('lowerleg01.L')[1]; ank=jt('foot.L')[1]
    T=smooth(P,tights,10); N=nrm(T,tights); sh=T.copy(); r=np.random.default_rng(pi)
    fr=r.uniform(2,4,(6,3)); ph=r.uniform(0,6,6); nz=sum(np.sin(T@fr[k]+ph[k]) for k in range(6))/6
    sl=np.zeros(len(P)); a,b=jt('upperarm01.L'),jt('lowerarm01.L'); 
    for s in (1,-1):
        A=a*[s,1,1];Bb=b*[s,1,1]; d=Bb-A; t=((T-A)@d)/(d@d); m=(T[:,0]*s>0); sl=np.where(m,t,sl)
    longs=pi in (5,11,14,17)
    isarm=wArm>.5
    hem=hip+globals().get("BARRA",-.55)
    shirtv=np.where(isarm, (sl<(.72 if not longs else 1.95)), T[:,1]>hem)
    pantv=(~isarm)&(T[:,1]<hem+.5)&(T[:,1]>((knee-.2) if pi in SHORTS else ank+.25))
    ST=T+N*(.17+.05*nz[:,None]+ .16*np.clip(isarm*sl,0,1)[:,None]); 
    PT=T+N*(.10+.04*nz[:,None]+(.14 if pi in SHORTS else .05)*np.clip((hip-T[:,1])/(hip-ank),0,1)[:,None])
    ff=lambda fs,m:[f for f in fs if m[f].all()]
    # barra da camisa reta: inclui as faces que cruzam e prende os vértices na altura da barra
    fa=lambda fs,m:[f for f in fs if m[f].any()]
    ST[:,1]=np.where(isarm,ST[:,1],np.maximum(ST[:,1],hem+.02))
    parts=[]
    # corpo
    col=np.tile(np.array(skin),(len(P),1)); eyeL=P[np.unique(F['helper-l-eye'])].mean(0)
    hc={'short':(.018,.013,.01),'cap':(.02,.015,.012),'long':(.03,.018,.011),'blond':(.36,.22,.09),'grey':(.35,.34,.33),'bald':skin,'bob':(.16,.07,.035)}[hair]
    if pi in(2,15): hc=(.045,.025,.014)
    for s in (1,-1):
        E=eyeL*[s,1,1]; d=(P-E)
        e=(np.abs(d[:,0])<.17)&(np.abs(d[:,1])<.075)&(P[:,2]>E[2]-.1); col[e]=(.03,.02,.018)
        e=(np.abs(d[:,0]-.03*s)<.24)&(np.abs(d[:,1]-.2)<.055)&(P[:,2]>E[2]-.1); col[e]=np.array(hc)*.9+.01 if hair!='bald' else (.03,.02,.015)
    mouth=jt('jaw','tail'); chin=mouth[1]
    lipy=eyeL[1]-.62
    e=(np.abs(P[:,0])<.24)&(np.abs(P[:,1]-lipy)<.07)&(P[:,2]>eyeL[2]); col[e]=np.array(skin)*[.72,.5,.5]
    headm=grp(['head','jaw'])>.5
    if beard:
        e=headm&(P[:,1]<eyeL[1]-.42)&(P[:,2]>eyeL[2]-1.0)&~((np.abs(P[:,0])<.2)&(np.abs(P[:,1]-lipy)<.06)); col[e]=col[e]*.35+np.array(hc)*.6 if hair!='bald' else np.array((.03,.02,.015))
    foot=P[:,1]<ank+.15; shoe=[(.75,.75,.74),(.03,.03,.03),(.6,.6,.62)][pi%3]; col[foot]=shoe
    BP=P+nrm(P,body)*(foot[:,None]*.06)
    under=(T[:,1]*0)
    keep=np.ones(len(P),bool)
    bs=np.zeros(len(P))
    for s in (1,-1):
        A=a*[s,1,1];d=b*[s,1,1]-A; bs=np.where(P[:,0]*s>0,((P-A)@d)/(d@d),bs)
    lowlim=(knee+.15) if pi in SHORTS else ank+.5
    hid=np.where(isarm,bs<(.55 if not longs else 1.8),(P[:,1]>lowlim)&(P[:,1]<jt('neck01')[1]-.05)&(wLow<.3))
    parts.append((BP,[f for f in body if not hid[f].all()],col,np.zeros((len(P),3)),'skin'))
    parts.append((P,eyes,np.tile((.05,.03,.02),(len(P),1)),np.zeros((len(P),3)),'skin'))
    cx=T[:,0]; stripe=(np.sin(cx*2*math.pi/1.25+math.pi/2)>0); hoop=np.sin((T[:,1]-hip)*2*math.pi/1.5)>0
    m=np.stack([np.ones(len(P)),stripe,hoop],1).astype(float)
    parts.append((ST,[f for f in fa(tights,shirtv&~isarm) if not isarm[f].any()]+[f for f in ff(tights,shirtv) if isarm[f].any()],np.tile((.5,.5,.5),(len(P),1)),m,'cloth'))
    parts.append((PT,ff(tights,pantv),np.tile(PANT[pi],(len(P),1)),np.zeros((len(P),3)),'cloth'))
    # cabelo
    BN=nrm(P,body); top=P[headm][:,1].max(); hl=eyeL[1]+.62
    hz=sum(np.sin(P@(fr[k]*4)+ph[k]) for k in range(6))/6
    back=np.clip((eyeL[2]-.75-P[:,2])/1.0,0,1)
    if hair in('long','blond','bob'): back=np.clip((eyeL[2]-.38-P[:,2])/.5,0,1)
    sc=headm&(P[:,1]>hl-back*1.35)
    if hair!='bald':
        thick={'short':.14,'grey':.09,'cap':.06}.get(hair,.16)
        H=P+BN*(thick+.05*hz[:,None]); parts.append((H,ff(body,sc),np.tile(hc,(len(P),1))*(1+.3*hz[:,None]),np.zeros((len(P),3)),'hair'))
    if hair in('long','blond','bob'):
        hp=P.copy(); low=(eyeL[1]-1.0) if hair=='bob' else -99
        sy=jt('neck01')[1]-.9
        fm=[f for f in hairf if P[f][:,1].min()>max(low,sy) and not (P[f][:,2].max()>eyeL[2]-.75 and P[f][:,1].min()<eyeL[1]+.55)]
        parts.append((hp,fm,np.tile(hc,(len(P),1))*(1+.35*np.sin(P[:,[0]]*22)),np.zeros((len(P),3)),'hair'))
    if hair=='cap':
        cm=headm&(P[:,1]>eyeL[1]+.42-back*.25); H=smooth(P,body,3)+BN*.17
        pr=(P[:,2]>eyeL[2]-.15)&(P[:,1]<eyeL[1]+.72)&cm; H[pr]+=np.array([0,-.06,.62])
        cc=np.zeros((len(P),3)); cc[:,0]=1 if pi!=6 else 0
        parts.append((H,ff(body,cm),np.tile((.5,.5,.5) if pi!=6 else (.03,.03,.035),(len(P),1)),cc,'cloth'))
    return P,parts,skin
scn=bpy.context.scene
scn.render.engine='CYCLES'; scn.cycles.device='CPU'; scn.cycles.samples=36; scn.cycles.use_denoising=False; scn.render.film_transparent=True
scn.render.resolution_x=96; scn.render.resolution_y=256; scn.render.image_settings.file_format='PNG'; scn.render.image_settings.color_mode='RGBA'
scn.render.filepath=OUT; scn.cycles.max_bounces=3
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2.38; co=bpy.data.objects.new('c',cam); scn.collection.objects.link(co); scn.camera=co
co.location=(0,-10,1.15+.7); co.rotation_euler=(math.radians(90-4),0,0)
for (e,s,rx,rz) in((3.5,.12,42,-34),(.8,.5,70,60),(1.1,.4,-55,20)):
    l=bpy.data.lights.new('s','SUN'); l.energy=e; l.angle=s; o=bpy.data.objects.new('s',l); o.rotation_euler=(math.radians(rx),0,math.radians(rz)); scn.collection.objects.link(o)
w=bpy.data.worlds.new('w'); scn.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.42
def mat(name,rough,mask):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputMaterial'); at=nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name='msk' if mask else 'col'
    if mask: s=nt.nodes.new('ShaderNodeEmission'); nt.links.new(at.outputs['Color'],s.inputs['Color'])
    else:
        s=nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(at.outputs['Color'],s.inputs['Base Color']); s.inputs['Roughness'].default_value=rough
        if name=='cloth':
            tx=nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value=6; tx.inputs['Detail'].default_value=3; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.22; bp.inputs['Distance'].default_value=.06
            nt.links.new(tx.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],s.inputs['Normal'])
    nt.links.new(s.outputs[0],out.inputs[0]); return m
M={k:mat(k,r,False) for k,r in(('skin',.55),('cloth',.85),('hair',.6))}; MM=mat('mask',1,True)
def mesh(P,f,c,m,mt):
    f=np.array(f); u,inv=np.unique(f,return_inverse=True); inv=inv.reshape(f.shape)
    Q=P[u]; Q=np.stack([Q[:,0],-Q[:,2],Q[:,1]],1)*.1
    me=bpy.data.meshes.new('m'); me.from_pydata(Q.tolist(),[],inv.tolist())
    for n,d in(('col',c),('msk',m)):
        a=me.attributes.new(n,'FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([np.clip(d[u],0,1),np.ones((len(u),1))],1).astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(f)); me.materials.append(M[mt]); o=bpy.data.objects.new('m',me); scn.collection.objects.link(o); return o
def prop(verts,faces,c,m,mt='cloth'):
    P=np.array(verts,float); n=len(P); return mesh(P,faces,np.tile(c,(n,1)),np.tile(m,(n,1)) if np.ndim(m)==1 else m,mt)
def box(c,s,R=np.eye(3)):
    v=[np.array(c)+R@(np.array([x,y,z])*s) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
    return v,[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]
if MODE=='atlas':
  for pi in range(int(ARG[0]),int(ARG[1])):
      todo=[k for k in range(16)]
      if not todo: continue
      P,parts,skin=person(pi); Ps=poses(pi)
      for k in todo:
          spec=Ps[k]; base=pose(P,spec)
          # aplica skinning a cada peça usando os mesmos pesos
          obs=[]; ground=base[np.unique(body)][:,1].min()
          for (Q,f,c,m,mt) in parts:
              H=pose(P,spec,Q); H[:,1]-=ground; obs.append(mesh(H,f,c,m,mt))
          hand=lambda s:(base[J['wrist.'+s+'____tail']].mean(0)-[0,ground,0])
          if k==7 and pi%4==0:
              a,b=hand('R'),hand('L'); n=14; vs=[];mm=[]
              for i in range(n+1):
                  t=i/n*1.24-.12; c=a+(b-a)*t; c[1]-=math.sin(min(max(t,0),1)*math.pi)*.55+max(0,abs(t-.5)-.5)*9; c[2]+=.4
                  vs+= [c+[0,.75,0],c+[0,-.75,.05]]; mm+=[[1,i//2%2,0]]*2
              obs.append(prop(vs,[[2*i,2*i+1,2*i+3,2*i+2] for i in range(n)],(.5,.5,.5),np.array(mm,float)))
          if k==7 and pi%4==1:
              c=(hand('L')+hand('R'))/2+[0,.6,.1]; v,f=box(c,np.array([.38,.75,.05])); obs.append(prop(v,f,(.015,.015,.02),(0,0,0),'skin'))
          if k==15 and pi%3!=2:
              c=hand('L')+[0,.1,.1]; v,f=box(c+[0,1.0,0],np.array([.05,1.5,.05])); obs.append(prop(v,f,(.35,.33,.3),(0,0,0),'skin'))
              n=8; vs=[];mm=[]
              for i in range(n+1):
                  t=i/n; x=-t*2.9; z=.35*math.sin(t*7+pi)*t
                  vs+=[c+[x,2.45+.2*math.sin(t*5+pi)*t,z],c+[x,.55+.25*math.sin(t*5+pi)*t,z]]; mm+=[[1,int(t*3)%2,0],[1,int(t*3)%2,1]]
              obs.append(prop(vs,[[2*i,2*i+1,2*i+3,2*i+2] for i in range(n)],(.5,.5,.5),np.array(mm,float)))
          if k==15 and pi%3==2:
              c=(hand('L')+hand('R'))/2+[0,.55,.1]; v,f=box(c,np.array([.75,.38,.05])); obs.append(prop(v,f,(.015,.015,.02),(0,0,0),'skin'))
          for ps in('c','m'):
              for o in obs: 
                  if ps=='m': o.data.materials[0]=MM
              scn.cycles.samples=36 if ps=='c' else 8
              scn.view_settings.view_transform='Standard' if ps=='c' else 'Raw'
              scn.render.filepath=f'{OUT}/{ps}_{pi:02d}_{k}.png'; bpy.ops.render.render(write_still=True)
          for o in obs: me=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
