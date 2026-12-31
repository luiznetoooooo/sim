process.on('unhandledRejection',()=>{});
global.window=global;const R=process.env.JSR;for(const s of 'abcd')require(R+'data/serie-'+s+'.js');for(const f of ['rating','career','engine']){const x=require(R+f+'.js');if(x.newCareer)global.Career=x;if(x.createMatch)global.Engine=x}require(R+'penaltis.js');
global.document={querySelector:()=>null,createElement(){throw new Error('createElement')}};
const D=+process.argv[2]||1,cont={};let ult,falso=0,costas=0,trav=0,N=+process.argv[3]||60;
for(let n=0;n<N;n++){Penaltis.abre();const s=Penaltis.spec(null),dr=s.drill,m=Engine.createMatch(s.home,s.away,{halfDur:300,userTeam:0,difficulty:D,live:true,seed:n+1});dr.setup(m);const S=dr.state;let q=-1,c=null,entrou=0,i=0;
for(;i<60*300&&!S.fimT;i++){const k=S.res[0].length+S.res[1].length;
 if(q!==k&&S.state==='jogo'){if(c&&q>=0){const g=S.res[c.v].slice(-1)[0],K=(c.v?'deles ':'meu ')+c.n;(cont[K]=cont[K]||[0,0])[1]++;if(g)cont[K][0]++;if(entrou&&!g){falso++;if(falso<3)console.log('FALSO',c.v,ult)}}
  q=k;entrou=0;const l=[-1,1,0][Math.floor(Math.random()*3)];c={v:S.vez,l,n:S.vez?(l?'lado':'meio'):(l?'canto':'meio')};c.pw=.35+Math.random()*.5;c.back=Math.random()<.3}
 const eu=S.vez===0,r=m.restart,d=m.tm[0].dir,inp={mx:eu&&c.back?-d*.8:0,mz:c.l*(c.back&&eu?.6:1)};
 if(eu&&r&&r.userTakes&&r.ready&&r.wait>.4&&!m.userPlayer.kick&&S.state==='jogo')inp.shootPower=c.pw;
 Engine.setInput(m,inp);Engine.step(m,1/60);if(eu&&m.userPlayer.kick&&!m.userPlayer.kick.done&&m.userPlayer.fx*d<.2)costas++;
 const b=m.ball;if(S.state==='jogo'&&Math.abs(b.x)>52.7&&Math.abs(b.z)<3.5&&b.y<2.3){entrou=1;ult=[m.phase,b.held,b.x.toFixed(2),b.z.toFixed(2),b.y.toFixed(2),S.tocou]}
 try{dr.step(1/60)}catch(e){if(/createElement|appendChild|null/.test(e.message))break;throw e}}
 if(i>=60*300)trav++}
console.log('dif',D,Object.entries(cont).sort().map(([k,v])=>k+' '+(v[0]/v[1]*100|0)+'% ('+v[1]+')').join(' | '),'| entrou e contou defesa',falso,'| quadros de costas',costas,'| travou',trav)
