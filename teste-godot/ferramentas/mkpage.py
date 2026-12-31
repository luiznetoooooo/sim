import os
P=os.path.getsize('pub/jogo.bin');M=os.path.getsize('pub/motor.bin');W=os.path.getsize('web/index.wasm')
open('pub/index.html','w').write('''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Teste de chute na Godot</title>
<meta name="claude:search" content="Teste pequeno de futebol em 3D feito na engine Godot 4. Você controla um jogador na entrada da área, conduz a bola com o analógico, chuta segurando o botão e tenta vencer o goleiro. Tem estádio com torcida, comemoração, contador de gols e de quadros por segundo e duas opções de gráfico.">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body{margin:0;height:100%;background:#071f12;color:#f2f7ef;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;font:600 17px/1.4 system-ui,sans-serif}
canvas{display:block;outline:none;touch-action:none}#l{position:fixed;inset:0;display:grid;place-content:center;gap:14px;text-align:center;background:#071f12;padding:20px}
#l h1{font-size:34px;margin:0;color:#ffd31f}#b{width:min(320px,70vw);height:12px;background:#16402a;margin:auto}#b i{display:block;height:100%;width:0;background:#ffd31f}</style></head>
<body><canvas id="canvas" tabindex="0"></canvas><div id="l"><h1>Teste na Godot</h1><div id="b"><i></i></div><div id="t">Baixando o jogo</div></div>
<script src="godot.js"></script>
<script>
{const TAM={'motor.bin':%d,'jogo.bin':%d},ja={},t0=performance.now(),el=i=>document.getElementById(i),fetch0=window.fetch.bind(window);
const falha=m=>{el('t').textContent='Não abriu: '+m;el('b').style.display='none'};
const conta=(n,b)=>{ja[n]=(ja[n]||0)+b;const s=Object.values(ja).reduce((a,c)=>a+c,0),T=TAM['motor.bin']+TAM['jogo.bin'];el('b').firstChild.style.width=Math.min(100,s/T*100)+'%%';if(s>=T)el('t').textContent='Montando o estádio'};
const baixa=async n=>{const r=await fetch0(n);if(!r.ok)throw new Error(n+' '+r.status);const c=new TransformStream({transform(b,k){conta(n,b.byteLength);k.enqueue(b)}});return r.body.pipeThrough(c)};
// o motor vai comprimido porque passa do limite por arquivo; aqui ele é descompactado enquanto baixa
window.fetch=async(u,o)=>{const s=String(u.url||u);
 if(/motor\\.wasm/.test(s)){const b=await baixa('motor.bin');return new Response(b.pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':'application/wasm'}})}
 if(/jogo\\.pck/.test(s))return new Response(await baixa('jogo.bin'),{headers:{'Content-Type':'application/octet-stream'}});
 return fetch0(u,o)};
if(!window.DecompressionStream)falha('este navegador é antigo demais.');
else{const e=new Engine({args:[],canvasResizePolicy:2,ensureCrossOriginIsolationHeaders:false,executable:'motor',mainPack:'jogo.pck',experimentalVK:false,focusCanvas:true,gdextensionLibs:[],serviceWorker:'',canvas:el('canvas'),fileSizes:{'motor.wasm':%d,'jogo.pck':%d}});
e.startGame().then(()=>{el('l').remove();window.PRONTO=((performance.now()-t0)/1000).toFixed(1)},x=>falha(x&&x.message||x))}}
</script></body></html>'''.replace('%%','%').replace('%d',str(M),1).replace('%d',str(P),1).replace('%d',str(W),1).replace('%d',str(P),1))
