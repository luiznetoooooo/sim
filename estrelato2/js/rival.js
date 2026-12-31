/* O rival da sua geração: garoto fictício da mesma peneira, contratado por outro clube da sua divisão.
 * É um jogador de verdade no elenco (linha id 'riv'), então joga, marca gols e enfrenta você em campo.
 *   Rival.cuida(C)            cria ou recoloca o rival; chamar ao abrir a carreira e depois de cada jogo
 *   Rival.enfrenta(C, f)      o jogo f é contra ele?
 *   Rival.depois(C, f, res)   placar do duelo, notícia e mensagem
 *   Rival.info(C)             { nome, clubId, ovr, idade, gols, meus, d:[v,e,d], re }
 * Jornal.capa(C, x)           decide se o jogo vira capa e guarda em C.capas. Também roda em Node. */
(function () {
  'use strict';
  const NOME = 'Caíque Montenegro', ID = 'riv', W = typeof window !== 'undefined' ? window : globalThis;
  (W.APARENCIA = W.APARENCIA || {})[NOME] = [1, 5, 0, 1, 'J'];
  const K = () => W.Career, POS = () => K().POSITIONS;
  const acha = C => { for (const id in C.sq) for (const r of C.sq[id]) if (r[0] === ID) return [r, id]; return null; };
  const sujo = C => { if (K().editou) K().editou(C, '\u0000', 0); };
  function cuida(C) {
    if (!C || !C.sq || !C.user) return null; const R = C.riv = C.riv || { re: 0, d: [0, 0, 0], g: 0, n: 0 }, a = acha(C), div = (C.clubs[C.clubId] || {}).div;
    if (a && a[1] !== C.clubId) { if (a[0][4] > C.user.age + 1) a[0][4] = C.user.age + 1; if (R.ano !== C.season) { R.ano = C.season; const m = Math.max(a[0][5], Math.min(a[0][6], Math.round(C.user.ovr + 3 - Math.min(4, R.re)))); if (m !== a[0][5]) { a[0][5] = m; sujo(C); } } if ((C.clubs[a[1]] || {}).div === div) return R; }
    // mudou de divisão, parou no seu clube ou saiu da liga: assina com outro time da sua divisão
    const u = C.user, zaga = ['GK', 'CB', 'LB', 'RB', 'CDM'].includes(u.pos), pi = POS().indexOf(zaga ? 'ST' : u.pos), L = Object.keys(C.clubs).filter(id => C.clubs[id].div === div && id !== C.clubId && C.sq[id] && C.sq[id].length); if (!L.length || pi < 0) return R;
    const topo = id => Math.max(40, ...C.sq[id].filter(r => r[3] === pi).map(r => r[5])); L.sort((x, y) => topo(x) - topo(y)); const id = L[Math.min(L.length - 1, [...u.name].reduce((s, c) => s + c.charCodeAt(0), 0) % 4)];
    let r = a ? a[0] : [ID, NOME, 9, pi, u.age, u.ovr, 90, zaga || u.foot !== 'L' ? 0 : 1, 181, 1, 0, 0]; if (a) C.sq[a[1]] = C.sq[a[1]].filter(q => q !== r);
    r[3] = pi; r[5] = Math.max(r[5], Math.min(u.ovr + 10, Math.round(topo(id)) + 1)); r[6] = Math.max(r[6], r[5] + 2); const us = new Set(C.sq[id].map(q => q[2])); r[2] = [19, 29, 39, 77, 91].find(n => !us.has(n)) || 99; C.sq[id].push(r); R.ano = C.season; if (a) R.mudou = id; sujo(C); return R;
  }
  const soma = (C, id) => Object.values(C.sc || {}).reduce((s, q) => s + ((q[id] || [0])[0] || 0), 0);
  function info(C) { const a = C && C.riv && acha(C); if (!a) return null; const R = C.riv; return { nome: NOME, curto: NOME.split(' ')[0], clubId: a[1], ovr: a[0][5], idade: a[0][4], num: a[0][2], altura: a[0][8], gols: soma(C, ID), meus: soma(C, 'user'), d: R.d, re: R.re }; }
  const enfrenta = (C, f) => { const i = f && !f.sel && info(C); return !!i && (f.home === i.clubId || f.away === i.clubId); };
  const vai = (L, n) => L[n % L.length], nota = (C, t, x) => C.news.unshift({ date: C.date, type: 'rival', title: t, text: x });
  function depois(C, f, res) {
    cuida(C); const i = info(C), R = C.riv; if (!i) return; R.n++; const cl = W.Celular;
    if (enfrenta(C, f)) {
      const eu = f.home === C.clubId ? 0 : 1, s = res.score || [0, 0], dif = s[eu] - s[1 - eu], P = res.players || [], x = (P.find(p => p.isUser || p.id === C.user.id) || {}).goals || 0, y = (P.find(p => p.id === ID) || {}).goals || 0; R.d[dif > 0 ? 0 : dif ? 2 : 1]++; R.ult = C.date;
      if (x || y || dif) nota(C, x > y ? `${C.user.name} leva a melhor no duelo com ${NOME}` : y > x ? `${NOME} brilha diante de ${C.user.name}` : `${C.user.name} e ${NOME}: duelo segue aberto`, `No confronto: ${R.d[0]} vitórias suas, ${R.d[1]} empates, ${R.d[2]} dele.`);
      if (cl && cl.diz) { const t = dif > 0 ? vai(['Hoje foi seu. Anota aí, porque o próximo não vai ser.', 'Jogou muito. Me irrita admitir isso.'], R.d[0]) : dif < 0 ? vai(['Desde a peneira eu te aviso: não me dá espaço.', 'Bom jogo. Melhor para mim.'], R.d[2]) : 'Empate não serve para nenhum dos dois. Até o returno.';
        cl.diz(C, 'rival', t, [['Respeito. Te vejo no próximo.', R.re > 2 ? 'Um dia a gente devia jogar do mesmo lado.' : 'Pode vir preparado.', { riv: 1, mates: 1 }], ['Olha a tabela de artilheiros.', i.meus > i.gols ? 'Tô olhando. Não vai durar.' : 'Olhei. Tô na sua frente.', { fans: 2, riv: -1 }], ['Bora treinar junto nas férias?', R.re > 1 ? 'Fechado. Leva água.' : 'Você só quer descobrir meus truques. Fechado.', { riv: 2, xp: 20 }]]); }
    } else if (R.n % 7 === 0 && (i.gols || i.meus)) nota(C, i.gols > i.meus ? `${NOME} chega a ${i.gols} gols` : i.meus > i.gols ? `${C.user.name} abre vantagem sobre ${NOME}` : `${NOME} e ${C.user.name} empatados`, `Os dois saíram da mesma peneira. Hoje: ${i.meus} gols contra ${i.gols}.`);
    if (R.mudou) { const n = K().clubById(C, R.mudou); nota(C, `${NOME} assina com o ${n ? n.name : 'novo clube'}`, 'Ele volta a disputar a mesma divisão que você.'); R.mudou = 0; }
    if (C.news.length > 40) C.news.length = 40;
  }

  // ---------- capas do Diário da Bola ----------
  function capa(C, x) { // x: {gols, assist, nota, dif, op, placar, titulo, estreia, vermelho, virada}
    const n = C.user.name.split(' ').pop().toUpperCase(), L = C.capas = C.capas || [], i = L.length; let t = null, s = '', h = 'feliz';
    if (x.titulo) { t = 'É CAMPEÃO!'; s = `${C.user.name} levanta a taça: ${x.titulo}.`; }
    else if (x.primeiro) { t = 'NASCEU UM GOLEADOR'; s = `${C.user.name} marca o primeiro gol como profissional, contra o ${x.op}.`; }
    else if (x.gols >= 3) { t = vai([`${n} RESOLVE SOZINHO`, 'A BOLA É DELE', `TRÊS VEZES ${n}`], i); s = `${x.gols} gols em cima do ${x.op}. O goleiro vai sonhar com isso.`; }
    else if (x.gols === 2 && x.dif > 0) { t = vai(['NOITE DE GALA', `DUPLA DOSE DE ${n}`, 'DOIS E TCHAU'], i); s = `Dois gols e vitória contra o ${x.op}.`; }
    else if (x.nota >= 8.7) { t = vai(['JOGOU POR TODOS', `AULA DE ${n}`, 'NINGUÉM SEGURA'], i); s = `Nota ${x.nota.toFixed(1).replace('.', ',')} contra o ${x.op}.`; }
    else if (x.vermelho) { t = 'CABEÇA QUENTE'; s = `${C.user.name} é expulso contra o ${x.op} e desfalca o time.`; h = 'triste'; }
    else if (x.nota != null && x.nota < 5.2 && x.dif < -1) { t = vai(['O QUE HOUVE?', 'NOITE PARA ESQUECER'], i); s = `Derrota pesada para o ${x.op}, e ${C.user.name} sumiu em campo.`; h = 'triste'; }
    if (!t) return null; const c = { d: C.date, t, s, h, p: x.placar, op: x.op, cl: C.clubId, num: C.user.num }; L.unshift(c); if (L.length > 24) L.length = 24; return c;
  }
  const A = { cuida, info, enfrenta, depois, capa, NOME, ID }; W.Rival = A; if (typeof module !== 'undefined' && module.exports) module.exports = A;
})();
