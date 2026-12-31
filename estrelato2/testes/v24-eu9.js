const K=require('./base.js');const [,,div,N,seed,boost,nat]=process.argv;const of=K.startOffers({division:div,pos:'ST'});console.log(of.map(o=>o.name+' '+o.level+' '+o.salary).join(' | '));
let C=K.newCareer({name:'T',nat:nat||'BRA',pos:'ST',foot:'R',height:180,app:{},division:div,clubId:of[1].clubId,seed:+seed,settings:{}});
let s=0,n=0,st={},t=Date.now(),mx=0,mt='';const up=()=>{if(boost){C.user.attrs=Object.fromEntries(Object.keys(C.user.attrs).map(k=>[k,+boost]))}};up();
while(s<+N&&n<500){const q=K.selFixture(C),f=q||K.nextFixture(C);if(!f){console.log('SEM JOGO',C.date);break}const m=K.matchSpec(C,f),k=f.comp;
if(k==='CDM'||(q&&(st.SEL||0)<1))console.log(' ',f.competition,f.label,f.homeName,'x',f.awayName,f.date,K.selection(C,f).status,m.home.lineup.length,m.away.lineup.length,m.home.lineup.slice(9).map(p=>p.name+' '+p.ovr).join(),'|',m.away.lineup.slice(9).map(p=>p.name+' '+p.ovr).join());
st[k]=(st[k]||0)+1;const a=Date.now(),r=K.applyResult(C,f,K.simulateMatch(C,f)),d=Date.now()-a;if(d>mx){mx=d;mt=k+C.date}n++;
if(Object.keys(C.clubs).some(x=>x.startsWith('n-')))console.log('VAZOU');if(r.calledUp&&r.calledUp.team[0]==='C')console.log('CONVOCADO COPA');
if(r.seasonEnd){s++;up();const e=r.seasonEnd;console.log(e.season,e.label,'ovr',C.user.ovr,'caps',C.user.caps,C.user.caps20,JSON.stringify(st),Object.entries(e.champions).map(([k,v])=>k+':'+(v&&(K.clubById(C,v)||{}).name)).join(' '),'| sobem',['ING2','ESP2'].map(k=>(e.up[k]||[]).map(i=>K.clubById(C,i).name).join('/')).join(' ; '),'caem',['ING','ESP'].map(k=>(e.down[k]||[]).map(i=>K.clubById(C,i).name).join('/')).join(' ; '),'of',C.offers.map(o=>o.short+o.division).join(),'KB',(JSON.stringify(C).length/1024)|0);st={};
const d=K.fixtures(C).map(f=>f.date),du=d.filter((x,i)=>d.indexOf(x)!==i);if(du.length)console.log('REPETIDAS',du.join())}}
const cnt={};for(const id in C.clubs)cnt[C.clubs[id].div]=(cnt[C.clubs[id].div]||0)+1;console.log(JSON.stringify(cnt),'max ms',mx,mt,'total',Date.now()-t);
for(const d of ['ING','ING2','ESP','ESP2'])console.log(d,K.table(C,d).slice(0,3).map(r=>r.name+r.pts).join(),K.topScorers(C,d,3).map(x=>x.name+x.goals).join());
