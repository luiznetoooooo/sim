// folha de prints da cena: CENA=sai|entra|outro|resgate|fim|motm|titulo|quase|gol  SALDO=-1..  PASSO=.4
module.exports=async(p,shot)=>{const {execFileSync}=require('child_process');const fs=require('fs'),D=__dirname+'/fr';fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D);
const c=process.env.CENA||'sai',sal=+(process.env.SALDO||0),N=+(process.env.N||24),P=+(process.env.PASSO||.4);
console.log(await p.evaluate(({c,sal,seed})=>{let s=seed;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const d=Match._cur,m=d.m;window.M=m;const u=m.userPlayer,T=u.team;m.score[T]=2+Math.max(0,sal);m.score[1-T]=2+Math.max(0,-sal);go(260);const K=d.cenas.K;
 const eu=u.ref.id;
 if(['sai','entra','outro'].includes(c)){const B=m.teams[T].bench.filter(r=>r.pos!=='GK'&&!r.isUser)[0];const on=m.tm[T].on.filter(q=>q.line!=='G'&&!q.isUser);const pe=c==='entra'?u:null;
  // troca fabricada pelo próprio motor
  const out=c==='sai'?u:on[6];let e;if(c==='entra'){e={type:'sub',team:T,inId:eu,outId:out.ref.id}}else{const np=Object.create(Object.getPrototypeOf(out));Object.assign(np,out,{ref:B,isUser:false,act:null});m.players.push(np);out.onPitch=false;m.tm[T].on[m.tm[T].on.indexOf(out)]=np;e={type:'sub',team:T,inId:B.id,outId:out.ref.id}}
  d.cenas.event(e);const r=d.cenas.check(false);return 'cena '+r+' '+d.director.kind}
 if(c==='resgate'||c==='gol'){if(c==='resgate')m.minute=80;m.phase='goal';m.pt=5;Object.assign(m.ball,{x:m.tm[T].dir*53.6,z:1.4,y:.8,vx:0,vy:0,vz:0,owner:null});u.x=m.tm[T].dir*44;u.z=4;go(1);const w=d.vm.userPlayer;return 'gol '+d.cenas.goal(w,()=>{})}
 if(c==='quase'){m.phase='deadball';m.restart=m.restart||{kind:'goalkick',team:1-T,x:47,z:0};u.x=m.tm[T].dir*40;u.z=6;d.cenas.event({type:'shot',team:T,id:eu,xg:.5});return 'quase '+d.cenas.check(false)}
 const r=Engine.result(m);const me=r.players.find(q=>q.id===eu);me.rating=c==='motm'?9.1:5;me.goals=2;me.assists=1;for(const q of r.players)if(q!==me)q.rating=Math.min(q.rating,8.2);window.FIM=0;if(c==='titulo')K.ctx.titulo=()=>'Copa do Brasil';d.cenas.fim(r).then(()=>{window.FIM=1});return 'fim '+d.director.kind},{c,sal,seed:+(process.env.SEED||7)}));
if(process.env.INI)await p.evaluate(t=>go(Math.round(t*60)),+process.env.INI);const CL=process.env.CLIP?{clip:{x:+process.env.CLIP.split(',')[0],y:+process.env.CLIP.split(',')[1],width:+process.env.CLIP.split(',')[2],height:+process.env.CLIP.split(',')[3]}}:{};let n=0;for(let i=0;i<N;i++){const k=await p.evaluate(P=>{const a=Match._cur.cenas.dir.active;if(a){go(Math.max(1,Math.round(P*60)));Match._cur.render()}return Match._cur.cenas.dir.active},P);if(!k)break;await p.screenshot({path:`${D}/${String(i).padStart(2,'0')}.jpg`,type:'jpeg',...CL,quality:80,timeout:60000});n++}
await p.evaluate(()=>new Promise(r=>setTimeout(r,400)));
console.log('quadros',n,'depois',await p.evaluate(()=>Match._cur?Match._cur.director.kind:'-'));
console.log(execFileSync('python3',[__dirname+'/folha.py',D,__dirname+`/f-${c}${process.env.TAG||''}.jpg`,process.env.COLS||'4',process.env.LW||'500']).toString())};
