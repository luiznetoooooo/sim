// células: [clipe, fase, giro(graus), foco('t' tronco,'o' ombro,'b' barra,'m' manga), {long,kit,id,gk}]
init(W,H,true);S.background=new THREE.Color('#7f9a84');
const KITS={azul:{shirt:'#1f49b8',shirt2:'#ffffff',shorts:'#ffffff',socks:'#1f49b8',num:'#ffffff'},branco:{shirt:'#f4f4f4',shirt2:'#111111',shorts:'#111111',socks:'#ffffff',num:'#111111'},listra:{shirt:'#ffffff',shirt2:'#111111',pattern:'stripes',shorts:'#ffffff',socks:'#111111',num:'#c01818'},faixa:{shirt:'#b01020',shirt2:'#111111',pattern:'hoops',shorts:'#111111',socks:'#111111',num:'#ffffff'}};
window.CEL=window.CEL||[];const cols=window.COLS||6,rows=Math.ceil(CEL.length/cols),cv=document.createElement('canvas');R.setScissorTest(true);
const lab=document.createElement('div');document.body.appendChild(lab);
CEL.forEach(([c,ph,yaw,foc,o],i)=>{o=o||{};const pl=Players3D.create({ref:{id:o.id||'u1',name:'LUIZ',num:10,height:180,pos:o.gk?'GK':'ST',isUser:true,app:{skin:3,hair:2,sleeves:o.long?'longa':'curta'}},isGK:!!o.gk,kit:KITS[o.kit||'azul'],quality:'alta'});if(o.v!=null){}S.add(pl.root);pl._setLod(o.lod||0);
pl._raw(c,ph,!!o.mir);if(window.CUSTOM)CUSTOM(pl,o);
const w=W/cols,h=H/rows,x=(i%cols)*w,y=H-h-Math.floor(i/cols)*h;const J=foc==='b'?0:foc==='o'?(o.mir2?11:7):foc==='O'?11:foc==='m'?8:foc==='M'?12:3;const t=pl.joint(J);if(foc==='t')t.y-=.05;if(foc==='b')t.y-=.05;
const d=foc==='t'?2.6:foc==='g'?5:foc==='b'?2.0:1.5;C.fov=24;const a=yaw*Math.PI/180;C.position.set(t.x+Math.sin(a)*d,t.y+(o.alt||.15),t.z+Math.cos(a)*d);C.lookAt(t);C.aspect=w/h;C.updateProjectionMatrix();R.setViewport(x,y,w,h);R.setScissor(x,y,w,h);R.render(S,C);S.remove(pl.root);
const e=document.createElement('div');e.textContent=c+' '+ph+' '+yaw+(o.long?' L':'')+(o.kit?' '+o.kit:'');e.style.cssText=`position:absolute;left:${x+4}px;top:${H-h-y+2}px;font:12px sans-serif;color:#fff;text-shadow:0 0 3px #000`;document.body.appendChild(e)});
