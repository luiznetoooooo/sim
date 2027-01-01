/* Treino jogável: desafios curtos no campo, com o motor, os controles e a câmera da partida.
 * Training.playable(id) -> bool ; Training.spec(C, id) -> argumentos para Match.start ; Training.tab(ctx) -> HTML da aba
 * Match.start({drill}) chama: setup(m), intro(dbg, fim), step(dt), pause() ; resolve {drill:id, score:0..1, aborted, started, detail} */
const Training = (() => {
'use strict';
const FX = 52.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const grade = q => (q > .85 ? 'A' : q > .65 ? 'B' : q > .4 ? 'C' : 'D');
const sec = v => Math.max(0, v).toFixed(1).replace('.', ',') + ' s';

const INFO = {
  chute: { name: 'Finalização', n: 5, goal: 'Cinco bolas. Chute antes da linha amarela.', tips: ['No canto vale 100. No meio do gol, 85.', 'Defesa ou trave ainda valem 50.', 'Você tem 6 segundos em cada bola.'] },
  passe: { name: 'Passe no alvo', n: 8, goal: 'Acerte o companheiro com o círculo amarelo.', tips: ['Mire com o analógico e toque em Passe.', 'Quanto mais rápido o passe, mais pontos.', 'Da quinta bola em diante entra um marcador.'] },
  drible: { name: 'Cones', goal: 'Passe com a bola por todos os portões, na ordem.', tips: ['O próximo portão fica amarelo.', 'Derrubar um cone custa 1 segundo.', 'Perder a bola custa 3 segundos.'] },
  arranque: { name: 'Arranque', goal: 'Conduza em velocidade até o último portão.', tips: ['Empurre o analógico além do aro para correr.', 'O próximo portão fica amarelo.', 'Perder a bola custa 3 segundos.'] },
  falta: { name: 'Cobrança de falta', n: 5, goal: 'Cinco faltas, com barreira e goleiro.', tips: ['Mire com o analógico e segure Chute para dar força.', 'No canto vale 100. No meio do gol, 85.', 'Você tem 15 segundos em cada cobrança.'] },
  desarme: { name: 'Desarme', n: 5, goal: 'Tome a bola antes que o atacante passe da linha vermelha.', tips: ['Segure Pressão para fechar e dar o bote.', 'Falta não pontua. Desarme rápido vale mais.', 'Segurar o atacante até o fim vale 50.'] }
};
const VEST = { shirt: '#ff7a1a', shirt2: '#ff7a1a', pattern: 'solid', shorts: '#22262b', socks: '#22262b', num: '#ffffff' };

/* ---------- escalação do treino: seu clube contra os coletes ---------- */
function spec(C, id) {
  const fx = Career.nextFixture(C) || Career.fixtures(C, { clubId: C.clubId }).slice(-1)[0], s = Career.matchSpec(C, fx);
  const T = s.userTeam === 1 ? s.away : s.home, lineup = T.lineup.slice();
  if (!lineup.some(p => p.isUser)) {
    const u = T.bench.find(p => p.isUser) || Career.squad(C).find(p => p.isUser);
    let k = lineup.findIndex(p => p.pos === u.pos); if (k < 0) k = 10; lineup[k] = u;
  }
  const home = { ...T, lineup, bench: [] };
  const away = { ...T, name: 'Coletes', short: 'Coletes', kit: VEST, bench: [], lineup: T.lineup.map((p, i) => ({ ...(p.isUser ? T.lineup[i ? i - 1 : 1] : p), id: 'colete' + i, isUser: false })) };
  return { home, away, userTeam: 0, userSubIn: null, userOut: false, skipIntro: true, venue: { ...s.venue, time: 'dia' }, competition: 'Treino', label: INFO[id].name, drill: create(id) };
}

function create(id) {
  const I = INFO[id], shoot = id === 'chute' || id === 'falta', run = id === 'drible' || id === 'arranque';
  let m, u, gk, dbg, end, ui, group, T, over = false, started = false, logI = 0;
  const S = { i: -1, t: 0, pts: [], state: 'jogo', wait: 0, shotT: -1, last: '' };
  let mates = [], foes = [], gates = [], cones = [], ring;

  /* ---------- campo ---------- */
  function setup(match) {
    m = match; u = m.userPlayer; const own = m.players.find(p => p.team === 0 && p.line === 'G'); gk = m.players.find(p => p.team === 1 && p.line === 'G');
    const a = m.players.filter(p => p.team === 0 && p !== u && p !== own), b = m.players.filter(p => p.team === 1 && p !== gk);
    if (id === 'passe') { mates = a.slice(-4); foes = b.slice(4, 5); }
    if (id === 'falta') foes = b.slice(0, 4);
    if (id === 'desarme') foes = b.slice(-1);
    m.subsOn = false;
    for (const p of m.players) p.onPitch = p === u || p === own || p === gk || mates.includes(p) || foes.includes(p);
    Engine.setLive(m, true); if (shoot) m.tm[1].lv = { ...m.tm[1].lv, gk: m.tm[1].lv.gk * (id === 'falta' ? .7 : .8) };   // goleiro de treino
    if (run) course();
    next();
  }
  function course() {
    const g = id === 'drible' ? [[-12, 0], [-6, 4.5], [0, -3.5], [6, 4.5], [12, -3.5], [18, 4.5], [24, -3.5], [32, 0]] : [[-24, 0], [-10, 3], [4, -3], [18, 3], [36, 0]];
    gates = g.map(([x, z]) => ({ x, z, w: id === 'drible' ? 1.7 : 2.2 }));
  }
  function put(p, x, z, fx, fz) { Object.assign(p, { x, z, tx: x, tz: z, vx: 0, vz: 0, fx, fz, act: null, kick: null, tk: null, dive: null, run: null, stun: 0, hasBall: false, kickCd: 0, touchCd: 0, tackleCd: 0, set: false, inWall: false, mark: null, psi: null, bd: null, stam: 1 }); }
  function putBall(x, z) {
    for (const p of m.players) { p.hasBall = false; if (p.kick) p.kick = null; }
    Object.assign(m.ball, { x, y: .11, z, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, sz: 0, px: 0, owner: null, held: false, last: null, prevLast: null, kick: null, target: null, shot: null, slideTo: 0, inGoal: 0, hitPost: 0, off: null, lastTouchTeam: 0 });
    m.phase = 'play'; m.restart = null; m.goalInfo = null; m.pass = null; m.uq = null; m.utk = null; m.lastShot = null; m.poss = 0; m.stuckT = 0; m.pred.dirty = true;
  }
  function putBall2(x, z) { Object.assign(m.ball, { x, y: .11, z, vx: 0, vy: 0, vz: 0, owner: null, held: false }); m.pred.dirty = true; }
  function facing(x, z, tx, tz) { const d = hyp(tx - x, tz - z) || 1; return [(tx - x) / d, (tz - z) / d]; }
  const KICK = [[33, -8], [32, 9], [35, 2], [34, -12], [33, 13]], FREE = [[33, 0], [32, -9], [31, 10], [34, -5], [34, 7]];
  const SPOT = [[14, -11], [19, -4], [17, 6], [11, 13]], ORDER = [1, 2, 0, 3, 1, 3, 0, 2];
  function next() {
    S.i++; S.t = 0; S.shotT = -1; S.state = 'jogo'; S.bad = false;
    if (run) { S.g = 0; S.pen = 0; const g = gates[0]; put(u, g.x - 7, g.z, 1, 0); putBall(g.x - 6.3, g.z); m.cut++; return; }
    if (S.i >= I.n) { S.i = I.n; return finish(); }
    if (shoot) {
      const [x, z] = (id === 'chute' ? KICK : FREE)[S.i], [fx, fz] = facing(x, z, FX, 0);
      put(u, x - fx * .6, z - fz * .6, fx, fz); put(gk, 51.3, z * .1, -1, 0); gk.act = null; putBall(x, z);
      foes.forEach((p, i) => { const o = (i - 1.5) * .66 + (z > 0 ? -.7 : .7); put(p, x + fx * 9.2 - fz * o, z + fz * 9.2 + fx * o, -fx, -fz); p.tx0 = p.x; p.tz0 = p.z; p.fx0 = -fx; p.fz0 = -fz; });
      m.cut++;
      if (id === 'falta') { const r = Engine.falta(m, 0, x, z); putBall2(x, z); r.placed = true; r.taker = null; Engine.setTaker(m, u); }      // cobrança de verdade: já começa atrás da bola e corre para bater
    } else if (id === 'passe') {
      if (!S.i) { put(u, 0, 0, 1, 0); mates.forEach((p, i) => { const [x, z] = SPOT[i]; put(p, x, z, ...facing(x, z, 0, 0)); }); m.cut++; }
      else for (const p of mates) { p.hasBall = false; p.kick = null; }
      // a próxima bola aparece ao lado, sem mover a câmera
      u.kick = null; u.hasBall = false; putBall(clamp(u.x + u.fx * .7, -8, 8), clamp(u.z + u.fz * .7, -10, 10));
      if (hyp(u.x, u.z) > 9) { put(u, 0, 0, 1, 0); putBall(.7, 0); m.cut++; }
      S.target = mates[ORDER[S.i]];
      if (S.i >= 4) { const [x, z] = SPOT[ORDER[S.i]]; put(foes[0], x * .62, z * .62 + (S.i % 2 ? 2.4 : -2.4), -1, 0); foes[0].onPitch = true; }
      else { put(foes[0], 40, -30, -1, 0); }
    } else {
      const z = [0, -7, 7, -3, 4][S.i]; put(u, -14, z * .6, 1, 0); put(foes[0], 6, z, -1, 0); putBall(5.3, z); m.poss = 1; m.cut++;
    }
  }

  /* ---------- pontuação ---------- */
  function score(v, text, good) {
    if (S.state !== 'jogo') return;
    S.pts.push(v); S.state = 'fim'; S.wait = v > .8 && shoot ? 1.5 : id === 'passe' ? .45 : 1.1; flash(text, good == null ? v >= .8 : good);
    if (dbg && dbg.audio) { try { if (v >= .8) { dbg.audio.roar(false); } } catch (e) { /* som é opcional */ } }
    dots();
  }
  const perf = () => {
    if (run) { if (!S.done) return clamp(S.g / gates.length * .4, 0, .35); const par = id === 'drible' ? 17 : 11.5; return clamp(1 - (S.time / par - 1) * .8, .3, 1); }
    return S.pts.reduce((a, b) => a + b, 0) / I.n;
  };
  function finish() {
    if (over) return; over = true; S.state = 'acabou'; flash(run ? (S.done ? 'Percurso completo!' : 'Tempo esgotado') : 'Treino concluído', true);
    setTimeout(() => end({ drill: id, score: perf(), started: true, aborted: false, detail: detail() }), 1300);
  }
  function detail() {
    if (run) return S.done ? `Percurso em ${sec(S.time)}` : `${S.g} de ${gates.length} portões`;
    const ok = S.pts.filter(v => v >= .7).length;
    return shoot ? `${ok} ${ok === 1 ? 'gol' : 'gols'} em ${I.n} ${id === 'falta' ? 'cobranças' : 'bolas'}` : id === 'passe' ? `${ok} ${ok === 1 ? 'passe certo' : 'passes certos'} em ${I.n}` : `${ok} ${ok === 1 ? 'desarme' : 'desarmes'} em ${I.n}`;
  }

  /* ---------- um passo do motor já aconteceu ---------- */
  function hold(p, x, z) { p.x = x; p.z = z; p.vx = p.vz = 0; }
  function step(dt) {
    if (over) return;
    m.clk = 0; m.lostT = 0; const b = m.ball, news = m.log.slice(logI).map(e => e.type); logI = m.log.length;
    if (id === 'passe') mates.forEach((p, i) => hold(p, ...SPOT[i]));
    if (id === 'passe' && S.i < 4) hold(foes[0], 40, -30);
    if (id === 'falta') {
      foes.forEach(p => { hold(p, p.tx0, p.tz0); p.fx = p.fx0; p.fz = p.fz0; });
    }
    if (!(id === 'falta' && m.restart && !m.restart.ready)) S.t += dt;
    if (S.state === 'fim') { S.wait -= dt; if (S.wait <= 0) next(); hudTick(); return; }
    if (S.state !== 'jogo') return;
    if (run) stepCourse(b, dt);
    else if (shoot) {
      if (S.shotT < 0 && (news.includes('shot') || b.shot && b.shot.p === u)) S.shotT = S.t;
      if (m.phase === 'goal') { const c = Math.abs(b.z) > 2.1; score(c ? 1 : .85, c ? 'Gol no canto! 100' : 'Gol! 85'); }
      else if (news.includes('save') || b.held && b.owner === gk) score(S.shotT < 0 ? 0 : .5, S.shotT < 0 ? 'O goleiro ficou com a bola' : 'Defendeu! 50', false);
      else if (news.includes('post')) S.post = S.i;
      else if (m.phase !== 'play' && !m.restart || S.shotT >= 0 && S.t - S.shotT > 2.6) { const post = S.post === S.i; score(S.shotT < 0 ? 0 : post ? .5 : .1, post ? 'Na trave! 50' : S.shotT < 0 ? 'Bola fora' : 'Não entrou. 10', false); }
      else if (S.shotT < 0 && id === 'chute' && b.x > 44.5) score(0, 'Passou da linha sem chutar', false);
      else if (S.shotT < 0 && S.t > (id === 'chute' ? 6 : 15) && !u.kick && !(m.restart && m.restart.run)) score(0, 'Tempo esgotado', false);
    } else if (id === 'passe') {
      const t = S.target, near = b.kick && !u.hasBall && hyp(b.x - t.x, b.z - t.z) < 1.5 && b.y < 2;
      if (b.owner === t || near) { const v = S.t < 3 ? 1 : S.t < 4.5 ? .85 : .7; score(v, `Certo! ${Math.round(v * 100)}`, true); }
      else if (b.owner && b.owner !== u) score(0, b.owner.team ? 'O marcador cortou' : 'Companheiro errado', false);
      else if (m.phase !== 'play') score(0, 'Bola fora', false);
      else if (S.t > 7) score(0, 'Tempo esgotado', false);
    } else {
      if (S.t < .8 && !b.owner) { b.lastTouchTeam = 1; m.poss = 1; }
      if (b.owner === u) { const v = S.t < 4.5 ? 1 : .85; score(v, `Bola sua! ${v * 100}`, true); }
      else if (news.includes('foul') || news.includes('penalty')) score(0, 'Falta', false);
      else if (b.x < -26) score(0, 'O atacante passou', false);
      else if (m.phase !== 'play') score(b.lastTouchTeam === 0 ? .5 : .3, 'Bola para fora', false);
      else if (S.t > 12) score(.5, 'Você segurou o ataque! 50', false);
    }
    hudTick();
  }
  function stepCourse(b, dt) {
    const px = S.px == null ? b.x : S.px, pz = S.pz == null ? b.z : S.pz; S.px = b.x; S.pz = b.z;
    const g = gates[S.g];
    if (Math.abs(b.x - px) < 3 && (px - g.x) * (b.x - g.x) <= 0 && px !== b.x) {
      const k = (g.x - px) / (b.x - px), z = pz + (b.z - pz) * k;
      if (Math.abs(z - g.z) < g.w) {
        S.g++; dots(); if (dbg && dbg.audio && dbg.audio.whistle && S.g === gates.length) dbg.audio.whistle([.3]);
        if (S.g === gates.length) { S.done = true; S.time = S.t + S.pen; return finish(); }
      } else if (b.x > px) flash('Fora do portão: volte', false);
    }
    for (const c of cones) if (!c.down && hyp(c.x - b.x, c.z - b.z) < .27) { c.down = true; c.mesh.rotation.z = 1.35; c.mesh.position.y = .12; S.pen += 1; flash('Cone! +1 s', false); }
    if (m.phase !== 'play' || b.owner && b.owner !== u) {
      const q = S.g ? gates[S.g - 1] : { x: gates[0].x - 7, z: gates[0].z }; put(u, q.x, q.z, 1, 0); putBall(q.x + .7, q.z); S.px = S.pz = null; S.pen += 3; m.cut++; flash('Perdeu a bola: +3 s', false);
    }
    if (S.t + S.pen > (id === 'drible' ? 45 : 32)) finish();
  }

  /* ---------- marcações 3D ---------- */
  function decor(scene) {
    group = new THREE.Group(); scene.add(group);
    const flat = (geo, color, x, z, op) => { const k = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op == null ? .85 : op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, toneMapped: false })); k.rotation.x = -Math.PI / 2; k.position.set(x, .03, z); k.renderOrder = 2; group.add(k); return k; };
    if (id === 'chute') flat(new THREE.PlaneGeometry(.16, 44), '#ffd21f', 44.5, 0);
    if (id === 'desarme') flat(new THREE.PlaneGeometry(.2, 40), '#ff4b3a', -26, 0);
    if (id === 'passe') ring = flat(new THREE.RingGeometry(1.05, 1.4, 40), '#ffd21f', 0, 0);
    if (run) {
      const cone = new THREE.ConeGeometry(.17, .46, 14), foot = new THREE.BoxGeometry(.4, .04, .4), mat = new THREE.MeshStandardMaterial({ color: '#ff6a1a', roughness: .7 }), hot = new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ffb800', emissiveIntensity: .8, roughness: .6 });
      gates.forEach((g, i) => {
        g.bar = flat(new THREE.PlaneGeometry(.35, g.w * 2), '#ffd21f', g.x, g.z, .55); g.cones = [];
        for (const s of [-1, 1]) { const o = new THREE.Group(), k = new THREE.Mesh(cone, mat), f = new THREE.Mesh(foot, mat); k.position.y = .25; f.position.y = .02; k.castShadow = true; o.add(k, f); o.position.set(g.x, 0, g.z + s * g.w); group.add(o); const c = { x: g.x, z: g.z + s * g.w, mesh: o, down: false, kids: [k, f] }; cones.push(c); g.cones.push(c); }
      });
      g3 = i => gates.forEach((g, j) => { g.bar.visible = j === i; g.cones.forEach(c => c.kids.forEach(k => { k.material = j === i ? hot : mat; })); });
    }
  }
  let g3 = () => {};

  /* ---------- painel ---------- */
  const $ = s => ui && ui.querySelector(s);
  function mount() {
    const root = document.querySelector('.match'); root.classList.add('drill');
    ui = document.createElement('div'); ui.className = 'tr-ui';
    ui.innerHTML = `<div class="tr-top"><b>${I.name}</b><span class="tr-dots"></span><em class="tr-time"></em></div><div class="tr-flash" role="status"></div>`; root.appendChild(ui); dots(); hudTick();
  }
  function dots() {
    const e = $('.tr-dots'); if (!e) return;
    if (run) { e.textContent = `${Math.min(S.g, gates.length)}/${gates.length} portões`; g3(S.g); return; }
    e.innerHTML = Array.from({ length: I.n }, (_, i) => { const v = S.pts[i]; return `<i class="${v == null ? (i === S.pts.length ? 'now' : '') : v >= .7 ? 'ok' : v > .2 ? 'mid' : 'no'}"></i>`; }).join('');
  }
  function hudTick() {
    const e = $('.tr-time'); if (!e) return; const lim = { chute: 6, falta: 15, passe: 7, desarme: 12 }[id];
    const t = run ? sec(S.t + S.pen) : S.shotT >= 0 || S.state !== 'jogo' ? '' : sec(lim - S.t); if (e.textContent !== t) e.textContent = t;
    if (!run) e.classList.toggle('low', lim - S.t < 2);
    if (ring && S.target) { ring.position.x = S.target.x; ring.position.z = S.target.z; ring.scale.setScalar(1 + Math.sin(S.t * 7) * .08); }
    const n = S.pts.length + S.state; if (n !== S.last) { S.last = n; dots(); }
  }
  let ft = 0;
  function flash(t, good) { const e = $('.tr-flash'); if (!e) return; e.textContent = t; e.className = 'tr-flash'; void e.offsetWidth; e.className = 'tr-flash on ' + (good ? 'ok' : 'no'); clearTimeout(ft); ft = setTimeout(() => { e.className = 'tr-flash'; }, 1300); }
  function card(html) {
    return new Promise(res => {
      const v = document.createElement('div'); v.className = 'tr-veil'; v.innerHTML = `<div class="tr-card" role="dialog" aria-modal="true">${html}</div>`; ui.appendChild(v);
      v.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { v.remove(); res(b.dataset.r); } });
      const f = v.querySelector('.go'); if (f) f.focus({ preventScroll: true });
    });
  }
  async function intro(d, fin) {
    dbg = d; end = r => { group && group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); fin(r); };
    decor(d.scene); mount();
    const r = await card(`<div class="tr-art">${art(id)}</div><div class="tr-txt"><h2>${I.name}</h2><p>${I.goal}</p><ul>${I.tips.map(t => `<li>${t}</li>`).join('')}</ul><div class="tr-row"><button data-r="sair">Voltar</button><button class="go" data-r="ir">Começar</button></div></div>`);
    if (r === 'ir') { started = true; return true; }
    over = true; end({ drill: id, aborted: true, started: false, score: 0 }); return false;
  }
  async function pause() {
    const r = await card(`<div class="tr-txt"><h2>Treino pausado</h2><p>Se sair agora, a sessão conta com os pontos que você já fez.</p><div class="tr-row"><button data-r="quit">Sair do treino</button><button class="go" data-r="go">Continuar</button></div></div>`);
    if (r === 'quit' && !over) { over = true; end({ drill: id, aborted: true, started, score: perf(), detail: detail() }); }
    return r === 'quit' ? 'quit' : 'go';
  }
  return { id, setup, intro, step, pause, state: S, get gates() { return gates; } };
}

