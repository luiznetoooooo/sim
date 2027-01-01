/* Disputa de pênaltis: cinco cobranças para cada lado e depois alternadas. O usuário bate todas as do seu time e escolhe o lado do goleiro.
 * Modo da tela de abertura, fora da carreira. Penaltis.abre(clubId), tab(ui) -> HTML ; spec(usuário salvo ou null) -> argumentos de Match.start ; resolve {fim, venceu, denovo} */
const Penaltis = (() => {
'use strict';
const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DIV = { A: 'Série A', B: 'Série B', C: 'Série C', D: 'Série D', ING: 'Premier League', ING2: 'Championship', ESP: 'La Liga', ESP2: 'LaLiga 2', ITA: 'Serie A da Itália', GER: 'Bundesliga', FRA: 'Ligue 1', POR: 'Liga Portugal', ITA2: 'Serie B da Itália', GER2: '2. Bundesliga', FRA2: 'Ligue 2', POR2: 'Liga Portugal 2', NED: 'Eredivisie', NED2: 'Eerste Divisie', ARG: 'Liga Argentina', ARG2: 'Primera Nacional' }, KEY = 'rumo-pens';
const T = { me: null, foe: null, lado: 0, div: 'A' };                 // times escolhidos, qual dos dois a lista troca e a divisão aberta
let r = { v: 0, d: 0 }; try { r = Object.assign(r, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sem armazenamento: vale só nesta visita */ }
const conta = v => { r[v ? 'v' : 'd']++; try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) { /* idem */ } };
const lista = d => Career.clubsIn(d).sort((a, b) => a.name.localeCompare(b.name, 'pt'));
function abre(clubId) {                                               // só ao entrar na tela: começa com o seu clube
  if (!T.me) T.me = clubId && Career.clubDiv(clubId) ? clubId : lista('A')[0].id;
  if (!T.foe || T.foe === T.me) T.foe = lista(Career.clubDiv(T.me)).find(c => c.id !== T.me).id;
  T.div = Career.clubDiv(T.lado ? T.foe : T.me);
}
function pick(v) {
  const [k, x] = [v[0], v.slice(2)];
  if (k === 'd') T.div = x;
  else if (k === 'l') { T.lado = +x; T.div = Career.clubDiv(T.lado ? T.foe : T.me); }
  else { const o = T.lado ? 'me' : 'foe', q = T.lado ? 'foe' : 'me'; if (T[o] === x) T[o] = T[q]; T[q] = x; }
}
function tab(ui) {
  const at = T.lado ? T.foe : T.me, lado = (id, i) => { const c = ui.club(id); return `<button class="pk-t" data-a="psel" data-v="l:${i}" aria-pressed="${T.lado === i}"><small>${i ? 'Adversário' : 'Seu time'}</small>${ui.kitSVG(ui.kitOf(c))}<b class="ell">${esc(c.name)}</b></button>`; };
  return `<div class="tr pk"><div class="tr-l"><p class="tr-n">${T.lado ? 'Escolha o adversário' : 'Escolha o seu time'}</p><div class="ligas">${Object.keys(DIV).map(d => `<button data-a="psel" data-v="d:${d}" aria-pressed="${T.div === d}" aria-label="${DIV[d]}">${window.Temas ? Temas.emblema(d) : d}</button>`).join('')}</div>
      <ul class="tr-list scroll" data-k="pk${T.lado}${T.div}">${lista(T.div).map(c => `<li><button data-a="psel" data-v="c:${c.id}" aria-pressed="${c.id === at}"><i class="pk-c" style="--a:${esc(ui.kitOf(ui.club(c.id)).shirt || '#fff')}"></i><span class="ell">${esc(c.name)}</span></button></li>`).join('')}</ul></div>
    <div class="tr-c"><div class="pk-v">${lado(T.me, 0)}<em>x</em>${lado(T.foe, 1)}</div>
      <div class="tr-i"><div><p>São cinco cobranças para cada lado. Você bate as do seu time e comanda o goleiro nas do adversário.</p>${r.v + r.d ? `<p class="tr-at"><b>${r.v}</b> ${r.v === 1 ? 'vitória' : 'vitórias'} e <b>${r.d}</b> ${r.d === 1 ? 'derrota' : 'derrotas'}</p>` : ''}</div>
      <div class="tr-b"><button class="btn main" data-a="pplay">Começar</button></div></div></div></div>`;
}
// usa uma carreira descartável só para montar os dois times; u é o jogador salvo, se houver
function spec(u) {
  const C = Career.newCareer({ name: u ? u.name : 'Você', pos: u && u.pos !== 'GK' ? u.pos : 'ST', foot: u ? u.foot : 'R', height: u ? u.height : 180, app: u ? u.app : { skin: 2, hair: 1, hairColor: 0, beard: 0, boots: 1, sleeves: 'curta' }, country: 'BRA', division: Career.clubDiv(T.me), clubId: T.me, num: u ? u.num : 10 });
  if (u) { Object.assign(C.user.attrs, u.attrs); C.user.ovr = u.ovr; }
  const base = Career.nextFixture(C), s = Career.matchSpec(C, { ...base, id: 'pen' + Date.now(), home: T.me, away: T.foe, decide: null }), H = s.home, lineup = H.lineup.slice();
  if (!lineup.some(p => p.isUser)) { const q = H.bench.find(p => p.isUser) || Career.squad(C).find(p => p.isUser); let k = lineup.findIndex(p => p.pos === q.pos); if (k < 1) k = 10; lineup[k] = q; }
  return { home: { ...H, lineup, bench: [] }, away: { ...s.away, bench: [] }, refKit: s.refKit, userTeam: 0, userSubIn: null, userOut: false, skipIntro: true, venue: { ...s.venue, time: 'noite' }, competition: 'Pênaltis', label: 'Disputa de pênaltis', drill: create() };
}

function create() {
  let m, u, gks, foes, mates, dbg, end, ui, over = false, logI = 0, ft = 0;
  const S = { res: [[], []], vez: 0, n: 0, t: 0, shotT: -1, state: 'pausa', wait: 0, r: null };
  const root = () => document.querySelector('.match'), $ = q => ui && ui.querySelector(q), gols = t => S.res[t].filter(Boolean).length;
  function setup(match) {
    m = match; u = m.userPlayer; gks = [0, 1].map(t => m.players.find(p => p.team === t && p.line === 'G'));
    mates = m.players.filter(p => p.team === 0 && p !== u && p !== gks[0]).slice(-3);
    foes = m.players.filter(p => p.team === 1 && p !== gks[1]).sort((a, b) => b.a.shoot - a.a.shoot).slice(0, 5);
    m.subsOn = false; for (const p of m.players) p.onPitch = p === u || gks.includes(p) || mates.includes(p) || foes.includes(p);
    Engine.setLive(m, true); m.tm[1].lv = { ...m.tm[1].lv, gk: m.tm[1].lv.gk * .75 }; S.vez = m.rng() < .5 ? 0 : 1; arma();
  }
  function arma() {                                          // próxima cobrança
    for (const p of m.players) Object.assign(p, { vx: 0, vz: 0, act: null, kick: null, tk: null, dive: null, run: null, stun: 0, hasBall: false, kickCd: 0, set: false, psi: null, bd: null, stam: 1, savT: null, eu: null });
    Object.assign(m.ball, { vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, sz: 0, px: 0, owner: null, held: false, kick: null, target: null, shot: null, slideTo: 0, inGoal: 0, hitPost: 0, off: null }); m.goalInfo = null; m.pass = null; m.uq = null; m.lastShot = null; m.pred.dirty = true;
    const eu = S.vez === 0; m.userPlayer = eu ? u : gks[0]; m.gkEu = { team: 0, z: 0 };
    S.r = Engine.penalti(m, S.vez, eu ? u : foes[S.res[1].length % foes.length]);
    // sem espera: todos já nas posições da cobrança
    for (const q of m.players) if (q.onPitch && q.set) { q.x = q.tx; q.z = q.tz; } S.r.t = eu ? 1.6 : .2; m.cut++;
    S.t = 0; S.shotT = -1; S.tocou = -1; S.state = 'jogo'; S.fixo = null; { const e = $('.tr-flash'); if (e) e.className = 'tr-flash'; } if (root()) root().classList.toggle('pk-gk', !eu); painel();
  }
  function venceu() {                                        // null enquanto a disputa está viva
    const [a, b] = [S.res[0].length, S.res[1].length], g = [gols(0), gols(1)];
    if (a <= 5 && b <= 5) { if (g[0] > g[1] + 5 - b) return true; if (g[1] > g[0] + 5 - a) return false; }
    return a === b && a >= 5 && g[0] !== g[1] ? g[0] > g[1] : null;
  }
  function fecha(gol, txt) {
    if (S.state !== 'jogo') return; S.state = 'fim'; S.wait = 2; S.res[S.vez].push(gol); const bom = gol === (S.vez === 0); flash(txt, bom);
    const a = S.vez === 0 ? u : S.r.taker || foes[0], b = S.vez === 0 ? gks[1] : gks[0]; S.fest = { p: gol ? a : b, n: gol ? 'fe_punho' : 'fe_ceu', q: gol ? null : a };
    try { if (bom) dbg.audio.roar(false); } catch (e) { /* som é opcional */ } painel();
  }
  function step(dt) {
    if (over) return; m.clk = 0; m.lostT = 0; const b = m.ball, news = m.log.slice(logI).map(e => e.type); logI = m.log.length; S.t += dt;
    if (S.state === 'fim') {
      m.uq = null; if (m.restart && m.restart !== S.r) { m.restart.userTakes = true; m.restart.wait = 0; }      // lance decidido: ninguém cobra lateral nem escanteio
      if (S.wait < 1.75) { const f = S.fest; if (f.p && !f.p.act) { f.p.act = { name: f.n, t: 0, dur: 3 }; } if (f.q && !f.q.act) f.q.act = { name: 'sad', t: 0, dur: 3 }; }
      if (S.wait < 1.6) { S.fixo = S.fixo || [u, gks[0], gks[1]].map(p => [p, p.x, p.z]); for (const [p, x, z] of S.fixo) { p.x = x; p.z = z; p.vx = p.vz = 0; } }      // lance decidido: ninguém sai correndo
      S.wait -= dt; if (S.wait > 0) return; const v = venceu(); if (v != null) return acaba(v); S.vez = 1 - S.vez; arma(); return;
    }
    if (S.vez === 1 && (!b.shot || S.shotT >= 0 && S.t - S.shotT < .05)) { const i = m.input, z = i ? i.mz : 0; m.gkEu.z = Math.abs(z) > .3 ? Math.sign(z) : 0; seta(); }
    if (S.vez === 1 && !b.shot && S.shotT < 0) { const k = gks[0]; k.x = -m.tm[0].dir * 52.2; k.z = k.vx = k.vz = 0; }      // na linha até a batida: o direcional só escolhe o lado
    if (S.shotT < 0 && (news.includes('shot') || b.shot)) S.shotT = S.t;
    const gk = gks[1 - S.vez];
    if (S.shotT >= 0) for (const p of m.players) if (p.onPitch && p.line !== 'G') { p.stun = Math.max(p.stun, .4); p.vx = p.vz = 0; }   // não há rebote na disputa
    if (news.includes('save') && S.tocou < 0) S.tocou = S.t;
    // o toque do goleiro não decide: só vale como defesa quando a bola para nas mãos, volta ou não entra
    if (m.phase === 'goal') fecha(true, 'Gol!');
    else if (b.held && b.owner === gk || S.tocou >= 0 && (m.tm[S.vez].dir * b.vx < -.3 || m.phase !== 'play' || S.t - S.tocou > 1.2)) fecha(false, S.vez ? 'Defendeu!' : 'O goleiro pegou');
    else if (S.tocou >= 0) return;
    else if (S.shotT >= 0 && (m.phase !== 'play' && m.phase !== 'deadball' || m.restart && m.restart !== S.r || S.t - S.shotT > 1.9)) fecha(false, news.includes('post') || b.hitPost ? 'Na trave!' : 'Para fora!');
  }
  function acaba(v) {
    over = true; const a = gols(0), b = gols(1); if (v) try { dbg.audio.roar(true); } catch (e) { /* opcional */ }
    card(`<div class="tr-txt"><h2>${v ? 'Você venceu!' : 'Não foi dessa vez'}</h2><p class="pk-r">${esc(m.teams[0].short || m.teams[0].name)} <b>${a} x ${b}</b> ${esc(m.teams[1].short || m.teams[1].name)}</p><div class="tr-row"><button data-r="sair">Voltar ao menu</button><button class="go" data-r="de">Jogar de novo</button></div></div>`).then(r => end({ fim: true, venceu: v, denovo: r === 'de' }));
  }
  /* ---------- painel ---------- */
  function painel() {
    if (!ui) return; const lin = t => { const n = Math.max(5, S.res[0].length + (S.vez === 0 && S.state === 'jogo' ? 1 : 0), S.res[1].length + (S.vez === 1 && S.state === 'jogo' ? 1 : 0)), k = Math.max(0, n - 5); return Array.from({ length: 5 }, (_, i) => { const v = S.res[t][i + k]; return `<i class="${v == null ? (t === S.vez && S.state === 'jogo' && i + k === S.res[t].length ? 'now' : '') : v ? 'ok' : 'no'}"></i>`; }).join(''); };
    const nm = t => esc(window.HUD && HUD.abbr ? HUD.abbr(m.teams[t]) : m.teams[t].short);
    $('.tr-top').innerHTML = [0, 1].map(t => `<span class="pk-l"><b>${nm(t)}</b><span class="tr-dots">${lin(t)}</span><em>${gols(t)}</em></span>`).join('');
    const d = $('.pk-d'); d.textContent = S.state !== 'jogo' ? '' : S.vez === 0 ? '' : 'Você é o goleiro: segure o lado do salto'; seta();
  }
  function seta() { const e = $('.pk-s'); if (!e) return; const on = S.vez === 1 && S.state === 'jogo'; e.hidden = !on; if (!on) return; const d = m.tm[0].dir, z = m.gkEu.z * d; e.dataset.l = z < 0 ? 'e' : z > 0 ? 'd' : 'm'; }
  function flash(t, good) { const e = $('.tr-flash'); if (!e) return; e.textContent = t; e.className = 'tr-flash on ' + (good ? 'ok' : 'no'); clearTimeout(ft); ft = setTimeout(() => { e.className = 'tr-flash'; }, 1500); }
  function card(html) {
    return new Promise(res => { const v = document.createElement('div'); v.className = 'tr-veil'; v.innerHTML = `<div class="tr-card" role="dialog" aria-modal="true">${html}</div>`; ui.appendChild(v); v.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { v.remove(); res(b.dataset.r); } }); });
  }
  async function intro(d, fin) {
    dbg = d; end = fin; const r = root(); r.classList.add('drill', 'penaltis'); r.classList.toggle('pk-gk', S.vez === 1);
    ui = document.createElement('div'); ui.className = 'tr-ui'; ui.innerHTML = '<div class="tr-top pk-top"></div><p class="pk-d" role="status"></p><div class="pk-s" hidden aria-hidden="true"><i></i><i></i><i></i></div><div class="tr-flash" role="status"></div>'; r.appendChild(ui); painel(); return true;
  }
  async function pause() {
    const r = await card('<div class="tr-txt"><h2>Disputa pausada</h2><p>Se sair agora, ela não conta no histórico.</p><div class="tr-row"><button data-r="quit">Sair</button><button class="go" data-r="go">Continuar</button></div></div>');
    if (r === 'quit' && !over) { over = true; end({ fim: false }); } return r === 'quit' ? 'quit' : 'go';
  }
  return { id: 'penaltis', setup, intro, step, pause, state: S };
}
return { abre, tab, spec, pick, conta, create, T };
})();
if (typeof window !== 'undefined') window.Penaltis = Penaltis;
