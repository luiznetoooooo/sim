/* Modo Treinador: a parte comercial do clube. Ingresso por setor, planos de sócio, patrocínio por espaço (com marca na camisa e nome do estádio),
 * loja, bar, shows, aplicação do caixa, antecipação de TV e sócio investidor. Tudo passa pela torcida, pelo gramado e pelo caixa.
 * Estado em C.tec.fin.co. Calibrado para render o mesmo que antes se ninguém mexer em nada; o ganho (ou a perda) vem das escolhas. */
(function () {
  'use strict';
  const W = typeof window !== 'undefined' ? window : globalThis, G = W.Gestor, { K, R, clamp, vai, ri, h01, arred, elenco, ficha, clube, soma, difd, din, recado, mexe } = G;
  Object.assign(G.REC, { dia: 'Bar e estacionamento', show: 'Shows e eventos', aplic: 'Rendimento do caixa', inv: 'Sócio investidor' });
  Object.assign(G.DES, { mkt: 'Marketing e campanhas', soc: 'Benefícios do sócio', multa: 'Multas e rescisões' });
  const nm = v => Math.round(v).toLocaleString('pt-BR'), pc = v => Math.round(v * 100) + '%';

  /* ---------- estado ---------- */
  const SET = { pop: ['Popular', .38, .5, 1.5], arq: ['Arquibancada', .4, .95, 1.2], cad: ['Cadeiras', .19, 1.9, 1], cam: ['Camarotes', .03, 6, .8] }; // nome, fatia dos lugares, preço em relação à referência, sensibilidade
  const PLANO = { b: ['Arquiba', .45, .62, 'Desconto e fila própria'], p: ['Camisa 12', 1, .3, 'Prioridade e brindes'], o: ['Eterno', 2.6, .08, 'Lugar garantido e visita ao vestiário'] };
  function co(C) {
    const F = C.tec.fin; if (F.co) return F.co;
    const m = F.ing || 1, o = F.co = { set: { pop: m, arq: m, cad: m, cam: m }, cl: 1.2, ps: { b: 1, p: 1, o: 1 }, soc: {}, des: 20, camp: null, loja: 1, prod: 1, lanc: null, bar: 1, gra: 88, apl: 0, ult: null };
    for (const k in PLANO) o.soc[k] = Math.round((F.soc || 500) * PLANO[k][2]);
    if (!F.pat.some(p => p.s === 'placas')) F.pat.push(marca(C, 'placas', 1, 0)); F.pat.forEach(p => { if (!MARCA[p.n]) p.n = p.n || 'Marca local'; }); return o;
  }

  /* ---------- ingresso e público ---------- */
  const RICO = { ING: 3.4, ESP: 3.2, ITA: 3, GER: 2.9, FRA: 2.7, POR: 1.7, NED: 2.3, ARG: .75 };
  function tick(C) { const d = C.clubs[C.clubId].div, b = Math.round((9 + Math.pow(C.clubs[C.clubId].rep / 20, 2.35)) * (RICO[d.slice(0, 3)] || 1) * (d.length > 3 ? .72 : 1)), o = co(C), md = Object.keys(SET).reduce((s, k) => s + o.set[k] * SET[k][1] * SET[k][2], 0) / 1.111; return { base: b, preco: Math.round(b * md), soc: Math.round(b * .62), md }; }
  const preco = (C, k, gr) => Math.max(1, Math.round(tick(C).base * SET[k][2] * co(C).set[k] * (gr ? co(C).cl : 1)));
  const LOT = { B: .8, C: .55, D: .42, ITA2: .55, GER2: .85, FRA2: .55, POR2: .45, NED: .82, NED2: .7, ARG: .66, ARG2: .7 }; // quanto a divisão enche estádio
  const grande = (C, fx) => { const r = fx.home === C.clubId ? fx.away : fx.home, a = C.clubs[r], e = C.clubs[C.clubId]; return ['LIB', 'SUL', 'UCL', 'UEL', 'UECL'].concat(K().MATA.filter(k => k !== 'UF')).includes(fx.comp) || !!a && a.rep >= e.rep + 6 || !!a && a.rep >= 60 && (clube(C, r) || {}).uf && (clube(C, r) || {}).uf === clube(C).uf; };
  function setores(C, fx) { // quantos vão a cada setor
    const T = C.tec, F = T.fin, o = co(C), rp = C.clubs[C.clubId].rep, av = C.clubs[fx.away] ? C.clubs[fx.away].rep : 50, gr = grande(C, fx), cap = F.cap;
    const dem = Math.pow(rp / 10, 2.15) * 340 * (1 + (av - rp) * .006) * (fx.comp === 'UF' ? .55 : gr ? 1.25 : 1) * (.55 + T.torc * .009) * (.9 + F.inst.gram * .012) * (1 + o.des * .0012) * (LOT[C.clubs[C.clubId].div] || 1), L = {}; let sobra = 0;
    for (const k of ['cam', 'cad', 'arq', 'pop']) { const S = SET[k], m = o.set[k] * (gr ? 1 + (o.cl - 1) * .6 : 1), q = dem * S[1] * Math.pow(m, -S[3]) + sobra * .5, lug = cap * S[1]; L[k] = Math.min(q, lug * .985); sobra = Math.max(0, q - lug); } return L;
  }
  function publico(C, fx, casa) {
    const cp = casa ? C.tec.fin.cap : (clube(C, fx.home) || {}).capacity || 12000, lu = .92 + R() * .16; if (!casa) { const rp = C.clubs[fx.home] ? C.clubs[fx.home].rep : 50, av = C.clubs[fx.away] ? C.clubs[fx.away].rep : 50; return Math.round(clamp(Math.pow(rp / 10, 2.15) * 340 * (1 + (av - rp) * .006) * (fx.comp === 'UF' ? .55 : 1.05) * (.85 + R() * .2) * lu * (LOT[(C.clubs[fx.home] || {}).div] || 1), Math.min(300, cp), cp * .985)); }
    const L = setores(C, fx), t = Object.values(L).reduce((a, b) => a + b, 0) * lu; return Math.round(clamp(t, Math.min(300, cp), cp * .985));
  }
  function bilheteria(C, fx, pub) {
    const o = co(C), F = C.tec.fin, L = setores(C, fx), t = Object.values(L).reduce((a, b) => a + b, 0) || 1, gr = grande(C, fx), q = pub / t, soc = F.soc, usa = clamp(soc * .55 / Math.max(1, pub), 0, .6), dsc = 1 - o.des / 100 * usa; let v = 0;
    for (const k in L) v += L[k] * q * preco(C, k, gr); v = Math.round(v * .67 * dsc); G.lanca(C, 'bilh', v, 1);
    const cons = Math.pow(o.bar, -.9), b = Math.round(pub * tick(C).base * .13 * o.bar * cons * (.8 + F.inst.gram * .02)); G.lanca(C, 'dia', b, 1); if (o.bar > 1.5) mexe(C, { torc: -.5 });
    G.lanca(C, 'viagem', arred(v * .16 + F.mk * .012)); // segurança, arbitragem, energia e limpeza
    o.ult = { c: L.cam / (F.cap * .03), d: L.cad / (F.cap * .19), a: L.arq / (F.cap * .4), p: L.pop / (F.cap * .38), pub, v: v + b, adv: fx.away, gr }; o.gra = clamp(o.gra - 3.5, 0, 100);
    if (o.gra < 55) { const k = (55 - o.gra) * .12; for (const r of elenco(C)) if (C.tec.en[r[0]] != null && R() < .5) C.tec.en[r[0]] = clamp(C.tec.en[r[0]] - k, 0, 100); }
    return v + b;
  }

  /* ---------- sócio-torcedor ---------- */
  const fans = C => Math.pow(C.clubs[C.clubId].rep / 10, 3.05) * (C.tec.fin.cap > 30000 ? 42 : 28) * (.5 + C.tec.torc * .01), precoSoc = (C, k) => Math.max(1, Math.round(tick(C).soc * PLANO[k][1] * co(C).ps[k]));
  const alvoSoc = (C, k) => { const o = co(C), d = (1 + (o.des - 20) * (k === 'o' ? .001 : .009)) * (o.camp ? 1.28 : 1); return fans(C) * PLANO[k][2] * Math.pow(o.ps[k], -1.35) * d; };
  const rendaSoc = C => { const o = co(C); let v = 0; for (const k in PLANO) v += o.soc[k] * precoSoc(C, k); return v * 1.27; };
  function campanha(C) { const o = co(C), F = C.tec.fin, v = custoCamp(C); if (o.camp) return 'Já existe uma campanha no ar.'; if (F.cx < v) return 'Falta dinheiro em caixa para a campanha.'; G.lanca(C, 'mkt', v); o.camp = soma(C.tec.hoje, 75); return ''; }
  const custoCamp = C => arred(C.tec.fin.mk / .57 * .05);

  /* ---------- patrocínio ---------- */
  const SLOT = { master: ['Peito da camisa', .12], costas: ['Costas', .03], manga: ['Manga', .035], calcao: ['Calção', .011], forn: ['Fornecedor de material', .055], treino: ['Camisa de treino', .012], placas: ['Placas do campo', .018], nome: ['Nome do estádio', .045] };
  // ramo, o que a torcida acha (-3 a 3), quanto paga a mais, reputação mínima
  const MARCA = { 'Banco Aurora': ['Banco', 1, 1, 55], 'Viva Seguros': ['Seguros', 1, .96, 40], 'Rota Combustíveis': ['Combustível', 0, 1.02, 45], 'Nativa Telecom': ['Telefonia', 0, 1.05, 60], 'Casa Forte Construtora': ['Construção', 0, .98, 30], 'Lume Energia': ['Energia', 1, 1, 45], 'Apoio Crédito': ['Empréstimo', -1, 1.1, 25], 'Sol Nascente Alimentos': ['Alimentos', 2, .93, 20], 'Palpite Certo': ['Apostas', -2, 1.28, 30], 'Sorte Grande Bet': ['Apostas', -3, 1.4, 50], 'Café Serrano': ['Café', 2, .9, 10], 'Ponto Farma': ['Farmácia', 1, .97, 15], 'Trilha Pneus': ['Pneus', 0, 1, 20], 'Bem Leve Água': ['Água', 2, .9, 10], 'Doce Lar Móveis': ['Móveis', 0, 1, 10], 'Gira Transportes': ['Transporte', 0, 1, 15], 'Horizonte Aéreo': ['Viagens', 2, 1.08, 72], 'Pago Fácil': ['Pagamentos', 0, 1.08, 55], 'Maré Cervejas': ['Bebidas', 1, 1.08, 35], 'Usina Verde': ['Energia', 2, .95, 30], 'Mercado Bairro': ['Mercado', 2, .92, 10], 'Norte Veículos': ['Carros', 0, 1.05, 50], 'Clínica Vida Plena': ['Saúde', 1, .95, 15], 'Faculdade Saber': ['Educação', 2, .92, 20], Arara: ['Material', 1, 1, 10], Kanto: ['Material', 1, 1.06, 45], 'Vento Sul': ['Material', 1, .96, 10], Pulso: ['Material', 0, 1.1, 60], Raiz: ['Material', 2, .9, 10], 'Corsa Livre': ['Material', 0, 1.03, 30], Zênite: ['Material', 2, 1.18, 78] };
  const basePat = (C, s) => Math.max(C.tec.fin.mk, 1) / .57 * SLOT[s][1];
  function livresP(C, s) { const rp = C.clubs[C.clubId].rep, F = C.tec.fin, oc = F.pat.filter(p => p.s !== s), ra = oc.map(p => (MARCA[p.n] || [0])[0]); return Object.keys(MARCA).filter(n => (MARCA[n][0] === 'Material') === (s === 'forn') && MARCA[n][3] <= rp + 4 && !oc.some(p => p.n === n) && !ra.includes(MARCA[n][0])); }
  function marca(C, s, k, anos) { const L = C.tec.fin.pat ? livresP(C, s) : Object.keys(MARCA), n = vai(L.length ? L : ['Café Serrano']); return { s, n, mes: arred(basePat(C, s) * k * (MARCA[n] ? MARCA[n][2] : 1) * (.93 + R() * .14)), ate: C.season + anos, bon: 0, tp: 'fixo' }; }
  /* três propostas diferentes: curta e fixa, longa e segura, e por resultado */
  function propostasPat(C, s) { const T = C.tec, b = (.86 + T.hab.neg * .012) * (.84 + C.clubs[C.clubId].rep * .0017 + T.torc * .0006), us = [], L = []; for (const [a, k, tp, bo] of [[1, 1.06, 'fixo', 0], [3, .97, 'fixo', 0], [2, .78, 'meta', .55]]) { let m, g = 0; do m = marca(C, s, b * k, a - 1); while (us.includes(m.n) && g++ < 12); us.push(m.n); m.tp = tp; m.bon = bo ? arred(m.mes * 12 * bo) : 0; m.anos = a; m.cal = 1; L.push(m); } return L; }
  const poluida = C => ['master', 'costas', 'manga', 'calcao'].filter(s => C.tec.fin.pat.some(p => p.s === s)).length;
  function assinaPat(C, s, m) {
    const F = C.tec.fin; F.pat = F.pat.filter(x => x.s !== s).concat({ s, n: m.n, mes: m.mes, ate: C.season + m.anos - 1, bon: m.bon, tp: m.tp }); if (F.neg) { delete F.neg[s]; if (!Object.keys(F.neg).length) delete F.neg; }
    const g = MARCA[m.n] ? MARCA[m.n][1] : 0; let t = g * (s === 'master' || s === 'nome' ? 1.6 : .7) - (s === 'nome' ? 4 : 0) - (poluida(C) > 3 ? 2 : 0); if (t) mexe(C, { torc: t });
    if (s === 'nome') recado(C, { t: 'din', de: 'Marketing', as: `O estádio agora é ${nomeEstadio(C)}`, x: `As placas da fachada já mudaram. ${t < -4 ? 'Parte da torcida vaiou o novo nome e promete continuar usando o antigo.' : 'A torcida estranhou no começo, mas aceitou.'} O contrato vai até ${C.season + m.anos - 1}.` });
    return `${m.n}: ${SLOT[s][0].toLowerCase()} até ${C.season + m.anos - 1}.`;
  }
  function procura(C, s) { const F = C.tec.fin, o = co(C); o.pr = o.pr || {}; if (F.pat.some(p => p.s === s)) return 'Esse espaço já está vendido.'; if (F.neg && F.neg[s]) return 'As propostas já estão na mesa.'; if (o.pr[s] && o.pr[s] > C.tec.hoje) return 'O mercado já foi consultado neste mês. Tente de novo mais tarde.'; if (!livresP(C, s).length) return 'Nenhuma marca disponível para esse espaço.'; o.pr[s] = soma(C.tec.hoje, 30); F.neg = F.neg || {}; F.neg[s] = propostasPat(C, s); return ''; }
  function pedeMais(C, s, i) { // uma contraproposta por marca
    const F = C.tec.fin, m = F.neg && F.neg[s] && F.neg[s][i]; if (!m) return ''; if (!m.cal) return 'Essa marca já deu a resposta final.'; m.cal = 0; const k = .38 + C.tec.hab.neg * .022 + (C.tec.torc - 50) * .004, x = R(); if (x < k) { m.mes = arred(m.mes * 1.12); if (m.bon) m.bon = arred(m.bon * 1.12); return `${m.n} aceitou pagar ${din(m.mes)} por mês.`; } if (x < k + .34) return `${m.n} não sobe o valor, mas a proposta continua de pé.`; if (F.neg[s].length < 2) return `${m.n} não sobe o valor.`; F.neg[s].splice(i, 1); return `${m.n} achou caro e desistiu.`; }
  const multaPat = (C, s) => { const p = C.tec.fin.pat.find(x => x.s === s); if (!p) return 0; const rest = Math.max(1, (p.ate - C.season) * 12 + 12 - +C.tec.hoje.slice(5, 7)); return arred(p.mes * rest * .35); };
  function rompePat(C, s) { const F = C.tec.fin, v = multaPat(C, s); if (F.cx < v) return 'O caixa não cobre a multa.'; G.lanca(C, 'multa', v); F.pat = F.pat.filter(p => p.s !== s); return ''; }
  const nomeEstadio = C => { const p = C.tec.fin.pat.find(x => x.s === 'nome'), o = clube(C).stadium || 'Estádio'; return p ? 'Arena ' + p.n.replace(/ (Seguros|Combustíveis|Telecom|Construtora|Alimentos|Transportes|Móveis|Cervejas|Veículos|Água|Pneus|Crédito)$/, '') : o; };

  /* ---------- loja ---------- */
  const PROD = { .7: 'Pouca', 1: 'Média', 1.4: 'Muita' };
  const idolo = C => { const L = elenco(C).map(r => r[5]).sort((a, b) => b - a), t = L.slice(0, 11).reduce((a, b) => a + b, 0) / 11 || 60; return clamp((L[0] - t) / 40, 0, .3); };
  const procLoja = C => { const o = co(C), F = C.tec.fin; return (.6 + C.tec.torc / 120) * Math.pow(o.loja, -1.25) * (1 + idolo(C)) * (o.lanc ? 1 + o.lanc.k : 1) * (1 - (poluida(C) > 3 ? .06 : 0)); };
  const rendaLoja = C => { const o = co(C), F = C.tec.fin, q = procLoja(C), es = o.prod * 1.15, vd = Math.min(q, es), enc = Math.max(0, es - q) * .22; return F.mk / .57 * .05 * (vd * o.loja * 1.06 - enc); };
  const custoLanc = C => arred(C.tec.fin.mk / .57 * .07);
  function lanca3(C) { const o = co(C), F = C.tec.fin, v = custoLanc(C); if (o.lanc) return 'A camisa nova ainda está nas lojas.'; if (o.la === C.season) return 'Já lançamos uma camisa nesta temporada.'; if (F.cx < v) return 'Falta dinheiro em caixa para o lançamento.'; G.lanca(C, 'mkt', v); o.la = C.season; const s = R() + (C.tec.torc - 50) * .006, k = s > .8 ? 1.1 : s > .3 ? .6 : .15; o.lanc = { k, ate: soma(C.tec.hoje, 120) }; mexe(C, { torc: s > .8 ? 3 : s > .3 ? 1 : -1 }); recado(C, { t: 'din', de: 'Marketing', as: s > .8 ? 'A camisa nova esgotou no primeiro dia' : s > .3 ? 'A camisa nova foi bem recebida' : 'A camisa nova encalhou', x: s > .8 ? 'Há fila na porta da loja. As vendas devem ficar altas por quatro meses.' : s > .3 ? 'As vendas subiram e devem continuar boas nos próximos meses.' : 'A torcida fez piada com o desenho. Vendeu pouco e não deve melhorar.' }); return ''; }

  /* ---------- caixa: aplicação, TV antecipada, dívida e investidor ---------- */
  function aplica(C, v) { const o = co(C), F = C.tec.fin; if (v > 0) { if (F.cx - v < G.folha(C)) return 'Deixe ao menos uma folha salarial em caixa.'; F.cx -= v; o.apl += v; } else { v = Math.min(o.apl, -v); if (!v) return 'Não há nada aplicado.'; o.apl -= v; F.cx += v; } return ''; }
  function anteTV(C) { const o = co(C), F = C.tec.fin; if (o.tv) return 'A TV já foi antecipada.'; const v = arred(F.tv * 6 * .5 * .88); o.tv = 6; G.lanca(C, 'tv', v, 1); return `Entraram ${din(v)}. Nos próximos seis meses a TV paga metade.`; }
  function renegocia(C) { const F = C.tec.fin, o = co(C); if (!F.emp.length) return 'O clube não tem empréstimo.'; if (o.ren && o.ren > C.tec.hoje) return 'O banco só aceita renegociar uma vez por ano.'; o.ren = soma(C.tec.hoje, 365); const t = F.emp.reduce((s, e) => s + e.mes * e.q, 0) * 1.1, q = Math.min(60, Math.max(...F.emp.map(e => e.q)) + 24); F.emp = [{ n: 'Dívida renegociada', v: arred(t), mes: arred(t / q), q }]; return `Ficou em ${q} parcelas de ${din(F.emp[0].mes)}.`; }
  const valeInv = C => arred(C.tec.fin.mk * 12 / .57 * .4);
  function investidor(C) { const o = co(C), v = valeInv(C); if (o.inv) return 'O clube já tem um investidor.'; o.inv = { d: C.tec.hoje, n: vai(['Grupo Atlas', 'Fundo Cruzeiro do Norte', 'Família Andrade Lins', 'Capital Boreal']) }; G.lanca(C, 'inv', v, 1); C.tec.fin.orc.tr += arred(v * .45); mexe(C, { torc: -5, dir: -4 }); recado(C, { t: 'dir', de: o.inv.n, as: 'Agora somos sócios', x: `Entramos com ${din(v)} e ficamos com 20% do clube. Um quinto do lucro de cada ano é nosso. Queremos resultado, não desculpa.` }); return ''; }

  /* ---------- virada do mês ---------- */
  const rendaFixa = C => { const F = C.tec.fin; return F.pat.reduce((s, p) => s + p.mes, 0); };
  function rendaMes(C) {
    const T = C.tec, F = T.fin, o = co(C); F.pat.forEach(p => G.lanca(C, 'patro', p.mes, 1));
    for (const k in PLANO) { const a = alvoSoc(C, k); o.soc[k] = Math.max(20, Math.round(o.soc[k] + (a - o.soc[k]) * (a > o.soc[k] ? (o.camp ? .25 : .12) : .16))); } F.soc = o.soc.b + o.soc.p + o.soc.o;
    G.lanca(C, 'socio', arred(rendaSoc(C)), 1); G.lanca(C, 'soc', arred(rendaSoc(C) * (.03 + o.des * .002)));
    const l = arred(rendaLoja(C)); if (l > 0) G.lanca(C, 'loja', l, 1); else if (l < 0) G.lanca(C, 'mkt', -l);
    if (o.apl > 0) { const j = Math.round(o.apl * .0075); o.apl += j; G.lanca(C, 'aplic', j, 1, false); } if (o.tv) { G.lanca(C, 'multa', 0); G.lanca(C, 'tv', -arred(F.tv * .5), 1); o.tv--; }
    const t = tick(C), pop = o.set.pop, d = (1 - t.md) * 2.2 + (1 - pop) * 1.6; if (Math.abs(d) > .15) mexe(C, { torc: clamp(d, -4, 2.2) });
    if (pop > 1.35 && R() < .5) recado(C, { t: 'torc', de: 'Torcida organizada', as: 'Protesto contra o preço do ingresso', x: `O setor popular está a R$ ${preco(C, 'pop')}. A faixa de domingo dizia: "futebol não é só para quem pode pagar".`, op: [['Baixar o setor popular', 'baixaPop'], ['Manter o preço', 'mantemPop']] });
    const px = difd(T.hoje, C.season + '-12-01'); if (!o.sh && R() < .3 && F.cap > 9000 && px < 320) { const v = arred(F.mk / .57 * (.05 + R() * .06) * clamp(F.cap / 30000, .5, 1.5)); o.sh = 1; recado(C, { t: 'din', de: 'Produtora de eventos', as: `Querem alugar o estádio para ${vai(['um show de rock', 'um festival de forró', 'um show sertanejo', 'um culto', 'um show internacional'])}`, x: `Pagam ${din(v)} por uma noite. O palco vai em cima do gramado, que hoje está em ${Math.round(o.gra)}%. Ele perde uns 25 pontos e leva mais de um mês para voltar.`, para: 1, exp: soma(T.hoje, 12), op: [['Alugar', 'show', v], ['Recusar', 'semShow']] }); }
  }
  function diaComercial(C) {
    const T = C.tec, o = co(C), F = T.fin; o.gra = clamp(o.gra + .25 + F.inst.gram * .035, 0, 60 + F.inst.gram * 2); if (o.camp && o.camp <= T.hoje) { o.camp = null; recado(C, { t: 'din', de: 'Marketing', as: 'A campanha de sócios acabou', x: `Hoje são ${nm(F.soc)} sócios em dia.`, op: [['Ver os planos', 'vaPara', 'financas/socio'], ['Certo', 'ok']] }); } if (o.lanc && o.lanc.ate <= T.hoje) o.lanc = null; if (o.sh && !T.cx.some(m => !m.ok && m.op && m.op[0][1] === 'show' && !(m.exp && m.exp < T.hoje))) o.sh = 0;
  }
  Object.assign(G.ACAO, {
    baixaPop: C => { co(C).set.pop = 1; return { txt: 'O setor popular voltou ao preço justo.', ef: mexe(C, { torc: 4 }) }; }, mantemPop: C => ({ txt: 'A torcida promete voltar ao assunto.', ef: mexe(C, { torc: -3 }) }),
    show: (C, m, v) => { const o = co(C); G.lanca(C, 'show', v, 1); o.gra = clamp(o.gra - 25, 0, 100); o.sh = 0; return { txt: `Entraram ${din(v)}. O gramado caiu para ${Math.round(o.gra)}%.` }; }, semShow: C => { co(C).sh = 0; return { txt: 'O gramado agradece.' }; }
  });
  function anoComercial(C, res) { // lucro dividido com o investidor
    const o = co(C); if (o.inv && res > 0) { const v = arred(res * .2); G.lanca(C, 'inv', -v, 1); recado(C, { t: 'dir', de: o.inv.n, as: 'Nossa parte do lucro', x: `O clube lucrou ${din(res)}. Ficamos com ${din(v)}, como combinado.` }); } }
  function previsao(C) {
    const T = C.tec, F = T.fin, o = co(C), c = G.custos(C), r = F.tv * (o.tv ? .5 : 1) + rendaFixa(C) + rendaSoc(C) * (.97 - o.des * .002) + Math.max(0, rendaLoja(C)) + o.apl * .0075, d = G.folha(C) + G.folhaCom(C) + T.ct.sal + c.base + c.manut + c.viagem + F.emp.reduce((s, e) => s + e.mes, 0) + F.parc.reduce((s, p) => s + p.v, 0), n = Object.keys(F.mes).length, b = T.nj ? Object.values(F.mes).reduce((s, m) => s + (m.r.bilh || 0) + (m.r.dia || 0), 0) / Math.max(1, n) : F.mk / .57 * .17, s = r + b - d, P = []; let x = F.cx; for (let i = 0; i < 6; i++) { x += s; P.push(Math.round(x)); } return { rec: r + b, des: d, mes: s, P, linhas: { tv: F.tv * (o.tv ? .5 : 1), patro: rendaFixa(C), socio: rendaSoc(C), loja: rendaLoja(C), bilh: b } };
  }
  Object.assign(G, { co, tick2: tick, publico, bilheteria, setores, grande, precoSet: preco, SET, PLANO, precoSoc, alvoSoc, rendaSoc, campanha, custoCamp, SLOT, MARCA, marca, propostasPat, assinaPat, procura, pedeMais, multaPat, rompePat, nomeEstadio, poluida, PROD, rendaLoja, procLoja, custoLanc, lanca3, aplica, anteTV, renegocia, valeInv, investidor, rendaMes, diaComercial, anoComercial, previsao, idolo });
})();
