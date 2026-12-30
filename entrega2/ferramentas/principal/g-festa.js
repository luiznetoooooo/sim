module.exports=async(p,shot)=>{const N=+process.env.F||0;
await p.evaluate(N=>{const r=Math.random;window.__r=r;const m=Match._cur.engine||Match._cur.m||Match._cur.match;window.M=m;const u=m.userPlayer;console.log('ok',!!m,!!u)},N);
await p.evaluate(()=>{const m=M,u=m.userPlayer,d=m.tm[u.team].dir;u.x=d*46;u.z=3;m.ball.owner=null;m.ball.held=false;Object.assign(m.ball,{x:d*51.5,z:1,y:.3,vx:d*22,vy:0,vz:0,shot:{p:u,t:m.t,team:u.team,xg:.5,on:true},last:u});for(const q of m.tm[1-u.team].on)if(q.line==='G'){q.x=d*40}});
await p.evaluate(()=>go(120));for(const [i,n] of [[0,75],[1,110],[2,40],[3,40],[4,75],[5,45]]){await p.evaluate(n=>go(n),n);await shot('f'+N+i)}
console.log(await p.evaluate(()=>M.score.join('x')+' '+Match._cur.director.kind))};
