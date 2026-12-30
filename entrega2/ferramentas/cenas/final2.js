// fluxo real por toques: criação -> hub -> partida jogada até o fim -> pós -> notícias -> elenco
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');const R='/tmp/claude-0/s/508990973152/scratchpad/e2/jogo';
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';fs.readFile(path.join(R,u),(e,b)=>{if(e){if(!/favicon/.test(u))console.log('404',u);r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(u)]||'application/octet-stream'});r.end(b)})}).listen(0);
const [W,H]=(process.argv[2]||'1180x730').split('x').map(Number),tag=process.argv[2]||'1180x730',T0=Date.now();
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const cx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true});const p=await cx.newPage();
p.on('pageerror',e=>console.log('PAGEERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,300))});
let n=0;const S=async t=>{await p.waitForTimeout(1100);await p.screenshot({path:`${__dirname}/fin-${tag}-${String(++n).padStart(2,'0')}-${t}.png`,timeout:60000});console.log(((Date.now()-T0)/1000|0)+'s',t)};
const tap=async s=>{await p.waitForSelector(s,{timeout:15000});await p.tap(s,{timeout:15000})};
await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForSelector('.open',{timeout:60000});await S('abertura');
await tap('[data-a=new]');if(H>W){await tap('#nm');await p.fill('#nm2','Neto');await p.tap('#up button')}else await p.fill('#nm','Neto');await p.waitForTimeout(400);await tap('[data-a=mk-next]');await S('posicao');await tap('[data-a=mk-next]');await tap('[data-a=mk-next]');await p.waitForTimeout(300);await tap('[data-a=mk-offer]');await S('contrato');await tap('[data-a=sign]');await p.waitForTimeout(900);await S('assinado');await p.waitForSelector('.home',{timeout:15000});await S('inicio');
const cfg=await p.evaluate(()=>{const C=__dbg.S.C;C.settings.quality='baixa';C.settings.matchMinutes=4;C.settings.sound=false;delete C.settings.scenes;delete C.stats.motm;return C.settings});console.log(JSON.stringify(cfg));
await p.evaluate(()=>{const C=__dbg.S.C;for(const k in C.user.attrs)C.user.attrs[k]=75;C.user.ovr=75;C.rel.coach=95;__dbg.hub()});
await tap('[data-a=pre]');await S('prejogo');await tap('[data-a=play]');
await p.waitForFunction(()=>window.Match&&Match._cur&&Match._cur.tick,{timeout:60000});await p.waitForTimeout(1500);await S('intro');
await p.evaluate(()=>{const b=[...document.querySelectorAll('.hud button')].find(b=>b.offsetParent&&/começar|jogar|bola/i.test(b.textContent));if(b)b.click()});
for(let i=0;i<20;i++){const q=await p.evaluate(()=>[Match._cur.director.kind,Match._cur.director.t,document.querySelector('.m-panel')?1:0]);console.log(JSON.stringify(q));if(q[0]==='jogo')break;await p.waitForTimeout(4000)}
// joga acelerado: mesmo laço, passo fixo, com teclas aleatórias
const r=await p.evaluate(async()=>{const d=Match._cur;d.stop();const key=(c,t)=>window.dispatchEvent(new KeyboardEvent(t,{code:c}));const kinds={};let ev=0;const ks=['KeyW','KeyA','KeyD','ShiftLeft','KeyJ','KeyK','KeyL','KeyI','KeyC','Space','KeyU'];const t0=performance.now();
 for(let i=0;i<60*700&&Match._cur;i++){if(i%25===0){const k=ks[Math.random()*ks.length|0];key(k,Math.random()<.5?'keydown':'keyup')}d.tick(1/60);kinds[d.director.kind]=(kinds[d.director.kind]||0)+1;
  if(i%30===0){const bt=[...document.querySelectorAll('.m-panel button')].find(b=>/segundo tempo|continuar/i.test(b.textContent));if(bt&&d.director.kind!=='jogo')bt.click();await new Promise(r=>setTimeout(r,0))}
  if(d.director.kind==='fim'||performance.now()-t0>45000)break}
 return {kinds,placar:d.m.score,min:d.m.minute,fim:d.m.finished,log:d.m.log.length}});console.log(JSON.stringify(r));
await S('fim');await p.evaluate(()=>{const b=[...document.querySelectorAll('.m-panel button')].find(b=>b.offsetParent);if(b)b.click()});
await p.waitForSelector('.post',{timeout:20000});await S('posjogo');await tap('[data-a=post-next]');await S('inicio2');
await p.evaluate(()=>__dbg.act.go('career:news'));await S('noticias');await p.evaluate(()=>__dbg.act.go('team:squad'));await p.waitForTimeout(1500);await S('elenco');await p.evaluate(()=>__dbg.act.go('team:xi'));await S('escalacao');
console.log('erros',JSON.stringify(await p.evaluate(()=>__dbg.errors)));await b.close();srv.close()})().catch(e=>{console.log((e.stack||'').slice(-300));console.log('FALHA',e.message.slice(0,500));process.exit(1)})
