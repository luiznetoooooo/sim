// palco: canvas por cima do jogo com estádio e jogadores parados
const base=`const W=innerWidth,H=innerHeight,T=THREE,cv=document.createElement('canvas');cv.style.cssText='position:fixed;inset:0;z-index:99999;width:100%;height:100%';document.body.appendChild(cv);
const R=new T.WebGLRenderer({canvas:cv,antialias:!window.Imagem,preserveDrawingBuffer:true}),S=new T.Scene(),C=new T.PerspectiveCamera(30,W/H,.1,700);R.setPixelRatio(1);R.setSize(W,H,false);
const BR=BR_DATA.A.clubs,tm=i=>{const c=BR[i];return{name:c.name,short:c.short,kit:c.kits[0],gkKit:c.gkKit,kits:c.kits}};
const est=(time,q)=>Stadium3D.build(S,R,{home:tm(0),away:tm(1),quality:q,time,capacity:60000});
const pls=[];const P=(ref,x,z,ang,act,q,kit,vx=0,vz=0,o={})=>{const m=Players3D.create({ref,kit:kit||tm(0).kit,isGK:false,quality:q});S.add(m.root);const v=Object.assign({ref,x,z,vx,vz,fx:Math.cos(ang),fz:Math.sin(ang),onPitch:true,act:act||null,energy:100,team:0,gph:.2},o);pls.push([m,v]);return m};
let I=null;const IM=(look,q)=>{if(window.Imagem)I=Imagem.create(R,{look,quality:q,scene:S,camera:C});return I};
const VM={ball:{x:0,y:.1,z:0,vx:0,vy:0,vz:0},players:[],phase:'play',score:[0,0],teams:[],log:[]};
const go=(n,st)=>{for(let i=0;i<n;i++){for(const [m,v] of pls){if(v.act)v.act.t+=1/60;m.update(v,VM,1/60,C)}}st&&st.setShadowFocus&&st.setShadowFocus(VM.ball.x,VM.ball.z)};
const draw=()=>{C.updateMatrixWorld();const t=performance.now();R.info.autoReset=false;R.info.reset();I?I.render(S,C):R.render(S,C);const g=R.getContext(),px=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return{ms:Math.round(performance.now()-t),calls:R.info.render.calls,tri:R.info.render.triangles,tex:R.info.memory.textures,prog:R.info.programs.length}};
window.__fim=()=>{pls.forEach(p=>p[0].dispose());I&&I.dispose&&I.dispose();R.dispose();R.forceContextLoss();cv.remove()};
const app=(skin,hair,hc,beard,face)=>({skin,hair,hairColor:hc,beard,face,boots:3});`;
module.exports={
 // jogada vista de câmera de TV baixa
 jogo:`async(time='dia',q='alta')=>{${base}const st=est(time,q);IM(time,q);const K=[tm(0).kit,tm(1).kit];let k=0;for(let i=0;i<22;i++){const a=i*2.4,r=3+i*1.1,x=30+Math.cos(a)*r*.8,z=Math.sin(a)*r;P({id:'j'+i,name:'Jogador '+i,num:i+2,isUser:i===0},Math.min(50,x),z,i*1.7,null,q,K[i%2],Math.cos(i*1.7)*(i%4)*1.6,Math.sin(i*1.7)*(i%4)*1.6)}
 VM.ball.x=31;VM.ball.z=1;C.fov=34;C.position.set(16,4.2,9);C.lookAt(34,.9,-1);C.updateProjectionMatrix();st.update(.016,VM);go(8,st);draw();return draw()}`,
 rostos:`async(time='dia',q='alta')=>{${base}const st=est(time,q);IM(time,q);[[0,3,2,1,0],[2,2,0,2,3],[3,12,0,3,5],[5,1,0,1,7]].forEach((a,i)=>{P({id:'r'+i,name:'X',num:i+7,isUser:true,height:180},30+0,(i-1.5)*.52,Math.PI,null,q,null,0,0,{closeup:true})
 ;const l=pls[i];l[0].dispose();const m=Players3D.create({ref:{id:'r'+i,name:'X',num:7,isUser:true,height:180,app:app(...a)},kit:tm(0).kit,quality:q});S.add(m.root);l[0]=m});
 VM.ball.x=30;C.fov=20;C.position.set(24.9,1.68,0.25);C.lookAt(30,1.55,0);C.updateProjectionMatrix();st.update(.016,VM);go(4,st);if(I)I.dof(5.0,1);draw();return draw()}`,
 close:`async(time='noite',sk='3',hair='2',q='alta')=>{${base}const st=est(time,q);IM(time,q);const m=Players3D.create({ref:{id:'c'+sk,name:'X',num:7,isUser:true,height:180,app:app(+sk,+hair,+sk>2?0:2,sk==='5'?1:sk==='0'?1:3)},kit:tm(0).kit,quality:q});S.add(m.root);pls.push([m,{ref:{},x:30,z:0,vx:0,vz:0,fx:-.95,fz:.3,onPitch:true,act:null,energy:100,gph:.2,closeup:true}]);
 VM.ball.x=30;C.fov=16;C.position.set(27.6,1.64,0.55);C.lookAt(30,1.6,0);C.updateProjectionMatrix();st.update(.016,VM);go(4,st);if(I)I.dof(2.4,1);draw();return draw()}`,
 corpo:`async(time='dia',q='alta')=>{${base}const st=est(time,q);IM(time,q);P({id:'a1',name:'Silva',num:10,isUser:true,app:app(3,12,0,3,3)},30,-.7,Math.PI,null,q,null,-3,0);P({id:'a2',name:'Souza',num:9,app:app(1,3,2,1,0)},30.6,.9,0.4,null,q,tm(1).kit,4,1);
 VM.ball.x=30;C.fov=26;C.position.set(24.5,1.5,1.4);C.lookAt(30.2,.95,0);C.updateProjectionMatrix();st.update(.016,VM);go(14,st);draw();return draw()}`,
 menu:`async(f='body')=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:99999;background:linear-gradient(#24382f,#0d1512)';const cv=document.createElement('canvas');cv.style.cssText='width:100%;height:100%';d.appendChild(cv);document.body.appendChild(d);const pv=Players3D.createPreview(cv,{ref:{id:'me',name:'João',num:10,height:182,app:{skin:3,hair:12,hairColor:0,beard:3,boots:3}},kit:BR_DATA.A.clubs[0].kits[0],focus:f});await new Promise(r=>setTimeout(r,4000));window.__fim=()=>{pv.dispose();d.remove()}}`,
 entrevista:`async()=>{const d=document.createElement('div');d.id='ivx';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#000';document.body.appendChild(d);const C0=BR_DATA.A.clubs[0];Interview.play({root:d,ref:{id:'me',name:'João',num:10,height:182,app:{skin:3,hair:2,hairColor:0,beard:3,boots:3}},kit:C0.kits[0],questions:[{id:'q',role:'imprensa',who:'Marina',text:'Como foi o jogo?',choices:[{id:'a',text:'Foi bom demais, o time todo está de parabéns.'}]}],say:()=>({})});await new Promise(r=>setTimeout(r,9000));window.__fim=()=>d.remove()}`
};
