import bpy,bmesh,math,json,base64,struct,sys
from mathutils import Vector
# eixo: x comprimento (frente +x), y = z do jogo negado (lado da porta em -y), z altura
bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(n,bm):
    me=bpy.data.meshes.new(n);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);return o
def box(n,a,b,bev=0,seg=3,ang=None):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:v.co=Vector([(a[i]+b[i])/2+v.co[i]*(b[i]-a[i]) for i in range(3)])
    if bev:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,profile=.5,affect='EDGES')
    return obj(n,bm)
def cyl(n,x,y0,y1,z,r,seg=40,r2=None):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r2 or r,depth=abs(y1-y0))
    for v in bm.verts:v.co=Vector((x+v.co.x,(y0+y1)/2+v.co.z,z+v.co.y))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return obj(n,bm)
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,b in k.items():setattr(m,a,b)
    bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
def cut(o,c):
    mod(o,'BOOLEAN',operation='DIFFERENCE',object=c,solver='EXACT');bpy.data.objects.remove(c)
def painel(n,x0,x1,z0,z1,y,r,e=.02,inc=0):   # placa de cantos redondos no lado
    bm=bmesh.new();vs=[]
    for cx,cz,a0 in((x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180),(x1-r,z0+r,270)):
        for i in range(7):
            a=math.radians(a0+i*15);z=cz+r*math.sin(a);vs.append(bm.verts.new((cx+r*math.cos(a)+inc*(z-z0),y,z)))
    f=bm.faces.new(vs);ex=bmesh.ops.extrude_face_region(bm,geom=[f]);[setattr(v.co,'y',v.co.y+e) for v in ex['geom'] if isinstance(v,bmesh.types.BMVert)]
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return obj(n,bm)
P={}
W=1.27;RODAS=(-3.9,-2.55,3.35);DX=(4.62,5.62)
c=box('c',(-6,-W,.36),(6.15,W,3.62),.24,6)
for v in c.data.vertices:
    if v.co.x>5.4:v.co.x-=max(0,v.co.z-1.35)**2*.085        # para-brisa inclinado
