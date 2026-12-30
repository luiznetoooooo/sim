const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root='/home/user/sim/futebol-arcade';
const srv=http.createServer((q,r)=>{let u=q.url.split('?')[0];let f=u==='/t.html'?__dirname+'/t.html':u==='/ex.js'?__dirname+'/package/examples/js/exporters/GLTFExporter.js':path.join(root,u);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html; charset=utf-8'});r.end(d)})}).listen(0,async()=>{
const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('console',m=>console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));
await p.goto('http://localhost:'+srv.address().port+'/t.html');await p.evaluate(()=>Players3D.load());
for(const w of ['jogador','goleiro']){const s=await p.evaluate(async w=>{
 const T=THREE,man=ASSETS.playerGeo.man,GK=w==='goleiro';
 const pl=Players3D.create({ref:{id:7,name:GK?'GOLEIRO':'CAMISA 10',num:GK?1:10,height:180,pos:GK?'GK':'ST',app:{skin:GK?1:3,hair:GK?4:12,hairColor:0,beard:1,boots:3,face:2}},isGK:GK,
  kit:GK?{shirt:'#f2c200',shirt2:'#111',pattern:'solid',shorts:'#111',socks:'#f2c200'}:{shirt:'#0b6b3a',shirt2:'#ffd21f',pattern:'solid',shorts:'#ffffff',socks:'#0b6b3a'},quality:'alta',preview:true});
 pl._setLod(0);const ms=[];pl.root.traverse(x=>x.isSkinnedMesh&&ms.push(x));const skel=ms[0].skeleton;
 // descobre as juntas do corpo: a translação da matriz de pele = G*(−J)+P → usa os dados
 const geo=ms[0].geometry;let J=null,best=1e9;for(const c of man.joints){pl._raw('idle',0,false);J=J||c}
 J=man.joints[pl._variant!=null?pl._variant:0];
 const par=man.par,names=man.bones,N=22,M=skel.boneMatrices;
 // escolhe a variante pela consistência: P do filho deve bater com a transformação do pai
 pl._raw('sprint',.3,false);const mat=j=>new T.Matrix4().fromArray(M,j*16);
 for(const c of man.joints){let e=0;for(let j=1;j<N;j++){const a=new T.Vector3(...c[j]).applyMatrix4(mat(j)),b=new T.Vector3(...c[j]).applyMatrix4(mat(par[j]));e+=a.distanceTo(b)}if(e<best){best=e;J=c}}
 console.log(w,'erro juntas',best.toFixed(5),'malhas',ms.map(m=>m.userData.names+':'+m.geometry.index.count/3).join(' '));
 const bones=names.map(n=>{const b=new T.Bone();b.name=n;return b});par.forEach((p,j)=>{const o=p<0?[0,0,0]:J[p];bones[j].position.set(J[j][0]-o[0],J[j][1]-o[1],J[j][2]-o[2]);if(p>=0)bones[p].add(bones[j])});
 const root=new T.Group();root.name='corpo';root.add(bones[0]);root.updateMatrixWorld(true);const sk=new T.Skeleton(bones);
 const f=(a,n)=>{const o=new Float32Array(a.count*n);for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)o[i*n+k]=[a.getX,a.getY,a.getZ,a.getW][k].call(a,i);return o};
 const nm=['pele','uniforme','cabelo','extra1','extra2'];
 ms.forEach((m,i)=>{const g=m.geometry,h=new T.BufferGeometry();h.setAttribute('position',new T.BufferAttribute(f(g.attributes.position,3),3));const nn=f(g.attributes.normal,3);for(let k=0;k<nn.length;k+=3){const l=Math.hypot(nn[k],nn[k+1],nn[k+2])||1;nn[k]/=l;nn[k+1]/=l;nn[k+2]/=l}h.setAttribute('normal',new T.BufferAttribute(nn,3));h.setAttribute('uv',new T.BufferAttribute(f(g.attributes.uv,2),2));
  h.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(f(g.attributes.skinIndex,4)),4));const ww=f(g.attributes.skinWeight,4);for(let k=0;k<ww.length;k+=4){const l=ww[k]+ww[k+1]+ww[k+2]+ww[k+3]||1;for(let q=0;q<4;q++)ww[k+q]/=l}h.setAttribute('skinWeight',new T.BufferAttribute(ww,4));h.setIndex(new T.BufferAttribute(new Uint32Array(g.index.array),1));
  const s=m.material,mt=new T.MeshStandardMaterial({map:s.map,normalMap:s.normalMap||null,color:s.color,roughness:s.roughness,metalness:0,alphaTest:s.alphaTest,side:s.side,name:nm[i]});if(s.normalScale)mt.normalScale.copy(s.normalScale);const x=new T.SkinnedMesh(h,mt);x.name=nm[i];root.add(x);x.bind(sk,new T.Matrix4())});
 const loops=['idle','walk','jog','jog2','sprint','side','back'],ones=GK?['gk_mid','gk_low','gk_high','gk_side','gk_clow','gk_cmid','gk_chigh','catch','ready']:['shoot','pass','control','brake','cele1','cele2','cele3'];
 const clips=[];for(const c of [...loops,...ones]){for(const mir of (/^gk_(mid|low|high|side)$|^side$/.test(c)?[false,true]:[false])){const n=36,lp=loops.includes(c)||/cele/.test(c),t=[],q=bones.map(()=>[]),h=[];
  for(let i=0;i<=n;i++){t.push(i/n);pl._raw(c,lp?(i%n)/n:Math.min(i/n,1),mir);const W=[];for(let j=0;j<N;j++){const R=mat(j),Q=new T.Quaternion().setFromRotationMatrix(R);W.push(Q);const l=par[j]<0?Q.clone():W[par[j]].clone().invert().multiply(Q);const a=q[j];if(i&&a[a.length-4]*l.x+a[a.length-3]*l.y+a[a.length-2]*l.z+a[a.length-1]*l.w<0)l.set(-l.x,-l.y,-l.z,-l.w);a.push(l.x,l.y,l.z,l.w)}
   const P=new T.Vector3(...J[0]).applyMatrix4(mat(0));h.push(P.x,P.y,P.z)}
  const tr=[new T.VectorKeyframeTrack('hips.position',t,h),...bones.map((b,j)=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',t,q[j]))];clips.push(new T.AnimationClip(c+(mir?'_m':''),1,tr))}}
 const ab=await new Promise((ok,no)=>new T.GLTFExporter().parse(root,ok,no,{binary:true,animations:clips}));let s='';const u=new Uint8Array(ab);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},w);
fs.writeFileSync(__dirname+'/proj/'+w+'.glb',Buffer.from(s,'base64'));console.log(w,(s.length*.75/1e6).toFixed(1)+' MB')}
await b.close();srv.close()});
