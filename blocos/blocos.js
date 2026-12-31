// Jogador de blocos preso ao esqueleto do jogo: cada caixa segue um osso
window.Blocos=(()=>{const H=0,SP=2,CH=3,HD=5;
const PELE=['#ffd9b8','#f3bd92','#d99a6a','#b3743f','#7d4a28','#54301b'],CAB=['#17130f','#3a2416','#6b4423','#a9742f','#e2b64a','#b5431f','#cfd3d8'];
function cria(api,o){const J=o.J,g={p:[],n:[],c:[],u:[],s:[],w:[],i:[]},C=c=>new THREE.Color(c).convertSRGBToLinear(),V=(x,y,z)=>new THREE.Vector3(x,y,z);
 // caixa com afunilamento; b0/b1 = osso da base e do topo
 function cx(a,b,w0,d0,w1,d1,cor,b0,b1,frente,uv){const Y=b.clone().sub(a),L=Y.length();Y.normalize();const Z0=frente||V(0,0,1),X=V().crossVectors(Y,Z0).normalize(),Z=V().crossVectors(X,Y),P=(x,y,z)=>a.clone().addScaledVector(X,x*(y?w1:w0)/2).addScaledVector(Y,y*L).addScaledVector(Z,z*(y?d1:d0)/2);
  const F=[[[-1,0,1],[1,0,1],[1,1,1],[-1,1,1],'f'],[[1,0,-1],[-1,0,-1],[-1,1,-1],[1,1,-1],'t'],[[1,0,1],[1,0,-1],[1,1,-1],[1,1,1],'l'],[[-1,0,-1],[-1,0,1],[-1,1,1],[-1,1,-1],'l'],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1],'l'],[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],'l']],k=C(cor);
  for(const f of F){const q=f.slice(0,4).map(v=>P(...v)),n=V().crossVectors(q[1].clone().sub(q[0]),q[3].clone().sub(q[0])).normalize(),o0=g.p.length/3,r=uv&&uv[f[4]]||[.99,.99,.99,.99];q.forEach((v,i)=>{g.p.push(v.x,v.y,v.z);g.n.push(n.x,n.y,n.z);g.c.push(k.r,k.g,k.b);g.u.push(r[i===1||i===2?2:0],r[i>1?3:1]);g.s.push(f[i][1]?b1:b0,0,0,0);g.w.push(1,0,0,0)});g.i.push(o0,o0+1,o0+2,o0,o0+2,o0+3)}}
 const j=k=>V(...J[k]),K=o.kit,pe=PELE[o.pele],ca=CAB[o.corCab],up=V(0,1,0);
 const bx=(x,y,z,w,h,d,c,b,w1)=>cx(V(x,y-h/2,z),V(x,y+h/2,z),w,d,w1||w,d,c,b,b);
 // tronco e calção
 const hy=j(H).y,cy=j(7).y+.06,ch=V(0,hy-.02,-.005);
 cx(ch,V(0,cy,-.015),.36,.23,.44,.25,'#ffffff',H,CH,null,{f:[0,0,.5,1],t:[.5,0,1,1],l:[.02,.02,.03,.03]});
 cx(V(0,hy-.13,0),V(0,hy+.0,0),.38,.25,.37,.24,K.calcao,H,H);
 // pescoço e cabeça
 const ny=j(HD).y-.02,hw=.30,hh=.31,hz=.015,hc=ny+.02+hh/2;cx(V(0,cy-.02,0),V(0,ny+.05,0),.13,.13,.13,.13,pe,CH,HD);
 bx(0,hc,hz,hw,hh,.28,pe,HD,hw*1.04);for(const s of[-1,1]){bx(s*(hw/2+.018),hc-.01,hz-.01,.036,.075,.06,pe,HD);bx(s*.068,hc-.005,hz+.143,.036,.07,.012,'#15151a',HD);bx(s*.07,hc+.062,hz+.145,.078,.02,.014,o.barba||o.corCab<3?'#17130f':ca,HD)}
 bx(0,hc-.045,hz+.15,.04,.04,.03,pe,HD);bx(0,hc-.105,hz+.143,.09,.016,.01,'#8c3f34',HD);
 if(o.barba){bx(0,hc-.135,hz+.01,hw+.022,.06,.3,ca,HD);for(const s of[-1,1])bx(s*(hw/2+.004),hc-.07,hz+.03,.022,.12,.2,ca,HD);bx(0,hc-.078,hz+.146,.13,.018,.014,ca,HD)}
 const t=hc+hh/2,cb=(...a)=>bx(...a,ca,HD);
 if(o.cab==='curto'){cb(0,t+.012,hz-.005,hw+.03,.07,.31);cb(0,hc+.06,hz-.125,hw+.03,.2,.06);cb(-.05,t+.04,hz+.08,.2,.05,.14)}
 if(o.cab==='franja'){cb(0,t+.02,hz-.005,hw+.045,.075,.32);cb(0,hc+.04,hz-.125,hw+.045,.25,.07);[[-.11,.075],[-.04,.1],[.035,.07],[.11,.095]].forEach(([x,h])=>cb(x,t-h/2+.02,hz+.15,.07,h,.035));for(const s of[-1,1])cb(s*(hw/2+.01),hc+.08,hz-.03,.03,.15,.2)}
 if(o.cab==='moicano'){for(let i=0;i<5;i++)cb(0,t+.045-Math.abs(i-1.5)*.012,hz+.11-i*.062,.075,.12,.055);for(const s of[-1,1])cb(s*(hw/2),hc+.09,hz-.03,.012,.11,.2)}
 if(o.cab==='black'){cb(0,t+.05,hz-.02,hw+.12,.17,.36);cb(0,hc+.05,hz-.12,hw+.12,.22,.13);cb(0,t+.14,hz-.02,hw+.02,.05,.26)}
 if(o.cab==='tranca'){cb(0,t+.01,hz-.005,hw+.03,.06,.31);for(let i=0;i<5;i++)cb(-.12+i*.06,hc+.02,hz-.155,.042,.32,.04);cb(0,t+.05,hz-.12,.11,.09,.11)}
 // braços e pernas
 for(const [c,e,m,h,l,q,f,s]of[[7,8,9,9,14,15,16,1],[11,12,13,13,18,19,20,-1]]){const A=j(c),B=j(e),M=j(m),d=B.clone().sub(A).normalize(),mid=A.clone().lerp(B,.62);
  cx(A.clone().addScaledVector(d,-.045),mid,.14,.16,.135,.15,K.manga||K.camisa,c,c);cx(mid.clone().addScaledVector(d,-.022),mid.clone().addScaledVector(d,.004),.142,.158,.142,.158,K.detalhe,c,c);cx(mid,B,.09,.1,.088,.096,pe,c,e);cx(B,M,.09,.098,.082,.09,pe,e,e);const dm=M.clone().sub(B).normalize();cx(M,M.clone().addScaledVector(dm,.12),.075,.1,.085,.105,pe,h,h);
  const T=j(l),N=j(q),Q=j(f),dt=N.clone().sub(T).normalize(),x=T.clone().lerp(N,.68);T.x+=s*.006;cx(T.clone().addScaledVector(dt,-.03),x,.175,.2,.185,.205,K.calcao,l,l);cx(x.clone().addScaledVector(dt,-.018),x.clone().addScaledVector(dt,.004),.19,.21,.19,.21,K.detalhe,l,l);cx(x,N,.115,.125,.112,.12,pe,l,q);const top=N.clone().lerp(Q,.24);cx(N,top,.112,.12,.112,.12,pe,q,q);cx(top,Q,.13,.14,.112,.122,K.meia,q,q);cx(top,top.clone().lerp(Q,.13),.148,.158,.146,.156,K.detalhe,q,q);
  const Z=V(0,0,1);cx(V(Q.x,.012,Q.z-.075),V(Q.x,.012,Q.z+.19),.12,.0,.115,.0,o.chuteira,f,f);bx(Q.x,.05,Q.z+.055,.125,.085,.27,o.chuteira,f);bx(Q.x,.012,Q.z+.055,.13,.022,.28,'#f2f2f2',f);bx(Q.x,.1,Q.z-.02,.115,.05,.13,o.chuteira,f)}
 // camisa pintada
 const c=document.createElement('canvas');c.width=256;c.height=256;const X=c.getContext('2d');X.fillStyle=K.camisa;X.fillRect(0,0,256,256);if(K.lista){X.fillStyle=K.lista;for(let i=0;i<8;i++)X.fillRect(12+i*32,0,16,256)}X.fillStyle=K.detalhe;X.fillRect(0,250,256,6);X.fillRect(40,0,48,12);X.fillRect(168,0,48,12);
 X.textAlign='center';const nm=(t,x,y,f)=>{X.font='900 '+f+'px Arial Black,Arial';if(K.lista){X.lineWidth=f*.22;X.strokeStyle=K.camisa==='#111111'?K.lista:'#111';X.strokeText(t,x,y)}X.fillStyle=K.num;X.fillText(t,x,y)};nm(o.num,192,170,100);nm(o.nome,192,56,22);nm(o.num,38,80,34);X.fillStyle=K.num;X.fillRect(84,54,20,18);X.fillRect(88,72,12,8);X.fillStyle='#fff';X.fillRect(248,0,8,8);
 const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.magFilter=THREE.NearestFilter;
 const G=new THREE.BufferGeometry(),at=(n,a,k,T)=>G.setAttribute(n,new THREE.BufferAttribute(new T(a),k));at('position',g.p,3,Float32Array);at('normal',g.n,3,Float32Array);at('color',g.c,3,Float32Array);at('uv',g.u,2,Float32Array);at('skinIndex',g.s,4,Uint16Array);at('skinWeight',g.w,4,Float32Array);G.setIndex(g.i);
 const sk=api.meshes[0].skeleton,body=api.meshes[0].parent,add=m=>{const x=new THREE.SkinnedMesh(G,m);x.bindMode='detached';x.bind(sk,new THREE.Matrix4());x.frustumCulled=false;x.userData.bl=1;body.add(x);return x};
 add(new THREE.MeshLambertMaterial({map:tx,vertexColors:true})).castShadow=true;
 if(o.linha){const m=new THREE.MeshBasicMaterial({color:0,side:THREE.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*'+o.linha.toFixed(4)+';').replace('#include <uv_vertex>','#include <uv_vertex>\n')};add(m)}
 body.scale.set(1.08,.98,1.08);return()=>{body.traverse(x=>{if(x.isMesh&&!x.userData.bl)x.visible=false})}}
return{cria}})();
