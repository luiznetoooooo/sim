/* Scenes: diretor de cutscenes (atores, falas, câmera, escolhas) e as cenas da partida.
 * API em docs/CONTRATO.md. Nada aqui altera o motor, exceto a troca de cobrador via Engine.setTaker. */
const Scenes = (() => {
'use strict';
const RAD = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const wrap = a => { a %= 6.28318531; return a > Math.PI ? a - 6.28318531 : a < -Math.PI ? a + 6.28318531 : a; };
/* Mola criticamente amortecida: s = {v, d}. Só vale o tempo, não a taxa de quadros. */
function mola(s, alvo, tempo, dt) {
  const w = 2 / Math.max(1e-3, tempo), x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = s.v - alvo, k = (s.d + w * c) * dt;
  s.d = (s.d - w * k) * e; s.v = alvo + (c + k) * e; return s.v;
}
/* Curva suave pelos pontos [x,z], amostrada a cada ~0,5 m. */
function trilha(P) {
  const q = [], L = [0];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c, n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5));
    for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; q.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
  }
  for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const T = { q, L, len: L[L.length - 1], em(s) { s = clamp(s, 0, T.len); let i = Math.min(q.length - 2, Math.floor(s / T.len * (q.length - 1))); while (i > 0 && L[i] > s) i--; while (i < q.length - 2 && L[i + 1] < s) i++; const k = (s - L[i]) / (L[i + 1] - L[i] || 1); return [q[i][0] + (q[i + 1][0] - q[i][0]) * k, q[i][1] + (q[i + 1][1] - q[i][1]) * k]; } };
  return T;
}

/* ---------- Planos de câmera ----------
 * ang: graus a partir da frente do alvo (0 = de frente, 90 = de lado, 180 = por trás); dist, h, lookH em metros; mola: peso (s);
 * mao: tremor de mão; sobe/gira/avanca: por segundo; neutro: não prende o lado (regra dos 180°). */
