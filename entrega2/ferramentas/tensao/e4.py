from ed import *
troca('js/scenes2.js',[
 ("dist = clamp(longe(VV, A), 0.55, 0.8); VV.view.jeito","dist = clamp(longe(VV, A), 0.8, 0.92); VV.view.jeito"),
 ("dist = clamp(dist - (x - 0.012) * Math.min(1, dt * 7), 0.4, 1.1)","dist = clamp(dist - (x - 0.012) * Math.min(1, dt * (x < 0 ? 12 : 4)), 0.45, 1.1)"),
 ("const quer = () => !ctx.quer || ctx.quer();                          // interruptor \"Cenas\" das opções\n","const pode = (t, livre) => !C0.K || C0.K.pode(t, livre), conta = t => { if (C0.K) C0.K.conta(t); };      // opção \"Cenas\", limites e intervalo entre cenas\n"),
 ("if (!quer() || C0.dir && C0.dir.active) return false;","if (C0.dir && C0.dir.active) return false;"),
 ("if (Math.random() < p) { visto = r;","if (Math.random() < p && pode('briga', dura)) { conta('briga'); visto = r;"),
 ("&& !(pen && u && r.team === u.team)) { visto = r;","&& !(pen && u && r.team === u.team) && pode('cartao', true)) { conta('cartao'); visto = r;"),
])
