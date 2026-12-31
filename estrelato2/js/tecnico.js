/* Modo Técnico: você treina um clube. Usa o mesmo mundo da carreira (tabelas, elencos, temporadas) com C.tec no lugar do jogador.
 *   Tecnico.nova({clubId, nome}) -> C          Tecnico.jogo(C) -> partida ao vivo (tick por minuto)
 *   Tecnico.fecha(C, J) -> {rep, dir, caso, demitido, ...}   aplica o resultado
 *   mercado: alvos(C,q), compra(C,id), vende(C,id);  situações: C.tec.caso, resolve(C,i)
 * Sem tela: também roda em Node. A tela mora em js/tecnico-ui.js. */
(function () {
  'use strict';
  const W = typeof window !== 'undefined' ? window : globalThis, K = () => W.Career, R = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), vai = L => L[R() * L.length | 0], poi = l => { let k = 0, p = Math.exp(-l), s = p, u = R(); while (u > s && k < 12) { k++; p *= l / k; s += p; } return k; };
  const DIVN = c => K().DIV_NAME[c], mil = v => Math.round(v / 1e4) * 1e4;
  const ESTILO = { equilibrado: ['Equilibrado', 'Sem riscos, sem brilho.'], posse: ['Posse de bola', 'Menos chances para os dois lados. Cansa menos.'], pressao: ['Pressão alta', 'Mais chances, mas o time cansa rápido.'], contra: ['Contra-ataque', 'Rende contra quem se abre.'], direto: ['Jogo direto', 'Bola longa para um atacante forte.'] };
  const MENT = ['Fechado', 'Defensivo', 'Normal', 'Ofensivo', 'Tudo ou nada'];
  const FOCO = { equilibrio: ['Coletivo', 'Um pouco de tudo'], ataque: ['Finalização', 'Ataque melhor no próximo jogo'], defesa: ['Marcação', 'Defesa melhor no próximo jogo'], descanso: ['Descanso', 'Recupera o fôlego e o ânimo'], base: ['Jovens', 'Quem tem até 22 anos evolui mais'] };
  const pos = r => K().POSITIONS[r[3]], linhas = { GK: 'G', CB: 'D', LB: 'D', RB: 'D', CDM: 'M', CM: 'M', CAM: 'A', LM: 'M', RM: 'M', LW: 'A', RW: 'A', ST: 'A' };
  const elenco = C => C.sq[C.clubId], linha = (C, id) => elenco(C).find(r => r[0] === id), en = (C, id) => { const e = C.tec.en[id]; return e == null ? 100 : e; };

  function meta(C) { // onde a diretoria espera terminar, pela força do elenco dentro da divisão
    const d = C.clubs[C.clubId].div, L = Object.keys(C.clubs).filter(id => C.clubs[id].div === d).sort((a, b) => K().tecTime(C, b).avg - K().tecTime(C, a).avg), n = L.length, i = L.indexOf(C.clubId), g = n > 30;
    if (g) return { p: i < n * .2 ? 1 : i < n * .5 ? 2 : 4, t: i < n * .2 ? 'Vencer o grupo e brigar pelo acesso' : i < n * .5 ? 'Terminar entre os dois primeiros do grupo' : 'Passar de fase' };
    return i < 2 ? { p: 2, t: 'Brigar pelo título' } : i < n * .3 ? { p: Math.ceil(n * .3), t: `Terminar entre os ${Math.ceil(n * .3)} primeiros` } : i < n * .65 ? { p: Math.ceil(n * .55), t: 'Ficar na metade de cima da tabela' } : { p: n - Math.max(3, Math.round(n * .2)), t: 'Fugir do rebaixamento' };
  }
  function assume(C) {
    const T = C.tec, x = K().tecTime(C, C.clubId), id = C.clubId; T.f = C.clubs[id].f || '4-3-3'; T.xi = x.rows.map(r => r[0]); T.meta = meta(C); T.dir = 60; T.torc = 55; T.moral = 62; T.en = {}; T.nt = {}; T.desde = C.season; C.clubs[id].coach = T.nome;
    T.cx = mil(x.rows.reduce((s, r) => s + K().valor(r[5], r[4]), 0) * .16 + 2e5); K().sujou(C);
  }
  function nova(o) {
    const C = K().newCareer({ name: '-', pos: 'ST', country: 'BRA', division: K().clubDiv(o.clubId), clubId: o.clubId }); C.user.name = 'Técnico'; C.user.injury = { name: 'Técnico', until: '2999-12-31' }; C.news = []; C.offers = []; C.talks = [];
    C.tec = { nome: String(o.nome || 'Professor').trim().slice(0, 24) || 'Professor', est: 'equilibrado', ment: 2, foco: 'equilibrio', en: {}, nt: {}, hist: [], tit: [], v: 0, e: 0, d: 0, ult: [], caso: null, rec: [] };
    assume(C); noticia(C, `${C.tec.nome} assume o ${K().clubById(C, C.clubId).name}`, `Missão da diretoria: ${C.tec.meta.t.toLowerCase()}.`); return C;
  }
  const noticia = (C, t, x) => { C.news.unshift({ date: C.date, type: 'clube', title: t, text: x || '' }); if (C.news.length > 30) C.news.length = 30; };

  // ---------- partida ----------
  const FALA = {
    gol: ['GOL! {a} não perdoa!', 'GOOOL! {a} bate forte e a rede balança!', 'GOL! {a} aparece livre e só empurra!', 'QUE GOLAÇO DE {A}!', 'GOL! {a} cabeceia no canto!'],
    golp: ['GOL! {b} acha o passe e {a} finaliza com calma!', 'GOL! Tabela linda: {b} para {a}, e ele guarda!', 'GOL! Cruzamento de {b}, cabeçada de {a}!'],
    def: ['{a} chuta colocado e {g} voa para salvar!', 'Defesaça de {g} no chute de {a}!', '{a} bate cruzado, {g} espalma!'], trave: ['NA TRAVE! {a} quase faz!', '{a} acerta o travessão!'],
    fora: ['{a} chuta por cima.', '{a} teve a chance e mandou para fora.', 'Bola de {b} para {a}, que pega mal nela.'], calma: ['O jogo fica preso no meio.', 'As duas equipes se estudam.', 'Muita marcação, pouco espaço.', 'A torcida pede mais velocidade.'],
    am: ['Cartão amarelo para {a}.', '{a} chega atrasado e leva amarelo.'], vm: ['VERMELHO! {a} está expulso!'], les: ['{a} sente a coxa e não consegue continuar.']
  };
  const diz = (k, o) => vai(FALA[k]).replace('{A}', String(o.a || '').toUpperCase()).replace(/\{(\w)\}/g, (_, q) => o[q] || '');
  const curto = n => { const p = String(n).split(' '); return p.length > 1 && p[0].length + p[1].length > 13 ? p[p.length - 1] : p.slice(0, 2).join(' '); };
  function jogo(C) {
    const f = K().nextFixture(C); if (!f) return null; const T = C.tec, eu = f.home === C.clubId ? 0 : 1;
    const monta = (id, meu) => { const x = K().tecTime(C, id), F = C.clubs[id].f || '4-3-3', us = new Set(x.rows); return { id, nome: K().clubById(C, id).name, f: meu ? T.f : F, slots: x.slots, ment: meu ? T.ment : 2, est: meu ? T.est : vai(['equilibrado', 'posse', 'pressao', 'contra', 'direto', 'equilibrado']), subs: 5,
      L: x.rows.map((r, i) => novo(C, r, x.slots[i], meu, 0)), B: C.sq[id].filter(r => !us.has(r) && !(meu && C.out[r[0]])).sort((a, b) => b[5] - a[5]).filter((r, i, A) => pos(r) !== 'GK' || A.findIndex(q => pos(q) === 'GK') === i).slice(0, 12).map(r => novo(C, r, pos(r), meu, 0)), fora: [], bonus: { A: 0, D: 0 }, gritos: 0, st: { ch: 0, al: 0, xg: 0, pos: 50 } }; };
    const J = { C, f, eu, min: 0, sc: [0, 0], t: [monta(f.home, eu === 0), monta(f.away, eu === 1)], ev: [], fim: false, meio: false, imp: 1, grito: null, cd: 0, falou: false }; const M = J.t[eu];
    if (T.foco === 'ataque') M.bonus.A += 1.6; if (T.foco === 'defesa') M.bonus.D += 1.6; M.bonus.A += (T.moral - 60) * .035; M.bonus.D += (T.moral - 60) * .035; J.t[0].bonus.A += .9; J.t[0].bonus.D += .5; return J;
  }
  function novo(C, r, sl, meu, de) { return { id: r[0], r, nome: curto(r[1]), num: r[2], pos: pos(r), sl, en: meu ? en(C, r[0]) : 88 + R() * 12, de, g: 0, as: 0, am: 0, vm: 0, ch: 0, al: 0, nt: 6.3, meu }; }
  const vale = p => p.r[5] * K().encaixe(p.sl, p.pos) * (p.en > 70 ? 1 : 1 - (70 - p.en) * .0038);
  function forca(t) { let A = 0, a = 0, D = 0, d = 0; for (const p of t.L) { const v = vale(p), l = linhas[p.sl]; const wa = l === 'A' ? 1 : l === 'M' ? .6 : l === 'D' ? .12 : 0, wd = l === 'G' ? 1.5 : l === 'D' ? 1 : l === 'M' ? .5 : .1; A += v * wa; a += wa; D += v * wd; d += wd; } const falta = 11 - t.L.length; t.A = A / (a || 1) + t.bonus.A - falta * 4; t.D = D / (d || 1) + t.bonus.D - falta * 4.5; }
  const peso = (L, w) => { const s = L.reduce((q, p) => q + w(p), 0); let u = R() * s; for (const p of L) { u -= w(p); if (u <= 0) return p; } return L[L.length - 1]; };
  const GW = { GK: 0, CB: 1.3, LB: .9, RB: .9, CDM: 1.3, CM: 2.4, CAM: 5, LM: 3.6, RM: 3.6, LW: 6, RW: 6, ST: 11 }, AW = { GK: .1, CB: .6, LB: 3, RB: 3, CDM: 2, CM: 4.5, CAM: 7, LM: 6, RM: 6, LW: 6, RW: 6, ST: 4 };
  function troca(J, ti, sai, entra) { const t = J.t[ti], i = t.L.findIndex(p => p.id === sai), k = t.B.findIndex(p => p.id === entra); if (i < 0 || k < 0 || t.subs <= 0) return false; const a = t.L[i], b = t.B[k]; b.sl = a.sl; b.de = J.min; a.ate = J.min; t.L[i] = b; t.B.splice(k, 1); t.fora.push(a); t.subs--; J.ev.push({ m: J.min, k: 'sub', ti, x: `Sai ${a.nome}, entra ${b.nome}.` }); return true; }
  function tick(J) { // um minuto
    if (J.fim) return []; const n0 = J.ev.length; J.min++; const min = J.min, A = J.t;
    A.forEach((t, i) => { const pr = t.est === 'pressao' ? 1.45 : t.est === 'posse' ? .85 : 1; t.L.forEach(p => { p.en = Math.max(20, p.en - (p.sl === 'GK' ? .06 : .3) * pr * (1.35 - (p.r[4] < 30 ? .1 : 0)) * (.9 + R() * .2)); });
      if (i !== J.eu || J.aux) { const dif = J.sc[i] - J.sc[1 - i]; if (i !== J.eu) t.ment = min > 75 ? (dif < 0 ? 4 : dif > 0 ? 1 : 2) : min > 58 && dif < 0 ? 3 : 2; if (min > 57 && t.subs > 1 && R() < .07) { const s = t.L.filter(p => p.sl !== 'GK').sort((a, b) => a.en - b.en)[0], e = t.B.filter(p => p.pos !== 'GK').sort((a, b) => K().encaixe(s.sl, b.pos) * b.r[5] - K().encaixe(s.sl, a.pos) * a.r[5])[0]; if (s && e) troca(J, i, s.id, e.id); } } forca(t); });
    if (J.grito && J.grito.ate <= min) { A[J.eu].bonus.A -= J.grito.A; A[J.eu].bonus.D -= J.grito.D; J.grito = null; }
    const dm = A[0].A + A[0].D - A[1].A - A[1].D, ps = [A[0], A[1]].map(t => t.est === 'posse' ? 6 : t.est === 'contra' ? -6 : t.est === 'direto' ? -4 : 0); A[0].st.pos = clamp(50 + dm * .7 + ps[0] - ps[1], 26, 74); A[1].st.pos = 100 - A[0].st.pos;
    const o = R() < .5 ? [0, 1] : [1, 0]; let houve = false;
    for (const i of o) { const t = A[i], z = A[1 - i], me = [.62, .82, 1, 1.24, 1.5][t.ment], ab = [.66, .84, 1, 1.17, 1.48][z.ment], alto = t.L.find(p => p.sl === 'ST');
      let k = .118 * Math.exp(11 * Math.tanh((t.A - z.D) / 11) * .058) * me * ab; if (t.est === 'pressao') k *= 1.13; if (z.est === 'pressao' && t.est === 'contra') k *= 1.2; if (t.est === 'contra') k *= z.ment > 2 ? 1.28 : .92; if (t.est === 'posse') k *= .92; if (z.est === 'posse') k *= .88; if (t.est === 'direto') k *= alto && alto.r[8] >= 185 ? 1.13 : .93;
      if (R() < k && !houve) { houve = true; const a = peso(t.L, p => GW[p.sl] * Math.exp((p.r[5] - 65) * .035)), b = R() < .7 ? peso(t.L.filter(p => p !== a), p => AW[p.sl]) : null, g = z.L.find(p => p.sl === 'GK') || z.L[0], xg = clamp(.055 + R() * R() * .42 + (t.est === 'contra' ? .02 : 0), .03, .6), q = clamp(xg * Math.exp((vale(a) - vale(g)) * .02), .02, .75), u = R(); t.st.ch++; t.st.xg += xg; a.ch++;
        const N = { a: a.nome, b: b ? b.nome : t.nome, g: g.nome }; let e;
        if (u < q) { J.sc[i]++; a.g++; a.al++; t.st.al++; if (b) b.as++; a.nt += 1.1; if (b) b.nt += .7; g.nt -= .35; t.L.forEach(p => { p.nt += .1; }); z.L.forEach(p => { p.nt -= .1; }); e = { k: 'gol', x: diz(b ? 'golp' : 'gol', N), a: a.id, b: b && b.id }; }
        else if (u < q + .3) { t.st.al++; a.al++; a.nt += .08; g.nt += .22; e = { k: 'def', x: diz('def', N), a: a.id }; } else if (u < q + .345) e = { k: 'trave', x: diz('trave', N), a: a.id }; else { a.nt -= .05; e = { k: 'fora', x: diz('fora', N), a: a.id }; } J.ev.push(Object.assign({ m: min, ti: i }, e)); }
      if (R() < .021 * (t.est === 'pressao' ? 1.35 : 1)) { const a = peso(t.L.filter(p => p.sl !== 'GK'), p => ({ D: 3, M: 2.4, A: 1 }[linhas[p.sl]] || 1)); a.am++; a.nt -= .3; if (a.am > 1 || R() < .035) { a.vm = 1; a.ate = min; a.nt -= 1.2; t.L.splice(t.L.indexOf(a), 1); t.fora.push(a); J.ev.push({ m: min, ti: i, k: 'vm', x: diz('vm', { a: a.nome }), a: a.id }); } else J.ev.push({ m: min, ti: i, k: 'am', x: diz('am', { a: a.nome }), a: a.id }); }
      if (i === J.eu) { const c = t.L.filter(p => p.sl !== 'GK').sort((x, y) => x.en - y.en)[0]; if (c && R() < .0009 + Math.max(0, 45 - c.en) * .0006) { c.les = 2 + (R() * 5 | 0); const e = t.B.filter(p => p.pos !== 'GK').sort((x, y) => K().encaixe(c.sl, y.pos) * y.r[5] - K().encaixe(c.sl, x.pos) * x.r[5])[0]; J.ev.push({ m: min, ti: i, k: 'les', x: diz('les', { a: c.nome }), a: c.id }); if (e && t.subs) troca(J, i, c.id, e.id); else { c.ate = min; t.L.splice(t.L.indexOf(c), 1); t.fora.push(c); } } } }
    if (min % 17 === 0 && J.ev.length === n0) J.ev.push({ m: min, ti: -1, k: 'calma', x: diz('calma', {}) });
    if (min === 45) { J.meio = true; J.ev.push({ m: 45, ti: -1, k: 'meio', x: 'Intervalo.' }); } if (min === 60 || min === 45) A.forEach(t => t.L.forEach(p => { p.nt += (R() - .45) * .35; })); if (min >= 90) { J.fim = true; A.forEach(t => { const i = A.indexOf(t), d = J.sc[i] - J.sc[1 - i]; t.L.forEach(p => { p.nt += d > 0 ? .35 : d < 0 ? -.3 : 0; if ('GD'.includes(linhas[p.sl]) && !J.sc[1 - i]) p.nt += .5; }); }); J.ev.push({ m: 90, ti: -1, k: 'fim', x: 'Fim de jogo.' }); }
    return J.ev.slice(n0);
  }
  // auxiliar: em jogo pulado, poupa quem está esgotado e mexe no segundo tempo
  function auxiliar(J) { J.aux = true; const M = J.t[J.eu]; for (const p of M.L.slice()) { if (p.en > 62 || p.sl === 'GK') continue; const b = M.B.filter(q => q.pos !== 'GK' && q.en > 75 && q.r[5] * K().encaixe(p.sl, q.pos) > vale(p) - 1.5).sort((x, y) => y.r[5] * K().encaixe(p.sl, y.pos) - x.r[5] * K().encaixe(p.sl, x.pos))[0]; if (!b) continue; b.sl = p.sl; M.L[M.L.indexOf(p)] = b; M.B.splice(M.B.indexOf(b), 1); M.B.push(p); } }
  const GRITOS = { calma: ['Calma, toca a bola!', 0, 1.8], vai: ['Vai para cima!', 2.2, -.7], cobra: ['Acorda, time!', 1.2, 1.2] };
  function grita(J, k) { // efeito de 8 minutos; repetir demais desgasta
    if (J.cd > J.min || J.fim) return ''; const M = J.t[J.eu], g = GRITOS[k], z = M.gritos++, q = z > 3 ? -.4 : z > 1 ? .5 : 1, dif = J.sc[J.eu] - J.sc[1 - J.eu]; let A = g[1] * q, D = g[2] * q; if (k === 'cobra') { const ok = dif < 0 || J.C.tec.moral > 70; A *= ok ? 1.3 : -.6; D *= ok ? 1.3 : -.6; } if (J.grito) { M.bonus.A -= J.grito.A; M.bonus.D -= J.grito.D; } M.bonus.A += A; M.bonus.D += D; J.grito = { A, D, ate: J.min + 8 }; J.cd = J.min + 10; return q < 0 ? 'Ninguém mais está ouvindo.' : A < 0 && k === 'cobra' ? 'O time não gostou da bronca.' : 'O time respondeu.';
  }
  function preleca(J, i) { const M = J.t[J.eu], d = J.sc[J.eu] - J.sc[1 - J.eu], T = J.C.tec, b = [d >= 0 ? 1.4 : .3, d < 0 ? 1.8 : -.9, .9][i], r = i === 1 && T.moral < 45 ? -1 : 1; J.meio = false; M.bonus.A += b * r; M.bonus.D += b * r * .8; M.L.forEach(p => { p.en = Math.min(100, p.en + (i === 2 ? 5 : 3)); }); T.moral = clamp(T.moral + (b * r > 0 ? 1.5 : -3), 0, 100); return b * r > 1 ? 'Os olhos mudaram. O time volta outro.' : b * r > 0 ? 'O grupo ouviu com atenção.' : 'Silêncio pesado no vestiário.'; }

  // ---------- depois do jogo ----------
  function fecha(C, J) {
    while (!J.fim) { J.meio = false; tick(J); } const T = C.tec, eu = J.eu, M = J.t[eu], P = [], div0 = C.clubs[C.clubId].div, dif = J.sc[eu] - J.sc[1 - eu], nv = [];
    J.t.forEach((t, ti) => t.L.concat(t.fora).forEach(p => P.push({ id: p.id, team: ti, name: p.r[1], goals: p.g, assists: p.as, yellow: p.am, red: p.vm, minutes: (p.ate || 90) - p.de, rating: Math.round(clamp(p.nt, 3, 10) * 10) / 10, sl: p.sl, meu: ti === eu })));
    const forca0 = K().tecTime(C, J.t[1 - eu].id).avg - K().tecTime(C, C.clubId).avg, craque = P.slice().sort((a, b) => b.rating - a.rating)[0];
    const rep = K().applyResult(C, J.f, { score: J.sc.slice(), players: P, user: null, events: [], stats: [{}, {}] }); C.offers = []; C.talks = []; C.news = C.news.filter(n => !/Técnico|^-/.test(n.title)); C.user.injury = { name: 'Técnico', until: '2999-12-31' }; C.user.age = 25; C.contract.until = 2999;
    const v = rep.shootout ? (rep.shootout[eu] > rep.shootout[1 - eu] ? 1 : -1) : Math.sign(dif); T[v > 0 ? 'v' : v ? 'd' : 'e']++; T.ult.push(v > 0 ? 'V' : v ? 'D' : 'E'); if (T.ult.length > 6) T.ult.shift();
    const nx = K().nextFixture(C), gap = nx ? clamp((new Date(nx.date) - new Date(J.f.date)) / 864e5, 2, 21) : 10, rec = gap * (T.foco === 'descanso' ? 12 : 8.4), jogou = {}; M.L.concat(M.fora).forEach(p => { jogou[p.id] = p; T.en[p.id] = p.en; const q = T.nt[p.id] = T.nt[p.id] || [0, 0]; q[0] += Math.round(p.nt * 10) / 10; q[1]++; if (p.vm) C.out[p.id] = ['S', 1]; if (p.les) C.out[p.id] = ['L', p.les]; });
    for (const r of elenco(C)) { T.en[r[0]] = clamp(Math.round(en(C, r[0]) + rec), 0, 100); const jv = r[4] <= 22, ch = (jogou[r[0]] ? .05 : .012) * (jv ? (T.foco === 'base' ? 2.4 : 1.2) : r[4] < 27 ? .35 : 0); if (r[5] < r[6] && R() < ch) { r[5]++; nv.push(r[1]); } }
    for (const id in T.en) if (!linha(C, id)) { delete T.en[id]; delete T.nt[id]; }
    const ex = v - clamp(-forca0 * .09, -.7, .7); T.moral = clamp(T.moral + v * 5 + (T.foco === 'descanso' ? 2 : 0) - (T.moral - 58) * .06, 5, 100); T.torc = clamp(T.torc + ex * 4 + (dif > 2 ? 2 : dif < -2 ? -3 : 0) - (T.torc - 50) * .02, 0, 100);
    const tb = tabela(C), pq = tb.eu && tb.n > 3 ? clamp((T.meta.p - tb.eu) * .35, -2.4, 1.6) : 0; T.dir = clamp(T.dir + ex * 2.6 + pq - (T.dir - 55) * .015, 0, 100); const renda = mil((2e4 + C.clubs[C.clubId].rep * 4.5e3) * (div0 === 'A' || /ING$|ESP$/.test(div0) ? 3 : div0 === 'B' ? 1.5 : 1) * (eu ? .4 : 1) * (.7 + T.torc / 160)); T.cx += renda;
    K().sujou(C); C.week = C.week || 1; const out = { rep, dif, v, craque, P: P.filter(p => p.meu).sort((a, b) => b.rating - a.rating), renda, novos: nv, demitido: false, fimAno: null };
    if (rep.seasonEnd) out.fimAno = ano(C, rep.seasonEnd); else if (T.dir < 18) { out.demitido = true; T.rec = convites(C, -1); } else if (!T.caso && R() < .42) T.caso = caso(C, out);
    T.xi = (T.xi || []).map(id => linha(C, id) ? id : null); return out;
  }
  function tabela(C) { const L = K().table(C), i = L.findIndex(r => (r.clubId || r.id) === C.clubId), r = L[i] || {}; return { L, eu: i + 1, n: r.p || r.played || r.games || 0 }; }
  function ano(C, e) {
    const T = C.tec, me = e.clubId, tit = Object.keys(e.champions).filter(k => e.champions[k] === me).map(k => DIVN(k) || { CUP: 'Copa do Brasil', UF: 'Estadual', LIB: 'Libertadores', SUL: 'Sul-Americana' }[k] || k), ps = e.position || 99, ok = !e.relegated && (e.champion || e.promoted || ps <= T.meta.p);
    T.hist.push({ ano: e.season, clube: K().clubById(C, me).name, div: e.division, txt: e.label, ok }); tit.forEach(t => T.tit.push([e.season, t])); T.dir = clamp(T.dir + (ok ? 18 : -22) + tit.length * 10, 0, 100); const fora = T.dir < 22, r = { ok, label: e.label, tit, sobe: e.promoted, cai: e.relegated, meta: T.meta.t, demitido: fora, ano: e.season };
    noticia(C, tit.length ? `${T.nome} comemora: ${tit[0]}` : ok ? 'Meta cumprida' : 'Temporada abaixo do esperado', e.label); T.rec = convites(C, fora ? -1 : ok ? 1 : 0); if (!fora) { T.meta = meta(C); T.en = {}; T.nt = {}; T.cx += mil(K().tecTime(C, C.clubId).rows.reduce((s, q) => s + K().valor(q[5], q[4]), 0) * (ok ? .055 : .03)); } T.caso = null; return r;
  }
  const temJogo = (C, id) => { const m = C.clubId; C.clubId = id; try { return !!K().nextFixture(C); } finally { C.clubId = m; } };
  function convites(C, s) { // s: 1 clubes maiores, -1 menores (demissão), 0 nenhum
    if (!s) return []; const rp = C.clubs[C.clubId].rep, L = Object.keys(C.clubs).filter(id => id !== C.clubId && K().clubDiv(id) && !/^(SEL|INT)$/.test(C.clubs[id].div) && (s > 0 ? C.clubs[id].rep > rp + 2 && C.clubs[id].rep < rp + 16 : C.clubs[id].rep < rp && C.clubs[id].rep > rp - 22)), o = [], br = id => 'ABCD'.includes(C.clubs[id].div), ca = L.filter(id => br(id) === br(C.clubId)), fo = L.filter(id => br(id) !== br(C.clubId)); while ((ca.length || fo.length) && o.length < (s > 0 ? 2 : 3)) { const q = ca.length && (R() < .75 || !fo.length) ? ca : fo, x = q.splice(R() * q.length | 0, 1)[0]; if (temJogo(C, x)) o.push(x); } return o;
  }
  function muda(C, id) { K().tecMuda(C, id); C.tec.rec = []; C.tec.caso = null; assume(C); noticia(C, `${C.tec.nome} assume o ${K().clubById(C, id).name}`, `Missão da diretoria: ${C.tec.meta.t.toLowerCase()}.`); }

  // ---------- mercado ----------
  const janela = C => K().windowInfoDe(C);
  function preco(C, r, id) { const x = K().tecTime(C, id).rows.includes(r); return mil(K().valor(r[5], r[4]) * (x ? 1.45 : 1.1)); }
  function alvos(C, q) { // q: {pos, teto}
    const me = C.clubId, br = 'ABCD'.includes(C.clubs[me].div), md = K().tecTime(C, me).avg, rp = C.clubs[me].rep, o = [], pi = K().POSITIONS.indexOf(q.pos);
    for (const id in C.sq) { const c = C.clubs[id]; if (id === me || !c || !K().clubDiv(id) || 'ABCD'.includes(c.div) !== br || C.sq[id].length < 19) continue; for (const r of C.sq[id]) { if (r[3] !== pi || r[0] === 'riv' || r[5] < md - 9) continue; const p = preco(C, r, id); if (p > C.tec.cx * 1.6 && q.teto) continue; o.push({ id: r[0], r, clube: id, preco: p, quer: r[5] <= md + 5 || c.rep <= rp + 7 }); } }
    return o.sort((a, b) => (b.quer - a.quer) || b.r[5] - a.r[5]).slice(0, 40);
  }
  function compra(C, id) {
    if (!janela(C).open) return 'A janela está fechada.'; if (elenco(C).length >= 34) return 'O elenco está cheio. Venda alguém antes.'; let de, r; for (const c in C.sq) { r = C.sq[c].find(x => x[0] === id); if (r) { de = c; break; } } if (!r || de === C.clubId) return 'Esse jogador não está mais disponível.'; const p = preco(C, r, de); if (p > C.tec.cx) return 'Não há dinheiro em caixa.'; if (!(r[5] <= K().tecTime(C, C.clubId).avg + 5 || C.clubs[de].rep <= C.clubs[C.clubId].rep + 7)) return `${r[1]} não quer dar esse passo agora.`;
    C.tec.cx -= p; C.sq[de] = C.sq[de].filter(x => x !== r); const us = new Set(elenco(C).map(x => x[2])); if (us.has(r[2])) for (let n = 2; n < 99; n++) if (!us.has(n)) { r[2] = n; break; } elenco(C).push(r); C.tec.torc = clamp(C.tec.torc + (r[5] > K().tecTime(C, C.clubId).avg ? 4 : 1), 0, 100); K().sujou(C); noticia(C, `${r[1]} é reforço`, `Veio do ${K().clubById(C, de).name}.`); return '';
  }
  const venda = (C, r) => mil(K().valor(r[5], r[4]) * .85);
  function vende(C, id) {
    if (!janela(C).open) return 'A janela está fechada.'; const r = linha(C, id); if (!r) return 'Jogador não encontrado.'; if (elenco(C).length <= 18) return 'O elenco ficaria curto demais.'; if (pos(r) === 'GK' && elenco(C).filter(x => pos(x) === 'GK').length < 2) return 'Você precisa de pelo menos um goleiro.';
    const L = Object.keys(C.clubs).filter(c => c !== C.clubId && K().clubDiv(c) && 'ABCD'.includes(C.clubs[c].div) === 'ABCD'.includes(C.clubs[C.clubId].div) && C.sq[c].length < 32 && Math.abs(K().tecTime(C, c).avg - r[5]) < 9), d = vai(L) || Object.keys(C.clubs).find(c => c !== C.clubId && K().clubDiv(c)), tit = C.tec.xi.includes(id); C.tec.cx += venda(C, r); C.sq[C.clubId] = elenco(C).filter(x => x !== r); C.sq[d].push(r); const us = new Set(C.sq[d].filter(x => x !== r).map(x => x[2])); if (us.has(r[2])) for (let n = 2; n < 99; n++) if (!us.has(n)) { r[2] = n; break; } if (tit) { C.tec.torc = clamp(C.tec.torc - 5, 0, 100); C.tec.moral = clamp(C.tec.moral - 3, 0, 100); } C.tec.xi = C.tec.xi.map(x => x === id ? null : x); K().sujou(C); noticia(C, `${r[1]} deixa o clube`, `Vai para o ${K().clubById(C, d).name}.`); return '';
  }

  // ---------- situações da sala do técnico ----------
  const CASOS = [
    { k: 'banco', p: (C, x) => elenco(C).filter(r => !x.has(r[0]) && r[4] < 33).sort((a, b) => b[5] - a[5])[0], t: n => `${n} bate na sua porta: “Professor, treino bem toda semana. Quando vou jogar?”`, o: [['Prometer uma chance no próximo jogo', { moral: 3 }, 'Ele saiu sorrindo. O grupo viu que você ouve.'], ['Pedir paciência e explicar o que falta', { moral: 1, dir: 1 }, 'Não era o que ele queria, mas ele respeitou.'], ['Dizer que quem escala é você', { moral: -5, dir: 2 }, 'A porta bateu. O vestiário inteiro ouviu.']] },
    { k: 'noite', p: (C, x) => elenco(C).filter(r => x.has(r[0]) && r[4] < 29)[R() * 5 | 0], t: n => `Uma foto de ${n} numa festa, às três da manhã, circula na internet.`, o: [['Multar e encerrar o assunto', { dir: 3, moral: -2 }, 'A diretoria gostou da firmeza.'], ['Conversar a sós', { moral: 4, torc: -2 }, 'Ele prometeu responder em campo.'], ['Defender o jogador na entrevista', { moral: 5, dir: -4 }, 'O vestiário fechou com você. A diretoria, nem tanto.']] },
    { k: 'estrela', p: (C, x) => elenco(C).filter(r => x.has(r[0])).sort((a, b) => b[5] - a[5])[0], t: n => `O empresário de ${n} avisa: um clube maior perguntou o preço.`, o: [['“Ele não sai.”', { torc: 4, dir: 1 }, 'A torcida comemorou nas redes.'], ['“Todo jogador tem preço.”', { cx: 1, torc: -4 }, 'Um adiantamento entrou no caixa. A torcida desconfiou.'], ['Pedir ao jogador que decida', { moral: 2, torc: 1 }, 'Ele preferiu ficar e agradeceu a honestidade.']] },
    { k: 'base', p: C => elenco(C).filter(r => r[4] <= 20).sort((a, b) => b[6] - a[6])[0], t: n => `O treinador da base insiste: “${n} está pronto. Dá uma olhada nele.”`, o: [['Subir para os treinos principais', { jovem: 2 }, 'O garoto não dormiu de alegria. E evoluiu.'], ['Manter na base por enquanto', { dir: 1 }, 'Sem pressa. A hora dele chega.']] },
    { k: 'imprensa', p: () => null, t: () => 'Coletiva: “Professor, a torcida reclama que o time joga feio. O senhor concorda?”', o: [['“Bonito é ganhar.”', { torc: -2, moral: 3 }, 'A frase virou camiseta.'], ['“Eles têm razão. Vamos melhorar.”', { torc: 5, dir: -1 }, 'A arquibancada gostou da humildade.'], ['“Próxima pergunta.”', { torc: -4, dir: -1 }, 'O clima na sala congelou.']] },
    { k: 'gramado', p: () => null, t: () => 'O gerente pergunta: usar a verba do mês em um centro de recuperação ou em bichos pela próxima vitória?', o: [['Centro de recuperação', { folego: 8 }, 'As pernas agradecem.'], ['Bicho pela vitória', { moral: 6 }, 'O treino de hoje teve carrinho até no aquecimento.'], ['Guardar o dinheiro', { cx: 1 }, 'O financeiro mandou flores.']] },
    { k: 'capitao', p: (C, x) => elenco(C).filter(r => x.has(r[0])).sort((a, b) => b[4] - a[4])[0], t: n => `${n}, o mais velho do grupo, pede a palavra: “O pessoal está cansado, professor.”`, o: [['Dar um dia de folga', { folego: 7, moral: 3, dir: -2 }, 'Churrasco na casa do capitão. Todo mundo foi.'], ['Treino leve e vídeo', { folego: 4 }, 'Meio-termo justo.'], ['Dobrar o treino', { moral: -6, dir: 2 }, 'Ninguém reclamou. Ninguém falou nada, aliás.']] },
    { k: 'sofreu', se: C => C.tec.ult.slice(-3).join('') === 'DDD', p: () => null, t: () => 'Três derrotas seguidas. Há um protesto no portão do CT, e querem falar com você.', o: [['Descer e conversar', { torc: 9, moral: 2 }, 'Vinte minutos de gritos, dois de aplausos.'], ['Mandar o capitão', { torc: 3, moral: -2 }, 'Ele voltou suado e calado.'], ['Sair pelos fundos', { torc: -9, dir: -3 }, 'Alguém filmou.']] },
    { k: 'embalado', se: C => C.tec.ult.slice(-4).join('') === 'VVVV', p: () => null, t: () => 'Quatro vitórias seguidas. O elenco quer fazer uma aposta com você: título, e você raspa o cabelo.', o: [['Aceitar a aposta', { moral: 8, torc: 4 }, 'A máquina de cortar já está no armário, com o seu nome.'], ['Pedir pé no chão', { dir: 3, moral: 1 }, 'Eles riram. Mas ouviram.']] }];
  function caso(C) { const x = new Set(C.tec.xi), L = CASOS.filter(q => (!q.se || q.se(C)) && q.k !== C.tec.ucaso), e = L.filter(q => q.se), q = e.length ? vai(e) : vai(L); if (!q) return null; const p = q.p(C, x); if (!p && !/imprensa|gramado|sofreu|embalado/.test(q.k)) return null; C.tec.ucaso = q.k; return { k: q.k, id: p ? p[0] : null, t: q.t(p ? p[1] : ''), o: q.o.map(o => o[0]) }; }
  function resolve(C, i) {
    const T = C.tec, q = T.caso, o = q && CASOS.find(x => x.k === q.k).o[i]; if (!o) return null; const e = o[1], out = []; T.caso = null; [['moral', 'Ânimo'], ['torc', 'Torcida'], ['dir', 'Diretoria']].forEach(([k, l]) => { if (e[k]) { T[k] = clamp(T[k] + e[k], 0, 100); out.push([l, e[k]]); } });
    if (e.cx) { const v = mil(T.cx * .06 + 1e5); T.cx += v; out.push(['Caixa', 1]); } if (e.folego) { for (const r of elenco(C)) T.en[r[0]] = clamp(en(C, r[0]) + e.folego, 0, 100); out.push(['Fôlego', e.folego]); } if (e.jovem) { const r = linha(C, q.id); if (r) { r[5] = Math.min(r[6], r[5] + e.jovem); K().sujou(C); out.push([r[1], e.jovem]); } } return { x: o[2], ef: out };
  }
  function poe(C, slot, id) { const T = C.tec, x = K().tecTime(C, C.clubId).rows.map(r => r[0]), j = x.indexOf(id), a = x[slot]; if (C.out[id]) return 'Ele está fora do próximo jogo.'; x[slot] = id; if (j >= 0) x[j] = a; T.xi = x; K().sujou(C); return ''; }
  function forma(C, f) { const T = C.tec, S = K().formas()[f]; if (!S) return; const v = K().tecTime(C, C.clubId).rows.slice(), n = new Array(11).fill(null), us = new Set(), P = []; T.f = f; S.forEach((sl, i) => v.forEach((r, j) => P.push([r[5] * K().encaixe(sl, pos(r)), i, j]))); P.sort((a, b) => b[0] - a[0]); for (const [, i, j] of P) if (!n[i] && !us.has(j)) { n[i] = v[j][0]; us.add(j); } T.xi = n; K().sujou(C); }
  const melhor = C => { C.tec.xi = []; K().sujou(C); C.tec.xi = K().tecTime(C, C.clubId).rows.map(r => r[0]); K().sujou(C); };
  const A = { nova, jogo, auxiliar, tick, troca, grita, preleca, fecha, tabela, muda, alvos, compra, vende, venda, preco, janela, resolve, poe, forma, melhor, en, pos, elenco, linha, curto, ESTILO, MENT, FOCO, GRITOS }; W.Tecnico = A; if (typeof module !== 'undefined' && module.exports) module.exports = A;
})();
