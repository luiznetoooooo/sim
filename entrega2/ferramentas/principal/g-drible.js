module.exports=async(p,shot)=>{
 // dá a bola ao usuário e corre; mede a distância entre bola e pé
 const r=await p.evaluate(()=>{const {m}=Match._cur;go(200);const u=m.userPlayer,b=m.ball;window.U=u;window.give=(x,z)=>{for(const q of m.players)if(q.team!==u.team){q.x=x+25+Math.random()*8;}m.restart=null;m.phase='play';u.x=x;u.z=z;u.vx=u.vz=0;b.held=false;b.x=x+.4;b.z=z;b.y=.11;b.vx=b.vy=b.vz=0;if(b.owner)b.owner.hasBall=false;b.owner=null;m.pass=null;u.kickCd=0;m.cut++};
  give(-10,0);key('KeyW',1);const out=[];for(let i=0;i<260;i++){if(i===120)key('ShiftLeft',1);if(i===200){key('KeyD',1);}go(1);if(i%8===0)out.push([i,Math.hypot(u.vx,u.vz).toFixed(1),(Math.hypot(b.x-u.x,b.z-u.z)).toFixed(2),b.y.toFixed(2),u.gph.toFixed(2),!!u.hasBall])}
  return out.map(x=>x.join(' '))});
 console.log(r.join(' | '));await shot('a');
 for(const n of ['b','c','d']){await p.evaluate(()=>go(9));await shot(n)}
};
