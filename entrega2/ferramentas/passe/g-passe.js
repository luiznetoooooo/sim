module.exports=async(p,shot)=>{
 const cd=await p.context().newCDPSession(p);const T=(type,pts)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:pts});const W=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{const {m}=Match._cur;go(150);const u=m.userPlayer,b=m.ball;window.U=u;window.give=(x,z,far)=>{const d=m.tm[u.team].dir;m.restart=null;m.phase='play';u.x=x*d;u.z=z;u.vx=u.vz=0;u.fx=d;u.fz=0;u.act=null;u.kick=null;u.stun=0;b.held=false;b.x=(x+.4)*d;b.z=z;b.y=.11;b.vx=b.vy=b.vz=0;if(b.owner)b.owner.hasBall=false;b.owner=null;b.kick=null;b.target=null;b.shot=null;m.pass=null;m.uq=null;u.kickCd=0;
   for(const q of m.players)if(q.team!==u.team&&q.line!=='G'&&Math.hypot(q.x-u.x,q.z-u.z)<14){q.x=u.x+d*20;q.z+=9}let i=0;for(const q of m.tm[u.team].on)if(q!==u&&q.line==='A'||q.line==='M'&&q.team===u.team&&q!==u){q.x=u.x+d*(9+i*8);q.z=z+(i%2?4:-3);q.vx=d*3;q.vz=0;i++}
   go(20);return [b.owner===u,Match._cur.hud.context]};
  window.btn=a=>{const e=[...document.querySelectorAll('.m-abtn')].find(e=>e.dataset.act===a&&!e.classList.contains('off'));if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]};
  window.until=()=>{let n=0;while(!b.kick&&n<60){go(1);n++}return [b.kick&&b.kick.kind,'quadros',n,'v',Math.hypot(b.vx,b.vy,b.vz).toFixed(1),'alvo a',b.target?Math.hypot(b.target.x-b.x,b.target.z-b.z).toFixed(1):'-']}});
 const run=async(act,ms,foto)=>{const g=await p.evaluate(()=>give(-5,0));const c=await p.evaluate(a=>btn(a),act);if(!c){console.log(act,'sem botão',g);return}
  await T('touchStart',[{x:c[0],y:c[1],id:1}]);const t0=Date.now();if(ms>150){while(Date.now()-t0<ms-120){await p.evaluate(()=>go(2));}await p.evaluate(()=>go(1));if(foto)await shot(foto)}else await W(Math.max(0,ms-20));
  const st=await p.evaluate(()=>{const o=document.querySelector('.m-power');return [o.className,o.firstChild.style.transform,document.querySelector('.m-aimdot').className]});await T('touchEnd',[]);console.log(act,ms,'dedo',Date.now()-t0,'ms',JSON.stringify(st),JSON.stringify(await p.evaluate(()=>until())))};
 await run('pass',60);await run('pass',420,'meio');await run('pass',900,'cheio');await run('through',60);await run('through',600,'enfiada');await run('lob',60);await run('lob',700,'lancar');
 // perde a bola segurando: não sai nada e não prende
 await p.evaluate(()=>give(-5,0));let c=await p.evaluate(()=>btn('pass'));await T('touchStart',[{x:c[0],y:c[1],id:1}]);await W(350);
 console.log('perdeu:',JSON.stringify(await p.evaluate(()=>{const {m}=Match._cur,b=m.ball,o=m.tm[1-U.team].on.find(q=>q.line==='M');U.hasBall=false;o.x=b.x+8;o.z=b.z;b.x=o.x;b.z=o.z;o.hasBall=true;b.owner=o;m.poss=o.team;b.lastTouchTeam=o.team;go(25);return Match._cur.hud.context})));await T('touchEnd',[]);
 console.log(JSON.stringify(await p.evaluate(()=>{const {m}=Match._cur;go(3);return [!!m.uq,document.querySelector('.m-power').className,document.querySelectorAll('.m-abtn.down').length]})));
 // de primeira: bola vindo, toque rápido
 await p.evaluate(()=>{give(-5,0);const {m}=Match._cur,b=m.ball,d=m.tm[U.team].dir,q=m.tm[U.team].on.find(q=>q.line==='D');q.x=U.x-d*14;q.z=U.z+2;U.hasBall=false;b.owner=null;b.x=q.x+d;b.z=q.z;b.vx=d*14;b.vz=-1.6;b.last=q;b.lastTouchTeam=q.team;b.kick={p:q,team:q.team,kind:'pass',t:m.t};b.target=U;m.pred.dirty=true;go(12)});
 c=await p.evaluate(()=>btn('pass'));console.log('vindo, botão',!!c);await T('touchStart',[{x:c[0],y:c[1],id:1}]);await W(50);await T('touchEnd',[]);
 console.log('de primeira',JSON.stringify(await p.evaluate(()=>{const {m}=Match._cur,b=m.ball;let n=0,dom=false;while(n<90&&!(b.kick&&b.kick.p===U)){go(1);n++;if(b.owner===U)dom=true}return [b.kick&&b.kick.p===U,'dominou antes',dom,n]})));
};
