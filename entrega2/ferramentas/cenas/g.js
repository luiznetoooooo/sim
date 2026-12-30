// teste dirigido: g.js <cenario> ; passo fixo do motor + print no iPad
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');const R=process.env.RR||'/tmp/claude-0/s/508990973152/scratchpad/e2/jogo';
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';fs.readFile(fs.existsSync(path.join(R,u))?path.join(R,u):path.join('/home/user/sim/futebol-arcade',u),(e,b)=>{if(b&&/scenes.js$/.test(u)&&process.env.F)b=Buffer.from(b.toString().replace(/festa = \(festa \+ 1[^;]*;/,'festa='+process.env.F+';'));if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(u)]||'application/octet-stream'});r.end(b)})}).listen(0);
const sc=process.argv[2]||'drible';
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const cx=await b.newContext({viewport:{width:+(process.env.W||1180),height:+(process.env.HH||730)},hasTouch:true});const p=await cx.newPage();
p.on('pageerror',e=>console.log('PAGEERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,300))});
await p.addInitScript(q=>{window.QLT=q[0];window.SETX=q[1];window.SUBIN=q[2];window.HL=q[3]},[process.env.QL||'baixa',JSON.parse(process.env.SETX||'{}'),process.env.SUBIN?+process.env.SUBIN:null,!!process.env.HL]);await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.__dbg&&document.querySelector('.open'),{timeout:60000});
await p.evaluate(()=>{const o=Career.startOffers({division:'A',pos:'ST'})[0];const C=Career.newCareer({name:'João Teste',pos:'ST',foot:'R',height:182,app:{skin:3,hair:4,hairColor:0,beard:1,boots:3},country:'BRA',division:'A',clubId:o.clubId,settings:{}});
for(const k in C.user.attrs)C.user.attrs[k]=70;C.user.ovr=70;C.rel.coach=95;const sp=Career.matchSpec(C,Career.nextFixture(C));
const T=sp.userTeam===0?sp.home:sp.away;const inx=T.lineup.findIndex(x=>x.isUser);if(SUBIN!=null&&inx>=0){const u=T.lineup[inx],bi=T.bench.findIndex(x=>x.pos==='ST')<0?1:T.bench.findIndex(x=>x.pos==='ST');T.lineup[inx]=T.bench[bi];T.bench[bi]=u}if(SUBIN==null&&inx<0){const bi=T.bench.findIndex(x=>x.isUser);const u=T.bench[bi]||T.bench[0];const k=T.lineup.findIndex(x=>x.pos==='ST');T.bench[bi]=T.lineup[k<0?10:k];T.lineup[k<0?10:k]=u}window.K0=1;
Match.start({...sp,...(window.XS?XS(sp):{}),userSubIn:SUBIN,userOut:false,...(HL?{highlights:true}:{}),adaptive:false,skipIntro:true,settings:{matchMinutes:8,difficulty:0,camera:'bola',...SETX,quality:QLT,sound:false,side:'direita'}})});
await p.waitForFunction(()=>Match._cur&&Match._cur.tick&&Match._cur.director.kind==='jogo',{timeout:60000});
await p.evaluate(()=>{const d=Match._cur;d.stop();window.K=new Set();window.go=(n)=>{for(let i=0;i<n;i++)d.tick(1/60)};window.key=(c,dn)=>window.dispatchEvent(new KeyboardEvent(dn?'keydown':'keyup',{code:c}))});
const shot=async n=>{await p.evaluate(()=>Match._cur.render());await p.screenshot({path:`${__dirname}/g-${sc}-${n}.png`,timeout:60000})};
await require('./g-'+sc+'.js')(p,shot);
await b.close();srv.close()})().catch(e=>{console.log('FALHA',e.message.slice(0,500));process.exit(1)})
