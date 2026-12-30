// passe em curso para o usuário: modos solto, gol, corrida, ia (referência). N= jogos, S0=, DIF=, AF=1 usa Engine.afina no início, LEN=1 lista perdas
global.window=global;let sd=7;Math.random=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const R=process.env.JSR||'/home/user/sim/futebol-arcade/js/';for(const s of 'abcd')require(R+'data/serie-'+s+'.js');for(const f of ['rating','career','engine']){const x=require(R+f+'.js');if(x.newCareer)global.Career=x;if(x.createMatch)global.Engine=x}
const K=Career,E=Engine,N=+process.env.N||16,hy=Math.hypot,DIF=process.env.DIF?+process.env.DIF:4;
for(const modo of (process.argv[2]||'solto,gol,corrida,ia').split(',')){const r={n:0,dom:0,stop:0,why:{},vmin:0,vdom:0,t:0,D:0,ab:0};
for(let k=0;k<N;k++){sd=k*77+5;const C=K.newCareer({name:'T',pos:'ST',foot:'R',height:180,app:{},country:'BRA',division:'B',clubId:K.startOffers({division:'B',pos:'ST'})[0].clubId,settings:{}});
const s=K.matchSpec(C,K.nextFixture(C)),T=s.userTeam===0?s.home:s.away;const bi=T.bench.findIndex(q=>q.isUser);if(bi>=0)[T.bench[bi],T.lineup[10]]=[T.lineup[10],T.bench[bi]];
const m=E.createMatch(s.home,s.away,{halfDur:240,userTeam:s.userTeam,difficulty:DIF,live:true,subs:false,seed:k*3+1+(+process.env.S0||0)});const u=m.userPlayer,d=m.tm[u.team].dir,b=m.ball;let c=null;
for(let i=0;i<60*400&&!m.finished;i++){
 if(!c){m.live=false;
  if(process.env.ST&&modo!=='ia'){const o=b.owner,kk=o&&o.kick;if(o&&o.team===u.team&&kk&&!kk.done&&kk.target===u&&u.x*d>5){m.live=true;const l=hy(d*52.5-u.x,u.z)||1;E.setInput(m,modo==='solto'?{mx:0,mz:0}:{mx:(d*52.5-u.x)/l,mz:-u.z/l,sprint:modo==='corrida'})}}
  E.step(m,1/60);if(b.kick&&b.kick.team===u.team&&b.target===u&&!b.owner&&b.kick.kind!=='throwin'&&m.t-b.kick.t<.1&&u.x*d>5&&m.phase==='play'&&(!process.env.AF||!E.passeEm||(q=>q&&q.safe>=+(process.env.AF))(E.passeEm(m)))){m.live=true;let af=null;if(process.env.AF&&E.afina)af=E.afina(m);c={af,k:b.kick.kind,t:0,sp:hy(b.vx,b.vz),D:hy(b.x-u.x,b.z-u.z),mv:99,off:!!(b.off&&b.off.list.includes(u))};
   if(modo==='ia')m.live=false;}}
 else{if(modo!=='ia'){const l=hy(d*52.5-u.x,u.z)||1;E.setInput(m,modo==='solto'?{mx:0,mz:0}:{mx:(d*52.5-u.x)/l,mz:-u.z/l,sprint:modo==='corrida'})}
  E.step(m,1/60);c.t+=1/60;if(process.env.TR){let q=null,qd=99;for(const o of m.tm[1-u.team].on){const e=hy(o.x-b.x,o.z-b.z);if(e<qd){qd=e;q=o}}(c.tr=c.tr||[]).push([c.t.toFixed(2),'b',(b.x*d).toFixed(1),(b.z*d).toFixed(1),hy(b.vx,b.vz).toFixed(1),'u',(u.x*d).toFixed(1),(u.z*d).toFixed(1),(u.vx*d).toFixed(1),(u.vz*d).toFixed(1),'alvo',(u.ix*d||0).toFixed(1),(u.iz*d||0).toFixed(1),(u.itT||0).toFixed(2),'c',(u.uiC||0).toFixed(2),u.dom?'DOM'+u.dom.name+u.dom.go:'',u.act?u.act.name:'','riv',qd.toFixed(1),q.line].join(' '))}const v=hy(u.vx,u.vz);if(c.t>.35)c.mv=Math.min(c.mv,v);
  const o=b.owner||(b.last!==b.kick?.p&&b.last&&b.kick===null?b.last:null);
  if(o||m.phase!=='play'||c.t>4){r.n++;r.t+=c.t;r.D+=c.D;const w=b.owner===u||o===u?'dom':c.off?'imped':m.phase!=='play'?(Math.abs(b.x)>52?'fundo':m.phase+(m.restart?m.restart.kind:'')):o?(o.team===u.team?'colega':'rival'):'tempo';
   const K1=r.kk=r.kk||{};const q1=K1[c.k]=K1[c.k]||[0,0];q1[1]++;if(w==='dom')q1[0]++;if(c.af!=null&&c.af!==false){const z='af'+Math.floor(c.af*4)/4,q2=K1[z]=K1[z]||[0,0];q2[1]++;if(w==='dom')q2[0]++}
   if(process.env.TR&&c.k==='pass'&&(w==='dom'?c.mv<2:1)&&(r.tn=(r.tn||0)+1)<5)console.log('---',w,c.af,'\n'+c.tr.filter((_,i)=>i%8===0||i>c.tr.length-3).join('\n'));if(w==='dom'){r.dom++;r.vmin+=c.mv>50?v:c.mv;r.vdom+=v;if(c.mv<2)r.stop++}else{r.why[w]=(r.why[w]||0)+1;if(process.env.LEN)console.log(modo,k,w,c.k,'D',c.D.toFixed(0),'t',c.t.toFixed(2))}c=null;}}}}
console.log(modo.padEnd(8),'n',r.n,'domina',(r.dom/r.n*100).toFixed(0)+'%','| com quase parada (<2 m/s)',(r.stop/r.dom*100).toFixed(0)+'%','v mín',(r.vmin/r.dom).toFixed(1),'v no domínio',(r.vdom/r.dom).toFixed(1),'t',(r.t/r.n).toFixed(2),'D',(r.D/r.n).toFixed(1),JSON.stringify(r.why),JSON.stringify(r.kk))}
