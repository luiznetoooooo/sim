/* Interface e controle do jogo: menus da carreira, partida ao vivo, persistência. */
const App = (() => {
'use strict';
const E = Engine, Car = Career;
const KEY = 'rumo-ao-estrelato-v1';
const $ = s => document.querySelector(s);
const app = $('#app');
let C = null;                     // estado da carreira
let live = null;                  // partida em andamento
const K = { mx: 0, mz: 0, pass: false, tackle: false, release: null, held: false, t0: 0, joyId: null, ox: 0, oy: 0, jx: 0, jy: 0 };
const ATTR_ORDER = ['pace', 'shoot', 'pass', 'dribble', 'defend', 'physical'];

/* ---------- Persistência (localStorage com proteção; ver nota no README) ---------- */
function load() {
  try { const s = localStorage.getItem(KEY); if (s) C = JSON.parse(s); } catch (e) { C = null; }
}
function save() {
  try { if (C) localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) { /* armazenamento indisponível */ }
}

/* ---------- Helpers de tela ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = n => '#' + n.toString(16).padStart(6, '0');
const pu = () => C.players[C.userId];
const club = () => Car.userClub(C);
const posName = { GK: 'Goleiro', CB: 'Zagueiro', LB: 'Lateral-esq.', RB: 'Lateral-dir.', CDM: 'Volante', CM: 'Meio-campo',
  CAM: 'Meia-atacante', LM: 'Meia-esq.', RM: 'Meia-dir.', LW: 'Ponta-esq.', RW: 'Ponta-dir.', ST: 'Centroavante' };
const ovrColor = o => o >= 75 ? '#3ddc84' : o >= 60 ? '#ffd23f' : '#ff7a59';

function nextFixture() { return Car.nextUserFixture(C); }
function seasonDone() { return C.fixtures.flat().every(f => f.played); }
function showResultOrSeasonEnd(f, m, userTeam, title) {
  if (C.seasonEndPending) { current = 'seasonEnd'; render(screenSeasonEnd()); bindScreen(); return; }
  current = 'result'; render(screenResult(f, m, userTeam, title)); bindScreen();
}

function topbar(title, back) {
  return `<header class="top">${back ? `<button class="ghost" data-go="${back}">‹</button>` : '<span></span>'}
    <h1>${esc(title)}</h1><span class="sea">T${C.season} · R${Math.min(14, roundNo())}</span></header>`;
}
function roundNo() {
  const f = nextFixture();
  return f ? f.md + 1 : 14;
}

function render(html) {
  app.innerHTML = html;
}

/* ---------- Telas ---------- */
function screenHome() {
  const u = pu(), c = club();
  const f = nextFixture();
  const opp = f ? Car.clubOf(C, f.home === C.userClub ? f.away : f.home) : null;
  const table = Car.table(C);
  const pos = table.findIndex(r => r.id === C.userClub) + 1;
  return `
  <section class="home">
    <div class="clubbar" style="--kit:${hex(c.kit.main)}">
      <div class="club-name">${esc(c.name)}</div>
      <div class="club-sub">Posição ${pos}º · Temporada ${C.season}</div>
    </div>
    <div class="card player-card">
      <div class="avatar" style="--kit:${hex(c.kit.main)}"><span>${u.num}</span></div>
      <div class="pc-info">
        <div class="pc-name">${esc(u.name)}</div>
        <div class="pc-pos">${posName[u.pos]} · #${u.num}</div>
        <div class="pc-ovr" style="color:${ovrColor(u.ovr)}">OVR ${u.ovr}</div>
      </div>
      <div class="coins">🪙 ${C.coins}</div>
    </div>
    ${f ? `<div class="card next">
      <div class="label">Próxima partida · Rodada ${f.md + 1}</div>
      <div class="vs">${esc(c.short)} <span>x</span> ${esc(opp.short)}</div>
      <div class="vs-sub">${f.home === C.userClub ? 'Em casa' : 'Fora'} · ${esc(opp.name)}</div>
      <button class="primary big" data-go="preview">▶ Jogar</button>
    </div>` : `<div class="card next"><div class="label">Temporada encerrada</div>
      <button class="primary big" data-go="seasonEnd">Ver resumo da temporada</button></div>`}
    <div class="grid">
      <button data-go="calendar">📅 Calendário</button>
      <button data-go="table">🏆 Tabela</button>
      <button data-go="lineup">📋 Escalação</button>
      <button data-go="training">🏃 Treino <small>${C.trainingLeft}/2</small></button>
      <button data-go="player">👤 Meu jogador</button>
      <button data-go="transfer">🔁 Transferências</button>
      <button data-go="squad">👥 Elenco</button>
      <button data-go="quick" ${f ? '' : 'disabled'}>⚡ Simular partida</button>
    </div>
    <p class="hint">Dica: no treino, cada sessão tem chance de melhorar um atributo. Notas altas nas partidas aceleram seu desenvolvimento.</p>
  </section>`;
}

function screenCalendar() {
  const rows = C.fixtures.map((rd, i) => `
    <div class="round"><div class="rhead">Rodada ${i + 1}</div>
      ${rd.map(f => {
        const h = Car.clubOf(C, f.home), a = Car.clubOf(C, f.away);
        const mine = f.home === C.userClub || f.away === C.userClub;
        const sc = f.played ? `${f.score[0]} – ${f.score[1]}` : 'x';
        return `<div class="fx ${mine ? 'mine' : ''}" ${mine && !f.played ? `data-go="preview"` : ''}>
          <span>${esc(h.short)}</span><b>${sc}</b><span>${esc(a.short)}</span></div>`;
      }).join('')}</div>`).join('');
  return `${topbar('Calendário', 'home')}<section class="list">${rows}</section>`;
}

function screenTable() {
  const rows = Car.table(C).map((r, i) => `<tr class="${r.id === C.userClub ? 'mine' : ''}">
    <td>${i + 1}</td><td class="tn">${esc(r.name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
    <td>${r.gf}:${r.ga}</td><td><b>${r.pts}</b></td></tr>`).join('');
  return `${topbar('Tabela', 'home')}<section class="list"><table class="tab">
    <tr><th>#</th><th>Clube</th><th>J</th><th>V</th><th>E</th><th>D</th><th>Gols</th><th>Pts</th></tr>${rows}</table></section>`;
}

function screenLineup() {
  const forms = ['4-4-2', '4-3-3', '3-5-2'];
  const L = Car.clubLineup(C, C.userClub, C.userFormation || '4-4-2', C.userStarter);
  const starters = L.lineup.map(p => `<li>${esc(p.name)} <small>${p.pos} · ${p.ovr}</small></li>`).join('');
  const squad = Car.squadOf(C, C.userClub).slice().sort((a, b) => b.ovr - a.ovr)
    .map(p => `<div class="row"><span class="num">${p.num}</span><span class="nm">${esc(p.name)}${p.isUser ? ' ⭐' : ''}</span>
      <small>${p.pos}</small><b style="color:${ovrColor(p.ovr)}">${p.ovr}</b></div>`).join('');
  return `${topbar('Escalação', 'home')}<section class="list">
    <div class="seg">${forms.map(f => `<button class="${(C.userFormation || '4-4-2') === f ? 'on' : ''}" data-form="${f}">${f}</button>`).join('')}</div>
    <div class="card"><div class="label">Você é</div>
      <div class="seg"><button class="${C.userStarter ? 'on' : ''}" data-start="1">Titular</button>
      <button class="${!C.userStarter ? 'on' : ''}" data-start="0">Reserva (entra aos 60')</button></div></div>
    <div class="card"><div class="label">Escalação sugerida</div><ol class="xi">${starters}</ol></div>
    <div class="label pad">Elenco</div>${squad}</section>`;
}

function screenTraining() {
  const u = pu();
  const cards = ATTR_ORDER.map(k => `<button class="attr" data-train="${k}" ${C.trainingLeft <= 0 ? 'disabled' : ''}>
    <span>${Car.ATTR_LABEL[k]}</span><b>${u.attrs[k]}</b></button>`).join('');
  return `${topbar('Treino', 'home')}<section class="list">
    <div class="card"><div class="label">Sessões restantes nesta semana</div><div class="big-n">${C.trainingLeft}/2</div>
      <p class="hint">Cada sessão tenta melhorar um atributo. Atributos mais baixos evoluem mais fácil.</p></div>
    <div class="grid2">${cards}</div>
    ${C.lastTrainMsg ? `<div class="card msg">${esc(C.lastTrainMsg)}</div>` : ''}</section>`;
}

function screenPlayer() {
  const u = pu(), c = club();
  const up = ATTR_ORDER.map(k => {
    const cost = Car.upgradeCost(u.attrs[k]);
    const bar = Math.min(99, u.attrs[k]);
    return `<div class="arow"><span>${Car.ATTR_LABEL[k]}</span>
      <div class="bar"><i style="width:${bar}%"></i></div><b>${u.attrs[k]}</b>
      <button class="mini" data-up="${k}" ${u.attrs[k] >= 99 ? 'disabled' : ''}>+1 · 🪙${cost}</button></div>`;
  }).join('');
  const taken = new Set(Car.clubOf(C, C.userClub).squad.map(id => C.players[id].num).filter(n => n !== u.num));
  const nums = Array.from({ length: 99 }, (_, i) => i + 1).map(n =>
    `<button class="num-btn ${n === u.num ? 'on' : ''}" data-num="${n}" ${taken.has(n) ? 'disabled' : ''}>${n}</button>`).join('');
  const skins = Car.APPEARANCE.skins.map((cl, i) => `<button class="sw ${u.app.skin === i ? 'on' : ''}" data-skin="${i}" style="background:${hex(cl)}"></button>`).join('');
  const hairs = Car.APPEARANCE.hairs.map((cl, i) => `<button class="sw ${u.app.hair === i ? 'on' : ''}" data-hair="${i}" style="background:${hex(cl)}"></button>`).join('');
  const boots = Car.APPEARANCE.boots.map((cl, i) => `<button class="sw ${u.app.boots === i ? 'on' : ''}" data-boots="${i}" style="background:${hex(cl)}"></button>`).join('');
  return `${topbar('Meu jogador', 'home')}<section class="list">
    <div class="card player-card"><div class="avatar" style="--kit:${hex(c.kit.main)}"><span>${u.num}</span></div>
      <div class="pc-info"><div class="pc-name">${esc(u.name)}</div><div class="pc-pos">${posName[u.pos]} · ${esc(c.short)}</div>
      <div class="pc-ovr" style="color:${ovrColor(u.ovr)}">OVR ${u.ovr}</div></div><div class="coins">🪙 ${C.coins}</div></div>
    <div class="card"><div class="label">Atributos · use moedas para evoluir</div>${up}</div>
    <div class="card"><div class="label">Nome</div>
      <div class="row2"><input id="nameIn" maxlength="22" value="${esc(u.name)}"><button class="mini" data-savename="1">Salvar</button></div></div>
    <div class="card"><div class="label">Aparência</div>
      <div class="sub">Pele</div><div class="sw-row">${skins}</div>
      <div class="sub">Cabelo</div><div class="sw-row">${hairs}</div>
      <div class="sub">Chuteiras</div><div class="sw-row">${boots}</div></div>
    <div class="card"><div class="label">Número da camisa (livres)</div><div class="num-grid">${nums}</div></div>
    ${C.playerMsg ? `<div class="card msg">${esc(C.playerMsg)}</div>` : ''}</section>`;
}

function screenTransfer() {
  const offers = Car.transferOffers(C);
  const list = offers.length ? offers.map(o => `<div class="card offer">
      <div><b>${esc(o.name)}</b><small>Reputação ${'★'.repeat(o.rep)}</small></div>
      <button class="primary" data-accept="${o.clubId}">Aceitar</button></div>`).join('')
    : `<div class="card msg">Nenhum clube quer você agora. Evolua seu OVR (atual ${pu().ovr}) para receber propostas.</div>`;
  return `${topbar('Transferências', 'home')}<section class="list">
    <div class="card"><div class="label">Propostas para ${pu().ovr} OVR</div></div>${list}
    ${C.transferMsg ? `<div class="card msg">${esc(C.transferMsg)}</div>` : ''}</section>`;
}

function screenSquad() {
  const sq = Car.squadOf(C, C.userClub).slice().sort((a, b) => a.pos.localeCompare(b.pos));
  return `${topbar('Elenco', 'home')}<section class="list">${sq.map(p => `<div class="row">
    <span class="num">${p.num}</span><span class="nm">${esc(p.name)}${p.isUser ? ' ⭐' : ''}</span>
    <small>${p.pos}</small><b style="color:${ovrColor(p.ovr)}">${p.ovr}</b></div>`).join('')}</section>`;
}

function screenPreview() {
  const f = nextFixture();
  if (!f) return screenHome();
  const h = Car.clubOf(C, f.home), a = Car.clubOf(C, f.away);
  return `${topbar('Partida', 'home')}<section class="list">
    <div class="card versus"><div class="team" style="--kit:${hex(h.kit.main)}">${esc(h.name)}</div>
      <div class="vs-x">x</div><div class="team" style="--kit:${hex(a.kit.main)}">${esc(a.name)}</div></div>
    <div class="card"><div class="label">Formação</div><div class="seg">
      ${['4-4-2', '4-3-3', '3-5-2'].map(x => `<button class="${(C.userFormation || '4-4-2') === x ? 'on' : ''}" data-form="${x}">${x}</button>`).join('')}</div>
      <div class="seg" style="margin-top:8px"><button class="${C.userStarter ? 'on' : ''}" data-start="1">Titular</button>
      <button class="${!C.userStarter ? 'on' : ''}" data-start="0">Reserva</button></div></div>
    <button class="primary big" data-kickoff="1">Entrar em campo</button>
    <button class="ghost wide" data-go="quick">Simular em vez de jogar</button></section>`;
}

function screenResult(f, m, userTeam, title) {
  const r = f.ratings && f.ratings[C.userId];
  const goals = m.log.filter(e => e.type === 'goal').map(e => `<li>${e.half === 1 && e.t < 180 ? '' : ''}${esc(e.by)} (${esc(Car.clubOf(C, e.team === 0 ? f.home : f.away).short)})</li>`).join('');
  const s = m.stats;
  const poss = Math.round(100 * s[0].possessionT / Math.max(1, s[0].possessionT + s[1].possessionT));
  const growth = C.lastGrowth ? `<div class="card msg">📈 ${esc(C.lastGrowth)}</div>` : '';
  return `${topbar(title || 'Fim de jogo', null)}<section class="list">
    <div class="card score"><div class="team">${esc(Car.clubOf(C, f.home).short)}</div>
      <div class="big-score">${f.score[0]} – ${f.score[1]}</div>
      <div class="team">${esc(Car.clubOf(C, f.away).short)}</div></div>
    ${r ? `<div class="card"><div class="label">Sua nota</div><div class="big-n" style="color:${ovrColor(r.r * 10)}">${r.r.toFixed(1)}</div></div>` : ''}
    <div class="card"><div class="label">Estatísticas</div>
      <div class="stat"><span>Posse</span><b>${poss}% – ${100 - poss}%</b></div>
      <div class="stat"><span>Chutes</span><b>${s[0].shots} – ${s[1].shots}</b></div>
      <div class="stat"><span>Passes certos</span><b>${s[0].passOk}/${s[0].passes} – ${s[1].passOk}/${s[1].passes}</b></div>
      <div class="stat"><span>Escanteios</span><b>${s[0].corners} – ${s[1].corners}</b></div></div>
    ${goals ? `<div class="card"><div class="label">Gols</div><ul class="goals">${goals}</ul></div>` : ''}
    ${growth}
    <button class="primary big" data-go="home">Continuar</button></section>`;
}

function screenSeasonEnd() {
  const h = C.history[C.history.length - 1];
  const rows = (C.lastTable || Car.table(C)).map((r, i) => `<tr class="${r.id === C.userClub ? 'mine' : ''}"><td>${i + 1}</td><td class="tn">${esc(r.name)}</td><td><b>${r.pts}</b></td></tr>`).join('');
  const g = h ? Object.entries(h.growth).map(([k, v]) => `+${v} ${Car.ATTR_LABEL[k]}`).join(', ') || 'sem ganhos' : '';
  return `${topbar('Fim de temporada', null)}<section class="list">
    ${h ? `<div class="card"><div class="label">Temporada ${h.season}</div>
      <div class="stat"><span>Nota média</span><b>${h.avgRating}</b></div>
      <div class="stat"><span>Posição final</span><b>${h.table}º</b></div>
      <div class="stat"><span>OVR</span><b>${h.ovrBefore} → ${h.ovrAfter}</b></div>
      <div class="stat"><span>Evolução</span><b>${g}</b></div></div>` : ''}
    <div class="card"><div class="label">Classificação final</div><table class="tab">${rows}</table></div>
    <button class="primary big" data-newseason="1">Começar nova temporada</button></section>`;
}

const SCREENS = { home: screenHome, calendar: screenCalendar, table: screenTable, lineup: screenLineup,
  training: screenTraining, player: screenPlayer, transfer: screenTransfer, squad: screenSquad,
  preview: screenPreview, seasonEnd: screenSeasonEnd };
let current = 'home';
function go(name) {
  current = C.seasonEndPending ? 'seasonEnd' : name;
  show();
  save();
}
function show() {
  const fn = SCREENS[current] || screenHome;
  render(fn());
  bindScreen();
}

/* ---------- Ações ---------- */
function actTrain(attr) {
  const r = Car.train(C, attr);
  C.lastTrainMsg = r.msg;
  save(); show();
}
function actUp(attr) {
  const r = Car.upgrade(C, attr);
  C.playerMsg = r.msg;
  save(); show();
}
function actNum(n) {
  const r = Car.setNumber(C, n);
  C.playerMsg = r.msg;
  save(); show();
}
function actApp(key, val) {
  Car.setAppearance(C, key, val);
  C.playerMsg = '';
  save(); show();
}
function actName() {
  const r = Car.setName(C, $('#nameIn').value);
  C.playerMsg = r.msg;
  save(); show();
}
function actTransfer(clubId) {
  const r = Car.acceptTransfer(C, clubId);
  C.transferMsg = r.msg;
  save(); show();
}

// Depois de um jogo: resultados dos outros clubes, treino semanal, fim de temporada
function afterUserMatch(f, m, userTeam) {
  const coinsBefore = C.coins;
  Car.finishMatch(C, f, m, userTeam);
  Car.simulateOthers(C, f.md);
  C.trainingLeft = 2;
  C.lastTrainMsg = '';
  const r = f.ratings && f.ratings[C.userId];
  C.lastGrowth = r ? `Nota ${r.r.toFixed(1)} · +${C.coins - coinsBefore} moedas` : '';
  if (seasonDone()) {
    // fim da temporada: aplica desenvolvimento e prepara o próximo calendário
    C.seasonSummary = Car.endSeason(C);
    C.seasonEndPending = true;
  }
  save();
}

function runQuick() {
  const f = nextFixture();
  if (!f) return;
  const { m, userTeam } = Car.playFixture(C, f, C.userStarter, false);
  E.simulate(m);
  afterUserMatch(f, m, userTeam);
  showResultOrSeasonEnd(f, m, userTeam, 'Resultado');
}

function startLive() {
  const f = nextFixture();
  if (!f) return;
  const { m, userTeam, homeSpec, awaySpec } = Car.playFixture(C, f, C.userStarter, true);
  if (userTeam < 0) return;
  Render.setupMatch(m, [homeSpec, awaySpec]);
  live = { m, f, userTeam, homeSpec, awaySpec, acc: 0, last: performance.now(), banner: '', bannerT: 0, logIdx: 0, lastMin: -1 };
  document.body.classList.add('in-match');
  app.innerHTML = matchHTML();
  bindMatch();
  requestAnimationFrame(liveFrame);
}

function matchMinute(m) {
  const half = m.halfDur;
  const frac = m.half === 1 ? m.t / half : (m.t - half) / half;
  return m.half === 1 ? Math.min(45, Math.floor(frac * 45)) : 45 + Math.min(45, Math.floor(frac * 45));
}

function matchHTML() {
  const h = live.homeSpec, a = live.awaySpec;
  return `<section class="match" id="matchRoot">
    <div id="hud" class="hud">
      <div class="hud-team">${esc(h.short)}</div>
      <div class="hud-score"><span id="sc0">0</span> – <span id="sc1">0</span></div>
      <div class="hud-team">${esc(a.short)}</div>
      <div class="hud-min" id="min">0'</div>
    </div>
    <div id="banner" class="banner hidden"></div>
    <div class="ctrl-joy" id="joyZone"><div class="joy-base" id="joyBase"><div class="joy-knob" id="joyKnob"></div></div></div>
    <div class="ctrl-btns">
      <button class="act pass" id="btnPass">PASSE</button>
      <button class="act tackle" id="btnTackle">DESARME</button>
      <button class="act shoot" id="btnShoot"><span id="chg"></span>CHUTE</button>
    </div>
    <button class="exit" id="btnExit" title="Desistir">✕</button>
  </section>`;
}

function bindMatch() {
  const zone = $('#joyZone'), base = $('#joyBase'), knob = $('#joyKnob');
  const R = 56;
  zone.addEventListener('pointerdown', e => { K.joyId = e.pointerId; K.ox = e.clientX; K.oy = e.clientY; zone.setPointerCapture(e.pointerId); base.style.display = 'block'; base.style.left = (e.clientX - 60) + 'px'; base.style.top = (e.clientY - 60) + 'px'; });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== K.joyId) return;
    let dx = e.clientX - K.ox, dy = e.clientY - K.oy;
    const d = Math.hypot(dx, dy); const k = d > R ? R / d : 1; dx *= k; dy *= k;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    K.jx = dx / R; K.jy = dy / R;
  });
  const endJoy = e => {
    if (e.pointerId !== K.joyId) return;
    K.joyId = null; K.jx = K.jy = 0; knob.style.transform = ''; base.style.display = 'none';
  };
  zone.addEventListener('pointerup', endJoy); zone.addEventListener('pointercancel', endJoy);
  $('#btnPass').addEventListener('pointerdown', () => { K.pass = true; });
  $('#btnTackle').addEventListener('pointerdown', () => { K.tackle = true; });
  const sb = $('#btnShoot');
  sb.addEventListener('pointerdown', e => { sb.setPointerCapture(e.pointerId); K.held = true; K.t0 = performance.now(); });
  const rel = () => { if (!K.held) return; K.held = false; K.release = Math.min(1, (performance.now() - K.t0) / 900); };
  sb.addEventListener('pointerup', rel); sb.addEventListener('pointercancel', rel);
  $('#btnExit').addEventListener('click', () => { if (confirm('Desistir da partida? Ela será simulada.')) endLive(true); });
}

