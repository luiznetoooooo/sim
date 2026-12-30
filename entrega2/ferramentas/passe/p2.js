// passe em curso para o usuário: modos solto, gol, corrida, ia (referência). N= jogos, S0=, DIF=, AF=1 usa Engine.afina no início, LEN=1 lista perdas
global.window=global;let sd=7;Math.random=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const R=process.env.JSR||'/home/user/sim/futebol-arcade/js/';for(const s of 'abcd')require(R+'data/serie-'+s+'.js');for(const f of ['rating','career','engine']){const x=require(R+f+'.js');if(x.newCareer)global.Career=x;if(x.createMatch)global.Engine=x}
const K=Career,E=Engine,N=+process.env.N||16,hy=Math.hypot,DIF=process.env.DIF?+process.env.DIF:4;
for(const modo of (process.argv[2]||'solto,gol,corrida,ia').split(',')){const r={n:0,dom:0,stop:0,why:{},vmin:0,vdom:0,t:0,D:0,ab:0};
for(let k=0;k<N;k++){sd=k*77+5;const C=K.newCareer({name:'T',pos:'ST',foot:'R',height:180,app:{},country:'BRA',division:'B',clubId:K.startOffers({division:'B',pos:'ST'})[0].clubId,settings:{}});
const s=K.matchSpec(C,K.nextFixture(C)),T=s.userTeam===0?s.home:s.away;const bi=T.bench.findIndex(q=>q.isUser);if(bi>=0)[T.bench[bi],T.lineup[10]]=[T.lineup[10],T.bench[bi]];
const m=E.createMatch(s.home,s.away,{halfDur:240,userTeam:s.userTeam,difficulty:DIF,live:true,subs:false,seed:k*3+1+(+process.env.S0||0)});const u=m.userPlayer,d=m.tm[u.team].dir,b=m.ball;let c=null;
for(let i=0;i<60*400&&!m.finished;i++){
 if(!c){m.live=false;E.step(m,1/60);if(b.kick&&b.kick.team===u.team&&b.target===u&&!b.owner&&b.kick.kind!=='throwin'&&m.t-b.kick.t<.1&&u.x*d>5&&m.phase==='play'){m.live=true;if(process.env.AF&&E.afina)E.afina(m);c={k:b.kick.kind,t:0,sp:hy(b.vx,b.vz),D:hy(b.x-u.x,b.z-u.z),mv:99,off:!!(b.off&&b.off.list.includes(u))};
   if(modo==='ia')m.live=false;}}
 else{if(modo!=='ia'){const l=hy(d*52.5-u.x,u.z)||1;E.setInput(m,modo==='solto'?{mx:0,mz:0}:{mx:(d*52.5-u.x)/l,mz:-u.z/l,sprint:modo==='corrida'})}
  E.step(m,1/60);c.t+=1/60;const v=hy(u.vx,u.vz);if(c.t>.35)c.mv=Math.min(c.mv,v);
  const o=b.owner||(b.last!==b.kick?.p&&b.last&&b.kick===null?b.last:null);
  if(o||m.phase!=='play'||c.t>4){r.n++;r.t+=c.t;r.D+=c.D;const w=b.owner===u||o===u?'dom':c.off?'imped':m.phase!=='play'?(Math.abs(b.x)>52?'fundo':m.phase+(m.restart?m.restart.kind:'')):o?(o.team===u.team?'colega':'rival'):'tempo';
   if(w==='dom'){r.dom++;r.vmin+=c.mv>50?v:c.mv;r.vdom+=v;if(c.mv<2)r.stop++}else{r.why[w]=(r.why[w]||0)+1;const kk='k_'+c.k;r.why[kk]=(r.why[kk]||0)+1;if(process.env.LEN)console.log(modo,k,w,c.k,'D',c.D.toFixed(0),'t',c.t.toFixed(2))}c=null;}}}}
console.log(modo.padEnd(8),'n',r.n,'domina',(r.dom/r.n*100).toFixed(0)+'%','| com quase parada (<2 m/s)',(r.stop/r.dom*100).toFixed(0)+'%','v mín',(r.vmin/r.dom).toFixed(1),'v no domínio',(r.vdom/r.dom).toFixed(1),'t',(r.t/r.n).toFixed(2),'D',(r.D/r.n).toFixed(1),JSON.stringify(r.why))}
