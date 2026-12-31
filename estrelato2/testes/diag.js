global.window=global;const R=process.env.JSR;
for(const s of 'abcd')require(R+'data/serie-'+s+'.js');for(const f of ['rating','career','engine']){const x=require(R+f+'.js');if(x.newCareer)global.Career=x;else if(x.createMatch)global.Engine=x;else global.Rating=x}const Career=global.Career,E=global.Engine;
const N=+process.argv[2]||14,S={};const add=(k,v)=>S[k]=(S[k]||0)+v;
for(let i=0;i<N;i++){const C=Career.newCareer({name:'T',pos:'ST',foot:'R',height:180,app:{},country:'BRA',division:'A',clubId:Career.startOffers({division:'A',pos:'ST'})[0].clubId,seed:i+1});
 const sp=Career.matchSpec(C,Career.nextFixture(C));const m=E.createMatch(sp.home,sp.away,{halfDur:240,difficulty:+process.argv[3]||2,seed:100+i+(+process.argv[4]||0)});
 let n=0;while(m.phase!=='fulltime'&&n++<80000){E.step(m,1/60);if(m.phase==='halftime'&&E.startSecondHalf)E.startSecondHalf(m)}for(const t of [0,1])for(const [k,v] of Object.entries(m.stats[t]))if(typeof v==='number')add(k,v);for(const e of m.log)if(['vantagem','post','save'].includes(e.type))add('ev_'+e.type,1);add('saidas',m.nSai||0);add('gols',m.score?m.score[0]+m.score[1]:0)}
console.log(Object.entries(S).map(([k,v])=>k+'='+(v/N).toFixed(1)).join(' '))
