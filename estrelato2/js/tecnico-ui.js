/* Telas do modo Técnico. TecnicoUI.liga(u): u traz os utilitários de app.js (draw, act, kitSVG, club, emb...). A lógica mora em js/tecnico.js. */
const TecnicoUI = (() => {
'use strict';
const T = window.Tecnico, X = { C: null, tab: 'sala', sel: null, pos: 'ST', modo: 'compra', liga: null, novo: { nome: '', div: 'A', id: null }, J: null, vel: 1, tm: 0, raf: 0, nota: null };
let u = null, esc = v => v;
const K = () => window.Career, din = v => v >= 1e6 ? 'R$ ' + (v / 1e6).toFixed(v < 1e7 ? 1 : 0).replace('.', ',') + ' mi' : 'R$ ' + Math.round(v / 1e3) + ' mil';
const DIVS = ['A', 'B', 'C', 'D', 'ING', 'ING2', 'ESP', 'ESP2'], POSB = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'];
const guarda = () => { if (X.C) X.C.tec.at = Date.now(); const s = window.Save; if (s) s.extra('tecnico', X.C || { nada: 1 }); };
const clube = id => K().clubById(X.C, id), eu = () => clube(X.C.clubId), kit = id => u.kitSVG(u.kitOf(clube(id)));
const topo = (t, abas) => `<header class="mk-top tk-top"><button class="back" data-a="${abas ? 'modos' : 'tkvolta'}" aria-label="Voltar">${u.I.back}</button>${abas ? kit(X.C.clubId) : ''}<h1 class="d2 ell">${t}</h1>${abas ? `<nav class="tk-abas">${[['sala', 'Sala'], ['time', 'Time'], ['tab', 'Tabela'], ['merc', 'Mercado']].map(([k, l]) => `<button data-a="tktab" data-v="${k}" aria-pressed="${X.tab === k}">${l}${k === 'sala' && X.C.tec.caso ? '<i></i>' : ''}</button>`).join('')}</nav>` : ''}</header>`;
const desenha = h => { u.draw(`<section class="screen liso tec">${h}</section>`, 'tecnico'); u.scrollHints(); };
const media = v => String(v.toFixed(1)).replace('.', ',');

/* ---------- começo ---------- */
function vNovo() {
  const n = X.novo, L = K().clubsIn(n.div).map(c => K().clubById(null, c.id)).sort((a, b) => b.rep - a.rep); if (!n.id || !L.some(c => c.id === n.id)) n.id = L[Math.min(L.length - 1, 5)].id; const c = L.find(q => q.id === n.id);
  desenha(topo('Escolha o seu clube') + `<div class="cp2 tk-novo"><div class="cp-l"><div class="ligas">${DIVS.map(d => `<button data-a="tkdiv" data-v="${d}" aria-pressed="${n.div === d}" aria-label="${K().DIV_NAME[d]}">${u.emb(d)}</button>`).join('')}</div>
    <div class="scroll" data-k="tkn${n.div}" style="flex:1">${L.map(q => `<button class="cj" data-a="tkclu" data-v="${q.id}" aria-pressed="${q.id === n.id}"><i class="pk-c" style="--a:${esc(u.kitOf(q).shirt || '#fff')}"></i><span class="ell">${esc(q.name)}</span><b>${q.rep}</b></button>`).join('')}</div></div>
    <div class="cp-r tk-ass"><div class="tk-cl">${u.kitSVG(u.kitOf(c))}<div><h2 class="d1 fit">${esc(c.name)}</h2><p>${esc([c.city, c.stadium].filter(Boolean).join(', '))}</p></div></div>
      <p class="quote">${c.rep > 80 ? 'Aqui só o título serve. A paciência é curta.' : c.rep > 60 ? 'Clube de tradição. A torcida cobra futebol e resultado.' : c.rep > 40 ? 'Um trabalho de construção. Dá para fazer história.' : 'Pouco dinheiro, muita vontade. Todo grande técnico começou em algum lugar.'}</p>
      <label class="tk-nome">Seu nome na prancheta<input id="tk-nome" maxlength="24" autocomplete="off" value="${esc(n.nome)}" placeholder="Professor"></label>
      <button class="btn main" data-a="tkassina">Assumir o clube</button></div></div>`);
}

/* ---------- sala ---------- */
const medidor = (l, v, k) => `<div class="tk-md"><span>${l}</span>${u.bar(v / 100, k, v < 30 ? 'ruim' : '')}<b>${Math.round(v)}</b></div>`;
function vSala() {
  const C = X.C, t = C.tec, f = K().nextFixture(C), tb = T.tabela(C), outro = f && (f.home === C.clubId ? f.away : f.home), casa = f && f.home === C.clubId;
  const jogo = f ? `<div class="tk-prox"><p class="cap">${esc(f.competition || '')}, ${esc(f.label || '')}<br>${u.fmtDate(f.date)}, ${casa ? 'em casa' : 'fora de casa'}</p><div class="cp-x"><div>${kit(f.home)}<b class="ell">${esc(f.homeName)}</b></div><em>x</em><div>${kit(f.away)}<b class="ell">${esc(f.awayName)}</b></div></div>
      <p class="tk-olho">${olheiro(outro)}</p><div class="tk-b2"><button class="btn main" data-a="tkjoga">Ir para o jogo</button><button class="btn quiet" data-a="tksim">Só o resultado</button></div></div>` : '<p class="empty">Nenhum jogo marcado.</p>';
  const c = t.caso, caso = X.nota ? `<div class="tk-caso ok"><p>${esc(X.nota.x)}</p><div class="tk-ef">${X.nota.ef.map(([l, v]) => `<span class="${v > 0 ? 'mais' : 'menos'}">${esc(l)} ${v > 0 ? '▲' : '▼'}</span>`).join('')}</div><button class="btn quiet" data-a="tkok">Seguir</button></div>`
    : c ? `<div class="tk-caso"><p>${esc(c.t)}</p>${c.o.map((o, i) => `<button data-a="tkcaso" data-v="${i}">${esc(o)}</button>`).join('')}</div>`
    : t.rec.length ? `<div class="tk-caso"><p>Seu trabalho chamou atenção. ${t.rec.length > 1 ? 'Dois clubes querem' : 'Um clube quer'} conversar.</p>${t.rec.map(id => `<button data-a="tkvai" data-v="${id}">${esc(clube(id).name)}<small>${K().DIV_NAME[C.clubs[id].div]}</small></button>`).join('')}<button data-a="tkfica">Ficar no ${esc(eu().name)}</button></div>`
    : `<div class="tk-news">${C.news.slice(0, 3).map(n => `<p><b>${esc(n.title)}</b><span>${esc(n.text)}</span></p>`).join('')}</div>`;
  desenha(topo(esc(eu().name), 1) + `<div class="cp2 tk-sala"><div class="cp-l">${jogo}</div><div class="cp-r"><div class="tk-mds"><div>${medidor('Diretoria', t.dir, 'tkd')}${medidor('Torcida', t.torc, 'tkt')}${medidor('Vestiário', t.moral, 'tkm')}</div>
    <div class="tk-meta"><small>Meta</small><b>${esc(t.meta.t)}</b><p>${tb.n ? `Hoje: ${tb.eu}º lugar` : 'O campeonato ainda não começou'}</p><p class="tk-ult">${t.ult.map(r => `<i class="r${r}">${r}</i>`).join('')}</p></div></div>
    ${caso}<div class="tk-foco"><small>Treino da semana: ${T.FOCO[t.foco][1].toLowerCase()}</small><div class="seg">${Object.keys(T.FOCO).map(k => `<button data-a="tkfoco" data-v="${k}" aria-pressed="${t.foco === k}">${T.FOCO[k][0]}</button>`).join('')}</div></div></div></div>`);
}
function olheiro(id) { const x = K().tecTime(X.C, id), m = K().tecTime(X.C, X.C.clubId), d = x.avg - m.avg, c = x.rows.slice().sort((a, b) => b[5] - a[5])[0], F = X.C.clubs[id].f || '4-3-3'; return `Olheiro: joga no ${F}. ${d > 4 ? 'É bem mais forte que a gente.' : d > 1.2 ? 'Um pouco mais forte.' : d > -1.2 ? 'Jogo parelho.' : 'Somos favoritos.'} Cuidado com <b>${esc(c[1])}</b>.`; }

/* ---------- time ---------- */
const barra = v => `<i class="tk-en${v < 55 ? ' ruim' : v < 75 ? ' meio' : ''}" style="--v:${v / 100}"></i>`;
function vTime() {
  const C = X.C, t = C.tec, x = K().tecTime(C, C.clubId), sl = Engine.FORMS[t.f], ids = new Set(x.rows.map(r => r[0])), s = X.sel, mk = u.kitOf(eu());
  const L = C.sq[C.clubId].slice().sort((a, b) => (s != null ? K().encaixe(x.slots[s], T.pos(b)) * b[5] - K().encaixe(x.slots[s], T.pos(a)) * a[5] : a[3] - b[3] || b[5] - a[5]));
  desenha(topo(esc(eu().name), 1) + `<div class="cp2 tk-time"><div class="cp-l"><div class="field">${u.FIELD}${x.rows.map((r, i) => `<button class="spot tk-p${s === i ? ' on' : ''}" data-a="tkspot" data-v="${i}" style="left:${7 + sl[i][1] * 108}%;top:${7 + sl[i][2] * 80}%">${u.kitSVG(i ? mk : eu().gkKit || mk, r[2])}<span class="ell nm" style="display:block">${esc(T.curto(r[1]))}</span><span class="tk-pe"><b class="${K().encaixe(x.slots[i], T.pos(r)) < .9 ? 'fora' : ''}">${u.POS[x.slots[i]]} ${r[5]}</b>${barra(T.en(C, r[0]))}</span></button>`).join('')}</div></div>
    <div class="cp-r"><div class="tk-taq"><label>Formação<select data-t="f">${Object.keys(K().formas()).map(f => `<option${f === t.f ? ' selected' : ''}>${f}</option>`).join('')}</select></label><label>Estilo<select data-t="est">${Object.keys(T.ESTILO).map(k => `<option value="${k}"${k === t.est ? ' selected' : ''}>${T.ESTILO[k][0]}</option>`).join('')}</select></label><button class="btn quiet" data-a="tkmelhor">Escalar por mim</button></div>
    <p class="cap">${s != null ? `Quem joga de ${u.POSN[x.slots[s]].toLowerCase()}?` : `${T.ESTILO[t.est][1]} Toque em uma posição para trocar.`}</p>
    <div class="scroll" data-k="tkel" style="flex:1">${L.map(r => { const o = C.out[r[0]], nt = t.nt[r[0]]; return `<button class="cj tk-l${ids.has(r[0]) ? ' tit' : ''}" data-a="tkpoe" data-v="${esc(r[0])}"${o ? ' disabled' : ''}><i>${u.POS[T.pos(r)]}</i><span class="ell">${esc(r[1])}</span><em>${o ? (o[0] === 'L' ? 'Lesão' : 'Suspenso') : nt && nt[1] ? media(nt[0] / nt[1]) : r[4] + ' anos'}</em>${barra(T.en(C, r[0]))}<b>${r[5]}</b></button>`; }).join('')}</div></div></div>`);
}

/* ---------- tabela ---------- */
function vTab() {
  const C = X.C, d = X.liga || C.clubs[C.clubId].div, L = K().table(C, d), cs = K().topScorers(C, d, 12), tt = C.tec;
  desenha(topo(esc(eu().name), 1) + `<div class="cp2 tk-tab"><div class="cp-l"><div class="ligas">${DIVS.filter(k => C.comps[k]).map(k => `<button data-a="tkliga" data-v="${k}" aria-pressed="${k === d}" aria-label="${K().DIV_NAME[k]}">${u.emb(k)}</button>`).join('')}</div><div class="scroll" data-k="tkt${d}" style="flex:1"><table><thead><tr><th></th><th class="l">${K().DIV_NAME[d]}</th><th>P</th><th>J</th><th>V</th><th>SG</th></tr></thead><tbody>${L.map((r, i) => { const id = r.clubId || r.id; return `<tr class="${id === C.clubId ? 'me' : ''}"><td class="num">${i + 1}</td><td class="l nm">${esc(clube(id).name)}</td><td class="pt">${r.pts != null ? r.pts : r.points}</td><td>${r.p != null ? r.p : r.played}</td><td>${r.w != null ? r.w : r.won}</td><td>${r.gd != null ? r.gd : (r.gf - r.ga)}</td></tr>`; }).join('')}</tbody></table></div></div>
    <div class="cp-r"><h2 class="d3">Artilharia</h2><div class="scroll" data-k="tka${d}" style="flex:1"><table><tbody>${cs.length ? '' : '<tr><td class="l">Ninguém marcou ainda.</td></tr>'}${cs.map((r, i) => `<tr class="${r.clubId === C.clubId ? 'me' : ''}"><td class="num">${i + 1}</td><td class="l nm">${esc(r.name)}</td><td class="l">${esc(r.club)}</td><td class="pt">${r.goals}</td></tr>`).join('')}</tbody></table></div>
    <div class="tk-cv"><h2 class="d3">Seu currículo</h2><p><b>${tt.v}</b> vitórias, <b>${tt.e}</b> empates e <b>${tt.d}</b> derrotas</p>${tt.tit.length ? `<p>${tt.tit.slice(-4).map(q => `${esc(q[1])} ${q[0]}`).join(', ')}</p>` : tt.hist.length ? `<p>${tt.hist.slice(-3).map(h => `${h.ano}: ${esc(h.clube)}, ${esc(h.txt.toLowerCase())}`).join('<br>')}</p>` : '<p>A primeira página ainda está em branco.</p>'}<button class="tk-re" data-a="tknovo">Recomeçar em outro clube</button></div></div></div>`);
}

/* ---------- mercado ---------- */
function vMerc() {
  const C = X.C, j = T.janela(C), cp = X.modo === 'compra', L = cp ? T.alvos(C, { pos: X.pos }) : C.sq[C.clubId].slice().sort((a, b) => b[5] - a[5]).map(r => ({ id: r[0], r, preco: T.venda(C, r), quer: true, clube: null })), ids = new Set(K().tecTime(C, C.clubId).rows.map(r => r[0]));
  desenha(topo(esc(eu().name), 1) + `<div class="tk-merc"><div class="tk-cx"><div><small>Em caixa</small><b>${din(C.tec.cx)}</b></div><div><small>${j.open ? 'Janela aberta até' : 'A janela abre em'}</small><b>${u.fmtDate(j.open ? j.to : j.from)}</b></div>${u.seg('tkmodo', [['compra', 'Contratar'], ['venda', 'Vender']], X.modo)}</div>
    ${cp ? `<div class="seg tk-pos">${POSB.map(p => `<button data-a="tkpos" data-v="${p}" aria-pressed="${p === X.pos}">${u.POS[p]}</button>`).join('')}</div>` : ''}
    <div class="scroll" data-k="tkm${X.modo}${X.pos}" style="flex:1"><div class="tk-g">${L.map(a => `<button class="tk-al${a.quer ? '' : ' nao'}" data-a="${cp ? 'tkcompra' : 'tkvende'}" data-v="${esc(a.id)}"${j.open ? '' : ' disabled'}><b>${a.r[5]}</b><span class="ell">${esc(a.r[1])}</span><em class="ell">${cp ? esc(clube(a.clube).name) : u.POS[T.pos(a.r)] + (ids.has(a.id) ? ', titular' : '')}, ${a.r[4]} anos${cp && a.r[6] - a.r[5] > 5 ? ', promessa' : ''}</em><i>${cp && !a.quer ? 'Não viria' : din(a.preco)}</i></button>`).join('') || '<p class="empty">Ninguém nessa posição cabe no projeto agora.</p>'}</div></div></div>`);
}
const vista = () => { if (!X.C) return vNovo(); ({ sala: vSala, time: vTime, tab: vTab, merc: vMerc })[X.tab](); };

/* ---------- partida ---------- */
const cor = h => { const m = /^#(..)(..)(..)/.exec(h || '#ffffff'); return m ? m.slice(1).map(x => parseInt(x, 16)) : [255, 255, 255]; }, longe = (a, b) => { const p = cor(a), q = cor(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
function abre() {
  const J = X.J = T.jogo(X.C); if (!J) return u.toast('Nenhum jogo marcado.'); const c = J.t.map(t => clube(t.id)), k0 = u.kitOf(c[0]); let k1 = u.kitOf(c[1]); if (longe(k0.shirt, k1.shirt) < 110 && c[1].kits && c[1].kits[1]) k1 = c[1].kits[1]; J.cor = [k0, k1].map(k => [k.shirt || '#fff', k.num || k.shirt2 || '#111']); if (longe(J.cor[0][0], J.cor[1][0]) < 60) J.cor[1] = ['#f4f4f4', '#111'];
  X.vel = 1; X.pausa = false;
  desenha(`<div class="tk-jogo"><header class="tk-plc"><span class="ell r">${esc(J.t[0].nome)}</span><i style="background:${J.cor[0][0]}"></i><b id="tk-sc">0 x 0</b><i style="background:${J.cor[1][0]}"></i><span class="ell">${esc(J.t[1].nome)}</span><time id="tk-min">0'</time></header>
    <div class="tk-meio"><div class="tk-cpo"><canvas id="tk-cv"></canvas><div class="tk-gol" id="tk-gol"></div></div><div class="tk-lado"><div class="tk-num" id="tk-num"></div><ol class="tk-feed scroll" id="tk-feed" aria-live="polite"></ol></div></div>
    <footer class="tk-cmd"><div class="seg" id="tk-ment">${T.MENT.map((m, i) => `<button data-a="tkment" data-v="${i}" aria-pressed="${X.C.tec.ment === i}">${m}</button>`).join('')}</div><div class="tk-gr">${Object.keys(T.GRITOS).map(k => `<button class="btn" data-a="tkgrita" data-v="${k}">${T.GRITOS[k][0]}</button>`).join('')}</div><button class="btn main" data-a="tkbanco"><span>Banco, <span id="tk-sb">5</span> trocas</span></button><button class="btn quiet" data-a="tkvel" id="tk-vel">1x</button></footer></div>`);
  J.v = palco(J); poeNum(); passo(900);
}
const passo = ms => { clearTimeout(X.tm); X.tm = setTimeout(anda, ms); };
function linha(e) { const f = u.$('#tk-feed'); if (!f) return; const li = document.createElement('li'); li.className = `k-${e.k}${e.ti === X.J.eu ? ' nos' : e.ti >= 0 ? ' eles' : ''}`; li.innerHTML = `<b>${e.m}'</b><span>${esc(e.x)}</span>`; f.prepend(li); while (f.children.length > 40) f.lastChild.remove(); }
function poeNum() {
  const J = X.J, a = J.t[0].st, b = J.t[1].st, q = u.$('#tk-num'); if (!q) return; const l = (x, n, y) => `<p><b>${x}</b><span>${n}</span><b>${y}</b></p>`;
  q.innerHTML = l(Math.round(a.pos) + '%', 'Posse', Math.round(b.pos) + '%') + l(a.ch, 'Finalizações', b.ch) + l(a.al, 'No gol', b.al); u.$('#tk-sc').textContent = `${J.sc[0]} x ${J.sc[1]}`; u.$('#tk-min').textContent = J.min + "'"; u.$('#tk-sb').textContent = J.t[J.eu].subs; u.$$('[data-a=tkgrita]').forEach(n => { n.disabled = J.cd > J.min; });
}
function anda() {
  const J = X.J; if (!J || !u.$('#tk-cv')) return; if (X.pausa) return; const ev = T.tick(J); let ms = [760, 260][X.vel - 1] || 760;
  for (const e of ev) { linha(e); J.v.ev(e); if (e.k === 'gol') { ms = X.vel > 1 ? 1300 : 2300; const g = u.$('#tk-gol'); g.className = 'tk-gol vai' + (e.ti === J.eu ? ' nos' : ''); g.innerHTML = `<b>Gol</b><span>${esc(J.t[e.ti].nome)}</span>`; setTimeout(() => { g.className = 'tk-gol'; }, ms - 200); } else if (e.k === 'def' || e.k === 'trave') ms = Math.max(ms, X.vel > 1 ? 420 : 1050); else if (e.k === 'vm') ms = 1200; }
  poeNum(); if (J.fim) return void setTimeout(fim, 1300); if (J.meio) return void setTimeout(intervalo, 700); passo(ms);
}
function intervalo() {
  const J = X.J, d = J.sc[J.eu] - J.sc[1 - J.eu]; X.pausa = true;
  u.sheet(`<h2 class="d2">Vestiário, ${J.sc[0]} x ${J.sc[1]}</h2><p class="quote">${d > 0 ? 'O time está na frente, mas o jogo não acabou.' : d < 0 ? 'Cabeças baixas. Todos esperam a sua palavra.' : 'Tudo igual. Uma palavra pode mudar o segundo tempo.'}</p><div class="tk-prel">${['“Estão jogando muito. Continuem assim.”', '“Isso não é o nosso time! Quero raça!”', '“Calma. Respirem, bebam água e confiem no plano.”'].map((x, i) => `<button data-a="tkprel" data-v="${i}">${x}</button>`).join('')}</div>`, () => {});
}
function banco() {
  const J = X.J, M = J.t[J.eu]; X.pausa = true; clearTimeout(X.tm); X.sai = X.sai && M.L.some(p => p.id === X.sai) ? X.sai : null; const s = M.L.find(p => p.id === X.sai), B = M.B.slice().sort((a, b) => s ? K().encaixe(s.sl, b.pos) * b.r[5] - K().encaixe(s.sl, a.pos) * a.r[5] : 0), li = (p, a, on, off) => `<button class="cj tk-l" data-a="${a}" data-v="${esc(p.id)}" aria-pressed="${!!on}"${off ? ' disabled' : ''}><i>${u.POS[a === 'tksai' ? p.sl : p.pos]}</i><span class="ell">${esc(p.nome)}</span><em>${a === 'tksai' ? media(Math.max(3, Math.min(10, p.nt))) : ''}</em>${barra(p.en)}<b>${p.r[5]}</b></button>`;
  u.sheet(`<div class="tk-bh"><h2 class="d2">${s ? `Sai ${esc(s.nome)}. Quem entra?` : 'Quem sai?'}</h2><button class="btn main" data-a="tkvolt">Voltar ao jogo</button></div><div class="tk-bc"><div class="scroll">${M.L.map(p => li(p, 'tksai', p.id === X.sai, !M.subs)).join('')}</div><div class="scroll">${B.map(p => li(p, 'tkentra', 0, !s || !M.subs)).join('')}</div></div>`, () => u.act.tkvolt());
  const v = u.$('.sheet'); if (v) v.classList.add('tk-sh');
}
// campo visto de cima: os pontos seguem a formação e a bola; os lances vêm da simulação
function palco(J) {
  const cv = u.$('#tk-cv'), g = cv.getContext('2d'), F = J.t.map(t => Engine.FORMS[t.f] || Engine.FORMS['4-3-3']); let bx = .5, by = .5, dono = 0, alvo = null, prox = 0, W = 0, H = 0, px = 1, t0 = performance.now(), preso = 0; const P = [0, 1].map(ti => F[ti].map(([, x, y], i) => ({ x: ti ? 1 - x * .5 : x * .5, y: ti ? 1 - y : y, bx: x, by: y, f: Math.random() * 6, i })));
  function quadro(t) {
    if (!cv.isConnected) return; X.raf = requestAnimationFrame(quadro); const dt = Math.min(.05, (t - t0) / 1000); t0 = t; const r = cv.parentElement.getBoundingClientRect(), q = Math.min(2, window.devicePixelRatio || 1); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { W = r.width; H = r.height; cv.width = W * q; cv.height = H * q; px = q; } if (!W) return;
    const s = (X.pausa ? .15 : 1) * (X.vel > 1 ? 1.8 : 1), livre = t > preso;
    if (livre && t > prox) { prox = t + (520 + Math.random() * 700) / s; if (Math.random() < .3) dono = Math.random() * 100 < J.t[0].st.pos ? 0 : 1; const L = P[dono].filter(p => p.i && J.t[dono].L[p.i]), fr = L.slice().sort((a, b) => Math.hypot(a.x - bx, a.y - by) - Math.hypot(b.x - bx, b.y - by)), w = fr[1 + (Math.random() * Math.min(5, fr.length - 1) | 0)]; alvo = w || null; }
    const ax = alvo && livre ? alvo.x + (dono ? -.012 : .012) : X.gx, ay = alvo && livre ? alvo.y : X.gy; if (ax != null) { const k = 1 - Math.exp(-dt * (livre ? 4.2 : 6) * s); bx += (ax - bx) * k; by += (ay - by) * k; }
    P.forEach((L, ti) => L.forEach(p => { if (!J.t[ti].L[p.i]) return; const at = dono === ti, me = [-.05, -.025, 0, .03, .06][J.t[ti].ment], bxx = ti ? 1 - bx : bx, byy = ti ? 1 - by : by, x = p.i ? p.bx * .72 + (bxx - .5) * .42 + (at ? .13 : .02) + me : .035 + Math.max(0, bxx - .3) * .06, y = p.i ? p.by + (byy - p.by) * (at ? .1 : .24) : .5 + (byy - .5) * .12, tx = Math.max(.02, Math.min(.96, x + Math.sin(t / 900 + p.f) * .012)), ty = Math.max(.04, Math.min(.96, y + Math.cos(t / 1100 + p.f * 2) * .018)); const X0 = ti ? 1 - tx : tx, Y0 = ti ? 1 - ty : ty, k = 1 - Math.exp(-dt * 2.1 * s); p.x += (X0 - p.x) * k; p.y += (Y0 - p.y) * k; }));
    g.setTransform(px, 0, 0, px, 0, 0); const m = 10, w = W - m * 2, h = H - m * 2, gx = x => m + x * w, gy = y => m + y * h; for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#1d7a3c' : '#1a7037'; g.fillRect(i * W / 12, 0, W / 12 + 1, H); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.strokeRect(m, m, w, h); g.beginPath(); g.moveTo(gx(.5), m); g.lineTo(gx(.5), m + h); g.moveTo(gx(.5) + h * .135, gy(.5)); g.arc(gx(.5), gy(.5), h * .135, 0, 7); g.stroke(); for (const e of [0, 1]) { const x = e ? gx(1) : gx(0), z = e ? -1 : 1; g.strokeRect(x, gy(.204), z * w * .157, h * .592); g.strokeRect(x, gy(.365), z * w * .052, h * .27); g.strokeRect(x, gy(.446), -z * 6, h * .108); }
    const R = Math.max(7, H * .026); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${R * 1.05}px Anybody, sans-serif`; P.forEach((L, ti) => L.forEach(p => { const o = J.t[ti].L[p.i]; if (!o) return; const x = gx(p.x), y = gy(p.y); g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x + 2, y + 3, R, R * .8, 0, 0, 7); g.fill(); g.fillStyle = p.i ? J.cor[ti][0] : '#ffb300'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.lineWidth = ti === J.eu ? 2 : 1; g.strokeStyle = ti === J.eu ? '#ffd21f' : 'rgba(0,0,0,.55)'; g.stroke(); g.fillStyle = p.i ? J.cor[ti][1] : '#111'; g.fillText(o.num, x, y + .5); }));
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(gx(bx) + 2, gy(by) + 3, R * .42, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(gx(bx), gy(by), R * .42, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1; g.stroke();
  }
  X.gx = X.gy = null; X.raf = requestAnimationFrame(quadro);
  return { ev(e) { if (!['gol', 'def', 'trave', 'fora'].includes(e.k)) return; dono = e.ti; const z = e.ti ? 0 : 1, l = .5 + (Math.random() - .5) * .09; X.gx = e.k === 'gol' ? (z ? 1.006 : -.006) : e.k === 'fora' ? (z ? 1.01 : -.01) : (z ? .985 : .015); X.gy = e.k === 'fora' ? .5 + (Math.random() < .5 ? -1 : 1) * .1 : e.k === 'trave' ? .447 : l; preso = performance.now() + (e.k === 'gol' ? 1900 : 700) / (X.vel > 1 ? 1.8 : 1); if (e.k === 'gol') setTimeout(() => { X.gx = X.gy = .5; dono = 1 - e.ti; }, 1200 / (X.vel > 1 ? 1.8 : 1)); } };
}

/* ---------- fim de jogo e de temporada ---------- */
function fim() {
  const C = X.C, J = X.J, a = Object.assign({}, C.tec, { cx: C.tec.cx }); clearTimeout(X.tm); cancelAnimationFrame(X.raf); const r = X.r = T.fecha(C, J), t = C.tec; X.J = null; X.tab = 'sala'; X.sel = null; X.nota = null; guarda();
  const so = r.rep.shootout, d = (l, k) => { const v = Math.round(t[k] - a[k]); return `<p><span>${l}</span><b class="${v > 0 ? 'mais' : v < 0 ? 'menos' : ''}">${v > 0 ? '+' : ''}${v}</b></p>`; }, gols = J.ev.filter(e => e.k === 'gol').map(e => { const p = J.t[e.ti].L.concat(J.t[e.ti].fora).find(q => q.id === e.a); return `<span class="${e.ti === J.eu ? 'nos' : ''}">${esc(p ? p.nome : '')} ${e.m}'</span>`; }).join('');
  desenha(`<div class="tk-fim"><header><p class="cap">${esc(J.f.competition || '')}, ${esc(J.f.label || '')}</p><h1 class="d1">${r.v > 0 ? (r.dif > 2 ? 'Goleada!' : 'Vitória') : r.v < 0 ? (r.dif < -2 ? 'Noite para esquecer' : 'Derrota') : 'Empate'}</h1><div class="tk-res"><span class="ell r">${esc(J.t[0].nome)}</span>${kit(J.t[0].id)}<b>${J.sc[0]} x ${J.sc[1]}</b>${kit(J.t[1].id)}<span class="ell">${esc(J.t[1].nome)}</span></div>${so ? `<p>${so[0]} a ${so[1]} nos pênaltis</p>` : ''}<p class="tk-gls">${gols}</p></header>
    <div class="tk-fb"><div class="scroll">${r.P.map(p => `<p class="tk-nt"><i>${u.POS[p.sl]}</i><span class="ell">${esc(p.name)}</span><em>${p.goals ? `${p.goals} gol${p.goals > 1 ? 's' : ''} ` : ''}${p.assists ? `${p.assists} ass.` : ''}</em><b class="${p.rating >= 7.5 ? 'mais' : p.rating < 5.8 ? 'menos' : ''}">${media(p.rating)}</b></p>`).join('')}</div>
    <div class="tk-ef2">${d('Diretoria', 'dir')}${d('Torcida', 'torc')}${d('Vestiário', 'moral')}<p><span>Bilheteria e TV</span><b>${din(r.renda)}</b></p>${r.novos.length ? `<p class="tk-ev">Evoluiu: ${r.novos.map(esc).join(', ')}</p>` : ''}<button class="btn main" data-a="tkseg">Continuar</button></div></div></div>`);
}
function vAno(e) {
  desenha(`<div class="tk-carta"><p class="cap">Fim da temporada ${e.ano}</p><h1 class="d1">${e.tit.length ? 'Campeão!' : e.demitido ? 'Fim da linha' : e.ok ? 'Missão cumprida' : 'Ficou devendo'}</h1><p class="quote">${esc(e.label)}. ${e.tit.length ? `Títulos: ${e.tit.map(esc).join(', ')}. ` : ''}${e.sobe ? 'O clube subiu de divisão. ' : ''}${e.cai ? 'O clube foi rebaixado. ' : ''}A meta era ${esc(e.meta.toLowerCase())}.</p><p class="quote">${e.demitido ? '“Agradecemos o seu trabalho, mas o clube vai seguir outro caminho.”' : e.ok ? '“O presidente quer um abraço e uma foto. O contrato continua.”' : '“Você fica. Mas a próxima temporada começa sem crédito.”'}</p>${e.demitido ? opcoes() : `<button class="btn main" data-a="tksala">Começar ${e.ano + 1}</button>`}</div>`);
}
const opcoes = () => `<p class="cap">Quem quer você agora</p><div class="tk-op">${X.C.tec.rec.map(id => `<button data-a="tkvai" data-v="${id}">${kit(id)}<b class="ell">${esc(clube(id).name)}</b><small>${K().DIV_NAME[X.C.clubs[id].div]}</small></button>`).join('')}</div>`;
const vRua = () => desenha(`<div class="tk-carta"><p class="cap">Reunião a portas fechadas</p><h1 class="d1">Você foi demitido</h1><p class="quote">A diretoria perdeu a paciência. No estacionamento, um torcedor pede uma última foto. O telefone já está tocando.</p>${opcoes()}</div>`);

function liga(q) {
  u = q; esc = q.esc; const A = q.act, re = () => { guarda(); vista(); };
  A.tecnico = () => { q.solta(); if (X.C && X.C.tec.dem) return vRua(); X.nota = null; vista(); }; A.tkvolta = () => A.modos();
  A.tkdiv = v => { nome(); X.novo.div = v; X.novo.id = null; vNovo(); }; A.tkclu = v => { nome(); X.novo.id = v; vNovo(); };
  A.tkassina = () => { nome(); try { X.C = T.nova({ clubId: X.novo.id, nome: X.novo.nome || 'Professor' }); } catch (e) { q.errors.push('tecnico ' + e.message); return q.toast('O clube não respondeu. Tente de novo.'); } X.tab = 'sala'; X.liga = null; re(); };
  A.tktab = v => { X.tab = v; X.sel = null; X.nota = null; vista(); }; A.tkfoco = v => { X.C.tec.foco = v; re(); };
  A.tkcaso = v => { X.nota = T.resolve(X.C, +v); re(); }; A.tkok = () => { X.nota = null; vista(); }; A.tkfica = () => { X.C.tec.rec = []; X.C.tec.torc = Math.min(100, X.C.tec.torc + 6); X.nota = { x: 'A notícia de que você fica correu a cidade.', ef: [['Torcida', 1]] }; re(); };
  A.tkvai = v => { const vai = () => { T.muda(X.C, v); X.C.tec.dem = 0; X.tab = 'sala'; X.liga = null; X.nota = null; re(); }; if (X.C.tec.dem) vai(); else q.ask('Trocar de clube?', `Você deixa o ${esc(eu().name)} e assume o ${esc(clube(v).name)}.`, 'Assumir', vai); };
  A.tkspot = v => { X.sel = X.sel === +v ? null : +v; vTime(); }; A.tkpoe = v => { if (X.sel == null) return q.toast('Primeiro toque em uma posição no campo.'); const m = T.poe(X.C, X.sel, v); if (m) return q.toast(m); X.sel = null; re(); }; A.tkmelhor = () => { T.melhor(X.C); X.sel = null; re(); };
  A.tkliga = v => { X.liga = v; vTab(); }; A.tkpos = v => { X.pos = v; vMerc(); }; A.tkmodo = v => { X.modo = v; vMerc(); };
  A.tkcompra = v => { const a = T.alvos(X.C, { pos: X.pos }).find(q2 => q2.id === v); if (!a) return; q.ask(`Contratar ${esc(a.r[1])}?`, `${din(a.preco)} para o ${esc(clube(a.clube).name)}. Você tem ${din(X.C.tec.cx)}.`, 'Contratar', () => { const m = T.compra(X.C, v); if (m) return q.toast(esc(m)); re(); q.toast(`${esc(a.r[1])} é do ${esc(eu().name)}!`); }); };
  A.tkvende = v => { const r = T.linha(X.C, v); if (!r) return; q.ask(`Vender ${esc(r[1])}?`, `A proposta é de ${din(T.venda(X.C, r))}.`, 'Vender', () => { const m = T.vende(X.C, v); if (m) return q.toast(esc(m)); re(); }); };
  A.tkjoga = () => abre(); A.tksim = () => { X.J = T.jogo(X.C); if (X.J) { T.auxiliar(X.J); while (!X.J.fim) { X.J.meio = false; T.tick(X.J); } fim(); } };
  A.tkment = v => { X.C.tec.ment = X.J.t[X.J.eu].ment = +v; q.$$('#tk-ment button').forEach((b, i) => b.setAttribute('aria-pressed', i === +v)); };
  A.tkgrita = v => { const m = T.grita(X.J, v); if (m) { linha({ m: X.J.min, k: 'grito', ti: X.J.eu, x: `“${T.GRITOS[v][0]}” ${m}` }); poeNum(); } }; A.tkvel = () => { X.vel = X.vel > 1 ? 1 : 2; q.$('#tk-vel').textContent = X.vel + 'x'; };
  A.tkprel = v => { q.closeSheet(); linha({ m: 45, k: 'grito', ti: X.J.eu, x: T.preleca(X.J, +v) }); X.pausa = false; passo(700); }; A.tkbanco = () => { if (X.J && !X.J.fim && !X.J.meio) { X.sai = null; banco(); } }; A.tkvolt = () => { q.closeSheet(); if (X.pausa) { X.pausa = false; passo(500); } }; A.tksai = v => { X.sai = v; banco(); }; A.tkentra = v => { const n = X.J.ev.length; if (T.troca(X.J, X.J.eu, X.sai, v)) { X.J.ev.slice(n).forEach(linha); poeNum(); } X.sai = null; banco(); };
  A.tkseg = () => { const r = X.r; X.r = null; if (r && r.fimAno) { if (r.fimAno.demitido) X.C.tec.dem = 1; guarda(); return vAno(r.fimAno); } if (r && r.demitido) { X.C.tec.dem = 1; guarda(); return vRua(); } vista(); }; A.tksala = () => { X.tab = 'sala'; vista(); };
  A.tknovo = () => q.ask('Recomeçar no modo Técnico?', 'O trabalho atual será descartado.', 'Recomeçar', () => { X.C = null; guarda(); vNovo(); });
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.t; if (!k || !X.C) return; if (k === 'f') T.forma(X.C, e.target.value); else X.C.tec[k] = e.target.value; X.sel = null; re(); });
}
const nome = () => { const i = u.$('#tk-nome'); if (i) X.novo.nome = i.value; };
const info = () => X.C ? { nome: X.C.tec.nome, clube: clube(X.C.clubId).name } : null;
return { liga, info, carrega: o => { if (o && o.tec) X.C = o; }, X };
})();
window.TecnicoUI = TecnicoUI;