const PLANOS = {
  frente: { ang: 22, dist: 3.9, h: 1.05, lookH: 1.12, fov: 40, mola: 0.2, mao: 1 },
  baixa: { ang: 16, dist: 3.5, h: 0.5, lookH: 1.12, fov: 46, mola: 0.22, mao: 1 },
  lateral: { ang: 88, dist: 5.6, h: 1.3, lookH: 1.02, fov: 33, mola: 0.3, mao: 0.8, segue: 0.8 },
  costas: { ang: 160, dist: 3.9, h: 1.75, lookH: 1.45, fov: 46, mola: 0.28, mao: 1, alem: 5 },
  rosto: { ang: 30, dist: 6.2, h: 1.55, lookH: 1.56, fov: 11.5, mola: 0.18, mao: 0.7 },
  medio: { ang: 38, dist: 4.4, h: 1.35, lookH: 1.2, fov: 32, mola: 0.3, mao: 0.9 },
  orbita: { ang: 30, dist: 4.9, h: 1.25, lookH: 1.15, fov: 36, mola: 0.35, mao: 0.8, gira: 13 },
  grua: { ang: 48, dist: 8.2, h: 3.7, lookH: 0.95, fov: 34, mola: 0.8, mao: 0.15, sobe: 0.75, avanca: 0.35 },
  reacao: { ang: 24, dist: 3.8, h: 1.4, lookH: 1.35, fov: 28, mola: 0.4, mao: 0.8, avanca: -0.18 }
};
const CAMPO = { x: 56.1, z: 37.1, s: 90.2 };                          // até onde uma câmera baixa vai sem tocar nas placas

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
    let to = null, turn = null, eyes = null, held = null, vis = true, mov = null, encara = null;
    const a = {
      id, view: v, model, own,
      get x() { return v.x; }, get z() { return v.z; },
      place(x, z, fx, fz) { v.x = x; v.z = z; v.vx = v.vz = 0; v.act = null; v.gph = null; held = null; to = turn = mov = encara = null; if (fx != null) { const n = Math.hypot(fx, fz) || 1; v.fx = fx / n; v.fz = fz / n; if (model._S) model._S.yaw = null; } return a; },
      walk(x, z, vel = 1.5) { to = { x, z, vel }; turn = mov = null; return a; },
      /* Corrida com peso: acelera, freia e faz curva com inércia.
       * alvo = [[x,z],...] (caminho), [x,z], ou id de ator + slot [frente, direita] para correr ao lado dele. */
      corre(alvo, o = {}) {
        const n = Object.assign({ vel: 5.5, ac: 5, fr: 5.5, curva: 7, espera: 0, slot: null }, o); to = turn = null;
        if (typeof alvo === 'string') n.id = alvo; else if (alvo.q || Array.isArray(alvo[0])) { n.rota = alvo.q ? alvo : trilha(alvo); n.s = o.s || 0; } else n.p = alvo;
        mov = n; return a;
      },
      ritmo(vel, ac) { if (mov) { mov.vel = vel; if (ac) { mov.ac = mov.fr = ac; } } return a; },
      desliza(atrito = 3.6) { mov = { atrito }; return a; },
      encara(t) { encara = t; return a; },                            // corpo virado para um ponto/ator enquanto anda
      embala(vx, vz) { v.vx = vx; v.vz = vz; if (model._S) Object.assign(model._S, { v: Math.hypot(vx, vz), a2: 0, acc: 0, tr: null, cd: 1.2 }); return a; },      // já entra em cena correndo
      get mov() { return mov; }, peso: 1, raio: 0.95, livre: false,
      futuro(t) {
        const s = Math.hypot(v.vx, v.vz); if (mov && mov.atrito) { const k = Math.min(t, s / mov.atrito), d = s * k - mov.atrito * k * k / 2; return [v.x + v.vx / (s || 1) * d, v.z + v.vz / (s || 1) * d]; }
        if (mov && mov.rota) return mov.rota.em(mov.s + mov.vel * t); if (mov && mov.id && actors[mov.id]) { const A = actors[mov.id], q = A.futuro(t), w = A.view, l = mov.slot || [0, 0], k = Math.min(1, t / 1.6); return [v.x + (q[0] + w.fx * l[0] - w.fz * l[1] - v.x) * k, v.z + (q[1] + w.fz * l[0] + w.fx * l[1] - v.z) * k]; } return [v.x + v.vx * t, v.z + v.vz * t];
      },
      face(x, z) { turn = { x, z }; return a; },
      look(t) { eyes = t; return a; },
      act(name, dur = 1) { held = null; v.act = { name, t: 0, dur }; return a; },
      hold(name, ph = 1) { held = name ? { name, t: ph, dur: 1 } : null; v.act = held; return a; },
      hands() {
        if (model.joint) { const p = model.joint(9), q = model.joint(13); return p.add(q).multiplyScalar(0.5); }
        return V(v.x + v.fx * 0.34, 1.1, v.z + v.fz * 0.34);
      },
      show(on) { vis = on; return a; },
      settle() { mov = null; if (to) { v.x = to.x; v.z = to.z; to = null; v.vx = v.vz = 0; } },
      update(dt) {
        if (a.guia) a.guia(dt, v);                                    // movimento próprio da cena (js/scenes2.js)
        else if (mov) anda(dt);
        else if (to) {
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
      dispose() { delete actors[id]; v.closeup = false; if (own) model.dispose(); else if (model.face) model.face({ talk: null, mood: undefined }); }
    };
    function anda(dt) {
      if (dt <= 0) return; let sp = Math.hypot(v.vx, v.vz), h = sp > 0.3 ? Math.atan2(v.vz, v.vx) : Math.atan2(v.fz, v.fx);
      if (mov.atrito) sp = Math.max(0, sp - mov.atrito * dt);
      else if (mov.espera > 0) { mov.espera -= dt; sp = Math.max(0, sp - 3 * dt); }
      else {
        let dx = 0, dz = 0;
        if (mov.rota) {
          const R = mov.rota; while (mov.s < R.len) { const p = R.em(mov.s), q = R.em(mov.s + 0.25); if ((q[0] - p[0]) * (v.x - p[0]) + (q[1] - p[1]) * (v.z - p[1]) > 0) mov.s += 0.25; else break; }
          const p = R.em(mov.s + clamp(sp * 0.5, 1.4, 4)), l = Math.hypot(p[0] - v.x, p[1] - v.z) || 1, vd = Math.min(mov.vel, Math.sqrt(2 * mov.fr * Math.max(0, R.len - mov.s))); dx = (p[0] - v.x) / l * vd; dz = (p[1] - v.z) / l * vd;
        } else {
          let tx, tz, bx = 0, bz = 0; const A = mov.id && actors[mov.id];
          if (A) { const w = A.view, s = mov.slot || [0, 0]; tx = w.x + w.fx * s[0] - w.fz * s[1]; tz = w.z + w.fz * s[0] + w.fx * s[1]; bx = w.vx; bz = w.vz; } else { tx = mov.p[0]; tz = mov.p[1]; }
          const ex = tx - v.x, ez = tz - v.z, l = Math.hypot(ex, ez) || 1e-3, k = l < 0.12 ? 0 : Math.min(l * 1.7, Math.sqrt(2 * mov.fr * l)) / l;
          dx = bx + ex * k; dz = bz + ez * k; const n = Math.hypot(dx, dz); if (n > mov.vel) { dx *= mov.vel / n; dz *= mov.vel / n; }
        }
        for (const k in actors) {                                      // desvia de quem está no caminho
          const b = actors[k]; if (b === a) continue; const x = v.x - b.view.x, z = v.z - b.view.z, d = Math.hypot(x, z), r = Math.min(a.raio, b.raio) + 0.35; if (d > r || d < 1e-3) continue;
          const f = (r - d) / r * 3.2 * Math.min(1.5, b.peso / a.peso); dx += x / d * f; dz += z / d * f;
        }
        if (reel && !reel.p.at && camera.position.y < 2.5) { const x = v.x - camera.position.x, z = v.z - camera.position.z, d = Math.hypot(x, z); if (d < 2.2 && d > 0.01) { const f = (2.2 - d) * 4 / a.peso; dx += x / d * f; dz += z / d * f; } }      // contorna o cinegrafista
        const vd = Math.hypot(dx, dz), e = vd > 0.05 ? wrap(Math.atan2(dz, dx) - h) : 0;
        if (vd < 1.6 && sp < 1.8) { const k = 1 - Math.exp(-dt * 5); v.vx += (dx - v.vx) * k; v.vz += (dz - v.vz) * k; v.x += v.vx * dt; v.z += v.vz * dt; vira(dt, vd); return; }
        h += clamp(e * (1 - Math.exp(-dt * 9)), -mov.curva / Math.max(sp, 1.2) * dt, mov.curva / Math.max(sp, 1.2) * dt);
        const alvo = Math.abs(e) > 1.1 ? vd * 0.45 : vd; sp += clamp(alvo - sp, -mov.fr * dt, mov.ac * dt);
      }
      v.vx = Math.cos(h) * sp; v.vz = Math.sin(h) * sp; v.x += v.vx * dt; v.z += v.vz * dt; vira(dt, sp);
    }
    function vira(dt, sp) {
      let g = null; if (encara && sp < 2.4) { const t = typeof encara === 'string' ? actors[encara] && [actors[encara].x, actors[encara].z] : encara; if (t) { g = Math.atan2(t[1] - v.z, t[0] - v.x); if (sp > 0.9) { const c = Math.atan2(v.vz, v.vx); g = c + clamp(wrap(g - c), -0.65, 0.65); } } } else if (sp > 0.35 && Math.hypot(v.vx, v.vz) > 0.3) g = Math.atan2(v.vz, v.vx);
      if (g != null) { const h = Math.atan2(v.fz, v.fx), e = wrap(g - h), k = h + clamp(e * (1 - Math.exp(-dt * 10)), -7 * dt, 7 * dt); v.fx = Math.cos(k); v.fz = Math.sin(k); }
      if (!a.livre) { v.x = clamp(v.x, -55.4, 55.4); v.z = clamp(v.z, -36.4, 36.4); if (Math.abs(v.x) > 52 && Math.abs(v.z) < 4.4) v.x = Math.sign(v.x) * 52; }
    }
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

  /* ---------- Sequência de planos (dir.cut) ---------- */
  let reel = null;
  const alvoDe = id => {                                               // centro, velocidade, frente e altura da cabeça do alvo
    const L = [].concat(id).map(k => actors[k]).filter(Boolean), o = { x: 0, z: 0, vx: 0, vz: 0, y: 1.62, h: 0, L }; if (!L.length) return o;
    for (const a of L) { o.x += a.x / L.length; o.z += a.z / L.length; o.vx += a.view.vx / L.length; o.vz += a.view.vz / L.length; }
    const f = L[0].view; o.h = Math.hypot(f.vx, f.vz) > 1.2 ? Math.atan2(f.vz, f.vx) : Math.atan2(f.fz, f.fx); if (L[0].model.joint) o.y = L[0].model.joint(5).y; return o;
  };
  const fora = (x, z) => Math.max(0, Math.abs(x) - CAMPO.x) + Math.max(0, Math.abs(z) - CAMPO.z) + Math.max(0, Math.abs(x) + Math.abs(z) - CAMPO.s) + (Math.abs(x) > 51.4 && Math.abs(x) < 55.6 && Math.abs(z) < 5 ? 1.5 : 0);
  /* Escolhe lado, ângulo e distância que mostram melhor o alvo durante o plano inteiro. */
  function escolhe(p, r) {
    const id = p.alvo || r.alvo, T = alvoDe(id), dono = T.L[0]; let best = null;
    if (!dono) return { ang: 0, dist: p.dist, lado: 1 };
    const D = p.dur || 2, pts = [0, D * 0.5, D].map(t => dono.futuro(t)), pas = pts.map((q, i) => { const n = pts[i + 1] || q, b = pts[i + 1] ? q : pts[i - 1], l = Math.hypot(n[0] - b[0], n[1] - b[1]); return l > 0.5 ? Math.atan2(n[1] - b[1], n[0] - b[0]) : T.h; });
    const others = Object.values(actors).filter(a => !T.L.includes(a));
    for (const lado of r.lado ? [r.lado, -r.lado] : [1, -1]) for (const da of [0, -14, 14, -28, 28]) for (const kd of [1, 0.85, 1.2]) {
      let c = Math.abs(da) * 0.014 + Math.abs(kd - 1) * 1.2 + (r.lado && lado !== r.lado ? (p.neutro || r.livre ? 0.3 : 2.4) : 0); const ang = p.ang + da;
      pts.forEach((q, i) => {
        const g = pas[i] + lado * (ang + (p.gira || 0) * D * i / 2) * RAD, d = p.dist * kd, x = q[0] + Math.cos(g) * d, z = q[1] + Math.sin(g) * d; c += Math.min(4, fora(x, z)) * 0.9;
        const vx = -Math.cos(g), vz = -Math.sin(g), borda = Math.min(vx > 0 ? (62 - q[0]) / vx : vx < 0 ? (-62 - q[0]) / vx : 99, vz > 0 ? (43 - q[1]) / vz : vz < 0 ? (-43 - q[1]) / vz : 99); c += clamp(borda / 90, 0, 1) * 0.5;       // prefere arquibancada perto ao fundo
        if (p.h < 2.6) for (const a of others) { const f = i ? a.futuro(D * i / 2) : [a.x, a.z], ax = f[0] - x, az = f[1] - z, k = ax * vx + az * vz, l = Math.abs(ax * vz - az * vx); if (Math.hypot(ax, az) < 1.1) c += 0.8; else if (k > 0.3 && k < d * 0.85 && l < 0.5) c += 0.6 * (1 - k / d) + 0.25; }
      });
      if (r.ult && r.ult.id === String(id)) { const g = pas[0] + lado * ang * RAD, tam = Math.tan(p.fov * RAD / 2) * p.dist * kd; if (Math.abs(wrap(g - r.ult.g)) < 30 * RAD && Math.abs(Math.log(tam / r.ult.tam)) < 0.6) c += 1.5; }   // corte precisa mudar de verdade
      if (!best || c < best.c) best = { c, ang, dist: p.dist * kd, lado };
    }
    return best;
  }
  function troca() {
    const r = reel; r.i++; const p = r.lista[r.i]; r.t = 0; r.marca = 0; r.p = p;
    r.s = { x: { v: 0, d: 0 }, y: { v: 0, d: 0 }, z: { v: 0, d: 0 }, lx: { v: 0, d: 0 }, ly: { v: 0, d: 0 }, lz: { v: 0, d: 0 }, h: { v: 0, d: 0 }, k: { v: 1, d: 0 }, ox: { v: 0, d: 0 }, oz: { v: 0, d: 0 }, oy: { v: 0, d: 0 } }; r.novo = true; r.semente = r.i * 7.3 + Math.random() * 20;
    if (!p.at) { r.e = escolhe(p, r); if (!p.neutro) { r.lado = r.e.lado; r.livre = false; } } else r.livre = true;           // plano fixo no meio libera o lado do próximo
    if (p.run) p.run(dir);
  }
  function tempo(dt) {
    const r = reel; if (!r) return; r.t += dt; const p = r.p; if (r.i >= r.lista.length - 1) return;
    const a = actors[[].concat(p.alvo || r.alvo)[0]], S = a && a.model._S, ph = S ? Math.floor(S.ph * 2) : 0, pisou = ph !== r.ph; r.ph = ph;
    if (r.marca === 2 && r.t > 0.7 || r.marca === 1 && r.t > (p.dur || 2) - 0.45 || r.t > (p.dur || 2) && pisou || r.t > (p.dur || 2) + 0.35) { quadro(0); troca(); quadro(0); }
  }
  function quadro(dt) {
    const r = reel; if (!r) return; const p = r.p, s = r.s, T = alvoDe(p.alvo || r.alvo), t = r.t; let fov = p.fov || 30, x, y, z, lx, ly, lz;
    if (r.novo) { s.h.v = T.h; s.k.v = clamp(T.y / 1.62, 0.5, 1.2); }
    if (p.at) {
      point(p.at, from); point(p.look, look); if (p.to) { let k = clamp(t / (p.dur || 2), 0, 1); k = k * k * (3 - 2 * k); if (p.to.at) from.lerp(point(p.to.at, goal), k); if (p.to.look) look.lerp(point(p.to.look, goal), k); if (p.to.fov) fov += (p.to.fov - fov) * k; }
      x = from.x; y = from.y; z = from.z; lx = look.x; ly = look.y; lz = look.z;
    } else {
      mola(s.h, s.h.v + wrap(T.h - s.h.v), 0.55, dt); mola(s.k, clamp(T.y / 1.62, 0.5, 1.2), 0.3, dt);
      const g = s.h.v + r.e.lado * (r.e.ang + (p.gira || 0) * t) * RAD, d = r.e.dist + (p.avanca || 0) * t, ff = p.mola * (p.segue == null ? 1 : p.segue), k = s.k.v;
      let gx = T.x + Math.cos(g) * d + T.vx * ff, gz = T.z + Math.sin(g) * d + T.vz * ff; const L = CAMPO, q = Math.abs(gx) + Math.abs(gz);
      if (q > L.s) { gx -= Math.sign(gx) * (q - L.s) / 2; gz -= Math.sign(gz) * (q - L.s) / 2; } gx = clamp(gx, -L.x, L.x); gz = clamp(gz, -L.z, L.z);
      const gy = p.h * (p.h > 2.6 ? 1 : 0.35 + 0.65 * k) + (p.sobe || 0) * t, al = p.alem || 0, dx = T.x - gx, dz = T.z - gz, l = Math.hypot(dx, dz) || 1;
      if (r.novo) { s.x.v = gx - T.vx * ff; s.z.v = gz - T.vz * ff; s.y.v = gy; s.lx.v = T.x + dx / l * al; s.lz.v = T.z + dz / l * al; s.ly.v = p.lookH * k; s.x.d = s.lx.d = T.vx; s.z.d = s.lz.d = T.vz; }
      mola(s.x, gx, p.mola, dt); mola(s.z, gz, p.mola, dt); mola(s.y, gy, 0.35, dt); const tl = Math.min(0.2, p.mola * 0.6);
      mola(s.lx, T.x + dx / l * al + T.vx * tl, tl, dt); mola(s.lz, T.z + dz / l * al + T.vz * tl, tl, dt); mola(s.ly, p.lookH * k + (al ? 0.35 : 0), 0.22, dt);
      // ninguém encosta na lente nem tapa o alvo: a câmera abre espaço e sobe
      let ox = 0, oz = 0, oy = 0; x = s.x.v; z = s.z.v; const vx = T.x - x, vz = T.z - z, vl = Math.hypot(vx, vz) || 1;
      if (s.y.v < 2.6) for (const k2 in actors) { const a = actors[k2]; const ax = a.x - x, az = a.z - z, m = Math.hypot(ax, az) || 1; if (m < 1.5) { ox -= ax / m * (1.5 - m); oz -= az / m * (1.5 - m); } if (T.L.includes(a)) continue; const f = (ax * vx + az * vz) / vl, q2 = Math.abs(ax * vz - az * vx) / vl; if (f > 0.2 && f < vl * 0.8 && q2 < 0.55) oy = Math.max(oy, Math.min(1, 1.3 * (1 - q2 / 0.55)) * (1 - f / vl * 0.6)); }
      if (r.novo) { s.ox.v = ox; s.oz.v = oz; s.oy.v = oy; }
      x += mola(s.ox, ox, 0.25, dt); z += mola(s.oz, oz, 0.25, dt); y = s.y.v + mola(s.oy, oy, 0.5, dt); lx = s.lx.v; ly = s.ly.v; lz = s.lz.v;
      x = clamp(x, -L.x - 0.4, L.x + 0.4); z = clamp(z, -L.z - 0.4, L.z + 0.4);
      const bx = Math.abs(x) - 53.4, k3 = (1 - clamp((Math.abs(bx) - 2) / 1.2, 0, 1)) * (1 - clamp((Math.abs(z) - 4.2) / 1.2, 0, 1)); if (k3 > 0) y = Math.max(y, y + (3.3 - y) * k3);      // passa por cima da rede
    }
    const n = q => Math.sin(q * 1.7 + r.semente) * 0.5 + Math.sin(q * 2.9 + r.semente * 2) * 0.3 + Math.sin(q * 5.3 + r.semente * 3) * 0.2, M = p.mao == null ? 0.5 : p.mao, D = Math.hypot(lx - x, ly - y, lz - z) * 0.011 * M * Math.min(1, fov / 34);
    from.set(x + n(t) * 0.02 * M, y + n(t + 40) * 0.018 * M, z + n(t + 80) * 0.02 * M); look.set(lx + n(t * 0.9 + 9) * D, ly + n(t * 1.1 + 21) * D * 0.8, lz + n(t * 0.9 + 33) * D);
    if (camera.aspect < 1.7) fov *= Math.min(1.35, Math.pow(1.7 / camera.aspect, 0.6));
    camera.position.copy(from); camera.lookAt(look); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); dir.foco.copy(look);
    r.novo = false; r.ult = p.at ? null : { id: String(p.alvo || r.alvo), g: Math.atan2(z - T.z, x - T.x), tam: Math.tan(fov * RAD / 2) * Math.hypot(x - T.x, z - T.z) };
    for (const k in actors) { const a = actors[k]; if (Math.hypot(a.x - x, a.z - z) < 0.8 && y < 2.2) a.model.root.visible = false; }
  }
  // boca: só mexe em quem está com a legenda; sem legenda, cada um segue a própria ação
  const nome = s => String(s || '').trim().split(' ')[0].toLowerCase();
  function falas() {
    const s = run && run.b && run.b.say, on = s && run.t < Math.min((run.b.dur || 9) - 0.15, 0.35 + String(s.text).length * 0.07);
    const poucos = Object.keys(actors).length < 6;      // cena com pouca gente: rosto em detalhe também na qualidade baixa
    for (const k in actors) { const a = actors[k]; a.view.closeup = poucos || !!a.perto; const ref = a.view.ref || (a.view.src && a.view.src.ref) || {}; if (a.model.face) a.model.face({ talk: s ? (on && (s.actor ? s.actor === k : s.who && nome(ref.name) === nome(s.who)) ? 1 : 0) : null }); }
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
    r.b = b; r.t = 0; if (b.cam) { r.cam = Object.assign({}, b.cam); reel = null; } if (b.cut) dir.cut(b.cut, b.alvo);
    r.ct = b.cam ? 0 : r.ct || 0; r.cd = b.cam ? b.dur : r.cd;
    if (b.run) b.run(dir);
    sayEl.innerHTML = b.say ? `${b.say.who ? `<b>${esc(b.say.who)}</b>` : ''}${esc(b.say.text)}` : '';
    if (b.ask) {
      askEl.innerHTML = `${b.ask.title ? `<h3>${esc(b.ask.title)}</h3>` : ''}<div class="sc-ops">${b.ask.options.map(o => `<button data-id="${esc(o.id)}">${esc(o.text)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`).join('')}</div>${b.ask.auto ? '<div class="sc-time"><i></i></div>' : ''}`;
    } else askEl.innerHTML = '';
    skipEl.style.display = r.skip && !b.ask ? '' : 'none';
  }
  function finish() {
    const r = run; run = reel = null; ui.classList.remove('on'); askEl.innerHTML = sayEl.innerHTML = '';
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
    actors, actor, ui, tap, choose, foco: V(0, 1, 0),
    /* Sequência de planos sobre um alvo (id, [ids]). Item: nome de PLANOS ou {p, dur, alvo, ...ajustes} ou plano fixo {at, look, fov, to, dur}. */
    cut(lista, alvo, o = {}) { reel = { lista: lista.map(k => (typeof k === 'string' ? { p: k } : k)).map(k => Object.assign({ dur: 2 }, PLANOS[k.p] || (k.at ? {} : PLANOS.medio), k)), i: -1, alvo, lado: o.lado || 0, livre: true, ph: 0 }; troca(); quadro(0); return dir; },
    /* Acento do movimento (troca de gesto, salto, abraço): bom momento para cortar. forte = corta já. */
    marca(forte) { if (reel) reel.marca = Math.max(reel.marca, forte ? 2 : 1); },
    get plano() { return reel && reel.p; }, get lado() { return reel && reel.lado || 1; },      // lado da câmera: +1 = direita de quem corre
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
      if (run && reel) tempo(dt); else if (run) shoot(run.cam, run.ct, run.cd);          // antes dos atores: o detalhe deles depende da câmera da cena, não da do jogo
      falas(); for (const k in actors) actors[k].update(dt);
      if (run && reel) quadro(dt); else if (run) shoot(run.cam, run.ct, run.cd);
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
  let foco = null;                                  // quem a sombra do estádio deve acompanhar
  function end(after) { foco = null; if (dead) return; dir.clear(); borrowed.clear(); ctx.resync(); hud.wipe(); (after || toPlay)(); }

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

  /* ---------- Comemorações ----------
   * O autor corre o tempo todo; os gestos trocam por cima da corrida. esp: salto ou escorregão no meio;
   * fim: 'ombro' (seguem correndo abraçados), 'grupo' (pulam em volta), 'passeio' (caminha diante da torcida). */
  const FESTAS = [
    { id: 'aviao', g: ['fe_aviao', 'fe_chama'], ginga: 1.5, fim: 'grupo' },
    { id: 'joelhos', g: ['fe_punho'], esp: 'joelho', fim: 'grupo' },
    { id: 'escudo', g: ['fe_escudo', 'fe_dedo'], fim: 'ombro' },
    { id: 'orelha', g: ['fe_orelha', 'fe_chama'], fim: 'passeio' },
    { id: 'salto', g: ['fe_punho', 'fe_aviao'], esp: 'salto', fim: 'ombro' },
    { id: 'ceu', g: ['fe_dedo', 'fe_escudo'], fim: 'passeio' },
    { id: 'maestro', g: ['fe_chama', 'fe_punho'], esp: 'salto', fim: 'grupo' },
    { id: 'bracos', g: ['fe_ceu', 'fe_orelha'], fim: 'ombro' }
  ];
  const VIBRA = ['fe_punho', 'fe_ceu', 'fe_aviao', 'fe_chama', 'fe_dedo'];
  const usadas = [], cams = [];
  const sorteia = (L, usados, n) => { const q = L.filter(x => !usados.includes(x)), x = rnd(q.length ? q : L); usados.push(x); while (usados.length > n) usados.shift(); return x; };

  /* Gol: who = quem comemora (autor ou, no gol contra, o companheiro mais perto da bola). Versão longa para o usuário, curta para os outros. */
  function goal(who, after, o = {}) {
    if (!who || dead) return false;
    begin();
    const eu = vm.userPlayer, longa = who === eu, team = who.team, sx = m.tm[team].dir, sz = Math.abs(who.z) > 2.5 ? Math.sign(who.z) : (who.vz || Math.random() - 0.5) >= 0 ? 1 : -1;
    const F = FESTAS.find(f => f.id === o.festa) || sorteia(FESTAS, usadas, 4), t1 = longa ? 2.5 : 1.7, t2 = longa ? 4.9 : 3.3, fimT = longa ? 8.2 : 5.2;
    const all = vm.players.filter(v => v.onPitch !== false), U = borrow('eu', who); U.peso = 4;
    const ini = a => { const v = a.view; v.act = v.act ? { ...v.act } : null; v.gph = null; v.fx = v.fx || 1; };
    ini(U);
    // caminho: do lugar real até perto da bandeirinha e de volta pela lateral, em curva
    const x0 = Math.min(50, who.x * sx), z0 = clamp(who.z * sz, -8, 34), ax = clamp(x0 + 3, 34, 47.5);
    const pts = (x0 > 46 ? [[x0, z0], [49.4, z0 + 7], [48.6, 22], [44, 30]] : z0 > 20 ? [[x0, z0], [Math.min(48, x0 + 8), 29], [Math.min(44, x0 + 4), 32.2]] : [[x0, z0], [ax, z0 + (24 - z0) * 0.45], [46.5, 25], [43.5, 31]]), px = pts[pts.length - 1][0];
    pts.push([px - 8, 32.6], [px - 18, 32.8], [px - 30, 32.6]);
    const base = trilha(pts.map(p => [p[0] * sx, p[1] * sz])), R = F.ginga ? trilha(base.q.filter((_, i) => i % 6 === 0 || i === base.q.length - 1).map((p, i, L) => { const q = L[i + 1] || p, b = L[i - 1] || p, l = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, k = i ? Math.sin(i * 1.25) * F.ginga : 0; return [p[0] - (q[1] - b[1]) / l * k, p[1] + (q[0] - b[0]) / l * k]; })) : base;
    let canto = 0; while (canto < R.len && R.em(canto)[1] * sz < 29) canto += 0.5;
    const s0 = Math.max(0, canto - (longa ? 21 : 16)), p0 = R.em(s0), p1 = R.em(s0 + 1), dl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, fx = (p1[0] - p0[0]) / dl, fz = (p1[1] - p0[1]) / dl;     // gol de longe: o corte já o pega mais perto do canto
    const mx = p0[0] - who.x, mz = p0[1] - who.z; U.place(p0[0], p0[1], fx, fz); U.embala(fx * 5.2, fz * 5.2); U.corre(R, { vel: 6.3, s: s0, ac: 4 }); U.perto = true; U.look([sx * 46, 4, sz * 50]);
    const gesto = (a, nome, dur = 9, p = {}) => { a.act(nome, dur); Object.assign(a.view.act, { ph0: Math.random(), rt: 0.9 + Math.random() * 0.22 }, p); return a; };
    const grito = (a, mood) => a.model.face && a.model.face({ mood }); grito(U, 'grito');

    // companheiros: os quatro mais próximos chegam primeiro, cada um no seu tempo; o resto vem atrás
    const mates = all.filter(v => v.team === team && v !== who && v.ref.pos !== 'GK').sort((a, b) => Math.hypot(a.x - who.x, a.z - who.z) - (a === eu ? 40 : 0) - Math.hypot(b.x - who.x, b.z - who.z) + (b === eu ? 40 : 0)), n = longa ? 4 : 3;
    const atras = [[-0.9, 1.35], [-1.5, -1.25], [-2.7, 0.4], [-3.1, -1.7]];
    const M = mates.slice(0, n).map((v, i) => {
      const a = borrow('m' + i, v); ini(a); let dx = v.x + mx - U.x, dz = v.z + mz - U.z; const d = Math.hypot(dx, dz) || 1, max = 7.5 + i * 3.2, min = 3.2 + i * 1.6; let k = clamp(d, min, max) / d;
      if (dx * fx + dz * fz > -1) { dx = -fx * d - fz * (i % 2 ? -1 : 1) * d * 0.5; dz = -fz * d + fx * (i % 2 ? -1 : 1) * d * 0.5; k *= 0.9; }                 // ninguém surge na frente dele
      a.place(U.x + dx * k, U.z + dz * k, fx, fz); a.embala(fx * 5, fz * 5); a.corre('eu', { slot: atras[i], vel: 7.6 - i * 0.2, ac: 5.5, espera: i * 0.18 }); a.look('eu'); a.perto = true; grito(a, 'grito');
      a.ent = 0.25 + i * 0.35 + Math.random() * 0.4; a.vib = VIBRA[(i * 2 + Math.floor(Math.random() * 2)) % VIBRA.length]; return a;
    });
    mates.slice(n).forEach((v, i) => { const a = borrow('r' + i, v); ini(a); a.corre('eu', { slot: [-4.5 - (i % 3) * 1.6, (i % 2 ? 1 : -1) * (1.4 + i * 0.5)], vel: 5.2 + (i % 4) * 0.5, espera: Math.random() * 1.4 }).look('eu'); if (i % 3) gesto(a, VIBRA[i % VIBRA.length], 2.5 + i * 0.6); });
    // goleiro do time e adversários
    all.filter(v => v.team === team && v !== who && v.ref.pos === 'GK').forEach(v => { const a = borrow('gm', v); ini(a); a.corre([v.x * 0.6, v.z], { vel: 3.2 }); gesto(a, 'fe_punho'); });
    const bola = { x: m.ball.x, y: m.ball.y, z: m.ball.z, vy: 0, vx: clamp(m.ball.vx, -3, 3), vz: clamp(m.ball.vz, -3, 3) }; let dono = null, gk = null;
    all.filter(v => v.team !== team).forEach((v, i) => {
      const a = borrow('a' + i, v); ini(a); grito(a, 'triste'); if (!a.view.act || a.view.act.name.indexOf('fe_')) { const cai = a.view.act && /fall|slide|dive/.test(a.view.act.name); if (!cai) gesto(a, 'sad', 9 + (i % 3) / 97 + 0.002, {}); }
      if (v.ref.pos === 'GK') { gk = a; a.calma = 'gk'; return; }
      v.calm = true; a.corre([-sx * (4 + (i * 7) % 15), clamp(v.z * 0.6, -20, 20)], { vel: 0.95 + (i % 5) * 0.14, espera: (i * 0.37) % 1.7 });
      const L = R.q.reduce((b, p) => Math.min(b, Math.hypot(p[0] - v.x, p[1] - v.z)), 99); if (L < 2) a.place(v.x - sx * 3, v.z - sz * 3.4, -sx, 0).corre([-sx * 8, v.z * 0.5], { vel: 1.1 });     // sai do caminho da festa
      gesto(a, 'sad', 20 + (i % 3) / 97 + 0.002);
    });
    if (gk) {
      gk.livre = true; const perto = Math.hypot(gk.x - bola.x, gk.z - bola.z) < 11, busca = perto && Math.random() < 0.5; gk.plano = busca ? 'busca' : 'chao'; if (!gk.view.act || !/dive/.test(gk.view.act.name)) gk.view.act = null;
      if (!busca && gk.view.act) gk.view.act = null; if (!busca) gesto(gk, 'gk_chao', 20, { ph0: 0, rt: 1 }); else { const bx = clamp(Math.abs(bola.x), 50, 54.2) * Math.sign(bola.x || sx), e = [sx * 51.4, clamp(bola.z, -2.9, 2.9)]; gk.corre([[gk.x, gk.z], [(gk.x + e[0]) / 2, (gk.z + e[1]) / 2], e, [bx - sx * 0.42, bola.z]], { vel: 1.9, fr: 3 }); }
    }

    /* Planos: abertura, virada no gesto do meio, às vezes a torcida, e o fecho com o grupo */
    const cap = ctx.cap || 30000, cheia = team === 0 || cap >= 9000, tor = team === 0 ? { at: [sx * 33, 2.3, sz * 23], look: [sx * 41, 4.6, sz * 50], to: { look: [sx * 34, 5.2, sz * 50] }, fov: 17 } : { at: [46, 2.3, -25], look: [60, 4.4, -41], to: { look: [57, 5, -43] }, fov: 17 };
    const abre = sorteia(['frente', 'lateral', 'costas', 'baixa'].filter(k => k !== (F.esp === 'joelho' ? 'baixa' : F.esp && 'lateral')), cams, 2), meio = F.esp === 'joelho' ? { p: 'baixa', dist: 4.3, h: 0.7 } : F.esp === 'salto' ? { p: 'lateral', h: 0.7, dist: 5.2 } : rnd(['rosto', 'lateral', 'frente', 'rosto'].filter(x => x !== abre));
    const fecho = rnd(F.fim === 'passeio' ? ['medio', 'orbita', 'grua'] : ['grua', 'orbita', 'medio']), grupo = ['eu', 'm0', 'm1'].filter(k => dir.actors[k]);
    const lista = [{ p: abre, dur: t1 }, Object.assign({ dur: t2 - t1 + (longa ? 0.2 : 0) }, typeof meio === 'string' ? { p: meio } : meio)];
    if (longa && cheia && !F.esp && Math.random() < 0.6) lista.push({ dur: 1.15, mao: 0.8, ...tor });
    if (longa && lista.length < 3) lista.push({ p: fecho === 'orbita' ? 'grua' : 'orbita', dur: 1.75, alvo: grupo });
    lista.push({ p: fecho, dur: 9, alvo: grupo });
    const reage = team !== (eu ? eu.team : 0) && !longa;                                     // gol do adversário: fecha com o lado que sofreu
    if (reage) { const id = Object.keys(dir.actors).find(k => dir.actors[k].view === eu); lista.pop(); lista.push({ p: 'reacao', dur: 9, alvo: id || (gk ? 'a' + all.filter(v => v.team !== team).indexOf(gk.view) : 'eu') }); if (lista[2].alvo && dir.actors[lista[2].alvo]) dir.actors[lista[2].alvo].perto = true; }

    // quem chega fica do lado oposto ao da câmera, para não tapar o autor
    const abre2 = () => { const c = dir.lado, s = dir.plano && dir.plano.p === 'costas' ? [[-1, -1.6], [-5.4, 2.3], [-2.5, -2.5], [-6.2, 1]] : [[-0.7, -1.25], [-2.5, 1.15], [-2.7, -0.7], [-3.9, 0.4]]; M.forEach((a, i) => { if (a.mov && a.mov.id) a.mov.slot = [s[i][0], s[i][1] * c]; }); };
    let passo = 0, T = 0, chegou = 0, saltoT = 0, vista = null;
    const roteiro = (d, t) => {
      const dt = Math.max(0, t - T); T = t;
      // bola: assenta na rede ou vai na mão do goleiro
      if (dono) { const h = dono.hands(); ball.set(h.x, h.y - 0.05, h.z); }
      else { bola.vy -= 9.8 * dt; bola.y += bola.vy * dt; if (bola.y < 0.11) { bola.y = 0.11; bola.vy = Math.abs(bola.vy) > 1 ? -bola.vy * 0.4 : 0; } const k = Math.exp(-dt * 2); bola.vx *= k; bola.vz *= k; bola.x = clamp(bola.x + bola.vx * dt, -54.4, 54.4); bola.z += bola.vz * dt; ball.set(bola.x, bola.y, bola.z); }
      if (gk && gk.plano === 'busca' && t > 1 && Math.hypot(gk.x - bola.x, gk.z - bola.z) < 0.75) { gk.plano = 'pega'; gk.pt = t; gk.corre([gk.x, gk.z], { vel: 0.1 }).act('pickup', 1.4); }
      if (gk && gk.plano === 'pega' && t > gk.pt + 0.63) { gk.plano = 'leva'; dono = gk; }
      if (gk && gk.plano === 'leva' && t > gk.pt + 1.4) { gk.plano = 'fim'; gk.act('hold', 30).corre([[gk.x, gk.z], [sx * 50.8, clamp(gk.z, -2.6, 2.6)], [sx * 44, gk.z]], { vel: 1.4 }); }
      if (passo < 3 && dir.plano !== vista && !(F.esp === 'joelho' && passo === 2)) { vista = dir.plano; abre2(); }
      M.forEach(a => { if (a.vib && t > a.ent) { gesto(a, a.vib); a.vib = null; } });
      // autor
      if (passo === 0 && t > 0.12) { passo = 1; gesto(U, F.g[0], 9, { ph0: 0, rt: 1 }); }
      if (passo === 1 && t > t1) {
        passo = 2; d.marca(true);
        if (F.esp === 'joelho') { U.act('fe_joelho', 2.6); saltoT = t + 0.32; }
        else if (F.esp === 'salto') { U.ritmo(5.2); U.act('fe_salto', 1.06); saltoT = t + 1.06; }
        else { U.ritmo(5.3, 3); gesto(U, F.g[1], 9, { ph0: 0, rt: 1 }); }
      }
      if (passo === 2 && saltoT && t > saltoT) {
        if (F.esp === 'joelho') { U.desliza(3.4); saltoT = 0; M.forEach((a, i) => { if (a.mov) a.mov.slot = [-1.9 - i * 0.5, (i % 2 ? -1 : 1) * (1.5 + i * 0.2)]; }); }
        else { gesto(U, F.g[1], 9, { ph0: 0, rt: 1 }); saltoT = 0; }
      }
      if (passo === 2 && t > t2) {
        passo = 3; d.marca(true); M.forEach(a => { a.raio = 0.5; }); U.raio = 0.3; U.look(null);
        if (F.fim === 'ombro' && F.esp !== 'joelho') {
          U.ritmo(2.7, 2.2); gesto(U, rnd(['fe_dedo', 'fe_punho'])); const s = [[-0.05, 0.6], [-0.05, -0.6], [-1.25, 0.35], [-1.6, -0.8]];
          M.forEach((a, i) => { a.corre('eu', { slot: s[i], vel: 6.5, ac: 5 }); a.lado = i; });
        } else if (F.fim === 'passeio') {
          U.ritmo(1.5, 2); U.encara([U.x - sx * 14, sz * 50]); gesto(U, F.g[1] === 'fe_chama' ? 'fe_chama' : 'fe_escudo');
          M.forEach((a, i) => a.corre('eu', { slot: [[-0.7, -0.75], [0.95, -0.95], [-1.7, 0.6], [-2.2, -1.2]][i].map((q, j) => (j ? q * -sx * sz : q)), vel: 6, ac: 5 }));
        } else {
          if (F.esp === 'joelho') { U.corre([U.x, U.z], { vel: 0.05 }).act('fe_ergue', 1.0); U.ergue = t + 1; } else { U.ritmo(0.9, 3.4); U.solta = t + 0.9; }
          M.forEach((a, i) => { const g = dir.lado * [-1.9, -0.75, 2.4, -2.8][i]; a.corre('eu', { slot: [Math.cos(g) * (i ? 1.25 + i * 0.08 : 0.56), Math.sin(g) * (i ? 1.25 + i * 0.08 : 0.56)], vel: 5.6, ac: 5 }); if (!i) a.raio = 0.1; });
        }
      }
      if (passo === 3) {
        if (U.ergue && t > U.ergue) { U.ergue = 0; U.solta = 0; gesto(U, 'fe_pulinho', 20, { ph0: 0 }); }
        if (U.solta && t > U.solta) { U.solta = 0; gesto(U, 'fe_pulinho', 20, { ph0: 0 }); }
        M.forEach((a, i) => {
          if (a.junto) return; const s = a.mov && a.mov.slot, w = U.view; if (!s) return;
          const q = Math.hypot(w.x + w.fx * s[0] - w.fz * s[1] - a.x, w.z + w.fz * s[0] + w.fx * s[1] - a.z); if (q > 0.55) return;
          a.junto = true; if (!chegou++) d.marca();
          if (F.fim === 'ombro' && F.esp !== 'joelho') { a.mov.vel = 5; if (i < 2) gesto(a, i ? 'fe_ombro2' : 'fe_ombro', 20); else gesto(a, rnd(['fe_punho', 'fe_chama', 'clap']), 20); }
          else if (F.fim === 'passeio') { if (i < 2) a.encara([a.x - sx * 14, sz * 50]); gesto(a, ['clap', 'fe_punho', 'fe_chama', 'fe_ceu'][i], 20); }
          else { a.mov.vel = 1.4; a.encara('eu'); gesto(a, i ? 'fe_pulinho' : 'fe_abraco', 20, { rt: 0.88 + i * 0.09 }); }
        });
      }
    };
    foco = U;
    dir.play([{ dur: fimT, cut: lista, alvo: 'eu', tick: roteiro }]).then(() => {
      for (const v of borrowed) { delete v.calm; }
      if (m.phase === 'goal') m.pt = Math.min(m.pt, 0.05);                                    // depois do replay o jogo volta direto na saída de bola
      end(after);
    });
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
    owns: v => borrowed.has(v), get foco() { return foco; },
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

return { director, mount, forMatch, yieldChance, PLANOS };
})();
if (typeof window !== 'undefined') window.Scenes = Scenes;
if (typeof module !== 'undefined' && module.exports) module.exports = Scenes;
