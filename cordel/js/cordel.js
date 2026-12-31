// Jogador em xilogravura de cordel: tubos suaves presos aos ossos, traço entalhado no lugar de sombra
window.Cordel=(()=>{const H=0,SP=2,CH=3,HD=5,TI='#17120e';
const PELE=['#f3c9a0','#dd9f68','#b87442','#8a4f2a','#5f3520'],V=(x,y,z)=>new THREE.Vector3(x,y,z),C=c=>new THREE.Color(c).convertSRGBToLinear();
const rnd=s=>()=>(s=Math.imul(s^s>>>15,2246822519)+1|0,((s^s>>>13)>>>0)/4294967296);
function tela(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
const TEMAS={
cordel:{nome:'Cordel',modo:'talho',tinta:'#17120e',chao:['#3f8f3a','#4f9f41','#25602c','#9cc65a'],linha:'#f6ead0',sombra:'#173a20',faixa:['#d3321f','#f4dfae'],
 A:{camisa:'#d3321f',cor2:'#f2b21b',padrao:'sol',calcao:'#f6ead0',meia:'#d3321f',detalhe:'#f2b21b',num:'#f6ead0'},B:{camisa:'#f6ead0',cor2:'#17639a',padrao:'listras',calcao:'#17639a',meia:'#f6ead0',detalhe:'#17639a',num:'#f2b21b'},G:{camisa:'#6b3fa0',cor2:'#f2b21b',padrao:'sol',calcao:'#2a211b',meia:'#6b3fa0',detalhe:'#f2b21b',num:'#f6ead0',luva:'#f6ead0'},
 gols:['Da peneira ao firmamento,\nfoi golaço e foi lamento!','O goleiro se esticou,\nmas a rede é que abraçou!','Quem duvidou desse pé\nagora aplaude de pé!','Bateu firme, bateu fundo,\nfez tremer meio mundo!','Mandacaru deu flor cedo:\nesse gol não teve medo!']},
massinha:{nome:'Massinha',modo:'massa',tinta:'#4b3a52',chao:['#7cc466','#8bd072','#68b155','#a5df8a'],linha:'#fffaf0',sombra:'#4c8a44',faixa:['#ff7d6b','#fffaf0'],
 A:{camisa:'#ff6b5e',cor2:'#ffd166',padrao:'listras',calcao:'#fffaf0',meia:'#ff6b5e',detalhe:'#ffd166',num:'#fffaf0'},B:{camisa:'#5bb8e8',cor2:'#fffaf0',padrao:'sol',calcao:'#2f6fb0',meia:'#5bb8e8',detalhe:'#fffaf0',num:'#fffaf0'},G:{camisa:'#a981d9',calcao:'#6b4aa0',meia:'#a981d9',detalhe:'#ffd166',num:'#fffaf0',luva:'#ffd166'},
 gols:['Moldou no cantinho!','Amassou o goleiro!','Gol feito à mão!','Que massa!']},
neon:{nome:'Neon',modo:'neon',tinta:'#0a0618',chao:['#171130','#1c1539','#2a1f55','#3a2a78'],linha:'#7ef7ff',sombra:'#07040f',faixa:['#1a0f38','#ff3d9a'],
 A:{camisa:'#ff2e88',cor2:'#7a1fd1',padrao:'sol',calcao:'#2a1560',meia:'#ff2e88',detalhe:'#ffe14a',num:'#ffffff',luz:'#ff4fa3'},B:{camisa:'#14b8d8',cor2:'#0b3f8f',padrao:'listras',calcao:'#0b2a66',meia:'#14b8d8',detalhe:'#b6ff3c',num:'#ffffff',luz:'#2ff3ff'},G:{camisa:'#7fd61f',cor2:'#1f7a3a',padrao:'sol',calcao:'#143d22',meia:'#7fd61f',detalhe:'#ffffff',num:'#ffffff',luva:'#ffe14a',luz:'#b6ff3c'},
 gols:['Acendeu a rede!','A rua é sua!','Curto-circuito!','Apagou o goleiro!']}};
let tema=TEMAS.cordel;const FR={
talho:`float l=dot(cn,normalize(vec3(-.55,.62,.75))), k=clamp(.42-l,0.,1.)*1.05;
 float q=cT.x*hF+sin(cT.y*3.+cT.x*9.)*.35, fr=abs(fract(q)-.5)*2., ap=.75+.25*sin(floor(q)*7.3+cT.y*2.);
 float w=k*ap, aa=fwidth(q)*2.+.02; float tk=cT.z*smoothstep(1.-w-aa,1.-w+aa,fr)*step(.03,k);
 outgoingLight=mix(diffuseColor.rgb,vec3(.0086,.0061,.0044),clamp(tk,0.,1.));`,
massa:`vec3 vd=normalize(cameraPosition-cW); float am=sin(cP.x*61.+sin(cP.y*37.)*2.)*sin(cP.y*53.+cP.z*41.), dg=sin(cT.x*420.+sin(cT.y*4.+cT.x*30.)*3.)*smoothstep(.2,.9,sin(cP.y*23.+cP.x*19.));
 float px=clamp(1.-fwidth(cT.x*420.)*.5,0.,1.); vec3 n2=normalize(cn+vec3(am*.10+dg*.05*px,am*.07,dg*.05*px)); vec3 L=normalize(vec3(-.5,.75,.6)); float l=dot(n2,L), h=pow(max(0.,dot(n2,normalize(L+vd))),22.);
 vec3 lt=mix(vec3(.50,.42,.60),vec3(1.06,1.03,.98),smoothstep(-.45,.7,l)); float rm=pow(1.-max(0.,dot(cn,vd)),3.); outgoingLight=diffuseColor.rgb*lt+h*.14+rm*.12*vec3(1.,.9,.8);`,
neon:`vec3 vd=normalize(cameraPosition-cW); float l=max(0.,dot(cn,normalize(vec3(-.4,.7,.6)))), rm=pow(1.-max(0.,dot(cn,vd)),2.2), g=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
 outgoingLight=diffuseColor.rgb*(.30+.55*step(.45,l)+.25*step(.8,l))+luz*rm*1.1+diffuseColor.rgb*smoothstep(.75,1.,g)*.15;`};
function gravura(m,o){const md=tema.modo;m.customProgramCacheKey=()=>'cdl'+md;m.onBeforeCompile=s=>{s.uniforms.hF={value:o.f||34};s.uniforms.luz={value:C(o.luz||'#ffffff')};
 s.vertexShader='varying vec3 cP,cN,cW;attribute vec3 talho;varying vec3 cT;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ncP=position;cT=talho;cN=(modelMatrix*vec4(objectNormal,0.)).xyz;cW=(modelMatrix*vec4(transformed,1.)).xyz;').replace('#include <uv_vertex>','#include <uv_vertex>\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>').replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )','#if 0');
 s.fragmentShader='varying vec3 cP,cN,cT,cW;uniform float hF;uniform vec3 luz;\n'+s.fragmentShader.replace('#include <output_fragment>','vec3 cn=normalize(cN);\n'+FR[md]+'\n#include <output_fragment>')};return m}
function cria(api,o){const J=o.J,g={p:[],c:[],u:[],s:[],w:[],i:[],t:[]},j=k=>V(...J[k]),K=o.kit,pe=PELE[o.pele],ca=o.corCab;let comp=0;
 // anéis: [centro, raioX, raioZ, osso, osso2, peso2, cor]
 function tubo(R,op={}){const n=op.n||14,o0=g.p.length/3,D=R[R.length-1][0].clone().sub(R[0][0]).normalize(),Z0=Math.abs(D.z)>.8?V(0,1,0):V(0,0,1),X=V().crossVectors(D,Z0).normalize(),Z=V().crossVectors(X,D).negate();if(Z.dot(Z0)<0)Z.negate();let L=0;
  R.forEach((r,i)=>{if(i)L+=r[0].distanceTo(R[i-1][0]);const k=C(r[6]||op.cor);for(let a=0;a<=n;a++){const t=a/n*Math.PI*2,sx=Math.sin(t),cz=Math.cos(t),e=op.q||1,px=Math.sign(sx)*Math.pow(Math.abs(sx),e),pz=Math.sign(cz)*Math.pow(Math.abs(cz),e),p=r[0].clone().addScaledVector(X,px*r[1]).addScaledVector(Z,pz*r[2]);g.p.push(p.x,p.y,p.z);g.c.push(k.r,k.g,k.b);const uv=op.uv?op.uv(a/n,i/(R.length-1),p):[.995,.995];g.u.push(...uv);const b2=r[4]==null?r[3]:r[4],w=r[5]||0;g.s.push(r[3],b2,0,0);g.w.push(1-w,w,0,0);g.t.push(L+(op.h0||0),t,op.liso?0:1)}});
  const m=n+1;for(let i=0;i<R.length-1;i++)for(let a=0;a<n;a++){const A=o0+i*m+a,B=A+1,c=A+m,d=c+1;g.i.push(A,B,c,B,d,c)}
  for(const e of[0,R.length-1]){const q=o0+e*m,ci=g.p.length/3,r=R[e],k=C(r[6]||op.cor);g.p.push(r[0].x,r[0].y,r[0].z);g.c.push(k.r,k.g,k.b);g.u.push(.995,.995);g.s.push(r[3],0,0,0);g.w.push(1,0,0,0);g.t.push(0,0,0);for(let a=0;a<n;a++)e?g.i.push(q+a,q+a+1,ci):g.i.push(q+a+1,q+a,ci)}}
 const hy=j(H).y,cy=j(7).y,A=(y,z=0,x=0)=>V(x,y,z);
 // tronco: camisa solta em sino, cintura marcada
 const cam=(a,v,p)=>[(a+.5)%1*.98,.02+v*.94];
 tubo([[A(hy-.03),.232,.19,H],[A(hy+.04),.205,.162,H],[A(hy+.13),.178,.132,H,SP,.6],[A((hy+cy)/2+.04),.196,.14,SP,CH,.6],[A(cy-.09,-.005),.232,.15,CH],[A(cy+.0,-.012),.222,.13,CH],[A(cy+.055,-.012),.15,.1,CH],[A(cy+.085,-.012),.085,.082,CH]],{cor:'#ffffff',uv:cam,n:22});
 tubo([[A(hy-.15),.18,.14,H],[A(hy-.05),.18,.142,H],[A(hy+.01),.15,.11,H]],{cor:K.calcao});
 // pescoço, cabeça em amêndoa com queixo forte
 const y0=j(HD).y-.03;tubo([[A(cy+.03,-.01),.062,.062,CH],[A(y0+.06,.0),.056,.06,HD]],{cor:pe});
 const cab=[[-.028,.03,.035,.03],[-.012,.066,.072,.022],[.03,.098,.108,.014],[.085,.124,.13,.006],[.15,.135,.14,0],[.215,.132,.138,-.004],[.27,.108,.115,-.006],[.305,.065,.07,-.006],[.318,.02,.02,-.006]];
 tubo(cab.map(([y,x,z,dz])=>[A(y0+y,dz),x,z,HD]),{cor:'#ffffff',n:26,liso:1,uv:(a,v,p)=>p.z>-.03?[.5+p.x/.32,(p.y-y0+.04)/.38]:[.01,.99]});
 for(const s of[-1,1])tubo([[A(y0+.095,-.005,s*.128),.012,.022,HD],[A(y0+.13,-.008,s*.142),.018,.032,HD],[A(y0+.165,-.008,s*.138),.012,.022,HD]],{cor:pe,n:8});
 tubo([[A(y0+.16,.132),.012,.014,HD],[A(y0+.108,.142),.026,.034,HD],[A(y0+.092,.136),.02,.018,HD]],{cor:pe,n:8,liso:1});
 const tf=(pts,z)=>pts.map(([y,x,zz,dz,xx])=>[A(y0+y,dz,xx||0),x,zz,HD]);
 if(o.cab==='onda'){tubo(tf([[.165,.14,.1,-.05],[.22,.148,.138,-.018],[.275,.14,.142,-.004],[.325,.1,.11,.006],[.35,.04,.05,.01]]),{cor:ca,n:18});for(let i=0;i<5;i++)tubo([[A(y0+.29,.105,-.09+i*.045),.03,.03,HD],[A(y0+.335+(i%2)*.02,.12,-.075+i*.045),.034,.036,HD],[A(y0+.37+(i%2)*.02,.085,-.06+i*.045),.012,.012,HD]],{cor:ca,n:8})}
 if(o.cab==='black'){tubo(tf([[.13,.15,.1,-.075],[.2,.205,.17,-.045],[.29,.215,.195,-.02],[.37,.17,.165,-.015],[.425,.07,.075,-.015]]),{cor:ca,n:22})}
 if(o.cab==='tranca'){tubo(tf([[.17,.14,.1,-.05],[.225,.146,.138,-.016],[.285,.125,.13,-.006],[.325,.06,.07,-.006]]),{cor:ca,n:18});for(let i=0;i<7;i++){const x=-.12+i*.04;tubo([[A(y0+.25,-.1,x),.021,.021,HD],[A(y0+.12,-.15,x*1.12),.026,.026,HD],[A(y0+.0,-.165,x*1.2),.022,.022,HD],[A(y0-.05,-.16,x*1.22),.026,.026,HD,null,0,o.kit.detalhe]],{cor:ca,n:7})}}
 if(o.cab==='moicano')for(let i=0;i<6;i++){const a=.95-i*.42;tubo([[A(y0+.17+Math.cos(a)*.12,Math.sin(a)*.12),.03,.045,HD],[A(y0+.17+Math.cos(a)*.21,Math.sin(a)*.21),.026,.04,HD],[A(y0+.17+Math.cos(a)*.27,Math.sin(a)*.27),.006,.008,HD]],{cor:ca,n:8})}
 if(o.cab==='coque'){tubo(tf([[.165,.14,.1,-.05],[.22,.147,.138,-.018],[.28,.128,.132,-.006],[.322,.07,.08,-.01]]),{cor:ca,n:18});tubo([[A(y0+.3,-.1),.035,.035,HD],[A(y0+.35,-.12),.066,.066,HD],[A(y0+.4,-.13),.03,.03,HD]],{cor:ca,n:12})}
 // membros
 for(const [c,e,m,h,l,q,f,s]of[[7,8,9,9,14,15,16,1],[11,12,13,13,18,19,20,-1]]){const a=j(c),b=j(e),M=j(m),P=(t)=>a.clone().lerp(b,t),Q2=t=>b.clone().lerp(M,t),dm=M.clone().sub(b).normalize();
  tubo([[P(-.12),.06,.07,CH,c,.6],[P(.1),.083,.09,c],[P(.45),.086,.092,c],[P(.62),.098,.104,c],[P(.66),.098,.104,c]],{cor:K.camisa});tubo([[P(.6),.101,.107,c],[P(.68),.102,.108,c]],{cor:K.detalhe,liso:1});
  tubo([[P(.55),.05,.054,c],[P(.88),.045,.048,c,e,.35],[Q2(.08),.046,.049,c,e,.7],[Q2(.35),.054,.057,e],[Q2(.8),.04,.043,e],[Q2(1),.036,.042,e,h,.5]],{cor:pe,h0:.2});
  const mm=t=>M.clone().addScaledVector(dm,t);tubo([[mm(-.01),.034,.04,h],[mm(.04),.05,.058,h],[mm(.095),.05,.06,h],[mm(.135),.028,.036,h]],{cor:K.luva||pe,n:10});tubo([[mm(.03).add(V(0,0,.04)),.018,.018,h],[mm(.075).add(V(-s*.01,0,.078)),.019,.02,h],[mm(.1).add(V(-s*.015,0,.085)),.01,.01,h]],{cor:K.luva||pe,n:7});
  const T=j(l),N=j(q),F=j(f),U=t=>T.clone().lerp(N,t),W=t=>N.clone().lerp(F,t);
  tubo([[U(.0),.07,.095,H,l,.7],[U(.2),.114,.124,l],[U(.45),.126,.134,l],[U(.62),.138,.146,l],[U(.65),.138,.146,l]],{cor:K.calcao});tubo([[U(.585),.139,.147,l],[U(.665),.142,.15,l]],{cor:K.detalhe,liso:1});
  tubo([[U(.5),.075,.082,l],[U(.85),.062,.068,l,q,.2],[W(0),.06,.066,l,q,.5],[W(.1),.058,.062,l,q,.85],[W(.26),.064,.074,q]],{cor:pe,h0:.4});
  tubo([[W(.2),.074,.082,q],[W(.36),.08,.092,q],[W(.6),.066,.074,q],[W(.9),.048,.055,q],[W(1),.05,.056,f]],{cor:K.meia,h0:.1});tubo([[W(.19),.082,.09,q],[W(.27),.084,.093,q]],{cor:K.detalhe,liso:1});
  const S2=(y,z)=>V(F.x,y,F.z+z);tubo([[S2(.052,-.085),.03,.028,f],[S2(.062,-.06),.05,.056,f],[S2(.066,0),.056,.062,f],[S2(.056,.08),.064,.052,f],[S2(.048,.15),.066,.042,f],[S2(.042,.205),.044,.03,f],[S2(.04,.225),.012,.012,f]],{cor:o.chuteira,n:12});tubo([[S2(.008,-.08),.04,.01,f],[S2(.008,.06),.066,.01,f],[S2(.008,.2),.046,.01,f]],{cor:'#f3e6c4',n:8,liso:1})}
 // atlas: camisa em cima, rosto separado
 const r=rnd(o.num*77+5),camT=tela(1024,512,(x,w,h)=>{x.fillStyle=K.camisa;x.fillRect(0,0,w,h);const rec=(a,b,c,d,t)=>{x.beginPath();x.moveTo(a+r()*4,b);x.lineTo(a+c-r()*4,b+r()*3);for(let i=0;i<=8;i++)x.lineTo(a+c+(r()-.5)*t,b+d*i/8);for(let i=8;i>=0;i--)x.lineTo(a+(r()-.5)*t,b+d*i/8);x.fill()};
  if(K.padrao==='listras'){x.fillStyle=K.cor2;for(let i=0;i<8;i++)rec(28+i*128,0,64,h,9)}if(K.padrao==='sol'){x.fillStyle=K.cor2;for(const cx of[512,0,1024])for(let i=0;i<13;i++){const a=i/13*6.283;x.beginPath();x.moveTo(cx,300);x.lineTo(cx+Math.cos(a-.11)*430,300+Math.sin(a-.11)*430);x.lineTo(cx+Math.cos(a+.11)*430,300+Math.sin(a+.11)*430);x.fill()}}
  x.fillStyle=K.detalhe;rec(0,h-26,w,26,5);x.fillStyle=TI;rec(0,h-32,w,5,3);
  const nu=(t,cx,cy,f)=>{x.font='900 '+f+'px Anybody,Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineJoin='miter';x.lineWidth=f*.2;x.strokeStyle=TI;x.strokeText(t,cx,cy);x.fillStyle=K.num;x.fillText(t,cx,cy)};nu(o.num,512,262,150);nu(o.num,0,262,210);nu(o.num,1006,262,210);
  x.save();x.translate(610,170);x.fillStyle=TI;x.beginPath();x.arc(0,0,27,0,7);x.fill();x.fillStyle=K.detalhe;for(let i=0;i<8;i++){x.rotate(Math.PI/4);x.beginPath();x.moveTo(-5,-9);x.lineTo(0,-24);x.lineTo(5,-9);x.fill()}x.beginPath();x.arc(0,0,8,0,7);x.fill();x.restore();x.fillStyle='#fff';x.fillRect(w-14,0,14,14)});
 const rosT=tela(640,760,(x,w,h)=>{x.fillStyle=pe;x.fillRect(0,0,w,h);const X=u=>320+u*2000,Y=y=>h-(y+.04)/.38*h;x.fillStyle=x.strokeStyle=TI;x.lineCap='butt';
  const poli=(p,c)=>{x.fillStyle=c||TI;x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(X(a),Y(b)):x.moveTo(X(a),Y(b)));x.fill()};
  for(const s of[-1,1]){const e=(k,c,dy=0)=>{x.fillStyle=c;x.beginPath();x.moveTo(X(s*(.052-.034*k)),Y(.158+dy));x.quadraticCurveTo(X(s*.052),Y(.158+.036*k),X(s*(.052+.042*k)),Y(.162));x.quadraticCurveTo(X(s*.052),Y(.158-.024*k),X(s*(.052-.034*k)),Y(.158+dy));x.fill()};e(1.35,TI);e(.92,'#fbf3dc');x.fillStyle=TI;x.beginPath();x.arc(X(s*.05+(o.olha||0)),Y(.16),25,0,7);x.fill();x.fillStyle='#fbf3dc';x.beginPath();x.arc(X(s*.05+(o.olha||0))-8,Y(.16)-9,6,0,7);x.fill();
   poli([[s*.012,.199],[s*.055,.22],[s*.102,.203],[s*.098,.192],[s*.055,.204],[s*.016,.186]]);
   for(let i=0;i<4;i++)poli([[s*(.088+i*.004),.13-i*.014],[s*.118,.138-i*.014],[s*(.09+i*.004),.125-i*.014]]);}
  if(o.barba){x.fillStyle=ca;x.beginPath();x.moveTo(X(-.14),Y(.13));x.lineTo(X(-.1),Y(.1));x.quadraticCurveTo(X(-.05),Y(.085),X(0),Y(.082));x.quadraticCurveTo(X(.05),Y(.085),X(.1),Y(.1));x.lineTo(X(.14),Y(.13));x.lineTo(X(.15),Y(-.05));x.lineTo(X(-.15),Y(-.05));x.fill();for(let i=0;i<15;i++){const a=-.1+i*.0143;poli([[a,.07-Math.abs(a)*-.2],[a*1.02+.003,.0-.0],[a+.005,.07+Math.abs(a)*.2]],pe)}}
  else if(o.bigode)poli([[0,.078],[-.05,.066],[-.072,.05],[-.045,.056],[0,.064],[.045,.056],[.072,.05],[.05,.066]],ca);
  if(o.ri){poli([[-.055,.062],[0,.052],[.055,.062],[.034,.024],[0,.014],[-.034,.024]]);poli([[-.043,.055],[0,.047],[.043,.055],[.032,.039],[0,.033],[-.032,.039]],'#fbf3dc')}else{poli([[-.045,.047],[0,.052],[.045,.05],[.04,.041],[0,.042],[-.04,.039]]);poli([[-.022,.03],[0,.027],[.022,.03],[0,.022]])}
  if(o.pintura)for(const s of[-1,1])poli([[s*.075,.118],[s*.112,.126],[s*.112,.112],[s*.075,.104]],K.detalhe)});
 const sk=api.meshes[0].skeleton,body=api.meshes[0].parent;
 const N=(26+1)*9; // vértices da cabeça usam o rosto
 const G=new THREE.BufferGeometry(),at=(n,a,k,T)=>G.setAttribute(n,new THREE.BufferAttribute(new T(a),k));at('position',g.p,3,Float32Array);at('color',g.c,3,Float32Array);at('uv',g.u,2,Float32Array);at('skinIndex',g.s,4,Uint16Array);at('skinWeight',g.w,4,Float32Array);at('talho',g.t,3,Float32Array);
 // índice da cabeça à parte (grupo 1): localizado pela ordem de criação
 const hv0=o._h0;let a0=(22+1)*8+2+(14+1)*2+2+(14+1)*2+2,a1=a0+(26+1)*9+2,cI=[],rI=[];for(let i=0;i<g.i.length;i+=3)(g.i[i]>=a0&&g.i[i]<a1?cI:rI).push(g.i[i],g.i[i+1],g.i[i+2]);G.setIndex(rI.concat(cI));G.addGroup(0,rI.length,0);G.addGroup(rI.length,cI.length,1);G.computeVertexNormals();
 const add=(m,x0)=>{const x=new THREE.SkinnedMesh(x0||G,m);x.bindMode='detached';x.bind(sk,new THREE.Matrix4());x.frustumCulled=false;x.userData.bl=1;body.add(x);return x};
 add([gravura(new THREE.MeshBasicMaterial({map:camT,vertexColors:true,side:THREE.DoubleSide}),{f:o.f||30,luz:K.luz}),gravura(new THREE.MeshBasicMaterial({map:rosT,vertexColors:true}),{f:36,luz:K.luz})]);
 if(tema.modo!=='massa'){const L=new THREE.MeshBasicMaterial({color:C(K.luz||TI),side:THREE.BackSide});L.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*(.0125+.005*sin(position.y*37.+position.x*51.))*clamp(length((modelViewMatrix*vec4(0.,1.,0.,1.)).xyz)/6.5,.8,3.4);')};const G2=G.clone();G2.clearGroups();add(L,G2)}
 body.scale.set(1.04,1,1.04);const esconde=()=>{for(const x of body.children)if(x.isMesh&&!x.userData.bl)x.visible=false};esconde.solta=()=>{G.dispose();camT.dispose();rosT.dispose()};return esconde}
const HEROI={cab:'tranca',corCab:'#2a211b',pele:3,kit:'A',num:10,chuteira:'#f2b21b',ri:1,pintura:1},GOL={cab:'onda',corCab:'#5b3417',pele:1,kit:'G',num:1,chuteira:'#d3321f',bigode:1},RIVAL=[{cab:'coque',corCab:'#c98a2b',pele:0,kit:'B',num:4,chuteira:'#d3321f',barba:1},{cab:'moicano',corCab:'#d3321f',pele:1,kit:'B',num:8,chuteira:'#f2b21b',bigode:1},{cab:'black',corCab:'#2a211b',pele:4,kit:'B',num:3,chuteira:'#d3321f'}];
let vez=Math.random()*3|0;
// troca o corpo realista pelo de cordel, só quando o jogador aparece em campo
function veste(k,v){let f=null;const up=k.update,di=k.dispose;k.update=function(p,m,dt,cam){up.call(k,p,m,dt,cam);if(!k.root.visible)return;if(!f){const o=v.ref.isUser?HEROI:v.isGK||v.ref.pos==='GK'?GOL:RIVAL[vez++%3];f=cria(k,{...o,kit:tema[o.kit],J:k._J});k.sombra(false);const e=new THREE.Mesh(new THREE.CircleGeometry(.42,18),new THREE.MeshBasicMaterial({color:C(tema.sombra),polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));e.rotation.x=-Math.PI/2;e.scale.set(1.1,.75,1);e.position.y=.02;e.renderOrder=2;k.root.add(e)}f()};k.dispose=function(){if(f)f.solta();di.call(k)};return k}
return{cria,tela,gravura,rnd,TI,veste,C,TEMAS,get tema(){return tema},set tema(t){tema=TEMAS[t]||TEMAS.cordel}}})();
