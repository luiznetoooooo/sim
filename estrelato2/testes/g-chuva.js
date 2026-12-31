module.exports=async(p,shot)=>{const r=await p.evaluate(()=>{const d=Match._cur,m=d.m;go(240);return d.director.kind});console.log(r);await shot(0);
await p.evaluate(()=>{const d=Match._cur,m=d.m,u=m.userPlayer;go(200);m.ball.x=u.x+6;m.ball.z=u.z;key('KeyD',1);key('ShiftLeft',1);go(60);key('KeyU',1);go(14);key('KeyU',0)});await shot(1);
console.log(await p.evaluate(()=>{key('KeyD',0);key('ShiftLeft',0);go(600);return 'ok '+Match._cur.director.kind}));await shot(2)};
