/* Menu ADM: só para testar o jogo. Ver qualquer cena, pular tempo e mexer na carreira.
 * As cenas rodam numa cópia da carreira (S.teste): nada do que acontece nelas é salvo.
 * Para tirar do jogo: apague este arquivo, a linha dele no index.html e os botões data-a="adm" em app.js. */
(function () {
  'use strict';
  const D = window.__dbg, { S, act, ui } = D, { esc, safe, club, kitOf, draw, sheet, toast, seg, stepper, I, save, hub } = ui, K = () => window.Career;
  const A = { aba: 'cenas', grupo: 'hist', who: -1, liga: 'A', volta: 'open' };
  const ATT = () => K().ATTRS, copia = C => JSON.parse(JSON.stringify(C)), fundo = () => (A.volta === 'hub' ? hub() : act.modos());
  const LIGAS = [['A', 'Série A'], ['B', 'Série B'], ['C', 'Série C'], ['D', 'Série D'], ['ING', 'Premier League'], ['ING2', 'Championship'], ['ESP', 'La Liga'], ['ESP2', 'LaLiga 2'], ['ITA', 'Itália'], ['ITA2', 'Itália 2'], ['GER', 'Alemanha'], ['GER2', 'Alemanha 2'], ['FRA', 'França'], ['FRA2', 'França 2'], ['POR', 'Portugal'], ['POR2', 'Portugal 2'], ['NED', 'Holanda'], ['NED2', 'Holanda 2'], ['ARG', 'Argentina'], ['ARG2', 'Argentina 2']];

  const HIST = (window.Historia2 ? window.Historia2.lista : []).concat([['peneira', 'Peneira'], ['contrato', 'Primeiro contrato'], ['trote', 'Trote: cabeça raspada'], ['barbeiro', 'No barbeiro'], ['imita', 'Garotos imitam você'], ['estreia', 'Estreia'], ['convocacao', 'Convocação'], ['gala', 'Bola de Ouro: você ganha'], ['gala2', 'Bola de Ouro: você perde'], ['tecnico', 'Conversa com o técnico'], ['medico', 'Departamento médico'], ['rival', 'O rival no túnel'], ['menino', 'O menino na rua'], ['vespera', 'Véspera de final'], ['lei', 'Lei do ex'], ['despedida', 'Despedida do clube'], ['mural', 'O mural do bairro']]);
  const GOLS = [['d-familia', 'Decisivo: abraço no pai'], ['d-tecnico', 'Decisivo: corre para o técnico'], ['d-camisa', 'Decisivo: camisa girando'], ['d-choro', 'Decisivo: cai no choro'], ['d-deslize', 'Decisivo: time de joelhos'], ['d-irmao', 'Decisivo: irmão caçula'], ['d-bandeira', 'Decisivo: bandeira gigante'], ['d-aviao', 'Decisivo: esquadrilha'], ['d-reservas', 'Decisivo: banco invade'], ['estrela', 'Estrelinha'], ['joelhos', 'Joelhos'], ['pulo', 'Pulo'], ['ceu', 'Mãos ao céu'], ['mortal', 'Mortal'], ['ponte', 'Ponte'], ['voo', 'Peixinho'], ['rodopio', 'Rodopio'], ['vibra', 'Vibração'], ['raca', 'Raça']];
  const FINS = [['abraco:1', 'Vitória: abraço do time'], ['torcida:1', 'Vitória: festa com a torcida'], ['ceu:2', 'Vitória: de joelhos no apito'], ['respeito:3', 'Vitória: cumprimentos'], ['consolo:-1', 'Derrota: consolo'], ['chao:-1', 'Derrota: sentado no gramado'], ['desculpa:-3', 'Derrota: desculpas à torcida'], ['cumprimento:0', 'Empate: cumprimentos'], ['conversa:0', 'Empate: conversa sobre o lance'], ...[['CUP', 'Copa do Brasil'], ['A', 'Brasileirão Série A'], ['B', 'Brasileirão Série B'], ['C', 'Brasileirão Série C'], ['D', 'Brasileirão Série D'], ['EST', 'Estadual'], ['LIB', 'Libertadores'], ['SUL', 'Sul-Americana'], ['UCL', 'Liga dos Campeões'], ['UEL', 'Europa League'], ['UECL', 'Conference League'], ['ING', 'Premier League'], ['ESP', 'La Liga'], ['ITA', 'Serie A da Itália'], ['GER', 'Bundesliga'], ['FRA', 'Ligue 1'], ['POR', 'Liga Portugal'], ['NED', 'Eredivisie'], ['ARG', 'Liga Argentina'], ['CDM', 'Copa do Mundo']].map(x => ['taca-' + x[0] + ':2', 'Taça: ' + x[1]]), ['camisa:1', 'Camisa para a torcida']];
  const CRAQUE = [['painel', 'No painel'], ['torcida', 'No gramado, com a torcida'], ['tunel', 'Na boca do túnel'], ['centro', 'Roda no meio do campo'], ['escanteio', 'Na bandeirinha'], ['area', 'Na área']];
  const JOGO = [['amarelo', 'Cartão amarelo para você'], ['vermelho', 'Cartão vermelho para você'], ['briga', 'Confusão depois da falta']];
  const LUGAR = [['mista', 'Zona mista'], ['campo', 'Beira do campo'], ['coletiva', 'Sala de coletiva'], ['estudio', 'Estúdio de TV'], ['porta', 'Saída do vestiário'], ['ct', 'Centro de treinamento']];
  const ENTRA = window.Entradas ? window.Entradas.LISTA : [];
  const GRUPOS = { entra: ['Entrada em campo', ENTRA, 'n'], hist: ['História', HIST, 'h'], tec: ['Treinador', window.CenasTec ? window.CenasTec.lista : [], 't'], gol: ['Comemorações', GOLS, 'g'], fim: ['Fim de jogo', FINS, 'f'], cra: ['Melhor em campo', CRAQUE, 'p'], jogo: ['Durante o jogo', JOGO, 'j'], ent: ['Entrevistas', LUGAR, 'e'] };

  /* ---------- telas ---------- */
  const linha = (t, d, c) => `<div class="opt lg"><p class="t">${t}${d ? `<small>${d}</small>` : ''}</p>${c}</div>`, bt = (a, v, l, c) => `<button class="btn ${c || 'quiet'}" data-a="${a}" data-v="${esc(v)}">${l}</button>`, par = (...b) => `<div class="adm-b">${b.join('')}</div>`;
  const semC = '<p class="empty"><b>Abra uma carreira primeiro</b>Estas opções mexem na carreira salva. As cenas funcionam sem ela.</p>';
  const corpo = {
    cenas() {
      const G = GRUPOS[A.grupo];
      return `${seg('adm-g', Object.keys(GRUPOS).map(k => [k, GRUPOS[k][0]]), A.grupo)}${A.grupo === 'ent' ? `<div class="adm-rep"><p>Repórter</p>${stepper('adm-rep', A.who < 0 ? 'Sorteado' : esc(window.Interview.REP[A.who][0]))}</div>` : ''}
        <div class="adm-cenas scroll" data-k="adm${A.grupo}">${G[1].map(x => `<button data-a="adm-cena" data-v="${G[2]}|${x[0]}"><span>${x[1]}</span>${I.next}</button>`).join('')}</div>`;
    },
    tempo(C) {
      const f = ui.proxJogo(C), n = f ? `${esc(f.homeName || '')} x ${esc(f.awayName || '')}` : 'Sem jogo marcado';
      return `<div class="optlist scroll" data-k="admt">${linha('Próximo jogo', n, par(bt('adm-pula', '1', 'Simular'), bt('adm-pula', 'vence', 'Vencer'), bt('adm-pula', 'perde', 'Perder')))}
        ${linha('Pular jogos', 'simula e para no fim', par(bt('adm-pula', '5', '5 jogos'), bt('adm-pula', '10', '10 jogos')))}
        ${linha('Próximo evento', 'convocação, janela, final, lesão ou proposta', par(bt('adm-pula', 'evento', 'Pular até lá', 'main')))}
        ${linha('Ir direto para', '', par(bt('adm-pula', 'convoca', 'Convocação'), bt('adm-pula', 'janela', 'Janela'), bt('adm-pula', 'final', 'Final')))}
        ${linha('Temporada', 'Ano ' + C.season, par(bt('adm-pula', 'ano', 'Pular temporada', 'main')))}</div>`;
    },
    jogador(C) {
      const u = C.user, inf = !!(C.adm && C.adm.pontos);
      return `<div class="optlist scroll" data-k="admj">${linha('Evolução', inf ? 'dez vezes mais rápida' : 'no ritmo normal', par(seg('adm-inf', [['1', '10 vezes'], ['0', 'Normal']], inf ? '1' : '0'), bt('adm-pts', '10', 'Evoluir agora')))}
        ${linha('Geral', 'agora ' + u.ovr, par(...[60, 70, 80, 90, 99].map(n => bt('adm-ovr', n, n))))}
        ${linha('Idade', '', stepper('adm-idade', u.age + ' anos', u.age <= 16, u.age >= 40))}
        ${linha('Dinheiro', ui.money(u.money), par(bt('adm-grana', '1e6', '+1 milhão'), bt('adm-grana', '1e8', '+100 milhões')))}
        ${linha('Energia e saúde', u.injury ? 'Lesão: ' + esc(u.injury.name) : 'Energia ' + Math.round(u.energy), par(bt('adm-saude', 'cura', 'Curar e encher'), bt('adm-saude', 'lesao', 'Machucar')))}
        ${linha('Técnico, torcida e companheiros', '', par(bt('adm-rel', '100', 'No máximo'), bt('adm-rel', '50', 'Meio'), bt('adm-rel', '10', 'Quase zero')))}
        ${linha('Chuteiras', 'todas liberadas', seg('adm-chut', [['1', 'Liberar'], ['0', 'Normal']], C.adm && C.adm.chut ? '1' : '0'))}</div>`;
    },
    clube(C) {
      const L = K().clubsIn(A.liga).filter(c => C.clubs[c.id] && C.sq[c.id]).sort((a, b) => a.name.localeCompare(b.name, 'pt'));
      return `<p class="adm-n">Toque no clube e a transferência acontece na hora, mesmo com a janela fechada.</p>${seg('adm-liga', LIGAS, A.liga)}<div class="adm-times scroll" data-k="admc${A.liga}">${L.map(c => `<button data-a="adm-vai" data-v="${c.id}" ${c.id === C.clubId ? 'disabled' : ''}>${ui.kitSVG(kitOf(club(c.id)))}<span class="ell">${esc(c.name)}</span></button>`).join('') || '<p class="empty">Esta liga não está na sua carreira.</p>'}</div>`;
    },
    eventos(C) {
      const b = copiaSalva();
      return `<div class="optlist scroll" data-k="adme">${linha('Convocação', 'chama você para a seleção agora, com cena e dois jogos', par(bt('adm-ev', 'sub', 'Sub-20'), bt('adm-ev', 'convoca', 'Principal', 'main')))}
        ${linha('Bola de Ouro', 'entra no seu histórico de prêmios', par(bt('adm-ev', 'ouro', 'Ganhar', 'main'), bt('adm-ev', 'quase', 'Ficar em 2º')))}
        ${linha('Propostas', 'três clubes interessados', par(bt('adm-ev', 'propostas', 'Receber')))}
        ${linha('Cenas que já passaram', 'voltam a aparecer na carreira', par(bt('adm-ev', 'cenas', 'Liberar de novo')))}
        ${linha('Cópia de segurança', b ? `Guardada: ${esc(b.user.name)}, ${b.season}` : 'nenhuma guardada', par(bt('adm-ev', 'guarda', 'Guardar agora'), b ? bt('adm-ev', 'volta', 'Voltar para ela', 'danger') : ''))}</div>`;
    }
  };
  let mem; const copiaSalva = () => mem || (mem = safe(() => window.Save.local('adm-copia'), null, 'adm')) || null;
  const guarda = C => { mem = copia(C); safe(() => window.Save.extra('adm-copia', mem), 0, 'adm'); };
  function tela() {
    S.view = 'adm'; const C = S.C, b = A.aba === 'cenas' || C ? corpo[A.aba](C) : semC;
    draw(`<section class="screen liso adm"><header class="mk-top"><button class="back" data-a="adm-sai" aria-label="Voltar">${I.back}</button><h1 class="d2">Menu ADM</h1><div class="adm-abas">${seg('adm-aba', [['cenas', 'Cenas'], ['tempo', 'Pular tempo'], ['jogador', 'Jogador'], ['clube', 'Transferência'], ['eventos', 'Eventos']], A.aba)}</div></header>${b}</section>`, 'adm'); ui.scrollHints();
  }
  act.adm = v => { A.volta = v || (S.view === 'open' ? 'open' : 'hub'); if (A.volta === 'open') S.C = S.saved || null; ui.hero.pause(); if (S.C && !copiaSalva()) guarda(S.C); tela(); };
  act['adm-sai'] = () => { if (A.volta === 'open' && S.C) S.saved = S.C; fundo(); };
  act['adm-aba'] = v => { A.aba = v; tela(); }; act['adm-g'] = v => { A.grupo = v; tela(); }; act['adm-liga'] = v => { A.liga = v; tela(); };
  act['adm-rep'] = v => { const n = window.Interview.REP.length + 1; A.who = (A.who + 1 + +v + n) % n - 1; tela(); };

  /* ---------- cenas, sempre numa cópia ---------- */
  function provisoria() {
    const o = K().startOffers({ division: 'A', pos: 'ST' })[0];
    return K().newCareer({ name: 'João Neto', pos: 'ST', foot: 'R', height: 180, app: { skin: 3, hair: 2, hairColor: 0, beard: 1, boots: 3, sleeves: 'curta' }, country: 'BRA', nat: 'BRA', division: 'A', clubId: o.clubId });
  }
  async function emTeste(fn, volta) {
    if (S.teste) return; const real = S.C, fix = S.fix, spec = S.spec; S.teste = true;
    try { S.C = real ? copia(real) : provisoria(); S.C.settings = Object.assign({}, ui.settings(), { scenes: 'todas' }); S.C.hist = S.C.hist || {}; await fn(S.C); } catch (e) { D.errors.push('adm ' + e.message); toast('Esta cena não abriu. <small>Erro: ' + esc(String(e.message).slice(0, 90)) + '</small>'); }
    S.C = real; S.fix = fix; S.spec = spec; S.teste = false; if (real) safe(() => K().sujou(real), 0, 'adm'); (volta || tela)();
  }
  const outro = C => K().clubsIn(C.clubs[C.clubId].div).map(c => c.id).find(id => id !== C.clubId);
  const conta = (id, C) => { const r = club(outro(C)), T = [['Kylian Mbappé', 'Real Madrid']]; return { gala: { gala: { ano: C.season, pos: 1, venceu: true, top: [[C.user.name, club(C.clubId).name]] } }, gala2: { gala: { ano: C.season, pos: 3, venceu: false, top: T } }, lei: { pas: { games: 87, goals: 31, assists: 19 }, exNome: r.name, exKit: kitOf(r) }, despedida: { pas: { games: 87, goals: 31, assists: 19 }, novo: r.name }, vespera: { fase: 'Final' }, medico: { volta: 'três semanas' } }[id] || null; };
  async function partida(C, fn) {
    const c = K(), u = C.user; u.injury = null; u.energy = 100; C.selj = null; C.rel.coach = 99; const f = c.nextFixture(C); if (!f) throw new Error('a temporada acabou, pule para a próxima'); const sp = c.matchSpec(C, f), T = sp.userTeam === 1 ? sp.away : sp.home;
    if (!T.lineup.some(x => x.isUser)) { const i = T.bench.findIndex(x => x.isUser); if (i < 0) throw new Error('você não está relacionado'); let k = T.lineup.findIndex(x => x.pos === u.pos); if (k < 0) k = 10; const q = T.bench[i]; T.bench[i] = T.lineup[k]; T.lineup[k] = q; }
    await ui.emPartida(() => window.Match.start(Object.assign({}, sp, { userSubIn: null, userOut: false, skipIntro: true, memoria: {}, settings: Object.assign({}, C.settings, { sound: C.settings.sound }), adm: fn })));
  }
  const espera = ms => new Promise(r => setTimeout(r, ms)), acabou = async d => { let q = 0; for (let i = 0; i < 400 && q < 3; i++) { await espera(150); q = d.cenas.dir.active || d.cenas.dir2 && d.cenas.dir2.active ? 0 : q + 1; } };
  async function roda(d, tipo, v) {
    await espera(900); const m = d.m, u = m.userPlayer, N = d.cenas, x = N.K.ctx, T = u.team; x.memoria = x.memoria || {};
    if (tipo === 'g') { const s = m.tm[T].dir; m.score[T]++; m.phase = 'goal'; m.pt = 30; Object.assign(m.ball, { x: s * 53.6, z: 1.4, y: .8, vx: 0, vy: 0, vz: 0, owner: null }); u.x = s * 44; u.z = 5; await espera(60); N.goal(d.vm.userPlayer, () => {}, { festa: v }); return acabou(d); }
    if (tipo === 'n') { await N.entrance(v); return; }
    if (tipo === 'j') {
      if (v === 'briga') { const a = m.players.filter(p => p.team !== T && p.onPitch && p.ref.pos !== 'GK').sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0]; N.briga({ on: u, por: a, sev: 1 }); } else N.advertencia({ p: u, red: v === 'vermelho', dois: false });
      return acabou(d);
    }
    let [q, n] = tipo === 'p' ? ['abraco', 1] : v.split(':'); n = +n; m.score[T] = 1 + Math.max(0, n); m.score[1 - T] = 1 + Math.max(0, -n); u.x = 5; u.z = 8; const tacaDe = /^taca/.test(q) ? (FINS.find(z => z[0] === v) || ['', 'Taça: Copa do Brasil'])[1].slice(6) : null; x.titulo = () => tacaDe; if (q === 'camisa') { N.camisa(); return acabou(d); }
    const r = Engine.result(m); for (const p of r.players) p.rating = 6; const eu = r.players.find(p => p.id === u.ref.id); x.memoria.forca = { fim: tacaDe ? 'abraco' : q, premio: tipo === 'p' ? v : '' }; if (tipo === 'p' && eu) { eu.rating = 9.1; eu.goals = 2; }
    N.fim(r); return acabou(d);
  }
  D.teste = { emTeste, partida, roda, acabou, espera };      // usado pela prévia da comemoração (js/marcas.js)
  act['adm-cena'] = v => {
    const [tipo, id] = v.split('|');
    emTeste(async C => {
      if (tipo === 'h') { if (id === 'medico') C.user.injury = { name: 'Entorse no tornozelo', until: C.date }; const e = conta(id, C); await new Promise(r => ui.historia(r, id === 'gala2' ? 'gala' : id, e)); return; }
      if (tipo === 't') { const N = window.Gestor.nova({ nome: 'Renato Prado', origem: 'estudioso', clubId: C.clubId }); N.tec.novoR = ['x', 'Arthur Melo', N.tec.hoje]; await new Promise(r => window.CenasTec.toca(N, id, r, true)); return; }
      if (tipo === 'e') { const Q = [{ id: 'adm:a', text: 'Como você explica o momento que está vivendo?', choices: [{ id: 'a', text: 'É trabalho do grupo inteiro.' }, { id: 'b', text: 'Eu sempre soube que ia chegar.' }] }]; ui.hero.pause(); await window.Interview.play({ root: ui.stage(), who: A.who < 0 ? Math.floor(Math.random() * window.Interview.REP.length) : A.who, palco: id, clube: club(C.clubId).name, ref: C.user, kit: kitOf(club(C.clubId)), questions: Q, low: ui.settings().quality === 'baixa', say: () => ({ msg: 'A resposta repercutiu bem.', relDelta: { fans: 2 } }) }); return; }
      await partida(C, d => roda(d, tipo, id));
    });
  };

  /* ---------- tempo ---------- */
  function pula(modo) {
    const C = S.C, c = K(), N = +modo || 400; let n = 0, msg = '', fimT = null, jan = safe(() => c.windowInfo(C).open, false, 'adm'); const of0 = (C.offers || []).length;
    for (; n < N && !fimT;) {
      let f = ui.proxJogo(C); if (!f) { msg = 'Não há mais jogos marcados.'; break; }
      const final = /^final/i.test(f.label || ''); if (n || modo === 'final') { if (final && (modo === 'final' || modo === 'evento')) { msg = 'O próximo jogo é a final: ' + esc(f.competition || '') + '.'; break; } }
      let r = null;
      for (let t = 0; t < (modo === 'vence' || modo === 'perde' ? 80 : 1); t++) { r = c.simulateMatch(C, f); const e = f.home === C.clubId || f.home === safe(() => c.natId(C), 0) ? 0 : 1, s = r.score[e] - r.score[1 - e]; if (modo === 'vence' ? s > 0 : modo === 'perde' ? s < 0 : 1) break; }
      const p = c.applyResult(C, f, r) || {}; n++; if (modo === 'vence' || modo === 'perde') { msg = `${esc(f.homeName)} ${r.score[0]} x ${r.score[1]} ${esc(f.awayName)}`; fimT = p.seasonEnd; break; }
      fimT = p.seasonEnd; if (fimT) break; const j = safe(() => c.windowInfo(C).open, false, 'adm');
      if (p.calledUp && (modo === 'evento' || modo === 'convoca')) { msg = 'Você foi convocado.'; break; }
      if (j && !jan && (modo === 'evento' || modo === 'janela')) { msg = 'A janela de transferências abriu.'; break; } jan = j;
      if (modo === 'evento' && p.injury) { msg = 'Você se machucou.'; break; } if (modo === 'evento' && (C.offers || []).length > of0) { msg = 'Chegou uma proposta.'; break; }
    }
    if (window.Social && Social.sync) safe(() => Social.sync(C), 0, 'adm'); save();
    if (fimT) { D.vEnd(fimT); return toast(`${n} jogos simulados. A temporada acabou.`); }
    if (['evento', 'convoca', 'janela', 'final'].includes(modo) && msg) { S.tab = 'home'; S.sub = {}; ui.historia(() => { hub(); toast(`${n === 1 ? '1 jogo simulado' : n + ' jogos simulados'}. ${msg}`); }); return; }
    tela(); toast(msg || (n === 1 ? '1 jogo simulado.' : n + ' jogos simulados.'));
  }
  act['adm-pula'] = v => { toast('Simulando...'); setTimeout(() => { if (!safe(() => { pula(v); return 1; }, 0, 'adm pula')) toast('A simulação falhou.'); }, 60); };

  /* ---------- jogador ---------- */
  const muda = (fn, t) => { const C = S.C; C.adm = C.adm || {}; fn(C, C.user); safe(() => K().sujou(C), 0, 'adm'); safe(() => K().admAtualiza(C), 0, 'adm'); save(); tela(); if (t) toast(t); };
  act['adm-inf'] = v => muda(C => { C.adm.pontos = v === '1'; }); act['adm-chut'] = v => muda(C => { C.adm.chut = v === '1'; });
  act['adm-pts'] = v => muda((C, u) => { K().evolui(C, K().xpPor(u) * +v); });
  act['adm-ovr'] = v => muda((C, u) => { for (const k of ATT()) u.attrs[k] = +v; u.pot = Math.max(u.pot, +v); }, `Atributos em ${v}.`);
  act['adm-idade'] = v => muda((C, u) => { u.age = Math.max(16, Math.min(40, u.age + +v)); });
  act['adm-grana'] = v => muda((C, u) => { u.money += +v; });
  act['adm-rel'] = v => muda(C => { C.rel = { coach: +v, fans: +v, mates: +v }; });
  act['adm-saude'] = v => muda((C, u) => { if (v === 'cura') { u.injury = null; u.energy = 100; } else { const d = new Date(C.date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 21); u.injury = { name: 'Entorse no tornozelo', until: d.toISOString().slice(0, 10) }; } });
  act['adm-vai'] = id => { const C = S.C, n = club(id).name; const e = safe(() => K().admVai(C, id), null, 'adm vai'); save(); if (e) { D.vEnd(e); return; } tela(); toast(`Você agora joga no ${esc(n)}. Camisa ${C.user.num}.`); };
  act['adm-ev'] = v => {
    const C = S.C, vai = t => { save(); S.tab = 'home'; S.sub = {}; ui.historia(() => { hub(); toast(t); }); };
    if (v === 'convoca') { C.user.injury = null; if (C.hist) C.hist.convocacao = 0; return safe(() => K().admConvoca(C), 0, 'adm') ? ui.historia(() => { save(); S.tab = 'home'; hub(); toast('Convocado. São dois jogos pela seleção.'); }, 'convocacao') : toast('Não há data livre para a seleção agora.'); }
    if (v === 'sub') { C.user.injury = null; if (C.hist) C.hist.sub20 = 0; return safe(() => K().admConvoca(C, 1), 0, 'adm') ? ui.historia(() => { save(); S.tab = 'home'; hub(); toast('Convocado para o Sub-20. São dois jogos.'); }, 'sub20') : toast('Não há data livre para a seleção agora.'); }
    if (v === 'ouro' || v === 'quase') { const g = v === 'ouro', nm = [C.user.name, club(C.clubId).name]; C.gala = { ano: C.season, pos: g ? 1 : 2, venceu: g, top: g ? [nm] : [['Kylian Mbappé', 'Real Madrid'], nm] }; if (g) C.awards.push({ season: C.season, title: 'Bola de Ouro', detail: 'Melhor jogador do mundo', icon: 'bola' }); return vai(g ? 'A Bola de Ouro é sua.' : 'Segundo lugar na Bola de Ouro.'); }
    if (v === 'propostas') { const n = safe(() => K().admPropostas(C), 0, 'adm'); save(); tela(); return toast(n ? `${n} propostas em Carreira.` : 'Nenhum clube interessado agora.'); }
    if (v === 'cenas') { const h = C.hist || {}; C.hist = { peneira: 1, contrato: 1, estreia: 1, menino: 0, mural: 0, convocacao: 0, vesperas: [], rival: 0, lei: h.lei || null }; save(); return toast('As cenas da carreira podem acontecer de novo.'); }
    if (v === 'guarda') { guarda(C); tela(); return toast('Cópia guardada.'); }
    if (v === 'volta') ui.ask('Voltar para a cópia?', 'A carreira volta ao ponto em que a cópia foi guardada. O que você fez depois disso se perde.', 'Voltar', () => { S.C = copia(copiaSalva()); save(); tela(); toast('Carreira restaurada.'); }, true);
  };
})();
