# pessoas 3D da beira do campo: python baixo.py  -> $S/e2/jogo/js/assets/stadium-people.js
import sys,re,json,base64
sys.argv=['gente.py','x','.','0','0']
exec(open('gente.py').read())
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from mathutils import Vector
SAIDA='/tmp/claude-0/s/508990973152/scratchpad/e2/jogo/js/assets/stadium-people.js'
cross=lambda:arms((.24,-1,.35),(-1,.10,.36),(-.24,-1,.30),(1,.16,.44))
tras=lambda:arms((.32,-1,-.32),(-.62,-.62,-.42))
cam=lambda:arms((.42,-.62,.75),(-.52,.60,.66),(-.40,-.70,.70),(.50,.62,.62))
KN={**LR('upperleg01',(.30,.02,1)),**LR('lowerleg01',(.08,-1,-.22)),**LR('foot',(.15,-.35,1))}
AG={**LR('upperleg01',(.34,.34,1)),**LR('lowerleg01',(.05,-1,-.62)),**LR('foot',(.15,-.3,1)),'spine05':rot([1,0,0],24)}
HD=lambda a,b=0:{'head':rot([0,1,0],a)@rot([1,0,0],b)}
K=[('sentA',0,{**sit(.20,10),**arms((.28,-1,.25),(-.15,-.35,1)),**HD(12)}),
('sentB',8,{**sit(.26,26),**arms((.3,-.9,.7),(-.4,-.15,1)),**HD(-14,-10)}),
('sentC',12,{**sit(.30,-6),**cross(),**HD(8)}),
('sentD',2,{**sit(.16,2),**arms((.62,-1,.1),(.05,-.55,1),(-.22,-1,.35),(.72,.25,.62)),**HD(-22)}),
('emPe',1,{**stand(.04),**tras(),**HD(10)}),
('tecCruz',5,{**stand(.05),**cross(),**HD(-8)}),
('tecAponta',10,{**stand(.10),**arms((.72,.12,.72),(.45,.18,1),(-.35,-1,.1),(.55,-.35,.55)),**HD(24)}),
('quarto',17,{**stand(.04),**arms((.22,-1,.18),(-.22,-.45,1)),**HD(0)}),
('fotoA',6,{**KN,'spine05':rot([1,0,0],10),**cam(),**HD(0,4)}),
('fotoB',3,{**AG,**cam(),**HD(0,-8)}),
('gandula',15,{**stand(.05),**arms((.20,-1,.42),(-.42,.05,1)),**HD(-10)}),
('gandulaAg',9,{**AG,**arms((.3,-.9,.7),(-.4,-.15,1)),**HD(6,-16)}),
('segA',14,{**stand(.08),**tras(),**HD(-16)}),
('segB',4,{**stand(.09),**cross(),**HD(20)}),
('cinegra',18,{**stand(.10),'spine05':rot([1,0,0],8),**arms((.40,-.55,.85),(-.25,.35,.95),(-.40,-.75,.60),(.15,.40,.95)),**HD(4)})]
def cyl(a,b,r,n=10,r2=None):
    a=np.array(a,float);b=np.array(b,float);r2=r if r2 is None else r2;d=(b-a)/np.linalg.norm(b-a);u=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]);u/=np.linalg.norm(u);w=np.cross(d,u)
    v=[];f=[]
    for i in range(n):
        t=2*math.pi*i/n;o=u*math.cos(t)+w*math.sin(t);v+=[a+o*r,b+o*r2]
    for i in range(n): j=(i+1)%n;f+=[[2*i,2*j,2*j+1],[2*i,2*j+1,2*i+1]]
    v+=[a,b];
    for i in range(n): j=(i+1)%n;f+=[[2*n,2*j,2*i],[2*n+1,2*i+1,2*j+1]]
    return v,f
def bx(c,s):
    v,q=box(c,np.array(s));f=[]
    for a in q: f+=[[a[0],a[1],a[2]],[a[0],a[2],a[3]]]
    return v,f
def decim(P,F,C,M,alvo):
    F=np.array(F);u,inv=np.unique(F,return_inverse=True);inv=inv.reshape(F.shape)
    me=bpy.data.meshes.new('d');me.from_pydata(P[u].tolist(),[],inv.tolist());o=bpy.data.objects.new('d',me);scn.collection.objects.link(o)
    tri=len(F)*2;w=o.modifiers.new('w','WELD');w.merge_threshold=.004
    d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,alvo/tri);d.use_collapse_triangulate=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();m.calc_loop_triangles()
    V=np.array([v.co[:] for v in m.vertices]);T=np.array([t.vertices[:] for t in m.loop_triangles])
    kd=KDTree(len(u))
    for i,a in enumerate(u): kd.insert(P[a],i)
    kd.balance();ix=[u[kd.find(v)[1]] for v in V]
    c=C[ix];k=M[ix];e.to_mesh_clear();bpy.data.objects.remove(o);bpy.data.meshes.remove(me);return V,T,c,k
rays=[];
for i in range(40):
    y=1-(i+.5)/40;a=i*2.39996;s=math.sqrt(1-y*y);rays.append((s*math.cos(a),y,s*math.sin(a)))
