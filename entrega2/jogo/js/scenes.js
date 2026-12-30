/* Scenes: diretor de cutscenes (atores, falas, câmera, escolhas) e as cenas da partida.
 * API em docs/CONTRATO.md. Nada aqui altera o motor, exceto a troca de cobrador via Engine.setTaker. */
const Scenes = (() => {
'use strict';
const RAD = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- Diretor ---------- */
function director({ scene, camera, host }) {
  const ui = document.createElement('div'); ui.className = 'sc';
  ui.innerHTML = '<span class="sc-skip">Toque para pular</span><div class="sc-say" aria-live="polite"></div><div class="sc-ask"></div>';
  host.appendChild(ui);
  const sayEl = ui.querySelector('.sc-say'), askEl = ui.querySelector('.sc-ask'), skipEl = ui.querySelector('.sc-skip');
  const actors = {}, from = V(0, 0, 0), look = V(0, 0, 0), goal = V(0, 0, 0);
  let run = null;                                    // cena em andamento

  function actor(id, spec) {
    if (actors[id]) actors[id].dispose();
    const own = !spec.model;
    const v = spec.view || { ref: spec.ref || {}, x: spec.x || 0, z: spec.z || 0, fx: 0, fz: 1, vx: 0, vz: 0, act: null, onPitch: true, hasBall: false };
    const model = spec.model || Players3D.create({ ref: spec.ref || {}, kit: spec.kit || {}, isGK: !!spec.isGK, quality: spec.quality || 'media' });
    if (own) { scene.add(model.root); if (spec.face) { v.fx = spec.face[0]; v.fz = spec.face[1]; } }
    const eye = { phase: 'cena', ball: { x: v.x + v.fx * 9, y: 1.6, z: v.z + v.fz * 9 } };
    let to = null, turn = null, eyes = null, held = null, vis = true;
    const a = {
      id, view: v, model, own,
      get x() { return v.x; }, get z() { return v.z; },
      place(x, z, fx, fz) { v.x = x; v.z = z; v.vx = v.vz = 0; v.act = null; v.gph = null; held = null; to = turn = null; if (fx != null) { const n = Math.hypot(fx, fz) || 1; v.fx = fx / n; v.fz = fz / n; if (model._S) model._S.yaw = null; } return a; },
      walk(x, z, vel = 1.5) { to = { x, z, vel }; turn = null; return a; },
      face(x, z) { turn = { x, z }; return a; },
      look(t) { eyes = t; return a; },
      act(name, dur = 1) { held = null; v.act = { name, t: 0, dur }; return a; },
      hold(name, ph = 1) { held = name ? { name, t: ph, dur: 1 } : null; v.act = held; return a; },
      hands() {
        if (model.joint) { const p = model.joint(9), q = model.joint(13); return p.add(q).multiplyScalar(0.5); }
        return V(v.x + v.fx * 0.34, 1.1, v.z + v.fz * 0.34);
      },
      show(on) { vis = on; return a; },
      settle() { if (to) { v.x = to.x; v.z = to.z; to = null; v.vx = v.vz = 0; } },
      update(dt) {
        if (to) {
          const dx = to.x - v.x, dz = to.z - v.z, d = Math.hypot(dx, dz);
          if (d < Math.max(0.03, to.vel * dt)) { v.x = to.x; v.z = to.z; v.vx = v.vz = 0; to = null; }
          else { const s = Math.min(to.vel, 0.5 + d * 2.2); v.vx = dx / d * s; v.vz = dz / d * s; v.x += v.vx * dt; v.z += v.vz * dt; v.fx = dx / d; v.fz = dz / d; }
        } else { v.vx = v.vz = 0; if (turn) { const dx = turn.x - v.x, dz = turn.z - v.z, d = Math.hypot(dx, dz) || 1; v.fx = dx / d; v.fz = dz / d; } }
        if (v.act && !held) { v.act.t += dt; if (v.act.t >= v.act.dur) v.act = null; }
        const t = typeof eyes === 'string' && actors[eyes] ? [actors[eyes].x, 1.62, actors[eyes].z] : Array.isArray(eyes) ? eyes : [v.x + v.fx * 9, 1.5, v.z + v.fz * 9];
        eye.ball.x = t[0]; eye.ball.y = t[1]; eye.ball.z = t[2];
        model.root.visible = vis;
        if (vis) { const keep = v.onPitch; v.onPitch = true; model.update(v, eye, dt, camera); v.onPitch = keep; model.root.visible = true; }
      },
      dispose() { delete actors[id]; v.closeup = false; if (own) model.dispose(); else if (model.face) model.face({ talk: null }); }
    };
    return (actors[id] = a);
  }

  /* ---------- Câmera ---------- */
  const point = (p, out) => { if (typeof p === 'string') { const a = actors[p]; return out.set(a ? a.x : 0, 1.5, a ? a.z : 0); } return out.set(p[0], p[1], p[2]); };
  function shoot(c, t, dur) {
    if (!c) return;
    let fov = c.fov || 30;
    if (c.on) {
      const a = actors[c.on]; if (!a) return;
      if (c._b == null) c._b = Math.atan2(a.view.fz, a.view.fx);         // ângulo travado no começo: a câmera não gira com o corpo
      const g = c._b + ((c.ang || 0) + (c.spin || 0) * t) * RAD, d = (c.dist || 3) + (c.push || 0) * t;
      from.set(a.x + Math.cos(g) * d, c.h == null ? 1.6 : c.h, a.z + Math.sin(g) * d); look.set(a.x, c.lookH == null ? 1.5 : c.lookH, a.z);
    } else {
      point(c.at, from); point(c.look, look);
      if (c.to) { let k = clamp(t / (dur || 1), 0, 1); k = k * k * (3 - 2 * k); if (c.to.at) from.lerp(point(c.to.at, goal), k); if (c.to.look) look.lerp(point(c.to.look, goal), k); if (c.to.fov) fov += (c.to.fov - fov) * k; }
    }
    // tela mais quadrada (iPad) ou estreita: abre um pouco para caber o mesmo enquadramento
    if (camera.aspect < 1.7) fov *= Math.min(1.35, Math.pow(1.7 / camera.aspect, 0.6));
    camera.position.copy(from); camera.lookAt(look);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }

  // boca: só mexe em quem está com a legenda; sem legenda, cada um segue a própria ação
  const nome = s => String(s || '').trim().split(' ')[0].toLowerCase();
  function falas() {
    const s = run && run.b && run.b.say, on = s && run.t < Math.min((run.b.dur || 9) - 0.15, 0.35 + String(s.text).length * 0.07);
    const poucos = Object.keys(actors).length < 6;      // cena com pouca gente: rosto em detalhe também na qualidade baixa
    for (const k in actors) { const a = actors[k]; a.view.closeup = poucos; const ref = a.view.ref || (a.view.src && a.view.src.ref) || {}; if (a.model.face) a.model.face({ talk: s ? (on && (s.actor ? s.actor === k : s.who && nome(ref.name) === nome(s.who)) ? 1 : 0) : null }); }
  }

  /* ---------- Roteiro ---------- */
  function next() {
    const r = run; let b;
    for (;;) {
      if (!r.q.length) { finish(); return; }
      b = r.q.shift();
      if (typeof b === 'function') { const o = b(dir, r.choice); if (o) r.q.unshift(...[].concat(o)); continue; }
      if (b) break;
    }
    r.b = b; r.t = 0; if (b.cam) r.cam = Object.assign({}, b.cam);
    r.ct = b.cam ? 0 : r.ct || 0; r.cd = b.cam ? b.dur : r.cd;
    if (b.run) b.run(dir);
    sayEl.innerHTML = b.say ? `${b.say.who ? `<b>${esc(b.say.who)}</b>` : ''}${esc(b.say.text)}` : '';
    if (b.ask) {
      askEl.innerHTML = `${b.ask.title ? `<h3>${esc(b.ask.title)}</h3>` : ''}<div class="sc-ops">${b.ask.options.map(o => `<button data-id="${esc(o.id)}">${esc(o.text)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`).join('')}</div>${b.ask.auto ? '<div class="sc-time"><i></i></div>' : ''}`;
    } else askEl.innerHTML = '';
    skipEl.style.display = r.skip && !b.ask ? '' : 'none';
  }
  function finish() {
    const r = run; run = null; ui.classList.remove('on'); askEl.innerHTML = sayEl.innerHTML = '';
    r.done({ skipped: r.skipped, choice: r.choice });
  }
  function choose(id) { if (run && run.b && run.b.ask) { run.choice = id; next(); } }
  function tap() {
    const r = run; if (!r || !r.skip || r.t + r.ago < 0.35 || r.b.ask) return;
    r.skipped = true;
    do { for (const k in actors) actors[k].settle(); next(); } while (run && !run.b.ask);
  }
  ui.addEventListener('pointerdown', e => e.stopPropagation());
  ui.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (b) choose(b.dataset.id); else tap(); });
  const key = e => { if (!run) return; e.stopImmediatePropagation(); if (['Enter', 'Space', 'Escape'].includes(e.code) && !e.repeat) { if (run.b.ask) { if (document.activeElement && ui.contains(document.activeElement)) return; } else { e.preventDefault(); tap(); } } };
  window.addEventListener('keydown', key, true);

  const dir = {
    actors, actor, ui, tap, choose,
    get active() { return !!run; },
    play(beats, o = {}) {
      if (run) finish();
      return new Promise(done => { run = { q: beats.slice(), done, skip: o.skip !== false, skipped: false, choice: null, t: 0, ago: 0, cam: null, ct: 0, cd: 1 }; ui.classList.add('on'); next(); });
    },
    update(dt) {
      if (run) {
        const r = run; r.t += dt; r.ago += dt; r.ct += dt; const b = r.b;
        if (b.tick) b.tick(dir, r.t);
        if (b.ask) {
          if (b.ask.auto) { const i = askEl.querySelector('.sc-time i'); if (i) i.style.transform = `scaleX(${clamp(1 - r.t / b.ask.auto, 0, 1)})`; if (r.t > b.ask.auto) choose(b.ask.def || b.ask.options[0].id); }
        } else if (r.t >= (b.dur || 0)) next();
      }
      if (run) shoot(run.cam, run.ct, run.cd);          // antes dos atores: o detalhe deles depende da câmera da cena, não da do jogo
      falas(); for (const k in actors) actors[k].update(dt);
      if (run) shoot(run.cam, run.ct, run.cd);
    },
    clear() { for (const k in actors) actors[k].dispose(); },
    dispose() { window.removeEventListener('keydown', key, true); if (run) finish(); dir.clear(); ui.remove(); }
  };
  return dir;
}

/* ---------- Palco próprio (fora da partida) ---------- */
function mount(host, o = {}) {
  const box = document.createElement('div'); box.className = 'sc-stage'; host.appendChild(box);
  const cv = document.createElement('canvas'); box.appendChild(cv);
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene(); if (o.bg) scene.background = new THREE.Color(o.bg);
  const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 400);
  if (o.quality === 'alta') { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  if (o.lights !== false) {
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6d6a5c, 0.65));
    const k = new THREE.DirectionalLight(0xfff1dd, 1.15); k.position.set(3, 5, 5); scene.add(k);
    const r = new THREE.DirectionalLight(0xdfe9ff, 0.6); r.position.set(-4, 4, -4); scene.add(r);
  }
  const dir = director({ scene, camera, host: box });
  let w = 0, h = 0, raf = 0, dead = false, last = performance.now();
  const fit = () => {
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H || W === w && H === h) return; w = W; h = H;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.quality === 'baixa' ? 1 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); box.style.setProperty('--u', clamp(Math.min(w / 844, h / 390), 0.8, 1.6) + 'px');
  };
  const st = { scene, camera, renderer, dir, box, onFrame: null,
    step(dt) { fit(); dir.update(dt); if (st.onFrame) st.onFrame(dt); renderer.render(scene, camera); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    dispose() {
      if (dead) return; dead = true; cancelAnimationFrame(raf); dir.dispose();
      scene.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) [].concat(n.material).forEach(k => { if (k.map) k.map.dispose(); k.dispose(); }); });
      renderer.dispose(); renderer.forceContextLoss(); box.remove();
    } };
  const loop = now => { if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; st.step(dt); };
  fit(); raf = requestAnimationFrame(loop);
  return st;
}

