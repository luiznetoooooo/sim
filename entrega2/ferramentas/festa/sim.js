const J='/home/user/sim/futebol-arcade/js/';for(const k of 'abcd')try{Object.assign(globalThis,{window:globalThis});require(J+'data/serie-'+k+'.js')}catch(e){}
globalThis.Rating=require(J+'rating.js');const E=globalThis.Engine=require(J+'engine.js'),C=require(J+'career.js');
const o=C.startOffers({division:'A',pos:'ST'})[0],c=C.newCareer({name:'T',pos:'ST',foot:'R',height:180,app:{},country:'BRA',division:'A',clubId:o.clubId,settings:{}}),s=C.matchSpec(c,C.nextFixture(c));let gm=0,mv=0,n=0,g=0;
for(let i=0;i<4;i++){const m=E.createMatch(s.home,s.away,{halfDur:120,userTeam:null,difficulty:2,live:false,subs:true});let k=0,ph='';while(!m.finished&&k++<60*600){E.step(m,1/60);if(m.phase==='goal'){if(ph!=='goal')g++;const p=m.goalInfo.p;if(!m.goalInfo.own){n++;if(Math.hypot(p.vx,p.vz)>1)mv++}if(!isFinite(p.x))throw 'nan'}ph=m.phase}console.log(m.score.join('x'),m.finished)}
console.log('gols',g,'autor em movimento',(mv/n).toFixed(2));
