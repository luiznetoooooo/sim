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
  /* Mesa de negociação. o.neg guarda a primeira oferta, a folga do clube (fração do salário, escondida) e a paciência que resta. */
  PAP: ['promessa', 'rodizio', 'titular'],
  mesa(C, o, rnd) {
    if (o.luvas == null) o.luvas = o.type === 'emprestimo' ? 0 : r2(o.salary * (o.type === 'renovacao' ? 1 : 3)); if (!o.bo) Agente.arruma(C, Object.assign(o, { salary: o.salary / Agente.qual(C).sal }));
    if (!o.neg) o.neg = { s: o.salary, b: o.bo.v, a: o.years, l: o.luvas, p: o.role, pac: 3, n: 0, lim: .07 + (Agente.qual(C).pede - .3) * .32 + (o.role === 'titular' ? .05 : 0) + (o.type === 'renovacao' ? Math.max(-.04, ((C.rel ? C.rel.coach + C.rel.fans : 100) - 100) * .0012) : 0) + (rnd ? rnd() : .5) * .1 };
    return o.neg;
  },
  /* quanto o pedido custa a mais que a primeira oferta, em fração do salário. Contrato curto de quem é novo, ou longo de quem é veterano, também custa */
  custo(C, o, p) {
    const N = o.neg, id = C.user.age || 20, d = p.a - N.a, an = d < 0 ? -d * (id >= 31 ? -.03 : .055) : d * (id >= 31 ? .09 : id >= 28 ? .03 : -.01), pp = o.type === 'renovacao' ? 0 : Math.max(0, Agente.PAP.indexOf(p.p) - Agente.PAP.indexOf(N.p)) * .11;
    return { s: p.s / N.s - 1, b: (p.b / N.b - 1) * .1, l: (p.l - N.l) / N.s * .05, a: an, p: pp };
  },
  soma: c => c.s + c.b + c.l + c.a + c.p,
  /* p = {s salário, b bônus, a anos, l luvas, p papel}. O clube aceita, responde com outra oferta ou sai da mesa */
  negocia(C, o, p, rnd) {
    const N = Agente.mesa(C, o, rnd), P = Agente.PAP; if (N.fim) return { ok: false, msg: 'Essa é a palavra final do clube.' };
    p = { s: Math.max(1, +p.s || N.s), b: Math.max(0, +p.b || 0), a: o.type === 'emprestimo' ? N.a : Math.min(5, Math.max(1, Math.round(p.a) || N.a)), l: Math.max(0, +p.l || 0), p: P.includes(p.p) ? p.p : N.p };
    const c = Agente.custo(C, o, p), t = Agente.soma(c), poe = q => { o.salary = r2(q.s); o.bo.v = r2(q.b); o.years = q.a; o.luvas = q.l ? r2(q.l) : 0; if (q.p !== o.role) { o.role = q.p; o.roleText = { titular: 'Chega para ser titular', rodizio: 'Vai disputar posição', promessa: 'Aposta para o futuro' }[q.p]; } }; N.n++;
    if (t <= N.lim + .002) { poe(p); N.fim = 1; N.sim = 1; o.text = `${o.name} aceitou as suas condições. É só assinar.`; return { ok: true, msg: 'Fechado! O clube aceitou tudo.' }; }
    N.pac -= t > N.lim + .35 ? 2 : 1; const k0 = Object.keys(c).sort((x, y) => c[y] - c[x])[0], dor = { s: 'O salário ficou alto para a nossa folha.', b: 'Esse bônus pesa demais se você embalar.', l: 'Não temos essas luvas no caixa.', a: p.a < N.a ? 'Queremos um projeto mais longo com você.' : 'Na sua idade, o clube não assume tantos anos.', p: 'Ninguém aqui tem vaga prometida: isso se ganha no treino.' }[k0];
    if (N.pac <= 0 && o.type !== 'renovacao' && t > N.lim + .3 && rnd() < .5) { C.offers = C.offers.filter(x => x !== o); return { ok: false, fora: 1, msg: `${o.name} perdeu a paciência e saiu da mesa.` }; }
    /* resposta: chega mais perto a cada rodada. Anos e papel entram inteiros se couberem; o resto da folga vai para o dinheiro, na proporção do pedido */
    const alvo = N.lim * [.55, .78, .95][Math.min(2, N.n - 1)]; let q = { s: N.s, b: N.b, a: N.a, l: N.l, p: N.p }, r = alvo;
    for (const x of ['a', 'p']) { if (p[x] === N[x]) continue; if (c[x] <= r) { q[x] = p[x]; r -= c[x]; } else if (x === 'a' && Math.abs(p.a - N.a) > 1) { const m = Object.assign({}, p, { a: N.a + Math.sign(p.a - N.a) }), cm = Agente.custo(C, o, m).a; if (cm <= r) { q.a = m.a; r -= cm; } } }
    for (const x of ['s', 'b', 'l']) if (c[x] < 0) { q[x] = p[x]; r -= c[x]; }        // do que você abriu mão, o clube aceita
    const pos = ['s', 'b', 'l'].filter(x => c[x] > 0), tp = pos.reduce((n, x) => n + c[x], 0), k = tp > 0 ? Math.min(1, r / tp) : 0; for (const x of pos) q[x] = N[x] + (p[x] - N[x]) * k;
    poe(q); if (N.pac <= 0) N.fim = 1; o.text = `“${dor}”${N.fim ? ' Essa é a última oferta.' : ' O clube respondeu com outra oferta.'}`;
    return { ok: false, contra: 1, msg: N.fim ? 'O clube fez a última oferta.' : 'O clube fez uma contraproposta.' };
  },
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