function setBanner(text, ms) {
  live.banner = text; live.bannerT = ms;
}

function liveFrame(now) {
  if (!live) return;
  const m = live.m;
  const dt = Math.min(0.05, (now - live.last) / 1000);
  live.last = now;
  live.acc += dt;
  let n = 0;
  while (live.acc >= E.DT && n < 6) {
    const input = { mx: 0, mz: 0 };
    const dir = live.userTeam === 1 ? -1 : 1;
    input.mx = -K.jy * dir; input.mz = K.jx * dir;
    input.pass = K.pass; input.tackle = K.tackle; input.shootPower = K.release;
    E.applyUserInput(m, input);
    K.pass = false; K.tackle = false; K.release = null;
    E.step(m, E.DT, null);
    live.acc -= E.DT; n++;
    if (m.finished) break;
  }
  // eventos para o banner
  for (; live.logIdx < m.log.length; live.logIdx++) {
    const ev = m.log[live.logIdx];
    if (ev.type === 'goal') setBanner(`GOL! ${ev.by}`, 2500);
    else if (ev.type === 'halftime') setBanner('INTERVALO', 2200);
    else if (ev.type === 'save') setBanner('Defesa!', 1100);
    else if (ev.type === 'sub') setBanner(`Entra ${ev.by}`, 2000);
  }
  if (live.bannerT > 0) {
    live.bannerT -= dt * 1000;
    const b = $('#banner');
    if (b) { b.textContent = live.banner; b.classList.toggle('hidden', live.bannerT <= 0); }
  }
  const minute = matchMinute(m);
  const mn = $('#min'), s0 = $('#sc0'), s1 = $('#sc1');
  if (mn) mn.textContent = (m.half === 1 ? '' : '') + (minute >= 45 && m.half === 1 ? '45+' : minute) + "'";
  if (s0) s0.textContent = m.score[0];
  if (s1) s1.textContent = m.score[1];
  const chg = $('#chg');
  if (chg) chg.textContent = K.held ? '●' : '';
  Render.sync(m, dt, live.userTeam);
  if (m.finished) { endLive(false); return; }
  requestAnimationFrame(liveFrame);
}