for x in RODAS:cut(c,cyl('a',x,-W-.2,-.75,.5,.66,48));cut(c,cyl('a',x,.75,W+.2,.5,.66,48))
cut(c,box('d',(DX[0],-W-.3,.42),(DX[1],-.2,2.78)))
for x in(-5.3,-1.75,-.45,.85,2.15,4.35):cut(c,box('l',(x-.007,-W-.1,.5),(x+.007,-W+.012,1.22)))  # frestas dos bagageiros
cut(c,box('l',(-5.3,-W-.1,1.215),(4.35,-W+.012,1.23)))
mod(c,'BEVEL',width=.012,segments=2,limit_method='ANGLE',angle_limit=.7);P['lata']=[c]
P['vidro']=[painel('v',-5.75,-4.2,1.62,2.92,-W-.012,.1)]+[painel('v',-4.17+i*1.72,-4.17+i*1.72+1.69,1.62,2.92,-W-.012,.07) for i in range(5)]
wz=box('w',(5.9,-1.12,1.3),(6.3,1.12,3.2),.1,4)
for v in wz.data.vertices:v.co.x-=max(0,v.co.z-1.35)**2*.085+.125
P['vidro'].append(wz)
P['preto']=[painel('f',-5.8,4.5,1.56,2.98,-W-.004,.12)]
for x in RODAS:
    bm=bmesh.new();n=28;R=((.66,0),(.72,0),(.72,-.035),(.66,-.035));g=[[bm.verts.new((x+r*math.cos(math.pi*(i/n*1.1-.05)),-W+d,.5+r*math.sin(math.pi*(i/n*1.1-.05)))) for r,d in R] for i in range(n+1)]
    for i in range(n):
        for k in range(4):bm.faces.new((g[i][k],g[i+1][k],g[i+1][(k+1)%4],g[i][(k+1)%4]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);P['preto'].append(obj('ar',bm))
P['preto']+=[box('b',(DX[0]-.03,-W-.015,.40),(DX[0]+.02,-W+.04,2.82),.008,2),box('b',(DX[1]-.02,-W-.015,.40),(DX[1]+.03,-W+.04,2.82),.008,2),box('b',(DX[0],-W-.015,2.76),(DX[1],-W+.04,2.82),.008,2)]
P['pneu']=[];P['metal']=[]
for x in RODAS:
    t=cyl('t',x,-W+.03,-W+.33,.5,.5,56);mod(t,'BEVEL',width=.045,segments=4,limit_method='ANGLE');cut(t,cyl('t',x,-W-.1,-W+.12,.5,.31,48));P['pneu'].append(t)
    a=cyl('r',x,-W+.05,-W+.2,.5,.312,48);cut(a,cyl('r',x,-W-.1,-W+.12,.5,.17,40,.275));mod(a,'BEVEL',width=.008,segments=2,limit_method='ANGLE');P['metal'].append(a)
    P['metal'].append(cyl('r',x,-W+.0,-W+.14,.5,.095,24,.075))
    for i in range(10):
        q=i*math.pi/5;P['metal'].append(cyl('n',x+.225*math.cos(q),-W+.035,-W+.12,.5+.225*math.sin(q),.017,6))
# espelho em braço curvo
def tubo(n,pts,r,seg=10):
    cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=3;s=cu.splines.new('NURBS');s.points.add(len(pts)-1);s.use_endpoint_u=True;s.order_u=3
    for p,q in zip(s.points,pts):p.co=(*q,1)
    o=bpy.data.objects.new(n,cu);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.select_set(False);return o
P['preto']+=[tubo('e',[(5.55,-1.1,3.2),(6.0,-1.35,3.3),(6.5,-1.5,3.1),(6.5,-1.5,2.75)],.035),box('e',(6.42,-1.66,2.15),(6.6,-1.36,2.78),.06,4)]
P['espelho']=[painel('p',-.125,.125,2.2,2.73,0,.05,.006)]
for v in P['espelho'][0].data.vertices:v.co=Vector((6.415+v.co.y,-1.51+v.co.x,v.co.z))
# farol, lanternas, luz lateral
P['farol']=[box('h',(6.05,s*.62-.26,.86),(6.19,s*.62+.26,.98),.03,3) for s in(-1,1)]+[box('h',(6.05,s*.95-.05,.7),(6.18,s*.95+.05,1.0),.02,2) for s in(-1,1)]
P['ambar']=[box('h',(x-.05,-W-.012,1.3),(x+.05,-W+.02,1.34),.006,2) for x in(-5.2,-3.2,-1.2,.8,2.6,4.2)]
# interior da porta: degraus, parede, corrimão, folha da porta
P['piso']=[box('s',(DX[0]+.01,-W+.05+i*.29,.42),(DX[1]-.01,-W+.05+(i+1)*.29+.02,.46+i*.2),.012,2) for i in range(3)]
P['dentro']=[box('i',(DX[0]-.02,-.24,.4),(DX[1]+.02,-.2,2.8)),box('i',(DX[0]-.015,-W+.04,.42),(DX[0]+.004,-.2,2.78)),box('i',(DX[1]-.004,-W+.04,.42),(DX[1]+.015,-.2,2.78)),box('i',(DX[0],-W+.05,2.74),(DX[1],-.2,2.78))]
P['luzdeg']=[box('g',(DX[0]+.04,-W+.045+i*.29,.42+i*.2+.012),(DX[1]-.04,-W+.055+i*.29,.42+i*.2+.026)) for i in range(3)]+[box('g',(DX[0]+.2,-.95,2.725),(DX[1]-.2,-.55,2.742))]
P['metal']+=[tubo('m',[(DX[0]+.08,-W+.1,1.1),(DX[0]+.08,-W+.12,1.5),(DX[0]+.08,-.6,2.0),(DX[0]+.08,-.3,2.1)],.018),tubo('m',[(DX[1]-.08,-W+.1,.9),(DX[1]-.08,-W+.1,2.2)],.018)]
fo=painel('fo',DX[1]+.06,DX[1]+1.0,.5,2.74,-W-.16,.08,.05);P['preto'].append(fo);P['vidro'].append(painel('fv',DX[1]+.13,DX[1]+.93,.62,2.66,-W-.168,.06,.01))
P['metal'].append(tubo('m',[(DX[1]+.02,-W-.02,1.2),(DX[1]+.2,-W-.1,1.2),(DX[1]+.3,-W-.13,1.2)],.02))
# mochila (em pé, na origem; costas do jogador em +y)
mo=box('mo',(-.15,-.09,-.23),(.15,.09,.23),.075,5);bo=box('mb',(-.115,-.135,-.19),(.115,-.05,.02),.04,4)
P['mochila']=[mo,bo,box('mz',(-.12,-.098,.09),(.12,-.08,.1),.004,1)]
out={};bufs=[];off=0;tot=0
for k,os in P.items():
    pos=[];nor=[];idx=[]
    for o in os:
        for f in o.data.polygons:f.use_smooth=True
        o.data.set_sharp_from_angle(angle=.6);o.data.calc_loop_triangles();me=o.data;cn=me.corner_normals;m={}
        for t in me.loop_triangles:
            for l in t.loops:
                v=me.loops[l].vertex_index;q=cn[l].vector;key=(id(o),v,round(q.x,2),round(q.y,2),round(q.z,2))
                if key not in m:
                    m[key]=len(pos)//3;p=me.vertices[v].co;pos+=[p.x,p.z,-p.y];nor+=[q.x,q.z,-q.y]
                idx.append(m[key])
    b=struct.pack('<%dh'%len(pos),*[round(v/8*32767) for v in pos])+struct.pack('<%db'%len(nor),*[max(-127,min(127,round(v*127))) for v in nor]);b+=b'\0'*(-len(b)%2);b+=struct.pack('<%dH'%len(idx),*idx)
    b+=b'\0'*(-len(b)%2);out[k]=[off,len(pos)//3,len(idx)];off+=len(b);bufs.append(b);tot+=len(idx)//3
open('bus-geo.js','w').write('window.BUSGEO='+json.dumps({'m':out,'bin':base64.b64encode(b''.join(bufs)).decode()},separators=(',',':'))+';');print(out,tot,off)
