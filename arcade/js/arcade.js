/* Teste arcade: você, um marcador e o goleiro. Dez ataques seguidos. */
const Arcade = (() => {
'use strict';
const FX = 52.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, N = 10;
const D = [['Fácil', 0], ['Médio', 2], ['Difícil', 4]], Q = [['Ultra', 'ultra'], ['Alta', 'alta'], ['Média', 'media']]; let dif = 0, qual = 0, playing = false;
const $ = (s, r) => (r || document).querySelector(s);

function create() {
  let m, u, gk, foe, dbg, end, ui, over = false, logI = 0, ft = 0, pronto = false; const S = { pts: [], t: 0, wait: 0, fim: false, perdeu: 0 };
  const zera = p => Object.assign(p, { vx: 0, vz: 0, act: null, kick: null, tk: null, dive: null, run: null, stun: 0, hasBall: false, kickCd: 0, touchCd: 0, tackleCd: 0, set: false, mark: null, psi: null, bd: null, stam: 1, energy: 100, sk: null, skCd: 0, tq: null, tu: null, savT: null, fest: null });
  function setup(match) {
    m = match; m.arcade = true; u = m.userPlayer; const own = m.players.find(p => p.team === 0 && p.line === 'G'); gk = m.players.find(p => p.team === 1 && p.line === 'G'); foe = m.players.filter(p => p.team === 1 && p !== gk).sort((a, b) => b.a.defend - a.a.defend)[0];
    m.subsOn = false; for (const p of m.players) p.onPitch = p === u || p === own || p === gk || p === foe;
    Engine.setLive(m, true); m.assist = [.9, .75, .6][dif]; m.arcErro = [1.1, 1.35, 1.6][dif]; m.arcBote = [-.12, .12, .34][dif]; m.tm[1].lv = { ...m.tm[1].lv, gk: [.86, 1.12, 1.24][dif] }; own.x = -50; arma();
  }
  function arma() {
    for (const p of m.players) zera(p);
    const z = (m.rng() - .5) * 26, x = 17 + m.rng() * 6, l = hyp(FX - x, z), f = 9 + m.rng() * 4;
    Object.assign(u, { x, z, fx: (FX - x) / l, fz: -z / l }); Object.assign(foe, { x: x + (FX - x) / l * f, z: z - z / l * f, fx: -(FX - x) / l, fz: z / l }); Object.assign(gk, { x: FX - 1.5, z: 0, fx: -1, fz: 0 });
    Object.assign(m.ball, { x: x + u.fx * .5, y: .11, z: z + u.fz * .5, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, sz: 0, px: 0, owner: u, held: false, last: u, prevLast: null, kick: null, target: null, shot: null, slideTo: 0, inGoal: 0, hitPost: 0, off: null, lastTouchTeam: 0 });
    u.hasBall = true; Object.assign(m, { phase: 'play', restart: null, goalInfo: null, pass: null, uq: null, utk: null, usk: 0, lastShot: null, poss: 0, adv: null, clk: 0 }); m.pred.dirty = true; m.cut++; S.t = 0; S.fim = false; S.perdeu = 0; logI = m.log.length; pinta();
  }
  function acaba(ok, txt) { if (S.fim) return; S.fim = true; S.wait = ok ? 1.9 : 1.1; S.pts.push(ok ? 1 : 0); flash(txt, ok); if (ok && dbg) try { dbg.audio.roar(false); } catch (e) { /* som é opcional */ } pinta(); }
  function step(dt) {
    if (over || !pronto) return; m.clk = 0; m.lostT = 0; const b = m.ball, news = m.log.slice(logI).map(e => e.type); logI = m.log.length; S.t += dt;
    if (S.fim) { S.wait -= dt; if (S.wait <= 0) { if (S.pts.length >= N) fecha(); else arma(); } return; }
    if (m.phase === 'goal') acaba(true, 'GOL!');
    else if (b.held && b.owner === gk || news.includes('save') && b.owner !== u && S.t > .5 && hyp(b.x - u.x, b.z - u.z) > 6) acaba(false, 'O goleiro pegou');
    else if (m.phase !== 'play') acaba(false, news.includes('foul') || news.includes('penalty') ? 'Falta! Vale mais uma' : 'Para fora');
    else if (b.owner === foe) { S.perdeu += dt; if (S.perdeu > .8) acaba(false, 'Perdeu a bola'); } else S.perdeu = 0;
    if (!S.fim && S.t > 16) acaba(false, 'Demorou demais');
    if (S.fim && S.pts.length && /Falta/.test(ui ? $('.tr-flash', ui).textContent : '')) { S.pts.pop(); pinta(); }
  }
  const gols = () => S.pts.reduce((a, b) => a + b, 0);
  function pinta() { const e = ui && $('.tr-dots', ui); if (e) { e.innerHTML = Array.from({ length: N }, (_, i) => `<i class="${S.pts[i] == null ? i === S.pts.length ? 'now' : '' : S.pts[i] ? 'ok' : 'no'}"></i>`).join(''); $('.tr-time', ui).textContent = gols(); } }
  function flash(t, good) { const e = ui && $('.tr-flash', ui); if (!e) return; e.textContent = t; e.className = 'tr-flash'; void e.offsetWidth; e.className = 'tr-flash on ' + (good ? 'ok' : 'no'); clearTimeout(ft); ft = setTimeout(() => { e.className = 'tr-flash'; }, 1200); }
  function card(html) { return new Promise(res => { const v = document.createElement('div'); v.className = 'tr-veil'; v.innerHTML = `<div class="tr-card arc" role="dialog" aria-modal="true"><div class="tr-txt">${html}</div></div>`; ui.appendChild(v); v.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { v.remove(); res(b.dataset.r); } }); }); }
  const sai = () => { if (!over) { over = true; end({ aborted: true, gols: gols() }); } };
  async function fecha() { pronto = false; const g = gols(); const r = await card(`<h2>${g} ${g === 1 ? 'gol' : 'gols'} em ${N} ataques</h2><p>Dribles que passaram: ${m.arcOk || 0}. Dificuldade: ${D[dif][0]}.</p><div class="tr-row"><button data-r="sair">Mudar opções</button><button class="go" data-r="ir">Jogar de novo</button></div>`); if (r === 'ir') { S.pts = []; m.arcOk = 0; pronto = true; arma(); } else sai(); }
  async function intro(d, fin) { dbg = d; end = fin; const root = $('.match'); root.classList.add('drill'); ui = document.createElement('div'); ui.className = 'tr-ui'; ui.innerHTML = '<div class="tr-top"><b>Gols</b><em class="tr-time">0</em><span class="tr-dots"></span></div><div class="tr-flash" role="status"></div>'; root.appendChild(ui); pinta(); pronto = true; return true; }
  async function pause() { const r = await card('<h2>Pausa</h2><div class="tr-row"><button data-r="quit">Sair</button><button class="go" data-r="go">Continuar</button></div>'); if (r === 'quit') sai(); return r === 'quit' ? 'quit' : 'go'; }
  return { id: 'arcade', setup, intro, step, pause, state: S, arma, get m() { return m; }, get foe() { return foe; }, get gk() { return gk; } };
}

