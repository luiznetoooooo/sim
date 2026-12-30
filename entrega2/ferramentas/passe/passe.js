// passe em curso para o usuário no início de um lance: ele parado (dedo solto) ou correndo para o gol
global.window=global;const R=''+(process.env.JSR||"/home/user/sim/futebol-arcade/js/")+'';for(const s of 'abcd')require(R+'data/serie-'+s+'.js');for(const f of ['rating','career','engine']){const x=require(R+f+'.js');if(x.newCareer)global.Career=x;if(x.createMatch)global.Engine=x}
const K=Career,E=Engine;for(const modo of ['solto','gol','corrida']){const r={n:0,dom:0,perdeu:0,vsai:0,vcheg:0,dist:0,ponto:0,vu:0,atras:0,t:0};
for(let k=0;k<12;k++){const C=K.newCareer({name:'T',pos:'ST',foot:'R',height:180,app:{},country:'BRA',division:'B',clubId:K.startOffers({division:'B',pos:'ST'})[0].clubId,settings:{}});
const s=K.matchSpec(C,K.nextFixture(C)),T=s.userTeam===0?s.home:s.away;const bi=T.bench.findIndex(q=>q.isUser);if(bi>=0)[T.bench[bi],T.lineup[10]]=[T.lineup[10],T.bench[bi]];
const m=E.createMatch(s.home,s.away,{halfDur:240,userTeam:s.userTeam,difficulty:4,live:true,subs:false,seed:k*3+1});const u=m.userPlayer,d=m.tm[u.team].dir,b=m.ball;let c=null;
const st=E.setInput;for(let i=0;i<60*230&&!m.finished;i++){ // antes do lance a IA controla o usuário
 if(!c){m.live=false;E.step(m,1/60);m.live=true;if(b.kick&&b.kick.team===u.team&&b.target===u&&!b.owner&&b.kick.kind!=='throwin'&&m.t-b.kick.t<.1&&u.x*d>5&&m.phase==='play'){c={t:0,sp:Math.hypot(b.vx,b.vz),D:Math.hypot(b.x-u.x,b.z-u.z),vu:Math.hypot(u.vx,u.vz),mn:9,vc:0,rel:0};}}
 else{const l=Math.hypot(d*52.5-u.x,u.z)||1;E.setInput(m,modo==='solto'?{mx:0,mz:0}:{mx:(d*52.5-u.x)/l,mz:-u.z/l,sprint:modo==='corrida'});E.step(m,1/60);c.t+=1/60;const q=Math.hypot(b.x-u.x,b.z-u.z);if(q<c.mn&&b.owner!==u){c.mn=q;c.vc=Math.hypot(b.vx,b.vz);c.rel=(b.x-u.x)*d}
  if(b.owner===u||b.owner||m.phase!=='play'||c.t>4){r.n++;r[b.owner===u?'dom':'perdeu']++;r.vsai+=c.sp;r.vcheg+=c.vc;r.dist+=c.D;r.vu+=c.vu;r.t+=c.t;if(b.owner!==u&&c.rel<-.5)r.atras++;c=null}}}}
console.log(modo,'n',r.n,'domina',(r.dom/r.n*100|0)+'%','bola ficou para trás',(r.atras/r.n*100|0)+'%','sai',(r.vsai/r.n).toFixed(1),'chega',(r.vcheg/r.n).toFixed(1),'m/s dist',(r.dist/r.n).toFixed(1),'usuário vinha a',(r.vu/r.n).toFixed(1),'tempo',(r.t/r.n).toFixed(2))}
