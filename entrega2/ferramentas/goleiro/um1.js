// um contra um: atacante do usuário x goleiro, marcadores longe. uso: node um1.js <dif> <N>
global.window=global;const R=process.env.JSR||'/home/user/sim/futebol-arcade/js/';for(const s of 'abcd')require(R+'data/serie-'+s+'.js');{const Mo=require('module'),fs=require('fs'),p=Mo.prototype._compile;Mo.prototype._compile=function(c,f){if(/engine\.js$/.test(f))c=c.replace('createMatch, setTaker','_own: setOwner, createMatch, setTaker');return p.call(this,c,f)};}
for(const f of ['rating','career','engine']){const x=require(R+f+'.js');if(x.newCareer)global.Career=x;if(x.createMatch)global.Engine=x;}
const K=Career,E=Engine,D=+process.argv[2]||1,N=+process.argv[3]||30,out={};
const C=K.newCareer({name:'T',pos:'ST',foot:'R',height:180,app:{},country:'BRA',division:'C',clubId:Career.startOffers({division:'C',pos:'ST'})[0].clubId,settings:{}});for(const k in C.user.attrs)C.user.attrs[k]=70;
const s=K.matchSpec(C,K.nextFixture(C)),T=s.userTeam===0?s.home:s.away;const bi=T.bench.findIndex(q=>q.isUser);if(bi>=0){const k=T.lineup.findIndex(q=>q.pos==='ST');const i=k<0?10:k;[T.bench[bi],T.lineup[i]]=[T.lineup[i],T.bench[bi]]}
for(const st of process.env.ST?process.env.ST.split(','):['reto','lento','corta','contorna','lado','zig','dribla','chute','perto']){const r={gol:0,entrou:0,goleiro:0,fora:0,nada:0};
for(let n=0;n<N;n++){const m=E.createMatch(s.home,s.away,{halfDur:240,userTeam:s.userTeam,difficulty:D,live:true,subs:false,seed:n*7+3});const u=m.userPlayer,me=u.team,d=m.tm[me].dir,b=m.ball;for(let i=0;i<200;i++)E.step(m,1/60);
 const gk=m.tm[1-me].on.find(p=>p.line==='G'),z0=((n*37)%15)-7,sd=n%2?1:-1;m.phase='play';m.restart=null;u.x=d*27;u.z=z0;u.fx=d;u.fz=0;u.vx=d*3;u.vz=0;b.x=u.x+d*.5;b.z=z0;b.y=.11;b.vx=d*3;b.vy=b.vz=0;b.held=false;b.shot=null;b.kick=null;b.off=null;E._own(m,u);gk.x=d*50.5;gk.z=0;gk.act=null;gk.dive=null;
 let ch=-1,res='nada',sc0=m.score[me],shot=false;for(let i=0;i<60*8;i++){for(const t of m.tm)for(const p of t.on)if(p!==u&&p!==gk){p.x=-d*30;p.vx=p.vz=0}
  const gx=52.5,ux=d*u.x,uz=u.z,kx=d*gk.x,nk=Math.hypot(ux-kx,uz-gk.z);let ax=gx+1-ux,az=0-uz,sp=true;const has=b.owner===u,down=!!gk.dive;
  if(st==='lento')sp=false;if((st==='corta'&&nk<2.8||st==='dribla'&&nk<3.4)&&ux<kx){ax=.25;az=sd}if(st==='contorna'&&nk<6&&ux<kx+.2){ax=.6;az=sd*(nk<3.2?1:.5)}if(st==='lado'){if(ux<44){ax=45.5-ux;az=sd*8.5-uz}else{ax=53.5-ux;az=sd*2.6-uz}}if(st==='zig'){ax=.6;az=Math.sin(i/60*5)*.9}
  let l=Math.hypot(ax,az)||1,inp={mx:d*ax/l,mz:az/l,sprint:sp};
  if(has&&!shot){if(st==='chute'&&ux>36||st==='perto'&&ux>42){inp.shootPower=.5;inp.mx=d*.4;inp.mz=sd*.9;shot=true}if(st==='dribla'&&down){inp.shootPower=.3;inp.mx=d;inp.mz=-sd*.25;shot=true}}
  E.setInput(m,inp);E.step(m,1/60);if(m.score[me]>sc0){res=shot?'gol':'entrou';break}if(b.held||b.owner===gk){res='goleiro';break}if(m.phase!=='play'){res=m.phase==='goal'?'gol':'fora';break}}
 r[res]++}out[st]=r;console.log('dif',D,st.padEnd(9),JSON.stringify(r))}
