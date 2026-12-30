// c.js <saida> <cena,cena..> ; RR=raiz do jogo. Cada cena roda na página do jogo e gera um png.
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');
const S='/tmp/claude-0/s/508990973152/scratchpad',R=process.env.RR||S+'/e2/jogo',OLD=process.env.OLD;
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';let f=path.join(R,u);if(OLD&&fs.existsSync(path.join(__dirname,"../imagem/old",u)))f=path.join(__dirname,'old',u);if(OLD&&u==='/index.html'&&fs.existsSync(__dirname+'/../imagem/old/index.html'))f=__dirname+'/../imagem/old/index.html';fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(u)]||'application/octet-stream'});r.end(b)})}).listen(0);
const [,,tag,list]=process.argv;const cenas=require('./cenas.js');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const cx=await b.newContext({viewport:{width:+(process.env.W||1180),height:+(process.env.HH||730)},hasTouch:true});const p=await cx.newPage();
p.on('pageerror',e=>console.log('PAGEERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/^#/.test(t)||/THREE|shader/i.test(t))console.log(t.slice(0,1500))});
await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.__dbg&&document.querySelector('.open'),{timeout:60000});await p.evaluate(()=>Promise.all([Players3D.load(),Stadium3D.preload&&Stadium3D.preload()]));
for(const n of list.split(',')){const [k,...a]=n.split(':'),t0=Date.now();try{const r=await p.evaluate(`(${cenas[k]})(${a.map(x=>JSON.stringify(x)).join(',')})`);await p.screenshot({path:`${__dirname}/out/${tag}-${n.replace(/:/g,'_')}.png`,timeout:60000});console.log(n,Date.now()-t0+'ms',r?JSON.stringify(r):'')}catch(e){console.log('FALHA',n,e.message.slice(0,600))}
await p.evaluate(()=>{window.__fim&&window.__fim();window.__fim=null})}
await b.close();srv.close()})().catch(e=>{console.log('FALHA',e.message.slice(0,500));process.exit(1)})
