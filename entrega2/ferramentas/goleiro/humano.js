// chutes HUMANOS: conduz, segura o botão, mira imperfeita. uso: [JSR=] [V=1] [MK=0|1] node humano.js <dif> <N>
global.window=global;const R=process.env.JSR||'/home/user/sim/futebol-arcade/js/';for(const s of 'abcd')require(R+'data/serie-'+s+'.js');
{const Mo=require('module'),p=Mo.prototype._compile;Mo.prototype._compile=function(c,f){if(/engine\.js$/.test(f))c=c.replace('createMatch, setTaker','_own: setOwner, _st: shotTarget, createMatch, setTaker');return p.call(this,c,f)}}
for(const f of ['rating','career','engine']){const x=require(R+f+'.js');if(x.newCareer)global.Career=x;if(x.createMatch)global.Engine=x}
const K=Career,E=Engine,D=+process.argv[2]||0,N=+process.argv[3]||200;
let sd=(+process.env.SD||11)>>>0;const rnd=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^(sd>>>15),1|sd);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296},gs=()=>Math.sqrt(-2*Math.log(Math.max(1e-9,rnd())))*Math.cos(6.2832*rnd());
const C=K.newCareer({name:'T',pos:'ST',foot:'R',height:180,app:{},country:'BRA',division:'C',clubId:K.startOffers({division:'C',pos:'ST'})[0].clubId,seed:77,settings:{}});const UA=+process.env.UA||66;for(const k in C.user.attrs)C.user.attrs[k]=UA;
const s=K.matchSpec(C,K.nextFixture(C)),T=s.userTeam===0?s.home:s.away;const bi=T.bench.findIndex(q=>q.isUser);if(bi>=0){const k=T.lineup.findIndex(q=>q.pos==='ST'),i=k<0?10:k;[T.bench[bi],T.lineup[i]]=[T.lineup[i],T.bench[bi]]}
const O=s.userTeam===0?s.away:s.home;const GA=+process.env.GK||76;for(const t of [s.home,s.away])t.lineup.find(q=>q.pos==='GK').attrs.defend=GA;const CARA=+process.env.CARA||0;if(process.env.V)console.log('goleiro defend',O.lineup.find(q=>q.pos==='GK').attrs.defend);
const FA=['0-11','11-17','17-23','23+'],MI=['meio','meiocanto','canto'],mk=()=>({n:0,gol:0,def:0,fora:0,bloq:0,trave:0,sobra:0}),tab={},lost={},why={};
const add=(k,r,ex)=>{const t=tab[k]=tab[k]||mk();t.n++;t[r]++;if(ex)t.sobra++};
for(let n=0;n<N;n++){const m=E.createMatch(s.home,s.away,{halfDur:240,userTeam:s.userTeam,difficulty:D,live:true,subs:false,seed:(+process.env.NB||0)+n*7+3});const u=m.userPlayer,me=u.team,d=m.tm[me].dir,b=m.ball;for(let i=0;i<150;i++)E.step(m,1/60);
 const gk=m.tm[1-me].on.find(p=>p.line==='G'),marc=process.env.MK!=null?+process.env.MK:rnd()<.5?1:0;
 const dist=6+rnd()*22,ang=(rnd()*2-1)*(dist<11?.7:.95),pw=.2+rnd()*.8,hold=pw*.85,sprint=rnd()<.6,none=rnd()<.2,off=gs()*.4,segue=rnd()<.45,nkc=3+rnd()*4.5,runup=5+rnd()*5,head=ang*.0+gs()*.25;
 // início: recua do ponto do chute pela direção da corrida
 const px=52.5-Math.cos(ang)*dist,pz=Math.sin(ang)*dist,h0=Math.atan2(-pz,52.5-px)+head,back=runup+hold*6;let x0=CARA?26+rnd()*4:px-Math.cos(h0)*back,z0=Math.max(-31,Math.min(31,pz-Math.sin(h0)*back));
 m.phase='play';m.restart=null;for(const p of m.players)if(p.onPitch){p.kick=null;p.act=null;p.stun=0}
 for(const t of m.tm)for(const p of t.on)if(p!==u&&p!==gk&&d*p.x>x0-10){p.x=d*(x0-10-rnd()*8);p.vx=p.vz=0}
 if(marc){const q=m.tm[1-me].on.filter(p=>p.line==='D')[n%3];const sg=rnd()<.5?1:-1;q.x=d*(x0-1.2+rnd()*2);q.z=z0+sg*(1.6+rnd()*1);q.vx=d*5*Math.cos(h0);q.vz=5*Math.sin(h0)}
 u.x=d*x0;u.z=z0;u.fx=d*Math.cos(h0);u.fz=Math.sin(h0);u.vx=u.fx*5;u.vz=u.fz*5;Object.assign(b,{x:u.x+u.fx*.5,z:u.z+u.fz*.5,y:.11,vx:u.vx,vy:0,vz:u.vz,held:false,shot:null,kick:null,off:null});m.pass=null;m.uq=null;E._own(m,u);
 const gx0=d*(52.5)-b.x,gl=Math.hypot(gx0,b.z);const o=Math.min(8.5,gl*.3);gk.x=d*52.5-gx0/gl*Math.min(o,3);gk.z=b.z/gl*Math.min(o,3);gk.act=null;gk.dive=null;
 let st=0,tH=0,res=null,sh=null,sc=m.score[me],q=-1,kd=0,kn=0,saved=false,sob=false,wt=0,lx=0,lz=0;
 for(let i=0;i<60*9&&!res;i++){const ux=d*u.x,g=Math.atan2(-u.z,52.5-ux),has=b.owner===u;let a=h0,mx,mz,inp;
  const cur=Math.hypot(52.5-ux,u.z);
  if(st===0&&(CARA?Math.hypot(u.x-gk.x,u.z-gk.z)<nkc+hold*4:cur<dist+hold*6*.8||Math.hypot(ux-x0,u.z-z0)>back)){st=1;tH=0}
  if(st===1){a=segue?(Math.abs(h0-g)<1?h0:g):g+off;tH+=1/60}
  mx=d*Math.cos(a);mz=Math.sin(a);inp={mx,mz,sprint};
  if(st===1&&tH>=hold){if(none){inp.mx=inp.mz=0;m.aimS=null}inp.shootPower=pw;st=2;const t=E._st(m,u,none?u.fx:mx,none?u.fz:mz,!none);q=t.free?-1:Math.abs(t.z)<1.2?0:Math.abs(t.z)<2.5?1:2;lx=mx;lz=mz}
  else if(st===2&&!sh){inp={mx:none?0:lx,mz:none?0:lz,sprint:false}}
  else if(sh){const rx=b.x-u.x,rz=b.z-u.z,l=Math.hypot(rx,rz)||1;inp={mx:rx/l,mz:rz/l,sprint:true}}
  E.setInput(m,inp);const ob=b.shot,bz=b.held,own=b.owner;E.step(m,1/60);
  if(!sh&&b.shot&&b.shot.p===u){sh=b.shot;global.G0={bx:d*b.x,bz:b.z,gx:d*gk.x,gz:gk.z,gvz:gk.vz,gvx:d*gk.vx,sp:Math.hypot(b.vx,b.vz),act:gk.act&&gk.act.name};global.CR=null;kd=Math.hypot(52.5-d*b.x,b.z);kn=Math.hypot(gk.x-b.x,gk.z-b.z)}
  if(!sh&&st<3){if(m.score[me]>sc){res='entrou';break}if(b.held||b.owner===gk||gk.kickCd>.3){res='goleiro';break}if(b.owner&&b.owner.team!==me){res='marcador';break}if(m.phase!=='play'){res='saiu';break}if(!b.owner&&b.lastTouchTeam!==me){res=(m.last=b.last)===gk?'goleiro':'marcador';break}if(st===2){wt++;if(wt>70){res='naochutou';break}}continue}
  if(sh&&!global.CR&&b.shot===sh&&d*b.x>d*gk.x-.1){global.CR={t:m.t-sh.t,dz:b.z-gk.z,y:b.y,a:gk.act&&gk.act.name,e:gk.dive&&gk.dive.ext,at:gk.dive&&gk.act&&gk.act.t-gk.dive.at,blind:gk.blind}}
  if(m.score[me]>sc){res='gol';break}
  if(!saved&&(b.held||b.lastTouchTeam!==me)){saved=b.last===gk||b.owner===gk?'def':'bloq';wt=0;if(b.held){res=saved;break}}
  if(m.log.slice(-3).some(e=>e.type==='post'&&e.t>=sh.t)&&!saved){saved='trave';wt=0}
  if(saved){wt++;if(!sob&&b.owner===u||b.owner&&b.owner.team===me){sob=true}if(wt>90||sob||m.phase!=='play'&&m.phase!=='goal'){res=saved;break}}
  else if(m.phase!=='play'&&m.phase!=='goal')res='fora';else if(++wt>200)res='fora'}
 const f=kd<11?0:kd<17?1:kd<23?2:3,pf=dist<11?0:dist<17?1:dist<23?2:3;
 if(!sh){lost[pf]=lost[pf]||{n:0};lost[pf].n++;lost[pf][res||'x']=(lost[pf][res||'x']||0)+1;continue}
 if(res===null)res='fora';if(q<0)continue;if(process.env.DG&&res==='gol'&&q===+process.env.DG&&f===+process.env.DF){const r=o=>o&&JSON.stringify(o,(k,v)=>typeof v==='number'?+v.toFixed(2):v);console.log(r(G0),'|',r(CR))}const pr=pw<.45?'fraco':pw<.8?'medio':'forte';add(FA[f],res,sob);add(FA[f]+' '+MI[q],res,sob);add('x'+FA[f]+' '+MI[q]+' '+pr,res,sob);add(marc?'~marcado':'~livre',res,sob);if(f<2)add('~goleiro a '+(kn<2?'0-2':kn<4?'2-4':kn<7?'4-7':'7+'),res,sob);add('total',res,sob)}
const pc=(a,b)=>String(Math.round(a/b*100)).padStart(3)+'%';
for(const k of Object.keys(tab).sort()){const t=tab[k];if(process.env.V||FA.includes(k)||k==='total')console.log('d'+D,k.padEnd(24),'n',String(t.n).padStart(4),'gol',pc(t.gol,t.n),'def',pc(t.def,t.n),'fora',pc(t.fora+t.trave,t.n),'bloq',pc(t.bloq,t.n),'sobra',pc(t.sobra,t.n))}
console.log('d'+D,'antes do chute:',FA.map((f,i)=>f+' '+JSON.stringify(lost[i]||{})).join(' '));
E.H={};
