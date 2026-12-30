module.exports=async(p,shot)=>{console.log(await p.evaluate(async()=>{const D=Match._cur,m=D.m,u=m.userPlayer,d=m.tm[u.team].dir,out=[];
const T=async(n)=>{for(let i=0;i<n;i++){D.tick(1/60);await 0;await 0}};const gol=(w)=>{const s=m.tm[w.team].dir;m.phase='play';m.restart=null;m.ball.owner=null;m.ball.held=false;Object.assign(m.ball,{x:s*51.6,z:1,y:.6,vx:s*22,vy:0,vz:0,shot:{p:w,t:m.t,team:w.team,xg:.5,on:true},last:w})};
const segue=async(nome,pula)=>{const k=[];let l='',t=0,bad=0,sair=0;for(let i=0;i<60*45;i++){D.tick(1/60);await 0;await 0;const a=D.director.kind+(D.director.kind==='jogo'?':'+m.phase:'');if(a!==l){k.push(a+'@'+(i/60).toFixed(1));l=a}
 if(pula&&D.director.kind==='cena'&&++t===pula)D.cenas.dir.tap();if(![D.camera.position.x,D.camera.position.y,D.camera.position.z].every(isFinite))bad++;
 const x=[...document.querySelectorAll('.m-panel button')].find(b=>b.offsetParent);if(x&&i%60===0){k.push('painel');sair++;x.click();await new Promise(r=>setTimeout(r,400))}
 if(k.length>2&&(a==='jogo:play'||D.director.kind==='avanco'||D.director.kind==='fim')&&!sair||sair>1||D.director.kind==='fim'&&sair)break}out.push(nome+' '+m.score.join('x')+' cam ruim '+bad+' '+k.join(' > '))};
await T(60);
for(const kind of ['penalty','freekick']){Engine.__r(m,kind,u.team,d*(kind==='penalty'?41.5:32),kind==='penalty'?0:8);for(let i=0;i<60*25;i++){await T(1);const b=D.cenas.dir.ui.querySelector('.sc-ops button');if(b)b.click();if(m.phase==='play')break;const r=m.restart;if(r&&r.userTakes&&i%90===60)key('KeyK',true);if(r&&r.userTakes&&i%90===85)key('KeyK',false)}
 out.push(kind+' solto '+m.phase+' '+D.director.kind);await T(8);if(m.phase==='play')gol(m.lastKick||u);await segue(kind)}
gol(u);await segue('pular no meio',100);gol(m.tm[1-u.team].on[9]);await segue('adversario');
{const w=m.tm[1-u.team].on[4],s=m.tm[u.team].dir;gol(u);m.ball.shot=null;m.ball.last=w;m.lastShot=null;await segue('contra')}
m.half=2;m.clk=m.halfDur*1.02;m.addSec=m.halfDur*.03;m.added=2;gol(u);await segue('acrescimos');return out.join('\n')}));};