/* ---------- desenho de cada exercício (gramado visto de cima) ---------- */
function art(id, solto) {
  const L = 'fill="none" stroke="#f4f7ee" stroke-width="2" opacity=".75"', p = (x, y, c) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}" stroke="#042011" stroke-width="1.5"/>`, Y = '#ffd21f', O = '#ff7a1a', W = '#f4f7ee';
  const ball = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#fff" stroke="#042011" stroke-width="1.2"/>`, way = d => `<path d="${d}" fill="none" stroke="${Y}" stroke-width="3" stroke-dasharray="7 5" stroke-linecap="round"/>`;
  const box = `<path d="M50 0v34h100V0M76 0v13h48V0M82 34q18 13 36 0" ${L}/><path d="M86 1.5h28" stroke="${W}" stroke-width="4"/>`, cone = (x, y) => `<path d="M${x - 4} ${y + 4}l4-9 4 9z" fill="${O}" stroke="#042011" stroke-width="1"/>`;
  const b = {
    chute: box + way('M72 82Q74 40 90 6') + p(70, 90, Y) + ball(77, 84) + p(100, 8, O),
    falta: box + way('M118 88Q152 40 111 5') + [92, 101, 110, 119].map(x => p(x, 52, O)).join('') + p(114, 98, Y) + ball(118, 88) + p(97, 8, O),
    passe: `<circle cx="100" cy="55" r="34" ${L}/><path d="M0 55h200" ${L}/>` + way('M100 88L142 32') + `<circle cx="148" cy="25" r="12" fill="none" stroke="${Y}" stroke-width="3"/>` + p(148, 25, W) + p(52, 25, W) + p(92, 14, W) + p(97, 95, Y) + ball(105, 88),
    drible: way('M12 88Q38 84 48 60T86 50T122 52T158 34T194 14') + [[40, 78], [54, 52], [76, 62], [92, 38], [112, 66], [130, 42], [150, 46], [164, 20]].map(c => cone(...c)).join('') + p(12, 92, Y) + ball(21, 87),
    arranque: `<path d="M0 26h200M0 88h200" ${L}/>` + way('M22 57H176') + [[60, 42], [60, 74], [112, 42], [112, 74], [164, 42], [164, 74]].map(c => cone(...c)).join('') + p(16, 57, Y) + ball(26, 57),
    desarme: `<path d="M0 92h200" stroke="#ff4b3a" stroke-width="4"/>` + way('M100 26V60') + p(100, 16, O) + ball(100, 27) + p(100, 74, Y) + `<path d="M84 66q-7 8 0 16M116 66q7 8 0 16" ${L}/>`,
    forca: `<path d="M54 55h92" stroke="${W}" stroke-width="6"/>` + [[40, 26, 58], [54, 34, 42], [148, 26, 58], [134, 34, 42]].map(([x, y, h]) => `<rect x="${x - 5}" y="${y}" width="10" height="${h}" rx="3" fill="${Y}" stroke="#042011" stroke-width="1.5"/>`).join('')
  }[id] || '';
  return `<svg viewBox="0 0 200 110" preserveAspectRatio="${solto ? 'xMidYMid meet' : 'xMidYMid slice'}" aria-hidden="true">${solto ? '' : '<path fill="#0d6a36" d="M0 0h200v110H0z"/><path fill="#0b5b2d" d="M0 0h50v110H0zM100 0h50v110h-50z"/>'}${solto ? b.replace(/stroke="#f4f7ee" stroke-width="2" opacity=".75"/g, 'stroke="url(#cal2) #f6f8f0" stroke-width="2.2"') : b}</svg>`;
}