/* ---------- Pênalti: quem bate ---------- */
/* Chance de o cobrador ceder a bola: elenco e técnico contam, e também quem finaliza melhor. */
function yieldChance(rel, user, taker, missed) {
  const r = Object.assign({ coach: 50, mates: 50 }, rel);
  return clamp(0.45 + (r.mates - 50) * 0.011 + (r.coach - 50) * 0.005 + (user.a.shoot - taker.a.shoot) * 1.1 - (missed ? 0.35 : 0), 0.06, 0.95);
}
const REFUSE = ['Hoje não. Esse é meu.', 'Deixa que eu resolvo.', 'O cobrador sou eu. Fica na sobra.'];
const ACCEPT = ['Vai lá. Confio em você.', 'Toma. Mas faz esse gol!', 'Hoje é seu. Capricha.'];
const first = n => String(n || '').split(' ')[0];

/* ---------- Cenas da partida ---------- */
function forMatch(ctx) {
  const { m, vm, scene, camera, host, hud, rig, director: D, ensureView, ensureModel, rel, ball, toPlay } = ctx;
  const dir = director({ scene, camera, host });
  const pen = { asked: false, got: false, taken: false, scored: null }; let armed = null, borrowed = new Set(), dead = false;
  let asked = null;                                 // reinício que já teve cena
  const borrow = (id, v) => { const a = dir.actor(id, { view: v, model: ensureModel(v) }); borrowed.add(v); return a; };
  const rnd = a => a[Math.floor(Math.random() * a.length)];

  function begin() { D.kind = 'cena'; D.t = 0; hud.releaseAll(); hud.setCinema('cena'); }
  function end(after) { if (dead) return; dir.clear(); borrowed.clear(); ctx.resync(); hud.wipe(); (after || toPlay)(); }

  /* Pênalti para o time do usuário */
  function penalty(r) {
    asked = r;
    const u = m.userPlayer, d = m.tm[r.team].dir, sp = r.x;
    const uv = ensureView(u), mine = r.userTakes;
    const mate = mine ? m.players.filter(p => p.team === u.team && p !== u && p.onPitch && p.line !== 'G').sort((a, b) => b.a.pass - a.a.pass)[0] : r.taker;
    if (!mate) return false;
    begin();
    const mv = ensureView(mate), T = borrow('cob', mv), U = borrow('eu', uv);
    // longe dos outros: na marca, de lado para o gol
    const px = sp - d * 0.8, holdT = t => { const h = T.hands(); ball.set(h.x, h.y, h.z); };
    const holdU = () => { const h = U.hands(); ball.set(h.x, h.y, h.z); };
    T.place(px, 0.55, 0, -1).hold('catch', 1).look('eu'); U.place(px - d * 3.2, -3.6, d * 0.6, 0.8).look('cob');
    const wide = { at: [px + d * 2.1, 1.75, -4.6], look: [px, 1.2, 0], fov: 32, to: { at: [px + d * 2.3, 1.65, -3.9] } };
    const over = { at: [px + d * 0.75, 1.72, -2.35], look: [px, 1.5, 0.5], fov: 31, to: { at: [px + d * 0.7, 1.7, -2.15] } };       // por cima do ombro de quem pede
    const mineCam = { at: [px + d * 0.8, 1.72, 1.6], look: [px, 1.52, -0.75], fov: 31 };
    const near = () => { U.walk(px, -0.72, 2); };
    const name = first(mate.ref.name);
    const give = [
      { dur: 1.0, say: null, cam: wide2(px, d), run() { U.hold('catch', 1); }, tick(_, t) { const a = T.hands(), b = U.hands(), k = clamp(t / 0.55, 0, 1); a.lerp(b, k); ball.set(a.x, a.y, a.z); if (t > 0.5 && T.view.act) T.hold(null); } },
      { dur: 1.3, run() { T.walk(px - d * 7, 3.2, 1.7); T.look(null); U.face(px + d * 9, 0); U.look([d * 52.5, 1.2, 0]); }, tick: holdU, cam: { on: 'eu', ang: 0, dist: 2.6, h: 1.55, lookH: 1.5, fov: 29 } }
    ];
    let beats;
    if (mine) beats = [
      { dur: 1.5, run: near, tick: holdT, cam: wide },
      { dur: 1.4, run() { U.face(px, 0.55); }, tick: holdT, cam: over, say: { who: name, text: 'É sua. Bate com calma.' } }, ...give];
    else {
      const chance = yieldChance(rel, u, mate, pen.scored === false); let ok = false, byCoach = false;
      beats = [
        { dur: 1.6, run: near, tick: holdT, cam: wide, say: { who: name, text: 'Pênalti é comigo.' } },
        { tick: holdT, run() { U.face(px, 0.55); }, cam: over, ask: { title: `${name} pegou a bola`, options: [{ id: 'pedir', text: 'Pedir para bater', sub: chance > 0.65 ? 'Costuma ouvir você' : chance > 0.35 ? 'Pode aceitar ou não' : 'Vai ser difícil convencer' }, { id: 'deixar', text: `Deixar com ${name}`, sub: 'Bom para o vestiário' }], auto: 8, def: 'deixar' } },
        (_, c) => {
          if (c !== 'pedir') return [{ dur: 1.3, tick: holdT, say: { who: ctx.userName, text: 'Vai lá. Tô na sobra.' }, cam: mineCam }];
          pen.asked = true; const x = Math.random(); ok = x < chance; if (!ok && rel && rel.coach >= 65 && Math.random() < (rel.coach - 45) / 100) { ok = byCoach = true; }
          pen.got = ok;
          return [{ dur: 1.2, tick: holdT, say: { who: ctx.userName, text: 'Deixa eu bater essa!' }, cam: mineCam },
            byCoach ? { dur: 1.7, tick: holdT, say: { who: 'Técnico', text: `${name}, deixa com ${first(ctx.userName)}!` }, cam: over } : { dur: 1.6, tick: holdT, say: { who: name, text: rnd(ok ? ACCEPT : REFUSE) }, cam: over },
            ...(ok ? give : [{ dur: 1.1, tick: holdT, run() { U.walk(px - d * 5, -4, 1.7); U.look(null); T.look(null); T.face(px + d * 9, 0); }, cam: wide2(px, d) }])];
        }
      ];
    }
    dir.play(beats).then(() => {
      if (dead) return;
      if (pen.got && !mine && m.restart === r) Engine.setTaker(m, u);
      if (r.userTakes) armed = { r, t: 0 };
      end();
    });
    return true;
  }
  const wide2 = (px, d) => ({ at: [px + d * 2.6, 1.7, -3.1], look: [px - d * 0.1, 1.25, -0.1], fov: 34 });

  /* Comemorações do usuário: como ele corre e como termina; nunca repete duas seguidas */
  const FESTAS = [{ corre: 'fe_ceu', fim: 'fe_joelho', dur: 2.0 }, { corre: 'fe_aviao', fim: 'fe_vibra', dur: 1.9 }, { corre: 'fe_escudo', fim: 'fe_soco', dur: 2.6 }, { corre: 'fe_aviao', fim: 'fe_escudo', dur: 1.9 }, { corre: 'fe_escudo', fim: 'fe_ceu', dur: 1.8 }];
  let festa = Math.floor(Math.random() * 5);
  /* Gol do usuário: comemora com os companheiros mais próximos */
  function goal(who, after) {
    if (who !== vm.userPlayer) return false;
    begin();
    const sx = Math.sign(who.x) || 1, sz = who.z >= 0 ? 1 : -1;
    const cx = sx * 44, cz = sz * 27, U = borrow('eu', who);
    const mates = vm.players.filter(v => v.team === who.team && v !== who && v.onPitch !== false && v.src.line !== 'G').sort((a, b) => Math.hypot(a.x - who.x, a.z - who.z) - Math.hypot(b.x - who.x, b.z - who.z)).slice(0, 3);
    const A = mates.map((v, i) => borrow('m' + i, v));
    U.place(cx - sx * 5, cz - sz * 7, sx * 0.55, sz * 0.8).walk(cx, cz, 5.2); U.view.act = null;
    A.forEach((a, i) => a.place(cx - sx * (9.5 + i * 1.5), cz - sz * (10 + i * 1.6), sx * 0.6, sz * 0.8).look('eu'));
    const spots = [[-0.95, -0.35], [0.35, -1.0], [-0.5, -1.1]];
    festa = (festa + 1 + Math.floor(Math.random() * 3)) % FESTAS.length; const F = FESTAS[festa], slide = F.fim === 'fe_joelho';
    const chega = vel => A.forEach((a, i) => a.walk(U.x + sx * spots[i][0], U.z + sz * spots[i][1], vel + i * 0.25));
    dir.play([
      { dur: 1.7, run() { U.hold(null); A.forEach((a, i) => a.walk(cx - sx * (5 + i), cz - sz * (5 + i), 5 + i * 0.2)); }, tick(_, t) { if (!U.view.act && t > 0.12) U.act(F.corre, 9); }, cam: { at: [cx + sx * 4.4, 1.25, cz + sz * 5.4], look: 'eu', fov: 34 } },
      { dur: F.dur, run() { if (slide) U.walk(cx + sx * 1.7, cz + sz * 2.4, 4.6); else { U.walk(cx, cz, 5.2); U.settle(); U.face(cx + sx * 4, cz + sz * 5); } U.act(F.fim, slide ? F.dur + 1.6 : 9); }, cam: slide ? { on: 'eu', ang: 12, dist: 4.7, h: 0.8, lookH: 0.92, fov: 36, spin: -5 } : { on: 'eu', ang: 14, dist: 4.4, h: 1.05, lookH: 1.3, fov: 37, spin: -6 } },
      { dur: 2.0, run() { chega(5.2); }, tick(_, t) { A.forEach((a, i) => { if (t > 0.45 + i * 0.15 && !a.view.act && !a.view.vx && !a.view.vz) { a.face(U.x, U.z); a.act(i === 0 ? 'fe_abraco' : i === 1 ? 'fe_vibra' : 'fe_ceu', 9); } }); }, cam: { on: 'eu', ang: 26, dist: 4.6, h: 1.5, lookH: slide ? 0.95 : 1.3, fov: 37, spin: 8 } }
    ]).then(() => end(after));
    return true;
  }

  /* Entrada em campo: as duas filas saem do túnel */
  function entrance() {
    begin();
    const u = vm.userPlayer, rows = [0, 1].map(t => vm.players.filter(v => v.team === t && v.onPitch !== false).slice(0, 7));
    if (u && u.onPitch !== false) { const q = rows[u.team], i = q.indexOf(u); if (i >= 0) q.splice(i, 1); q.unshift(u); if (q.length > 7) q.pop(); }
    const hero = u && u.onPitch !== false ? u : rows[0][1], hs = hero.team === 0 ? -1 : 1;
    rows.forEach((q, t) => q.forEach((v, i) => borrow('p' + t + i, v).place((t ? 1 : -1) * 0.95, 33.5 + i * 1.25, 0, -1).walk((t ? 1 : -1) * 0.95, 17 + i * 1.25, 1.75)));
    const id = Object.keys(dir.actors).find(k => dir.actors[k].view === hero);
    return dir.play([
      { dur: 2.6, cam: { at: [-2.6, 0.75, 25.6], look: [0.4, 1.35, 33], fov: 40, to: { at: [-3.4, 1.5, 24.4], look: [0, 1.3, 30] } } },
      { dur: 2.4, cam: { at: [hs * 2.5, 1.62, 24.2], look: id, fov: 29 } }
    ]).then(() => new Promise(res => end(() => res())));
  }

  return {
    dir, pen, entrance, goal,
    owns: v => borrowed.has(v),
    /* Chamado depois de cada passo do motor; true = começou uma cena. */
    check(forward) {
      if (dir.active || forward) return dir.active;
      const r = m.restart, u = m.userPlayer;
      if (armed && m.restart !== armed.r) { armed.t += 1 / 60; if (!pen.taken) pen.taken = true; if (armed.t > 3.5) { if (pen.scored === null || armed.open) pen.scored = false; armed = null; } }
      if (r && r !== asked && r.kind === 'penalty' && r.ready && u && u.onPitch && !m.userOut && r.team === u.team) return penalty(r);
      return false;
    },
    event(e) { if (armed && e.type === 'goal' && m.userPlayer && e.id === m.userPlayer.ref.id) { pen.taken = pen.scored = true; armed = null; } },
    update(dt) { dir.update(dt); },
    result: () => (pen.asked || pen.taken ? { ...pen } : null),
    dispose() { dead = true; dir.dispose(); borrowed.clear(); }
  };
}

return { director, mount, forMatch, yieldChance };
})();
if (typeof window !== 'undefined') window.Scenes = Scenes;
if (typeof module !== 'undefined' && module.exports) module.exports = Scenes;
