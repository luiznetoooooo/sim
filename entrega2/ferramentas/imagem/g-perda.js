// contexto perdido e devolvido; depois resolução dinâmica com tempos falsos; depois festa com foco
module.exports=async(p,shot)=>{
await p.evaluate(()=>go(60));
await p.evaluate(async()=>{const r=Match._cur.renderer,e=r.getContext().getExtension('WEBGL_lose_context');e.loseContext();await new Promise(r=>setTimeout(r,300));e.restoreContext();await new Promise(r=>setTimeout(r,800));});
console.log('pausado',await p.evaluate(()=>!!document.querySelector('.match')&&Match._cur.director.kind));await shot('volta');
console.log(await p.evaluate(()=>{const o=[],mk=()=>{const L=[];return [Imagem.dinamica({},{escala:e=>L.push('e'+e),corta:n=>L.push('c'+n),rebaixa:()=>L.push('rebaixa')}),L]};
 let [d,L]=mk(),t=0,run=(f,s)=>{for(let e=t+s;t<e;){const ms=f(d.esc);d.passo(ms,ms/1000);t+=ms/1000}};run(e=>8+20*e*e,20);run(()=>16.7,60);o.push('placa lenta: '+L.join(' ')+' ema '+d.ema.toFixed(1));
 [d,L]=mk();t=0;run(()=>27,40);o.push('processador lento 27ms: '+L.join(' ')+' esc '+d.esc);[d,L]=mk();t=0;run(()=>16.7,60);o.push('liso: '+L.join(' '));[d,L]=mk();t=0;run(e=>10+45*e*e,40);o.push('muito lenta: '+L.join(' ')+' ema '+d.ema.toFixed(1));return o.join('\n')}));};