function endLive(abandon) {
  if (!live) return;
  const { m, f, userTeam } = live;
  if (abandon) {
    while (!m.finished) E.step(m, E.DT, null);
  }
  live = null;
  document.body.classList.remove('in-match');
  Render.clearMatch();
  afterUserMatch(f, m, userTeam);
  showResultOrSeasonEnd(f, m, userTeam, 'Fim de jogo');
}

function newSeason() {
  C.lastGrowth = null;
  C.seasonEndPending = false;
  save();
  current = 'home'; show();
}

/* ---------- Eventos ---------- */
function bindScreen() {
  app.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    const t = b.dataset.go;
    if (t === 'quick') { runQuick(); return; }
    if (t === 'preview') { go('preview'); return; }
    go(t);
  }));
  app.querySelectorAll('[data-form]').forEach(b => b.addEventListener('click', () => { C.userFormation = b.dataset.form; save(); show(); }));
  app.querySelectorAll('[data-start]').forEach(b => b.addEventListener('click', () => { C.userStarter = b.dataset.start === '1'; save(); show(); }));
  app.querySelectorAll('[data-train]').forEach(b => b.addEventListener('click', () => actTrain(b.dataset.train)));
  app.querySelectorAll('[data-up]').forEach(b => b.addEventListener('click', () => actUp(b.dataset.up)));
  app.querySelectorAll('[data-num]').forEach(b => b.addEventListener('click', () => actNum(+b.dataset.num)));
  app.querySelectorAll('[data-skin]').forEach(b => b.addEventListener('click', () => actApp('skin', +b.dataset.skin)));
  app.querySelectorAll('[data-hair]').forEach(b => b.addEventListener('click', () => actApp('hair', +b.dataset.hair)));
  app.querySelectorAll('[data-boots]').forEach(b => b.addEventListener('click', () => actApp('boots', +b.dataset.boots)));
  app.querySelectorAll('[data-savename]').forEach(b => b.addEventListener('click', actName));
  app.querySelectorAll('[data-accept]').forEach(b => b.addEventListener('click', () => actTransfer(b.dataset.accept)));
  app.querySelectorAll('[data-kickoff]').forEach(b => b.addEventListener('click', startLive));
  app.querySelectorAll('[data-newseason]').forEach(b => b.addEventListener('click', newSeason));
}

function boot() {
  load();
  if (!C) {
    // primeira vez: cria carreira
    C = Car.newCareer('Você', 'ST');
    C.userFormation = '4-4-2';
    C.userStarter = true;
    save();
  }
  current = C.seasonEndPending ? 'seasonEnd' : 'home';
  show();
  window.addEventListener('beforeunload', save);
}

return { boot, go, show, get state() { return C; }, reset() { try { localStorage.removeItem(KEY); } catch (e) {} C = null; boot(); } };
})();