function spec() { Penaltis.abre(); const s = Penaltis.spec(null), dr = create(); return Object.assign(s, { drill: dr, arcade: true, scenes: false, competition: 'Teste', label: 'Teste arcade', settings: { matchMinutes: 8, difficulty: D[dif][1], camera: 'bola', camV: 2, quality: Q[qual][1], sound: true, side: 'direita', buttons: 'normal', radar: false, fps: true, replay: false, scenes: 'nenhuma', clima: 'seco' } }); }
function menu(msg) {
  const app = $('#app'); app.classList.remove('off'); const gr = (n, L, v) => `<div class="ar-g"><span>${n}</span><div>${L.map((x, i) => `<button data-${n === 'Gráfico' ? 'q' : 'd'}="${i}" aria-pressed="${i === v}">${x[0]}</button>`).join('')}</div></div>`;
  app.innerHTML = `<section class="ar"><div class="ar-l"><h1>Teste<b>arcade</b></h1><p>Você contra um marcador e o goleiro. São dez ataques.</p>${gr('Dificuldade', D, dif)}${gr('Gráfico', Q, qual)}<button class="ar-go">Jogar</button>${msg ? `<p class="ar-m">${msg}</p>` : ''}</div>
    <ul class="ar-r"><li><b>Drible</b>Aponte para o lado e toque: corta. Para trás: puxa. Em frente: pedala e arranca.</li><li><b>Corrida</b>Segure para correr. A bola se afasta um pouco mais do pé.</li><li><b>Chute</b>Toque ou segure para dar força. O analógico escolhe o canto.</li></ul></section>`;
  app.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) { dif = +b.dataset.d; menu(); } else if (b.dataset.q) { qual = +b.dataset.q; menu(); } else jogar(); };
}
async function jogar() {
  if (playing) return; playing = true; const app = $('#app'); app.onclick = null; app.innerHTML = '<section class="ar ar-c"><p>Preparando o campo</p></section>'; await new Promise(r => setTimeout(r, 60)); let msg = '';
  try { const s = spec(); app.classList.add('off'); await Match.start(s); } catch (e) { console.error(e); msg = 'O teste não abriu. Mande um print disto: ' + String(e.message || e).slice(0, 120).replace(/</g, '&lt;'); }
  playing = false; palco(); menu(msg);
}
function palco() { const W = innerWidth, H = innerHeight, rot = H > W, s = $('#stage').style, w = rot ? H : W, h = rot ? W : H; s.width = w + 'px'; s.height = h + 'px'; s.transform = rot ? `translateX(${W}px) rotate(90deg)` : ''; document.documentElement.style.fontSize = 10 * clamp(Math.min(w / 844, h / 390), .84, 2.4) + 'px'; }
addEventListener('resize', palco); addEventListener('DOMContentLoaded', () => { palco(); menu(); });
return { spec, create, menu, jogar, set(d, q) { dif = d; qual = q; } };
})();
window.Arcade = Arcade;