/* ---------- aba Treino ---------- */
let sel = null;
const pick = id => { sel = id; };
function tab({ C, bar, attr }) {
  const left = C.trainingLeft, en = C.user.energy == null ? 100 : C.user.energy, best = C.drillBest || {}, hurt = !!C.user.injury, tired = en < 25, off = hurt || tired || left <= 0;
  const why = hurt ? 'Machucado: só fisioterapia até voltar.' : left <= 0 ? 'Acabou o treino da semana. Agora é jogo.' : tired ? 'Cansado demais para treinar. Descanse.' : '';
  const D = Career.drills(C), d = D.find(x => x.id === sel) || D.find(x => x.key) || D[0], go = !!INFO[d.id], g = best[d.id], pr = Math.round(((C.user.prog && C.user.prog[d.attr]) || 0) * 100);
  return `<div class="tr"><div class="tr-l"><h2 class="d1">Treino</h2><p class="tr-n">${left > 0 ? (left === 1 ? 'Falta 1 treino' : `Faltam ${left} treinos`) : 'Treinos feitos'}. Energia <b class="${en < 40 ? 'bad' : ''}">${Math.round(en)}</b></p>
      <ul class="tr-list scroll" data-k="tr">${D.map(x => `<li><button data-a="tsel" data-v="${x.id}" aria-pressed="${x === d}"><b>${Math.floor(C.user.attrs[x.attr])}</b><span class="ell">${esc(x.name)}</span>${best[x.id] != null ? `<em>${grade(best[x.id])}</em>` : ''}</button></li>`).join('')}</ul></div>
    <div class="tr-c${d.key ? ' key' : ''}"><div class="tr-pic">${art(d.id, true)}</div>
      <div class="tr-i"><div><h3 class="d1">${esc(d.name)}</h3><p>${esc(d.text)}${d.key ? ' Pesa muito na sua posição.' : ''}</p>
        <p class="tr-at">${esc(attr[d.attr])} <b>${Math.floor(C.user.attrs[d.attr])}</b>, ${pr}% do caminho para ${Math.min(99, Math.floor(C.user.attrs[d.attr]) + 1)}. Gasta ${d.energy} de energia${g != null ? `. Seu melhor: <b>${grade(g)}</b>` : ''}</p>${why ? `<p class="tr-w">${why}</p>` : ''}</div>
      <div class="tr-b">${go ? `<button class="btn main" data-a="tplay" data-v="${d.id}" ${off ? 'disabled' : ''}>Treinar em campo</button><button class="btn quiet" data-a="drill" data-v="${d.id}" ${off ? 'disabled' : ''}>Treino rápido</button>` : `<button class="btn main" data-a="drill" data-v="${d.id}" ${off ? 'disabled' : ''}>Treinar</button>`}</div></div></div>
    <div class="tr-focus"><span>Foco da semana</span><div>${Career.trainingPlans(C).map(p => `<button data-a="plan" data-v="${esc(p.id)}" aria-pressed="${p.id === C.plan}">${esc(p.name)}</button>`).join('')}</div></div></div>`;
}
function resultHTML(r, out, attrName) {
  const pct = Math.round(out.score * 100), up = Object.keys(r.gains || {}).length;
  return `<div class="tr-res"><span class="tr-big g${r.grade}">${r.grade}</span><div><h2 class="d2">${esc(INFO[out.drill].name)}</h2><p>${esc(out.detail || '')}${out.aborted ? '. Você saiu antes do fim.' : ''}</p><p class="tr-pt"><b>${pct}</b> de 100 pontos</p></div></div>
    <div class="tr-gain"><p>${up ? `<b class="good">+${r.gains[r.attr]} ${esc(attrName)}!</b>` : `${esc(attrName)}: ${r.progress}% do caminho para subir`}${r.record ? ' <b class="gold">Seu melhor resultado.</b>' : ''}</p><div class="bar"><i style="--v:${clamp(r.progress / 100, 0, 1)}"></i></div></div>
    <div class="acts"><button class="btn main" data-a="close">Continuar</button></div>`;
}
return { INFO, playable: id => !!INFO[id], spec, create, tab, pick, art, grade, resultHTML };
})();
if (typeof window !== 'undefined') window.Training = Training;
