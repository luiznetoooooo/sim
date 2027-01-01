/* Empresário, bônus por desempenho e patrocínios pessoais. Só cálculo e texto; a tela fica em app.js. Estado: C.ag, C.agT, C.bo, C.pt, C.ptO, C.ptW. Marcas inventadas. */
(() => {
'use strict';
const W = typeof window !== 'undefined' ? window : globalThis, r2 = v => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.round(v / p) * p; }, h = s => { let x = 7; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return (x % 1000) / 1000; };
const AG = {
  familia: { nome: 'Sua família', txt: 'Cuida de você de graça, mas não conhece os bastidores.', corte: 0, sal: 1, pede: .3, pat: 1 },
  cidade: { nome: 'Empresário da cidade', txt: 'Conhece os clubes do país e consegue salários melhores.', corte: .05, sal: 1.12, pede: .5, pat: 1.1, min: 60 },
  agencia: { nome: 'Agência internacional', txt: 'Abre as portas da Europa e das grandes marcas.', corte: .1, sal: 1.28, pede: .65, pat: 1.35, min: 74 }
};
const ESP = { chuteira: ['Chuteira', ['Trovão', 'Calango', 'Nove Sete', 'Passo Largo']], bebida: ['Bebida', ['Umbu Gelado', 'Vento Sul', 'Cajá Max', 'Serra Fria']], relogio: ['Relógio', ['Meridiano', 'Ponteiro', 'Hora Cheia', 'Quartzo Real']] };
const def = p => ['GK', 'CB', 'LB', 'RB', 'CDM'].includes(p), fama = C => C.user.ovr * .6 + (C.rel ? C.rel.fans : 50) * .4;
const Agente = {
  AG, ESP, qual: C => AG[C.ag] || AG.familia,
  lista: C => Object.keys(AG).map(k => Object.assign({ k, atual: (C.ag || 'familia') === k, pode: C.user.ovr >= (AG[k].min || 0) }, AG[k])),
  troca(C, k) { const a = AG[k]; if (!a || (C.ag || 'familia') === k) return { ok: false, msg: 'Nada mudou.' }; if (C.user.ovr < (a.min || 0)) return { ok: false, msg: `Só trabalha com jogadores de geral ${a.min} ou mais.` }; if (C.agT === C.season) return { ok: false, msg: 'Você já trocou de empresário nesta temporada.' }; C.ag = k; C.agT = C.season; return { ok: true, msg: `${a.nome} agora cuida da sua carreira.` }; },
  /* toda proposta nova ganha um bônus de contrato e o dedo do empresário no salário */
  arruma(C, o) { o.salary = r2(o.salary * Agente.qual(C).sal); o.bo = def(C.user.pos) ? { t: 'zero', v: r2(o.salary * .07) } : { t: 'gol', v: r2(o.salary * .06) }; return o; },
  txtBonus: (b, m) => b ? `${m(b.v)} por ${b.t === 'gol' ? 'gol' : 'jogo sem sofrer gol'}` : null,
  pede(C, o, rnd) { if (o.ped) return { ok: false, msg: 'Você já pediu. Esse é o valor final.' }; o.ped = 1; if (rnd() < Agente.qual(C).pede) { o.salary = r2(o.salary * 1.15); if (o.bo) o.bo.v = r2(o.bo.v * 1.2); return { ok: true, msg: `${o.name} aceitou pagar mais.` }; } if (o.type === 'transferencia' && rnd() < .2) { C.offers = C.offers.filter(x => x !== o); return { ok: false, fora: 1, msg: `${o.name} achou caro e retirou a proposta.` }; } return { ok: false, msg: 'Não deu. O clube manteve o valor.' }; },
  /* depois do jogo. Devolve {money, linhas} já sem a parte do empresário */
  jogo(C, x, ga, sal) {
    const L = []; let v = sal, b = C.bo; if (x && b) { const n = b.t === 'gol' ? x.goals : (!ga && x.minutes >= 60 ? 1 : 0); if (n) { v += n * b.v; L.push(['Bônus do contrato', n * b.v]); } }
    for (const k in C.pt || {}) { const p = C.pt[k]; if (x) { v += p.v; p.j++; p.n += p.t === 'ga' ? x.goals + x.assists : 1; L.push([p.m, p.v]); } }
    if (C.week - (C.ptW || 0) >= 5 && !C.ptO) { const liv = Object.keys(ESP).filter(k => !(C.pt || {})[k]), f = fama(C); if (liv.length && f >= 48 && h(C.week + C.user.name + C.season) < .75) { const k = liv[Math.floor(h('k' + C.week + C.season) * liv.length)], ms = ESP[k][1]; C.ptW = C.week; C.ptO = { k, m: ms[Math.floor(h('m' + C.week + C.season) * ms.length)], v: r2(C.user.salary * (.02 + Math.max(0, f - 48) * .0012) * Agente.qual(C).pat), t: def(C.user.pos) ? 'j' : 'ga', ate: C.season + (C.date.slice(5) > '07' ? 1 : 0) }; C.ptO.meta = C.ptO.t === 'ga' ? 10 : 25; C.ptO.bon = C.ptO.v * 12; } }
    const c = Agente.qual(C).corte; return { money: Math.round(v * (1 - c)), linhas: L };
  },
  fecha(C, sim) { const o = C.ptO; if (!o) return { ok: false, msg: 'A proposta já expirou.' }; C.ptO = null; if (!sim) return { ok: true, msg: `Você recusou a ${o.m}.` }; (C.pt = C.pt || {})[o.k] = { m: o.m, v: o.v, t: o.t, meta: o.meta, bon: o.bon, ate: o.ate, n: 0, j: 0 }; return { ok: true, msg: `Você é o novo rosto da ${o.m}.` }; },
  meta: p => p.t === 'ga' ? `${p.meta} gols e assistências` : `${p.meta} jogos`,
  ano(C, ja) { let v = 0; const L = []; for (const k in C.pt || {}) { const p = C.pt[k]; if (p.ate > ja) continue; if (p.n >= p.meta) { v += p.bon; L.push(p.m); } delete C.pt[k]; } C.ptO = null; C.ptW = 0; v = Math.round(v * (1 - Agente.qual(C).corte)); C.user.money += v; return { v, L }; }
};
W.Agente = Agente; if (typeof module !== 'undefined' && module.exports) module.exports = Agente;
})();
