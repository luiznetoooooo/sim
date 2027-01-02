/* O celular do jogador: conversas que reagem à carreira, atalhos e avisos. Global `Celular`.
 *   Celular.evento(C, tipo, d)  registra mensagens ('inicio' | 'jogo' | 'historia'); guarda tudo em C.cel
 *   Celular.html(C, tela, h)    HTML do aparelho; h = ajudantes do app.js
 *   Celular.responde(C, quem, i) aplica a resposta escolhida e devolve o texto do efeito
 * Não depende de tela: também roda em Node. */
(function () {
  'use strict';
  const AMIGOS = ['Dedé', 'Juninho', 'Betinho', 'Kaíque', 'Tico', 'Wesley'], QUEM = { pai: ['Pai', '#8a4b2a'], mae: ['Mãe', '#a63d63'], amigo: ['', '#2d6a8a'], elenco: ['Elenco', '#2f7a45'], agente: ['Empresário', '#54489a'], rival: ['Rival', '#a8322a'], irmao: ['Caçula', '#c47a1c'], tecnico: ['Professor', '#1f4f63'], fisio: ['Fisio', '#1c8a80'], reporter: ['Diário da Bola', '#3b3f46'], fa: ['Pai do Theo', '#3a7d8c'] };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function base(C) { if (!C.cel) C.cel = { th: {}, un: {}, ask: {}, n: 0, arco: 0, am: AMIGOS[[...C.user.name + C.clubId].reduce((a, q) => a + q.charCodeAt(0), 0) % AMIGOS.length] }; return C.cel; }
  const nome = (C, k) => k === 'amigo' ? base(C).am : k === 'rival' && typeof window !== 'undefined' && window.Rival ? window.Rival.NOME : QUEM[k][0];
  function diz(C, k, x, ops, de) { const c = base(C), T = c.th[k] || (c.th[k] = []); T.push(de ? { x, d: C.date, n: de } : { x, d: C.date }); if (T.length > 24) T.shift(); c.un[k] = (c.un[k] || 0) + 1; if (ops) c.ask[k] = ops; c.ult = k; }

  /* O amigo da peneira segue a própria vida. Cada capítulo sai a cada poucos jogos e a sua resposta muda o rumo dele. */
  const ARCO = [
    { n: 2, x: C => `E aí, craque! Vi que você assinou. Eu não passei na peneira, mas tô feliz demais por você.`, o: [['Vem treinar comigo no domingo.', 'Sério? Fechou! Levo a bola.', { f: 1, cond: 2 }], ['Não desiste, irmão.', 'Nunca. Um dia a gente joga junto.', { f: 1 }], ['Correria aqui, depois falo.', 'Tranquilo. Fica bem.', { f: -1 }]] },
    { n: 6, x: () => 'Tô jogando na várzea aos sábados e carregando caixa na feira durante a semana. O joelho reclama, mas eu também reclamo dele.', o: [['Precisa de chuteira nova?', 'Rapaz... não vou mentir, a minha abriu no bico.', { f: 2, din: -1500 }], ['Falo de você para alguém do clube.', 'Você faria isso por mim?', { f: 2, mates: 1 }], ['Força aí.', 'Valeu.', { f: 0 }]] },
    { n: 11, x: (C, f) => f > 1 ? 'Você não vai acreditar. Um olheiro foi no jogo de sábado. Tenho teste na quinta num time da Série D!' : 'Consegui um teste na Série D. Fui sozinho, de ônibus, seis horas. Vamos ver.', o: [['Joga simples e corre o dobro.', 'Anotado. Simples e o dobro.', { f: 1, xp: 15 }], ['Você é melhor do que eles pensam.', 'Li isso três vezes no vestiário.', { f: 2, xp: 15 }], ['Boa sorte.', 'Valeu, craque.', { f: 0 }]] },
    { n: 17, x: (C, f) => f > 2 ? 'PASSEI! Assinei contrato! Minha mãe chorou mais do que na sua estreia.' : 'Não deu desta vez. Mas pediram para eu voltar no mês que vem. Não acabou.', o: [['Eu sabia!', 'A gente sabia. Desde o campinho de terra.', { f: 1, cond: 4 }], ['Agora o trabalho começa.', 'Falou igual ao professor!', { f: 1, xp: 20 }], ['Que bom.', 'É... que bom.', { f: 0 }]] },
    { n: 26, x: (C, f) => f > 3 ? 'Fiz meu primeiro gol como profissional. Comemorei apontando para o celular, porque sabia que você ia ver.' : 'Tô de volta na várzea, capitão do time. Sábado tinha duzentas pessoas gritando o meu nome. Tá bom demais.', o: [['Vi e gritei aqui em casa.', 'A gente saiu do mesmo barro, irmão.', { f: 1, cond: 5, mates: 1 }], ['Um dia a gente se enfrenta.', 'E eu vou te dar uma caneta.', { f: 1, xp: 25 }]] },
    { n: 40, x: () => 'Achei uma foto nossa no terrão, no dia da peneira. A gente tinha a mesma chuteira emprestada. Guarda isso.', o: [['Vou colocar no meu armário.', 'Então joga por nós dois hoje.', { f: 1, cond: 6, xp: 30 }], ['Parece que foi ontem.', 'E olha onde você está.', { f: 1, cond: 4 }]] }];

  /* Banco de recados (js/recados.js). Cada texto só volta depois de muitos jogos, e ninguém escreve duas vezes no mesmo dia. */
  const RC = typeof window !== 'undefined' && window.Recados ? window.Recados : typeof require !== 'undefined' ? require('./recados.js') : null, VOLTA = 90;
  function retrato(C, d) {
    const K = typeof window !== 'undefined' && window.Career, u = C.user, c = base(C), q = (f, o) => { try { const v = f(); return v == null ? o : v; } catch (e) { return o; } }, tab = d.sel || !K ? [] : q(() => K.table(C), []), pos = tab.findIndex(r => r.clubId === C.clubId || r.id === C.clubId) + 1, px = K ? q(() => K.nextFixture(C), null) : null, pc = px && q(() => K.clubById(C, px.home === C.clubId ? px.away : px.home), null), me = K ? q(() => K.clubById(C, C.clubId), {}) : {}, tt = K ? q(() => K.seasonTotals(C), {}) : {}, v = d.dif > 0 ? 1 : d.dif < 0 ? -1 : 0, pl = d.placar || [];
    c.sq = v && c.sq && Math.sign(c.sq) === v ? c.sq + v : v;
    return { R: d.rating, jogou: d.rating != null, gols: d.gols || 0, as: d.assist || 0, v, dif: d.dif || 0, op: d.op || 'adversário', casa: d.casa, sofr: pl.length ? pl[d.casa ? 1 : 0] : null, marc: pl.length ? pl[d.casa ? 0 : 1] : null, pl: pl.length ? [Math.max(...pl), Math.min(...pl)].join(' a ') : '', lesao: d.lesao, verm: d.vermelho, fora: d.fora, sel: d.sel, seca0: d.seca0 || 0, seca: C.seca || 0, seqV: Math.max(0, c.sq), seqD: Math.max(0, -c.sq), ban: C.benchRun || 0, pos, nT: tab.length, rod: (tab[pos - 1] || {}).played || (tab[pos - 1] || {}).p || 0,
      prox: pc && pc.name, proxCasa: px && px.home === C.clubId, proxForte: pc && me.rep && pc.rep > me.rep + 4, clube: me.name || 'clube', idade: u.age || 20, mes: +String(C.date).slice(5, 7), cond: u.condition == null ? 80 : u.condition, coach: C.rel.coach, fans: C.rel.fans, din: u.money || 0, caps: u.caps || 0, apps: C.apps || 0, gt: tt.goals || 0, ataque: /^(ST|CF|LW|RW|CAM|SS)$/.test(u.pos), ultimo: !!(C.contract && C.contract.until <= C.season && !C.loan), menino: !!(c.th.fa && !c.menino), arcoFim: c.arco >= ARCO.length };
  }
  /* "contra a Portuguesa", "na Ponte Preta": o artigo acompanha o nome */
  const FEM = /^(Portuguesa|Ponte Preta|Chapecoense|Ferrovi[áa]ria|Inter de Limeira|Internazionale|Inter de Mil[ãa]o|Roma|Lazio|Fiorentina|Atalanta|Sampdoria|Udinese|Juventus|Cremonese|Salernitana|Reggiana|Real Sociedad|LDU|Universidad|Aparecidense|Tuna Luso|Desportiva|Alemanha|Argentina|Espanha|Fran[çc]a|Inglaterra|It[áa]lia|Holanda|B[ée]lgica|Cro[áa]cia|Su[íi][çc]a|Su[ée]cia|Noruega|Dinamarca|Pol[ôo]nia|S[ée]rvia|[ÁA]ustria|Turquia|Ucr[âa]nia|Esc[óo]cia|Irlanda|Gr[ée]cia|Col[ôo]mbia|Venezuela|Bol[íi]via|Costa|Nig[ée]ria|Arg[ée]lia|Tun[íi]sia|Coreia|Austr[áa]lia|Ar[áa]bia|Nova Zel|[ÁA]frica|Jord[âa]nia)/, GEN = { o: 'a', no: 'na', do: 'da', ao: 'à', O: 'A', No: 'Na', Do: 'Da' };
  const txt = (m, x, f) => { let t = typeof m === 'function' ? m(x, f) : m; for (const n of [x.op, x.prox, x.clube]) if (n && FEM.test(n)) for (const a in GEN) t = t.split(' ' + a + ' ' + n).join(' ' + GEN[a] + ' ' + n).replace(new RegExp('^' + a + ' (?=' + n.replace(/[^\wÀ-ú ]/g, '.') + ')'), GEN[a] + ' '); return t; };
  function sorteia(C, sec, x, usados) {
    const c = base(C), vi = c.vi || (c.vi = {}), op = RC.L.filter(m => m.s === sec && !usados.has(m.k) && !(c.ask[m.k] && m.o) && !(vi[m.id] != null && c.n - vi[m.id] < VOLTA) && m.se(x)); if (!op.length) return false;
    /* primeiro o que nunca foi dito; no empate, o sorteio */
    const novo = op.filter(m => vi[m.id] == null), P = novo.length ? novo : op, m = P[Math.floor(Math.random() * P.length)]; vi[m.id] = c.n; usados.add(m.k); diz(C, m.k, txt(m.x, x), m.o || null, m.n); return true;
  }
  function capitulo(C, x, usados) {
    const c = base(C), A = c.arcs || (c.arcs = {}); if (c.capN != null && c.n - c.capN < 2) return false;
    for (const id in RC.ARCOS) { const a = A[id] || (A[id] = { i: 0, f: 0, n0: c.n - 1 }), cap = RC.ARCOS[id][a.i], k = cap && (cap.k || id); if (!cap || c.n - a.n0 < cap.n || c.ask[k] || usados.has(k)) continue; diz(C, k, txt(cap.x, x, a.f), cap.o ? cap.o.map(o => [o[0], o[1], Object.assign({ arco: id }, o[2])]) : null, cap.s); a.i++; c.capN = c.n; usados.add(k); return true; }
    return false;
  }
  /* carreira antiga: tira do histórico as frases que o sorteio velho repetia */
  function limpa(c) { if (c.v2) return; c.v2 = 1; for (const k in c.th) { const ja = new Set(), T = c.th[k]; c.th[k] = T.filter((m, i) => { if (m.me || (T[i + 1] || {}).me || (T[i - 1] || {}).me) return true; if (ja.has(m.x)) return false; ja.add(m.x); return true; }); c.un[k] = Math.min(c.un[k] || 0, c.th[k].length); if (!c.un[k]) delete c.un[k]; } }
  function evento(C, tipo, d) {
    const c = base(C); d = d || {}; limpa(c);
    if (tipo === 'inicio') { diz(C, 'mae', 'Já chegou no clube? Comeu direito? Manda foto do quarto.', [['Cheguei, mãe. Comi sim.', 'Sei... Vou perguntar para a cozinheira.', { cond: 3 }], ['Tô nervoso.', 'Nervoso é quem se importa. Dorme cedo.', { cond: 4 }]]); diz(C, 'elenco', 'Bem-vindo ao grupo! Regra da casa: novato canta no ônibus.', null, 'Capitão'); return; }
    if (tipo !== 'jogo') return;
    c.n++; const x = retrato(C, d), us = new Set(); let q = 0;
    const cap = ARCO[c.arco]; if (cap && c.n >= cap.n && !c.ask.amigo) { diz(C, 'amigo', cap.x(C, c.laco || 0), cap.o); c.arco++; us.add('amigo'); q++; }
    if (c.menino && c.n >= c.menino) { c.menino = 0; us.add('fa'); q++; diz(C, 'fa', 'Não sei se você lembra do Theo, o menino da camisa no túnel. Hoje ele fez o primeiro gol na escolinha. Comemorou igual a você.', [['Lembro sim. Manda um abraço nele!', 'Ele está pulando na sala. Obrigado, de verdade.', { fans: 6, cond: 6 }], ['Fala para ele que o próximo é meu.', 'Ele disse que vai cobrar!', { fans: 5, xp: 25 }]]); }
    if (d.propostas) { diz(C, 'agente', `Tem clube ligando: ${d.propostas > 1 ? d.propostas + ' propostas' : 'uma proposta'} na mesa. Dá uma olhada e não assina nada sem falar comigo.`); us.add('agente'); q++; }
    if (!RC) return; const sorte = p => Math.random() < p;
    if ((x.lesao || x.verm || x.gols >= 2 || sorte(.75)) && sorteia(C, 'jogo', x, us)) q++;
    if (q < 2 && capitulo(C, x, us)) q++;
    if (!x.sel && q < 3 && sorte(.5) && sorteia(C, 'grupo', x, us)) q++;
    if (q < 2 && sorte(q ? .35 : .85)) sorteia(C, 'dia', x, us);
  }
  const EF = { coach: 'Técnico', fans: 'Torcida', mates: 'Companheiros', cond: 'Condição', xp: 'XP' };
  function responde(C, k, i) {
    const c = base(C), o = (c.ask[k] || [])[i]; if (!o) return ''; delete c.ask[k]; const T = c.th[k] || (c.th[k] = []); const ul = T[T.length - 1] || {}; T.push({ x: o[0], me: 1, d: C.date }, ul.n ? { x: o[1], d: C.date, n: ul.n } : { x: o[1], d: C.date }); const e = o[2] || {}, u = C.user, out = [];
    if (e.f) { if (e.arco) c.arcs[e.arco].f += e.f; else c.laco = (c.laco || 0) + e.f; } ['coach', 'fans', 'mates'].forEach(r => { if (e[r]) C.rel[r] = Math.max(0, Math.min(100, C.rel[r] + e[r])); }); if (e.cond) u.condition = Math.max(5, Math.min(100, (u.condition == null ? 80 : u.condition) + e.cond)); if (e.riv && C.riv) C.riv.re += e.riv; if (e.xp) u.xp += e.xp; if (e.din) u.money = Math.max(0, u.money + e.din);
    for (const r in EF) if (e[r]) out.push(`${EF[r]} <b>${e[r] > 0 ? '+' : ''}${e[r]}</b>`); if (e.din) out.push(`Dinheiro <b>${e.din > 0 ? '+' : '−'}R$ ${Math.abs(e.din).toLocaleString('pt-BR')}</b>`); return out.join(', ');
  }
  const naoLidas = C => Object.values(base(C).un).reduce((a, b) => a + b, 0);

  const g = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = { msg: g('<path d="M4 4h16v12H11l-5 4v-4H4z" fill="currentColor"/>'), foto: g('<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>'), casa: g('<path d="M3 11l9-8 9 8v10H3zM9 21v-7h6v7"/>'), taca: g('<path d="M7 3h10v7a5 5 0 01-10 0zM7 5H3c0 4 1.500 6 4 6M17 5h4c0 4-1.500 6-4 6M12 15v4M7 21h10"/>'), alvo: g('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'), papel: g('<path d="M6 2h9l4 4v16H6zM9 11h7M9 15h7"/>'), eng: g('<circle cx="12" cy="12" r="3.500"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>'), med: g('<path d="M8 3l4 6 4-6M12 9a6 6 0 100 12 6 6 0 000-12z"/>'), volta: g('<path d="M15 4l-8 8 8 8"/>') };
  function html(C, tela, h) {
    const c = base(C), [t, k] = String(tela || 'home').split(':'), n = naoLidas(C) + h.talks.length, topo = `<div class="cel-st"><b>${h.hora}</b><i></i></div>`; let b;
    const volta = q => `<header class="cel-h"><button data-a="cel" data-v="home" aria-label="Voltar">${IC.volta}</button><b>${q}</b></header>`;
    if (t === 'rival' && h.rival) {
      const r = h.rival, m = Math.max(1, r.meus, r.gols), ln = (a, x, y, mx) => `<li><b>${x}</b><span>${a}<i><u style="width:${Math.round(50 * x / mx)}%"></u><s style="width:${Math.round(50 * y / mx)}%"></s></i></span><b>${y}</b></li>`;
      b = `${volta('O duelo')}<div class="cel-d"><p><strong>${esc(C.user.name)}</strong><strong>${esc(r.nome)}</strong></p><p class="q"><span>${esc(h.clube(C.clubId))}</span><span>${esc(h.clube(r.clubId))}</span></p><ul>${ln('Gols na temporada', r.meus, r.gols, m)}${ln('Geral', C.user.ovr, r.ovr, 99)}${ln('Vitórias no confronto', r.d[0], r.d[2], Math.max(1, r.d[0], r.d[2]))}</ul><p class="t">${r.re > 3 ? 'Vocês viraram amigos fora de campo. Dentro dele, ninguém alivia.' : r.re < -1 ? 'A imprensa adora: os dois não se cumprimentam há meses.' : 'Saíram da mesma peneira, no mesmo dia. Só um pode ser o melhor da geração.'}</p>${c.th.rival ? '<button class="btn" data-a="cel" data-v="chat:rival">Conversa</button>' : ''}</div>`;
    } else if (t === 'capas') {
      b = `${volta('Suas capas')}${(C.capas || []).length ? `<ul class="cel-l cp">${C.capas.map((q, i) => `<li><button data-a="capa" data-v="${i}"><span><b>${esc(q.t)}</b><em>${h.data(q.d)}, contra o ${esc(q.op)}</em></span></button></li>`).join('')}</ul>` : '<p class="cel-v">Faça um jogo que mereça a primeira página.</p>'}`;
    } else if (t === 'chat' && QUEM[k]) {
      delete c.un[k]; let dia = ''; const ops = c.ask[k];
      b = `<header class="cel-h"><button data-a="cel" data-v="msgs" aria-label="Voltar">${IC.volta}</button><b>${esc(nome(C, k))}</b></header><div class="cel-c">${(c.th[k] || []).map(m => { const s = m.d !== dia ? `<small>${h.data(m.d)}</small>` : ''; dia = m.d; return `${s}<p class="${m.me ? 'eu' : ''}">${m.n ? `<b class="de">${esc(m.n)}</b>` : ''}${esc(m.x)}</p>`; }).join('')}</div>${ops ? `<div class="cel-o">${ops.map((o, i) => `<button data-a="cel-r" data-v="${k}:${i}">${esc(o[0])}</button>`).join('')}</div>` : ''}`;
    } else if (t === 'msgs') {
      const L = Object.keys(c.th).sort((x, y) => { const X = c.th[x], Y = c.th[y]; return (c.un[y] || 0) - (c.un[x] || 0) || (Y[Y.length - 1].d < X[X.length - 1].d ? -1 : 1); });
      b = `<header class="cel-h"><button data-a="cel" data-v="home" aria-label="Voltar">${IC.volta}</button><b>Mensagens</b></header><ul class="cel-l">${h.talks.map(q => `<li><button data-a="cel-t" data-v="${esc(q.id)}"><i style="background:#0f6b3c">${esc(q.who[0])}</i><span><b>${esc(q.who)}</b><em>${esc(q.text)}</em></span><u>1</u></button></li>`).join('')}${L.map(q => { const T = c.th[q], m = T[T.length - 1]; return `<li><button data-a="cel" data-v="chat:${q}"><i style="background:${QUEM[q][1]}">${esc(nome(C, q)[0])}</i><span><b>${esc(nome(C, q))}</b><em>${m.me ? 'Você: ' : m.n ? esc(m.n) + ': ' : ''}${esc(m.x)}</em></span>${c.un[q] ? `<u>${c.un[q]}</u>` : ''}</button></li>`; }).join('')}</ul>`;
    } else {
      const u = Object.keys(c.un)[0] ? (c.un[c.ult] ? c.ult : Object.keys(c.un)[0]) : null, T = u && c.th[u];
      const app = (a, v, cor, ic, l, q) => `<button data-a="${a}" data-v="${v}"><i style="background:${cor}">${ic}${q ? `<u>${q}</u>` : ''}</i>${l}</button>`;
      b = `${T ? `<button class="cel-n" data-a="cel" data-v="chat:${u}"><i>${IC.msg}</i><span><b>${esc(nome(C, u))}</b><em>${esc(T[T.length - 1].x)}</em></span></button>` : '<div class="cel-n vz"></div>'}<div class="cel-a">${app('cel', 'msgs', 'linear-gradient(#4fd17f,#1f9a52)', IC.msg, 'Mensagens', n)}${app('cel-go', 'career:news', 'linear-gradient(#f0518b,#b8265f)', IC.foto, 'Arquiba')}${app('cel-go', 'player:shop', 'linear-gradient(#f2b93a,#c5841a)', IC.casa, 'Vida')}${app('cel-go', 'comp:', 'linear-gradient(#4f9df0,#2465b8)', IC.taca, 'Tabela')}${app('cel-go', 'career:des', 'linear-gradient(#f57a3c,#c44a17)', IC.alvo, 'Desafios', h.premios)}${app('cel-go', 'career:offers', 'linear-gradient(#8a7cf0,#5546b8)', IC.papel, 'Propostas', h.ofertas)}${app('cel-go', 'career:conq', 'linear-gradient(#e4c65a,#a6861e)', IC.med, 'Conquistas')}${h.rival ? app('cel', 'rival', 'linear-gradient(#e0523f,#9c2417)', IC.alvo, 'Rival') : ''}${app('cel', 'capas', 'linear-gradient(#f4f1e6,#cfc8b2);color:#20302a', IC.papel, 'Capas')}${app('cel-go', 'opts:', 'linear-gradient(#8d979c,#566066)', IC.eng, 'Ajustes')}</div>${h.jogo ? `<button class="cel-j" data-a="pre">${h.jogo}</button>` : ''}<p class="cel-f">${h.seg} seguidores</p>`;
    }
    return `<div class="cel" role="dialog" aria-modal="true" aria-label="Celular">${topo}<div class="cel-b ${t}">${b}</div><button class="cel-x" data-a="cel-x" aria-label="Fechar celular"></button></div>`;
  }
  const A = { diz, evento, html, responde, naoLidas, base, nome, ARCO }; if (typeof window !== 'undefined') window.Celular = A; if (typeof module !== 'undefined' && module.exports) module.exports = A;
})();