rays=np.array(rays);res={};tot=0;blob=b''
for nome,pi,spec in K:
    BARRA=.25 if nome[:4] in('sent','foto') or nome=='gandulaAg' else -.55
    P,parts,skin=person(pi);base=pose(P,spec);ground=base[np.unique(body)][:,1].min()
    hand=lambda s:(base[J['wrist.'+s+'____tail']].mean(0)-[0,ground,0]);olho=base[np.unique(F['helper-l-eye'])].mean(0)-[0,ground,0];olho[0]=(olho[0]+base[np.unique(F['helper-r-eye'])].mean(0)[0])/2
    pr=[]
    pre=(.022,.022,.026);cz=(.30,.31,.33)
    if nome.startswith('foto'):
        c=(hand('L')+hand('R'))/2;c[1]=olho[1]-.15;c[2]=olho[2]+1.0;pr+=[(bx(c,(.75,.55,.35)),pre,0),(cyl(c+[0,0,.3],c+[0,-.15,2.6],.36,10,.50),(.62,.62,.60) if nome=='fotoB' else pre,0),(cyl(c+[0,-.15,2.6],c+[0,-.17,3.0],.56,10,.60),pre,0)]
    if nome=='cinegra':
        c=np.array([0,olho[1]-.7,olho[2]+3.2]);pr+=[(bx(c,(.85,1.0,1.9)),cz,0),(cyl(c+[0,0,1.8],c+[0,0,4.0],.75,12,.85),pre,0),(bx(c+[0,1.35,-.3],(.55,.35,.8)),pre,0),(bx(c+[0,.9,-2.0],(.7,.45,.12)),pre,0)]
        for a in (90,210,330): pr.append((cyl(c+[0,-1,0],[4.6*math.cos(math.radians(a)),0,c[2]+4.6*math.sin(math.radians(a))],.17,6),pre,0))
        pr.append((cyl(c+[0,-2.4,0],c+[0,-1,0],.42,8),pre,0))
    if nome=='gandula':
        c=(hand('L')+hand('R'))/2+[0,.35,.9]
        import bmesh
        bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1.1);bm.verts.ensure_lookup_table();v=[np.array(x.co[:])+c for x in bm.verts];f=[[l.index for l in q.verts] for q in bm.faces];bm.free();pr.append(((v,f),(.80,.80,.78),0))
    if nome=='quarto':
        c=hand('R')*[1,1,1]+[.9,-.7,.5];pr.append((bx(c,(1.5,1.0,.10)),pre,0));pr.append((bx(c+[0,0,.12],(1.3,.78,.02)),(.55,.03,.02),0))
    for lod,(ns,nc,np_,nh) in enumerate([(760,300,240,150),(230,100,90,40)]):
        VV=[];TT=[];CC=[];MM_=[];o=0
        for i,(Q,f,c,m,mt) in enumerate(parts):
            if i==1 or not len(f): continue
            H=pose(P,spec,Q);H[:,1]-=ground
            mk=m[:,0].copy()
            if i==0:   # corpo: cabeça com mais triângulos que mãos e pernas
                hd=grp(['head','jaw','neck'])>.4;fh=[q for q in f if hd[q].all()];fr=[q for q in f if not hd[q].all()]
                L=[(fh,ns*.62),(fr,ns*.38)]
            else: L=[(f,{2:nc,3:np_}.get(i,nh))]
            for g_,al in L:
                if not g_: continue
                v,t,cc,k=decim(H,g_,c,mk,al);VV.append(v);TT.append(t+o);CC.append(cc);MM_.append(k);o+=len(v)
        for (v,f),c,k in pr:
            VV.append(np.array(v));TT.append(np.array(f)+o);CC.append(np.tile(c,(len(v),1)));MM_.append(np.full(len(v),float(k)));o+=len(v)
        V_=np.concatenate(VV)*.1;T_=np.concatenate(TT);C_=np.concatenate(CC);K_=np.concatenate(MM_)
        N=np.zeros_like(V_);n=np.cross(V_[T_[:,1]]-V_[T_[:,0]],V_[T_[:,2]]-V_[T_[:,0]])
        for q in range(3): np.add.at(N,T_[:,q],n)
        N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        # AO por vértice com o chão junto
        g0=len(V_);vv=V_.tolist()+[[-3,0,-3],[3,0,-3],[3,0,3],[-3,0,3]];bv=BVHTree.FromPolygons(vv,T_.tolist()+[[g0,g0+1,g0+2],[g0,g0+2,g0+3]])
        ao=np.ones(g0)
        N[np.linalg.norm(N,axis=1)<.5]=(0,1,0)
        for q in range(g0):
            nn=N[q];z=nn;x=np.cross(z,[0,1,0] if abs(z[1])<.9 else [1,0,0]);x/=np.linalg.norm(x);y=np.cross(z,x);h=0
            for r_ in rays:
                d=x*r_[0]+z*r_[1]+y*r_[2]
                if bv.ray_cast(Vector(V_[q]+nn*.012),Vector(d),.55)[0] is not None: h+=1
            ao[q]=1-h/len(rays)*.85
        col=np.clip(C_,0,1)**(1/2.2)*255
        A=np.round(np.clip(V_,-3.2,3.2)*10000).astype('<i2');Bn=np.round(N*127).astype('i1');Dc=np.concatenate([col,ao[:,None]*255],1).round().astype('u1');E_=np.round(K_*255).astype('u1')
        T2=T_.astype('<u2');off=len(blob)
        for a in (A,T2,Bn,Dc,E_):
            blob+=a.tobytes()
        if len(blob)%2: blob+=b'\0'
        res.setdefault(nome,[]).append([off,len(V_),len(T_)]);tot+=len(T_);print(nome,lod,len(V_),len(T_),flush=True)
open(SAIDA,'w').write('/* Pessoas da beira do campo: modelos próprios (Blender), ver docs/CREDITOS-estadio.md */\nwindow.ASSETS = window.ASSETS || {};\nASSETS.stadium_people = {idx:'+json.dumps(res,separators=(',',':'))+',b64:"'+base64.b64encode(blob).decode()+'"};\n')
print('total',tot,len(blob)//1024,'KB')
