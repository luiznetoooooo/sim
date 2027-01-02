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
  rasante: { ang: 12, dist: 3.1, h: 0.24, lookH: 1.0, fov: 52, mola: 0.25, mao: 1.1 },
  alto: { ang: 165, dist: 9.5, h: 6.2, lookH: 0.7, fov: 36, mola: 0.6, mao: 0.15, sobe: -0.7, alem: 2 },
  tele: { ang: 62, dist: 17, h: 3.4, lookH: 1.05, fov: 11.5, mola: 0.35, mao: 0.5, segue: 0.9 },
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
      walk(x, z, vel = 1.5, k = 2.2) { to = { x, z, vel, k }; turn = mov = encara = null; return a; },      // k: quanto freia ao chegar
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
          else { const s = Math.min(to.vel, 0.5 + d * to.k, Math.hypot(v.vx, v.vz) + 0.15 + 2.8 * dt); v.vx = dx / d * s; v.vz = dz / d * s; v.x += v.vx * dt; v.z += v.vz * dt; v.fx = dx / d; v.fz = dz / d; }
        } else { v.vx = v.vz = 0; if (turn) { const dx = turn.x - v.x, dz = turn.z - v.z, d = Math.hypot(dx, dz) || 1; v.fx = dx / d; v.fz = dz / d; } }
        if (v.act && !held) { v.act.t += dt; if (v.act.t >= v.act.dur) v.act = null; }
        const t = typeof eyes === 'string' && actors[eyes] ? [actors[eyes].x, 1.62, actors[eyes].z] : Array.isArray(eyes) ? eyes : [v.x + v.fx * 9, 1.5, v.z + v.fz * 9];
        eye.ball.x = t[0]; eye.ball.y = t[1]; eye.ball.z = t[2];
        model.root.visible = vis;
        if (vis) { const keep = v.onPitch; v.onPitch = true; model.update(v, eye, dt, camera); v.onPitch = keep; model.root.visible = true; if (a.firme) prende(dt); }
      },
      dispose() { delete actors[id]; v.closeup = false; if (own) model.dispose(); else if (model.face) model.face({ talk: null, mood: undefined }); }
    };
    // Pé de apoio preso ao chão: o que ele escorregou neste quadro volta para a posição do corpo
    let apoio = -1; const pe0 = V(0, 0, 0), pe1 = V(0, 0, 0), pe2 = V(0, 0, 0);
    function prende(dt) {
      if (!model.joint || dt <= 0) return; model.joint(17, pe1); model.joint(21, pe2); const k = pe1.y < pe2.y ? 0 : 1, c = k ? pe2 : pe1;
      if (k === apoio && c.y < 0.1) { let x = c.x - pe0.x, z = c.z - pe0.z; const d = Math.hypot(x, z), m = 3 * dt; if (d > m) { x *= m / d; z *= m / d; } x *= 0.85; z *= 0.85; v.x -= x; v.z -= z; model.root.position.x -= x; model.root.position.z -= z; c.x -= x; c.z -= z; }
      apoio = c.y < 0.1 ? k : -1; pe0.copy(c);
    }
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
    for (const lado of r.lado ? (p.fixo ? [r.lado] : [r.lado, -r.lado]) : [1, -1]) for (const da of [0, -14, 14, -28, 28]) for (const kd of [1, 0.85, 1.2]) {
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
    camera.position.copy(from); camera.lookAt(look); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); ultima.pos.copy(from); ultima.look.copy(look); ultima.fov = fov; ultima.de = reel; dir.foco.copy(look);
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
    r.b = b; r.t = 0; if (b.cam) { r.cam = Object.assign({}, b.cam); reel = null; } if (b.cut) dir.cut(b.cut, b.alvo, { lado: b.lado });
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

  const ultima = { pos: V(0, 0, 0), look: V(0, 0, 0), fov: 30, de: null };                 // câmera do quadro anterior da cena
  const volta = () => { if (ultima.de !== reel) return; camera.position.copy(ultima.pos); camera.lookAt(ultima.look); if (Math.abs(camera.fov - ultima.fov) > 0.01) { camera.fov = ultima.fov; camera.updateProjectionMatrix(); } };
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
      if (run && reel) { tempo(dt); volta(); } else if (run) shoot(run.cam, run.ct, run.cd);          // antes dos atores: o detalhe deles depende da câmera da cena, não da do jogo
      falas(); for (const k in actors) actors[k].update(dt);
      if (run && run.b && run.b.pos) run.b.pos(dir, run.t, dt);                           // objetos nas mãos, já com a pose deste quadro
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
  window.Grade.apply(renderer, 'estudio');
  const scene = new THREE.Scene(); if (o.bg) scene.background = new THREE.Color(o.bg);
  const amb = window.Imagem ? window.Imagem.estudio(renderer, scene, 0.6) : null;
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
      if (amb) amb.dispose(); renderer.dispose(); renderer.forceContextLoss(); box.remove();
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

/* ---------- Objetos de cena: placa de substituição, troféu, taça, painel e papel picado ---------- */
const PATROC = () => window.PATROCINIOS ? PATROCINIOS.painel.map(i => { const p = PATROCINIOS.marcas[i]; return [p[4], p[2], p[3]]; }) : [['ZUMBRA', '#101014', '#d7ff1e'], ['LUMIVO', '#4b1fa8', '#ffffff'], ['VOAVIA', '#0b3f8f', '#ffd23c'], ['FIBRALUX', '#0a0f2c', '#38d6ff'], ['BRAVILHO', '#4a2412', '#ffe2b0'], ['PITANGUÁ', '#0c7a43', '#ffffff']];      // fictícios
function objetos(scene) {
  const lixo = [], feitos = {}, own = o => { lixo.push(o); return o; };
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = own(new THREE.CanvasTexture(c)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
  const std = (color, roughness, metalness, x = {}) => own(new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color).convertSRGBToLinear(), roughness, metalness }, x)));
  const malha = (geo, mat, y = 0, pai) => { const k = new THREE.Mesh(own(geo), mat); k.position.y = y; k.castShadow = true; if (pai) pai.add(k); return k; };
  const letreiro = (w, h, L, pai, x, y, z, rx) => { const k = malha(new THREE.PlaneGeometry(w, h), own(new THREE.MeshBasicMaterial({ map: cv(512, Math.round(512 * h / w), (c, W2, H2) => { c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, yy, px, cor, fundo] of L) { if (fundo) { c.fillStyle = fundo; c.fillRect(0, 0, W2, H2); } c.fillStyle = cor; c.font = '900 ' + px + 'px "Arial Black",Arial,sans-serif'; c.fillText(t, W2 / 2, H2 * yy, W2 * 0.92); } }), transparent: true })), y, pai); k.position.x = x; k.position.z = z; k.rotation.x = rx || 0; k.castShadow = false; return k; };
  const guarda = (id, f) => { if (!feitos[id]) { feitos[id] = f(); feitos[id].visible = false; scene.add(feitos[id]); } return feitos[id]; };
  const ouro = () => feitos.ouro || (feitos.ouro = std('#e3b04a', 0.26, 0.72, { emissive: new THREE.Color(0x2e1b04) })), torno = (P, n = 32) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[0], p[1])), n);
  return {
    /* Placa eletrônica: sai em vermelho, entra em verde; os números valem para os dois lados. */
    placa(sai, entra) {
      const g = guarda('placa', () => {
        const q = new THREE.Group(), cx = std('#14161a', 0.55, 0.1); malha(new THREE.BoxGeometry(0.66, 0.40, 0.035), cx, 0.01, q); malha(new THREE.BoxGeometry(0.70, 0.035, 0.05), cx, -0.19, q); malha(new THREE.BoxGeometry(0.70, 0.03, 0.045), cx, 0.215, q);
        const mat = own(new THREE.MeshBasicMaterial({ toneMapped: false })), pl = own(new THREE.PlaneGeometry(0.60, 0.33)); for (const s of [1, -1]) { const k = new THREE.Mesh(pl, mat); k.position.set(0, 0.012, 0.0185 * s); if (s < 0) k.rotation.y = Math.PI; q.add(k); } q.userData.mat = mat; return q;
      });
      const mat = g.userData.mat; if (mat.map) mat.map.dispose();
      mat.map = cv(512, 282, (x, w, h) => {
        x.fillStyle = '#07090b'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 214px "Arial Black",Arial,sans-serif';
        for (const [n, c, px] of [[sai, '#ff3b2e', 0.26], [entra, '#36f06a', 0.74]]) { x.fillStyle = c; x.shadowColor = c; x.shadowBlur = 16; x.fillText(String(n == null ? '' : n), w * px, h * 0.53, w * 0.44); } x.shadowBlur = 0;
        x.fillStyle = 'rgba(0,0,0,.42)'; for (let i = 0; i < w; i += 9) x.fillRect(i, 0, 2.4, h); for (let i = 0; i < h; i += 9) x.fillRect(0, i, w, 2.4); x.fillStyle = '#2a2e34'; x.fillRect(w / 2 - 2, 26, 4, h - 52);
      }); mat.needsUpdate = true; return g;
    },
    /* Prêmios de melhor em campo: peças de partida, não taças. Bloco de vidro com a bola dentro, placa inclinada com estrela e torre torcida com bola. Mesma pega (base de 6 cm) e altura parecida. */
    trofeu: () => guarda('trofeu', () => {
      const q = new THREE.Group(), vd = own(new THREE.MeshStandardMaterial({ color: new THREE.Color('#bfe3f2').convertSRGBToLinear(), roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.5, depthWrite: false })); malha(new THREE.BoxGeometry(0.115, 0.06, 0.085), std('#15161a', 0.35, 0.2), 0.03, q); malha(new THREE.BoxGeometry(0.119, 0.008, 0.089), ouro(), 0.062, q); letreiro(0.1, 0.036, [['MELHOR', 0.3, 78, '#1b1508', '#e9c874'], ['EM CAMPO', 0.72, 78, '#1b1508']], q, 0, 0.03, 0.0432);
      const f = new THREE.Shape(); f.moveTo(-0.05, 0); f.lineTo(0.05, 0); f.lineTo(0.05, 0.2); f.lineTo(-0.05, 0.26); f.closePath(); malha(new THREE.IcosahedronGeometry(0.027, 2), ouro(), 0.235, q); malha(torno([[0, 0.07], [0.022, 0.07], [0.008, 0.095], [0.006, 0.19], [0.018, 0.212], [0, 0.214]], 20), ouro(), 0, q);
      const g = new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 }); g.translate(0, 0.07, -0.025); const v = malha(g, vd, 0, q); v.renderOrder = 2; v.castShadow = false; const a = malha(new THREE.BoxGeometry(0.124, 0.006, 0.062), std('#f4fbff', 0.1, 0.1), 0.303, q); a.rotation.z = -Math.atan2(0.06, 0.1); return q;
    }),
    trofeu1: kit => guarda('trofeu1', () => {
      const q = new THREE.Group(), K = kit || {}, c1 = K.shirt || '#1d4ed8', c2 = K.shirt2 && K.shirt2 !== c1 ? K.shirt2 : '#f2f2ee'; malha(new THREE.CylinderGeometry(0.06, 0.064, 0.05, 6), std('#20232a', 0.4, 0.2), 0.025, q); malha(new THREE.CylinderGeometry(0.0615, 0.0615, 0.007, 6), ouro(), 0.053, q);
      const p = new THREE.Group(); p.position.y = 0.052; p.rotation.x = -0.14; q.add(p); const fo = (x0, x1, d, cor, z) => { const f = new THREE.Shape(); f.moveTo(x0, 0); f.lineTo(x1, 0); f.lineTo(x1 + 0.012, 0.27 - (x1 + 0.055) * 0.55); f.lineTo(x0 - 0.0, 0.27 - (x0 + 0.055) * 0.55); f.closePath(); malha(new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }), cor, 0, p).position.z = z; };
      fo(-0.055, 0.03, 0.022, std(c1, 0.25, 0.1), -0.011); fo(0.03, 0.05, 0.03, std(c2, 0.25, 0.1), -0.015); const e = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.0165 : 0.038; e[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const es = malha(new THREE.ExtrudeGeometry(e, { depth: 0.034, bevelEnabled: false }), ouro(), 0.175, p); es.position.x = -0.012; es.position.z = -0.017; const lum = new THREE.Color(c1), cl = lum.r * 0.3 + lum.g * 0.59 + lum.b * 0.11 > 0.55 ? '#14161b' : '#ffffff'; for (const s of [1, -1]) { const t = letreiro(0.078, 0.07, [['CRAQUE', 0.24, 108, cl], ['DO JOGO', 0.66, 108, cl]], p, -0.0125, 0.075, 0.0117 * s); if (s < 0) t.rotation.y = Math.PI; } return q;
    }),
    trofeu2: () => guarda('trofeu2', () => {
      const q = new THREE.Group(); malha(new THREE.CylinderGeometry(0.058, 0.064, 0.055, 32), std('#15161a', 0.35, 0.2), 0.0275, q); malha(new THREE.CylinderGeometry(0.0595, 0.0595, 0.007, 32), ouro(), 0.058, q); letreiro(0.05, 0.03, [['MELHOR', 0.3, 104, '#1b1508', '#e9c874'], ['EM CAMPO', 0.72, 104, '#1b1508', '#e9c874']], q, 0, 0.027, 0.0625, -0.1);
      const g = new THREE.BoxGeometry(0.062, 0.2, 0.062, 1, 26, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = (P.getY(i) + 0.1) / 0.2, a = y * Math.PI * 0.75, k = 1 - 0.42 * y, x = P.getX(i) * k, z = P.getZ(i) * k; P.setX(i, x * Math.cos(a) - z * Math.sin(a)); P.setZ(i, x * Math.sin(a) + z * Math.cos(a)); } g.computeVertexNormals(); malha(g, std('#d9dee6', 0.2, 0.75), 0.16, q);
      malha(new THREE.CylinderGeometry(0.026, 0.02, 0.012, 24), ouro(), 0.265, q); malha(new THREE.IcosahedronGeometry(0.04, 3), ouro(), 0.307, q); return q;
    }),
    taca: nome => guarda('taca' + (nome && window.Trofeus ? Trofeus.chave(nome) : ''), () => {
      if (nome && window.Trofeus) return Trofeus.grupo(nome, std);
      const q = new THREE.Group(); malha(new THREE.CylinderGeometry(0.095, 0.105, 0.09, 32), std('#12201a', 0.4, 0.15), 0.045, q); malha(torno([[0, 0.09], [0.085, 0.09], [0.075, 0.11], [0.028, 0.14], [0.02, 0.2], [0.034, 0.225], [0.024, 0.245], [0.06, 0.28], [0.105, 0.34], [0.122, 0.42], [0.118, 0.5], [0.13, 0.515], [0.122, 0.518], [0.108, 0.5], [0.1, 0.42], [0.06, 0.32], [0, 0.3]], 40), ouro(), 0, q);
      for (const s of [1, -1]) { const a = malha(new THREE.TorusGeometry(0.075, 0.011, 10, 24, Math.PI * 1.15), ouro(), 0.405, q); a.position.x = 0.115 * s; a.rotation.z = s > 0 ? -Math.PI * 0.575 : Math.PI * 0.425; } return q;
    }),
    painel: () => guarda('painel', () => {
      const PT6 = PATROC(), q = new THREE.Group(), t = cv(1280, 640, (x, w, h) => { x.fillStyle = '#eef1ee'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const cw = w / 5, ch = h / 6; for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const p = PT6[(c + r * 2) % 6]; x.fillStyle = p[1]; x.beginPath(); x.rect(c * cw + 12, r * ch + 12, cw - 24, ch - 24); x.fill(); x.fillStyle = p[2]; x.font = '900 40px "Arial Black",Arial,sans-serif'; x.fillText(p[0], (c + 0.5) * cw, (r + 0.53) * ch, cw - 48); } });
      const p = malha(new THREE.BoxGeometry(5, 2.5, 0.06), std('#23282c', 0.8, 0), 1.33, q); p.castShadow = false; const k = malha(new THREE.PlaneGeometry(4.92, 2.42), own(new THREE.MeshLambertMaterial({ map: t })), 1.33, q); k.position.z = 0.032; k.castShadow = false; k.receiveShadow = true;
      for (const s of [-2.2, 2.2]) { const f = malha(new THREE.BoxGeometry(0.06, 0.1, 0.9), std('#23282c', 0.8, 0), 0.05, q); f.position.x = s; } return q;
    }),
    /* Papel picado caindo em volta de (x, z). Chamar o retorno a cada quadro com dt. */
    papel(cores, x, z, raio = 7, n = 240) {
      const geo = own(new THREE.PlaneGeometry(0.085, 0.055)), k = new THREE.InstancedMesh(geo, own(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = [], um = V(1, 1, 1), c = new THREE.Color();
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * raio; P.push([x + Math.cos(a) * r, 1 + Math.random() * 7, z + Math.sin(a) * r, Math.random() * 6, 0.8 + Math.random() * 0.7, 2 + Math.random() * 5]); k.setColorAt(i, c.set(cores[i % cores.length]).convertSRGBToLinear()); }
      k.frustumCulled = false; scene.add(k); let t = 0; const f = dt => { t += dt; P.forEach((p, i) => { p[1] -= p[4] * dt; if (p[1] < 0.02) p[1] = 6 + Math.random() * 2; E.set(p[3] + t * p[5], p[3] * 2 + t * p[5] * 0.7, t * 1.3); M.compose(V(p[0] + Math.sin(t * 1.4 + p[3]) * 0.35, p[1], p[2] + Math.cos(t * 1.1 + p[3]) * 0.35), Q.setFromEuler(E), um); k.setMatrixAt(i, M); }); k.instanceMatrix.needsUpdate = true; };
      f(0); f.fim = () => { scene.remove(k); k.dispose(); }; return f;
    },
    some() { for (const k in feitos) if (feitos[k].isObject3D) feitos[k].visible = false; },
    dispose() { for (const k in feitos) if (feitos[k].isObject3D) scene.remove(feitos[k]); lixo.forEach(o => o.dispose()); }
  };
}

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
   * fim: 'ombro' (seguem correndo abraçados), 'grupo' (pulam em volta), 'passeio' (caminha diante da torcida),
   * 'linha' (lado a lado, todos no mesmo gesto e no mesmo compasso), 'remo' (sentam em fila e remam).
   * rota: 'canto' (abre até a lateral e corre para a bandeirinha), 'fundo' (rente à linha de fundo até a bandeirinha). As duas acabam no canto: ninguém volta para o meio. abre: primeiros planos possíveis. */
  const FESTAS = [
    { id: 'estrela', g: ['fe_ceu', 'fe_soco'], esp: 'acro', ac: ['fe_estrela', 1.7, 1.7], fim: 'ombro', rota: 'canto', abre: ['lateral', 'tele', 'alto'] },
    { id: 'joelhos', g: ['fe_ceu', 'fe_ceu'], esp: 'joelho', fim: 'grupo', rota: 'canto', abre: ['frente', 'lateral', 'costas'] },
    { id: 'pulo', g: ['fe_soco', 'fe_soco'], esp: 'acro', ac: ['fe_pulo', 1.53, 2.2], fim: 'grupo', rota: 'canto', abre: ['frente', 'baixa', 'tele'] },
    { id: 'ceu', g: ['fe_ceu', 'fe_ceu'], fim: 'passeio', rota: 'fundo', abre: ['rosto', 'baixa', 'tele'] },
    { id: 'mortal', g: ['fe_ceu', 'fe_soco'], esp: 'acro', ac: ['fe_mortal', 1.08, 1.4], fim: 'grupo', rota: 'canto', abre: ['lateral', 'frente', 'tele'] },
    { id: 'ponte', g: ['fe_soco2', 'fe_ceu'], esp: 'acro', ac: ['fe_mao', 1.6, 1.7], fim: 'passeio', rota: 'fundo', abre: ['lateral', 'frente', 'tele'] },
    { id: 'voo', g: ['fe_ceu', 'fe_dupla'], esp: 'acro', ac: ['fe_voo', 1.05, 4.6], fim: 'grupo', rota: 'canto', abre: ['lateral', 'rasante', 'tele'] },
    { id: 'rodopio', g: ['fe_soco2', 'fe_ceu'], esp: 'acro', ac: ['fe_rodopio', .9, 1.6], fim: 'ombro', rota: 'fundo', abre: ['frente', 'baixa', 'tele'] },
    { id: 'vibra', g: ['fe_soco', 'fe_dupla'], fim: 'grupo', rota: 'canto', abre: ['frente', 'rosto', 'tele'] },
    { id: 'raca', g: ['fe_soco2', 'fe_soco'], fim: 'ombro', rota: 'fundo', abre: ['costas', 'baixa', 'lateral'] }
  ];
  /* Abraço andando: a (ao lado de b) passa o braço por cima dos ombros de b; b segura as costas de quem chegou. As mãos seguem o corpo do outro. */
  const lat = a => { const w = a.model._S.yaw || 0; return V(Math.cos(w), 0, -Math.sin(w)); }, frt = a => { const w = a.model._S.yaw || 0; return V(Math.sin(w), 0, Math.cos(w)); };
  const enlaca = (a, b, s) => { // s = 1: a está à direita de b
    const J = (q, j, o) => q.model.joint(j, null, o), A = a.view, B = b.view;
    A.maos = Object.assign({}, A.maos, { [s > 0 ? 'L' : 'R']: { p: () => J(b, 3, [s * 0.14, 0.175, 0.03]), n: V(0, -1, 0), d: () => lat(b).multiplyScalar(s).add(frt(b).multiplyScalar(0.35)).add(V(0, -0.45, 0)), cot: [0.5, 0.1, -0.7], v: 6 } });
    B.maos = Object.assign({}, B.maos, { [s > 0 ? 'R' : 'L']: { p: () => J(a, 2, [-s * 0.07, 0.02, -0.15]), n: () => frt(a), d: () => lat(a).multiplyScalar(-s).add(V(0, 0.15, 0)), cot: [0.7, -0.5, -0.5], v: 6 } });
  };
  const afaga = (a, b, s) => { let t = Math.random() * 3; a.view.maos = { [s > 0 ? 'L' : 'R']: { p: () => { t += 1 / 60; return b.model.joint(5, null, [-s * 0.02, 0.2 + Math.max(0, Math.sin(t * 13)) * 0.06, -0.03]); }, n: V(0, -1, 0), d: () => frt(b), cot: [0.7, -0.4, 0], v: 7 } }; a.view.dedos = 'base'; };
  const solta = L => L.forEach(a => { delete a.view.maos; a.view.dedos = null; });
  const VIBRA = ['fe_ceu', 'fe_soco', 'fe_dupla', 'fe_soco2'];
  /* As últimas usadas ficam na carreira (ctx.memoria) e valem de um jogo para o outro. */
  const memo = ctx.memoria || (window._festas = window._festas || {}), usadas = memo.festas = memo.festas || [], cams = memo.cams = memo.cams || [];
  const sorteia = (L, usados, n) => { const q = L.filter(x => !usados.includes(x)), x = rnd(q.length ? q : L); usados.push(x); while (usados.length > n) usados.shift(); return x; };

  /* Gol: who = quem comemora (autor ou, no gol contra, o companheiro mais perto da bola). Versão longa para o usuário, curta para os outros. */
  function goal(who, after, o = {}) {
    if (!who || dead || modo === 'nenhuma') return false;
    if (temPressa(who)) return resgate(who, after);
    begin(); ultima = m.t;
    const eu = vm.userPlayer, longa = who === eu, team = who.team, sx = m.tm[team].dir; let sz = Math.abs(who.z) > 2.5 ? Math.sign(who.z) : (who.vz || Math.random() - 0.5) >= 0 ? 1 : -1;
    /* a comemoração montada pelo jogador (js/marcas.js); depois de famosa, os companheiros também fazem */
    const mi = ctx.minha, imita = !o.festa && mi && mi.grupo && !longa && team === (eu ? eu.team : m.userTeam) && Math.random() < 0.34, minha = o.festa && typeof o.festa === 'object' ? o.festa : !o.festa && mi && mi.f && (imita || longa && (mi.sempre || Math.random() < 0.5)) ? mi.f : null;
    if (minha && longa && !o.festa && mi.usou) mi.usou(); if (imita && ctx.fala) ctx.fala('Comemorou igual a você');
    const qual = minha ? 'minha' : o.festa || sorteia(FESTAS.filter(f => longa || !f.junto).map(f => f.id), usadas, 7), F = minha || FESTAS.find(f => f.id === qual) || FESTAS[0], ult = n => minha ? F.g[1] : n, fila2 = F.fim === 'linha' || F.fim === 'remo', t1 = longa ? (fila2 ? 2.1 : 2.5) : 1.7, t2 = longa ? (fila2 ? 3.9 : 4.9) : 3.3, fimT = longa ? (F.fim === 'remo' ? 9.8 : 8.2) : 5.2;
    const all = vm.players.filter(v => v.onPitch !== false), U = borrow('eu', who); U.peso = 4;
    const ini = a => { a.firme = true; const v = a.view; v.act = v.act ? { ...v.act } : null; v.gph = null; v.fx = v.fx || 1; };
    ini(U);
    // caminho: sai do lugar real e faz a rota da comemoração; chave = ponto em que ela tem de estar no auge
    const x0 = Math.min(50, who.x * sx), z0 = clamp(who.z * sz, -8, 34), ax = clamp(x0 + 3, 34, 47.5);
    const pts = x0 > 46 ? [[x0, z0], [47.5, z0 + 7], [45.2, 22], [45.6, 29]] : z0 > 20 ? [[x0, z0], [Math.min(45, x0 + 5), 29]] : [[x0, z0], [Math.min(ax, 43), z0 + (24 - z0) * 0.45], [43, 24], [44, 29.4]]; let chave = null;
    if (F.rota === 'fundo') { pts.length = 1; if (z0 > 13) pts[0] = [x0, 13]; if (x0 < 44) pts.push([Math.max(40, x0 + 4), Math.min(13, z0 + (13 - z0) * 0.6)]); pts.push([48.8, 16], [50, 21.5], [49.8, 27], [49.2, 31.2]); chave = [49.9, 23]; }
    else if (F.rota === 'banco') { pts.length = 1; pts.push([Math.max(30, x0 - 5), z0 + (22 - z0) * 0.55], [Math.max(25, x0 - 13), 25], [20, 30], [13, 32.4], [4, 33], [-10, 32.8]); chave = [18, 30.8]; }
    else if (F.rota === 'meio') { pts.length = 1; pts.push([Math.min(47, x0 + 2), z0 + 6], [Math.min(43, x0 - 3), 17], [32, 22], [22, 17], [13, 8], [2, 4], [-12, 6]); chave = [27, 21]; }
    else pts.push([46.8, 31.8], [50.4, 32.2]);
    const base = trilha(pts.map(p => [p[0] * sx, p[1] * sz])), R = F.ginga ? trilha(base.q.filter((_, i) => i % 6 === 0 || i === base.q.length - 1).map((p, i, L) => { const q = L[i + 1] || p, b = L[i - 1] || p, l = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, k = i ? Math.sin(i * 1.25) * F.ginga : 0; return [p[0] - (q[1] - b[1]) / l * k, p[1] + (q[0] - b[0]) / l * k]; })) : base;
    let canto = 0; if (!chave) while (canto < R.len && R.em(canto)[1] * sz < 29) canto += 0.5; else { let b = 99; for (let q = 0; q < R.len; q += 0.5) { const p = R.em(q), l = Math.hypot(p[0] * sx - chave[0], p[1] * sz - chave[1]); if (l < b) { b = l; canto = q; } } }
    const s0 = Math.max(0, canto - (longa ? 21 : 16)), p0 = R.em(s0), p1 = R.em(s0 + 1), dl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, fx = (p1[0] - p0[0]) / dl, fz = (p1[1] - p0[1]) / dl;     // gol de longe: o corte já o pega mais perto do canto
    const mx = p0[0] - who.x, mz = p0[1] - who.z; U.place(p0[0], p0[1], fx, fz); U.embala(fx * 5.2, fz * 5.2); U.corre(R, { vel: 6.3, s: s0, ac: 4 }); U.perto = true; U.look([sx * 46, 4, sz * 50]);
    const gesto = (a, nome, dur = 9, p = {}) => { a.act(nome, dur); Object.assign(a.view.act, { ph0: Math.random(), rt: 0.9 + Math.random() * 0.22 }, p); return a; };
    const grito = (a, mood) => a.model.face && a.model.face({ mood }); grito(U, 'grito');

    // só o autor vai comemorar: os companheiros vibram de longe e voltam andando para o próprio campo, fora do caminho dele
    const M = [], mates = all.filter(v => v.team === team && v !== who && v.ref.pos !== 'GK');
    mates.forEach((v, i) => {
      const a = borrow('r' + i, v); ini(a); a.livre = false; grito(a, 'grito'); const L = R.q.reduce((b, p) => Math.min(b, Math.hypot(p[0] - v.x, p[1] - v.z)), 99);
      if (L < 5) a.place(v.x - sx * 9, clamp(v.z - sz * 11, -26, 26), -sx, 0);
      a.corre([[a.x, a.z], [a.x - sx * 3, clamp(a.z * 0.8, -20, 20)], [-sx * (3 + (i * 5) % 17), clamp(a.z * 0.5, -18, 18)]], { vel: 1.7 + (i % 4) * 0.25, espera: (i * 0.31) % 0.9 }); a.view.act = null;
      if (i % 3 !== 2) gesto(a, ['fe_ceu', 'clap', 'fe_punho', 'clap'][i % 4], 2.4 + (i % 3) * 0.7);
    });
    // goleiro do time e adversários
    all.filter(v => v.team === team && v !== who && v.ref.pos === 'GK').forEach(v => { const a = borrow('gm', v); ini(a); a.corre([v.x * 0.6, v.z], { vel: 3.2 }); gesto(a, 'fe_ceu'); });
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
    const abre = sorteia(F.abre, cams, 2), meio = F.esp === 'joelho' ? { p: 'baixa', dist: 4.3, h: 0.7 } : F.esp === 'salto' || F.esp === 'acro' ? { p: 'lateral', h: 0.7, dist: 5.2 } : rnd(['rosto', 'lateral', 'frente', 'baixa', 'orbita', 'tele'].filter(x => x !== abre));
    const fecho = F.fim === 'linha' ? { p: 'frente', ang: 6, dist: 5.6, h: 0.95, lookH: 1.0, fov: 42, avanca: -0.3, neutro: 1 } : F.fim === 'remo' ? { p: 'lateral', ang: 70, dist: 5.4, h: 0.85, lookH: 0.75, fov: 40, gira: 5, neutro: 1 } : rnd(F.fim === 'passeio' ? ['medio', 'orbita', 'grua'] : ['grua', 'orbita', 'medio']), grupo = (fila2 ? ['eu', 'm0', 'm1', 'm2', 'm3'] : ['eu', 'm0', 'm1']).filter(k => dir.actors[k]);
    const lista = [{ p: abre, dur: t1 }, Object.assign({ dur: t2 - t1 + (longa ? 0.2 : 0) }, typeof meio === 'string' ? { p: meio } : meio)];
    if (longa && cheia && !F.esp && !fila2 && F.rota !== 'meio' && Math.random() < 0.6) lista.push({ dur: 1.15, mao: 0.8, ...tor });
    if (longa && lista.length < 3 && !fila2) lista.push({ p: fecho === 'orbita' ? 'grua' : 'orbita', dur: 1.75, alvo: grupo });
    lista.push(typeof fecho === 'string' ? { p: fecho, dur: 9, alvo: grupo } : { dur: 9, alvo: grupo, ...fecho });
    const reage = team !== (eu ? eu.team : 0) && !longa;                                     // gol do adversário: fecha com o lado que sofreu
    if (reage) { const id = Object.keys(dir.actors).find(k => dir.actors[k].view === eu); lista.pop(); lista.push({ p: 'reacao', dur: 9, alvo: id || (gk ? 'a' + all.filter(v => v.team !== team).indexOf(gk.view) : 'eu') }); if (lista[2].alvo && dir.actors[lista[2].alvo]) dir.actors[lista[2].alvo].perto = true; }

    // quem chega fica do lado oposto ao da câmera, para não tapar o autor
    const abre2 = () => { const c = dir.lado, s = dir.plano && dir.plano.p === 'costas' ? [[-1, -1.6], [-5.4, 2.3], [-2.5, -2.5], [-6.2, 1]] : [[-0.7, -1.25], [-2.5, 1.15], [-2.7, -0.7], [-3.9, 0.4]]; M.forEach((a, i) => { if (a.mov && a.mov.id) a.mov.slot = [s[i][0], s[i][1] * c]; }); };
    let passo = 0, T = 0, chegou = 0, saltoT = 0, vista = null, fimRota = false;
    const roteiro = (d, t) => {
      const dt = Math.max(0, t - T); T = t;
      // bola: assenta na rede ou vai na mão do goleiro
      if (dono) { const h = dono.hands(); ball.set(h.x, h.y - 0.05, h.z); }
      else { bola.vy -= 9.8 * dt; bola.y += bola.vy * dt; if (bola.y < 0.11) { bola.y = 0.11; bola.vy = Math.abs(bola.vy) > 1 ? -bola.vy * 0.4 : 0; } const k = Math.exp(-dt * 2); bola.vx *= k; bola.vz *= k; bola.x = clamp(bola.x + bola.vx * dt, -54.4, 54.4); bola.z += bola.vz * dt; ball.set(bola.x, bola.y, bola.z); }
      if (gk && gk.plano === 'busca' && t > 1 && Math.hypot(gk.x - bola.x, gk.z - bola.z) < 0.75) { gk.plano = 'pega'; gk.pt = t; gk.corre([gk.x, gk.z], { vel: 0.1 }).act('pickup', 1.4); }
      if (gk && gk.plano === 'pega' && t > gk.pt + 0.63) { gk.plano = 'leva'; dono = gk; }
      if (gk && gk.plano === 'leva' && t > gk.pt + 1.4) { gk.plano = 'fim'; gk.act('hold', 30).corre([[gk.x, gk.z], [sx * 50.8, clamp(gk.z, -2.6, 2.6)], [sx * 44, gk.z]], { vel: 1.4 }); }
      if (passo < 3 && dir.plano !== vista && !((F.esp === 'joelho' || F.esp === 'acro' && saltoT) && passo === 2)) { vista = dir.plano; abre2(); }
      /* o que falta da rota cabe no que falta da cena: chega à bandeirinha desacelerando e vira para a arquibancada */
      if (passo === 3 && U.mov && U.mov.rota && !U.ergue) { const q = U.mov.rota.len - U.mov.s; if (!F.esp || F.esp !== 'joelho') U.ritmo(clamp(q / Math.max(0.5, fimT - t - 0.6), 1.15, 4.2), 3); if (!fimRota && q < 1.6) { fimRota = true; U.encara([sx * 47, sz * 60]); U.look([sx * 46, 6, sz * 50]); gesto(U, ult(['palmas_alto', 'fe_dupla', 'fe_chama', 'fe_soco2'][(Math.random() * 4) | 0]), 9, { ph0: 0, rt: 1 }); } }
      M.forEach(a => { if (a.vib && t > a.ent) { gesto(a, a.vib); a.vib = null; } });
      // autor
      if (passo === 0 && t > 0.12) { passo = 1; gesto(U, F.g[0], 9, { ph0: 0, rt: 1 }); }
      if (passo === 1 && t > t1) {
        passo = 2; d.marca(true);
        if (F.esp === 'joelho') { U.act('fe_joelho', 2.75); saltoT = t + 0.32; }
        else if (F.esp === 'salto') { U.ritmo(5.2); U.act('fe_salto', 1.06); saltoT = t + 1.06; }
        else if (F.esp === 'acro') { U.ritmo(F.ac[2], 12); U.act(F.ac[0], F.ac[1]); saltoT = t + F.ac[1]; M.forEach((a, i) => { if (a.mov) a.mov.slot = [-3.1 - i * 0.7, (i % 2 ? -1 : 1) * (1.7 + i * 0.35)]; }); } // os outros abrem espaço para a acrobacia
        else { U.ritmo(5.3, 3); gesto(U, F.g[1], 9, { ph0: 0, rt: 1 }); }
      }
      if (passo === 2 && saltoT && t > saltoT) {
        if (F.esp === 'joelho') { U.desliza(3.4); saltoT = 0; M.forEach((a, i) => { if (a.mov) a.mov.slot = [-1.9 - i * 0.5, (i % 2 ? -1 : 1) * (1.5 + i * 0.2)]; }); }
        else { U.ritmo(5, 4); if (F.esp === 'acro') abre2(); gesto(U, F.g[1], 9, { ph0: 0, rt: 1 }); saltoT = 0; }
      }
      if (passo === 2 && t > t2) {
        passo = 3; d.marca(true); M.forEach(a => { a.raio = 0.5; }); U.raio = 0.3; U.look(null);
        if (fila2) {                                                       // param juntos: em linha para a torcida ou em fila para remar
          const remo = F.fim === 'remo', l = Math.hypot(U.view.vx, U.view.vz) || 1, ux = U.view.vx / l, uz = U.view.vz / l, X = U.x + ux * 1.3, Z = U.z + uz * 1.3, k = F.rota === 'fundo' && Math.abs(U.z) < 27, alvo = k ? [sx * 60, Z] : [X - sx * 5, sz * 50];
          U.raio = 0.25; U.corre([X, Z], { vel: 4, fr: 6 }); U.para2 = t + 0.65; const g = Math.atan2(alvo[1] - Z, alvo[0] - X) + (remo ? -dir.lado * 1.35 : 0), gx = Math.cos(g), gz = Math.sin(g); U.alvo2 = [X + gx * 30, Z + gz * 30];
          M.forEach((a, i) => { a.raio = 0.25; const s = remo ? [-0.98 * (i + 1), 0] : [-0.12 * (i > 1 ? 2 : 1), [1.02, -1.02, 2.06, -2.06][i]]; a.lug = [X + gx * s[0] - gz * s[1], Z + gz * s[0] + gx * s[1]]; a.alvo2 = [a.lug[0] + gx * 30, a.lug[1] + gz * 30]; a.corre(a.lug, { vel: 6.2, ac: 6, fr: 6 }); });
        } else if (F.fim === 'ombro' && F.esp !== 'joelho') {
          U.ritmo(4.3, 2.6); gesto(U, ult(rnd(['fe_soco2', 'fe_ceu']))); const s = [[-0.35, 1.05], [-0.6, -1.1], [-1.75, 0.45], [-2.2, -1.3]];
          M.forEach((a, i) => { a.corre('eu', { slot: s[i], vel: 6.5, ac: 5 }); a.lado = i; }); U.raio = 0.35;
        } else if (F.fim === 'passeio') {
          U.ritmo(1.5, 2); U.encara([sx * 47, sz * 60]); gesto(U, ult('fe_ceu'));
          M.forEach((a, i) => a.corre('eu', { slot: [[-0.7, -0.75], [0.95, -0.95], [-1.7, 0.6], [-2.2, -1.2]][i].map((q, j) => (j ? q * -sx * sz : q)), vel: 6, ac: 5 }));
        } else {
          const anda2 = () => { U.corre([[U.x, U.z], [(U.x + sx * 50.2) / 2, (U.z + sz * 32.4) / 2 + sz * 0.6], [sx * 50.2, sz * 32.4]], { vel: 2.6, ac: 3 }).encara([sx * 46, sz * 60]); gesto(U, ult('fe_dupla')); };
          if (F.esp === 'joelho') { U.corre([U.x, U.z], { vel: 0.05 }).act('fe_ergue', 1.0); U.ergue = t + 1; U.anda2 = anda2; } else { U.ritmo(3.9, 3); gesto(U, ult('fe_soco')); }
          U.raio = 0.35; M.forEach((a, i) => { a.corre('eu', { slot: [[-0.3, 1.1], [-0.7, -1.05], [-1.9, 0.3], [-2.4, -1.2]][i], vel: 6, ac: 5 }); });
        }
      }
      if (passo === 3 && fila2) {
        const remo = F.fim === 'remo', ph = () => (U.model._S.actN === F.junto ? U.model._S.actPh : 0), entra = a => gesto(a, F.junto, 30, { ph0: ph(), rt: 1 });
        if (U.para2 && t > U.para2) { U.para2 = 0; U.encara(U.alvo2); U.junto = true; if (remo) { U.act('fe_senta', 0.85); U.senta = t + 0.84; } else entra(U); d.marca(); }
        M.forEach(a => { if (!a.junto && !U.para2 && Math.hypot(a.lug[0] - a.x, a.lug[1] - a.z) < 0.3) { a.junto = true; a.corre([a.x, a.z], { vel: 0.05 }).encara(a.alvo2); a.look(null); if (remo) { a.act('fe_senta', 0.85); a.senta = t + 0.84; } else entra(a); } });
        for (const a of [U, ...M]) if (a.senta && t > a.senta) { a.senta = 0; entra(a); }
      }
      if (passo === 3 && !fila2) {
        if (U.ergue && t > U.ergue) { U.ergue = 0; U.view.act = null; U.anda2(); }
        M.forEach((a, i) => {
          if (a.junto) return; const s = a.mov && a.mov.slot, w = U.view; if (!s) return;
          const q = Math.hypot(w.x + w.fx * s[0] - w.fz * s[1] - a.x, w.z + w.fz * s[0] + w.fx * s[1] - a.z); if (q > 0.55) return;
          a.junto = true; if (!chegou++) d.marca();
          if (F.fim === 'ombro' && F.esp !== 'joelho') { a.mov.vel = 5.6; gesto(a, VIBRA[i % VIBRA.length], 20); }
          else if (F.fim === 'passeio') { if (i < 2) a.encara([a.x - sx * 14, sz * 50]); gesto(a, VIBRA[(i + 1) % VIBRA.length], 20); }
          else { a.mov.vel = 5.4; gesto(a, VIBRA[(i + 1) % VIBRA.length], 20); }
        });
      }
    };
    foco = U;
    dir.play([{ dur: fimT, cut: lista, alvo: 'eu', tick: roteiro }]).then(() => { solta([U, ...M]);
      for (const v of borrowed) { delete v.calm; }
      if (m.phase === 'goal') m.pt = Math.min(m.pt, 0.05);                                    // depois do replay o jogo volta direto na saída de bola
      end(after);
    });
    return true;
  }

  /* ================= Cenas de jogo =================
   * modo (Opções > Cenas): 'todas' | 'gols' (só comemorações e pênalti) | 'nenhuma' (só a conversa do pênalti).
   * K sai em cenas.K para js/scenes2.js: pode/conta (intervalo e máximo por partida), pessoa, atleta, prende, tarja... */
  const modo = ctx.modo || 'todas', obj = objetos(scene), uso = {}, elenco = {}, MAXIMO = { sub: 2, quase: 2, tecnico: 2, briga: 1, cartao: 2, camisa: 1 }; let ultima = -99, total = 0, fila = null;
  const userTeam = m.userTeam || 0, saldo = () => m.score[userTeam] - m.score[1 - userTeam], eTitular = v => !!v && v.onPitch !== false;
  /* Pode começar uma cena deste tipo? livre = não conta intervalo (usuário entrando ou saindo). */
  const pode = (tipo, livre) => modo === 'todas' && !ctx.momentos && !dead && !dir.active && (uso[tipo] || 0) < (MAXIMO[tipo] || 9) && (livre || total < 6 && m.t - ultima > 45);
  const conta = tipo => { uso[tipo] = (uso[tipo] || 0) + 1; total++; ultima = m.t; };
  /* Gente de fora do jogo: técnico, 4º árbitro, quem entrega o prêmio. O modelo é criado uma vez e fica escondido. */
  const ROUPA = c => ({ shirt: c, shirt2: c, pattern: 'solid', shorts: '#15181f', socks: '#15181f', calca: '#15181f', num: '#ffffff' });
  const GENTE = {
    tecnico: () => { const T = m.teams[userTeam], id = 'tec-' + ((T.coach && T.coach.name) || T.coach || T.name); let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { ref: { id, name: '', num: '', height: 174 + h % 12, app: { skin: h % 5, hair: [2, 4, 1, 5][h >> 3 & 3], hairColor: h >> 5 & 1, beard: h >> 7 & 3, boots: 1, sleeves: 'longa' } }, kit: ROUPA('#34435f') }; },
    rival: () => ({ ref: { id: 'tec-rival', name: '', num: '', height: 179, app: { skin: 2, hair: 2, hairColor: 1, beard: 2, boots: 1, sleeves: 'longa' } }, kit: ROUPA('#3b3f45') }),
    quarto: () => ({ ref: { id: 'ref-quarto', name: '', num: '', height: 180, app: { skin: 3, hair: 1, hairColor: 0, beard: 0, boots: 1, sleeves: 'longa' } }, kit: { ...ROUPA('#17191d'), shirt2: '#d7f23c' } }),
    premio: () => ({ ref: { id: 'premio', name: '', num: '', height: 175, app: { skin: 1, hair: 4, hairColor: 1, beard: 0, boots: 1, sleeves: 'longa' } }, kit: ROUPA('#39496b') })
  };
  [[1, 4, 1, 0, 175, '#39496b'], [4, 1, 0, 2, 181, '#5a2230'], [2, 9, 0, 0, 168, '#8a2f4a'], [3, 5, 5, 3, 177, '#2f5d4a'], [5, 10, 0, 0, 172, '#c9772b'], [0, 2, 3, 1, 184, '#2a2a30']].forEach((q, i) => { GENTE['premio' + i] = () => ({ ref: { id: 'premio' + i, name: '', num: '', height: q[4], app: { skin: q[0], hair: q[1], hairColor: q[2], beard: q[3], boots: 1, sleeves: 'longa' } }, kit: ROUPA(q[5]) }); });
  const cria = id => { const g = GENTE[id](), model = Players3D.create({ ...g, quality: ctx.quality || 'media', noName: true }); model.root.visible = false; scene.add(model.root); return (elenco[id] = { model, view: { ref: g.ref, x: 0, z: 40, fx: 0, fz: -1, vx: 0, vz: 0, act: null, onPitch: true, hasBall: false, calm: true } }); };
  function pessoa(id, nome = id) { if (id === 'tecnico') esconde(TEC); if (id === 'quarto') esconde('quarto'); const e = elenco[id] || cria(id), a = dir.actor(nome, e); a.livre = true; a.perto = true; return a; }
  if (modo === 'todas' && !ctx.momentos && Players3D.create) { cria('tecnico'); cria('quarto'); const u = vm.userPlayer; if (u && u.onPitch === false && !m.userOut) { u.onPitch = true; const k = ensureModel(u); u.onPitch = false; if (k) k.root.visible = false; } }      // prontos antes de a bola rolar: a cena não engasga
  /* Jogador da partida, mesmo no banco ou recém-substituído. */
  function atleta(id, p) { const v = p.src ? p : ensureView(p); v.onPitch = true; const a = borrow(id, v); a.livre = true; a.perto = true; a.view.act = null; v.gph = null; return a; }
  const LADO = userTeam ? 1 : -1, P0 = () => { const p = ctx.pontos && ctx.pontos() || {}, xz = (o, d) => (o && o.x != null ? [o.x, o.z] : d), e = p.entrevista && p.entrevista.painel; return { quarto: xz(p.quarto, [0, 35.25]), tecnico: xz(userTeam ? p.tecnicoVisitante : p.tecnico, [LADO * 9, 35.4]), painel: e ? [e.x, e.z] : [0, 36.75], proprio: !e }; };      // stadium.pontos, quando há
  const TEC = userTeam ? 'tecnicoVisitante' : 'tecnico', esconde = (q, sim) => { if (ctx.esconde) ctx.esconde(q, sim); };
  const para = (a, x, z) => { a.raio = 0.1; return a.corre([a.x, a.z], { vel: 0.05 }).encara([x, z]); };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), palma = (a, l) => a.model.bone(l ? 'handL' : 'handR');
  const gesto = (a, nome, dur = 20, p = {}) => { a.act(nome, dur); Object.assign(a.view.act, { ph0: Math.random(), rt: 0.9 + Math.random() * 0.2 }, p); return a; };
  /* Prende um objeto nas mãos: 'duas' (entre as palmas), 'direita' (na palma direita). */
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), B4 = new THREE.Matrix4();
  function prende(o, a, modo2, dy = 0) {
    const r = palma(a), f = a.view, yaw = Math.atan2(f.fx, f.fz);
    o.visible = true;
    if (modo2 === 'direita') { o.position.copy(r); o.position.y += dy; o.rotation.set(0, yaw, 0); return; }
    const l = palma(a, 1); X.copy(l).sub(r); if (X.lengthSq() < 0.006) X.set(f.fz, 0, -f.fx); X.normalize(); Y.set(0, 1, 0).addScaledVector(X, -X.y).normalize(); Z.crossVectors(X, Y); B4.makeBasis(X, Y, Z); o.quaternion.setFromRotationMatrix(B4); o.position.copy(l).add(r).multiplyScalar(0.5).addScaledVector(Y, dy);
  }
  /* Objeto com base redonda (troféu, taça): o objeto segue um caminho e as mãos vão até ele, então nada atravessa.
   * no(a, lado, alto, frente): ponto no eixo do corpo do ator. lados: palmas dos dois lados da base (raio r, altura y); palma: base apoiada na mão direita aberta, gira = para onde os dedos apontam. folga: afasta a mão antes de pegar e depois de soltar. */
  const no = (a, l, y, f) => { const w = a.model._S.yaw == null ? Math.atan2(a.view.fx, a.view.fz) : a.model._S.yaw, s = Math.sin(w), c = Math.cos(w); return V(a.x + s * f - c * l, y + (a.view.alt || 0), a.z + c * f + s * l); }, eixoDe = (a, l, y, f) => no(a, l, y, f).sub(V(a.x, a.view.alt || 0, a.z));
  const lados = (a, onde, r, y, ponta = 0, folga = () => 0, v = 11) => { const m = q => ({ p: () => { const o = onde(); o.y += y; return o.add(eixoDe(a, q * (r + 0.012 + folga()), 0, 0)); }, n: () => eixoDe(a, -q, 0, 0), d: () => eixoDe(a, 0, ponta, 1 - ponta), v }); return { R: m(1), L: m(-1) }; };
  const apoia = (a, onde, gira, folga = () => 0) => ({ p: () => { const o = onde(); o.y -= 0.012 + folga(); return o; }, n: V(0, 1, 0), d: () => { const g = gira(); return eixoDe(a, Math.sin(g), 0, Math.cos(g)); }, cot: [0.75, -0.6, -0.1], v: 11 });
  /* Bola debaixo do braço direito. Do ponto onde foi apanhada (b, no mundo) sobe pela frente até o quadril; a direita não larga, a esquerda solta no meio.
   * Tudo é medido a partir da coluna (junta 1), então bola e mãos acompanham o corpo sem atraso. Devolve f(k 0..1); f.bola() põe a bola depois da pose. */
  const BRACO = { o: [-0.304, -0.111, 0.153], c: [-0.829, -0.225, 0.513], d: [0.554, -0.195, 0.809], cot: [0.417, -0.27, -0.52] };
  function braco(a, b) {
    const J = q => a.model.joint(1, null, q), J0 = J([0, 0, 0]), e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(q => J(q).sub(J0)), w = V(b.x, b.y, b.z).sub(J0), o0 = e.map(q => w.dot(q) / q.lengthSq()), o = o0.slice(), meio = [-0.34, -0.04, 0.42];
    const mao = (c, d) => ({ j: 1, o: [0, 0, 0], n: c.map(x => -x), d: d.slice(), c, cot: BRACO.cot, v: 13 }), R = mao([-1, 0, 0], [0, -0.7, 0.7]), L = mao([1, 0, 0], [0, -0.7, 0.7]), R0 = { c: [-1, 0, 0], d: [0, -0.7, 0.7] }, sv = x => x * x * (3 - 2 * x); let kk = 0;
    a.view.dedos = 'bola'; a.view.maos = { R, L };
    const f = k => {
      k = kk = clamp(k, 0, 1); const s = sv(k); for (let i = 0; i < 3; i++) o[i] = (1 - s) * (1 - s) * o0[i] + 2 * s * (1 - s) * meio[i] + s * s * BRACO.o[i];
      const g = sv(clamp(k / 0.8, 0, 1)), c = R0.c.map((x, i) => x + (BRACO.c[i] - x) * g), n = Math.hypot(...c); R.c = c.map(x => x / n); R.d = R0.d.map((x, i) => x + (BRACO.d[i] - x) * g);
      for (const q of [R, L]) for (let i = 0; i < 3; i++) { q.o[i] = o[i] + q.c[i] * 0.122; q.n[i] = -q.c[i]; }
      if (k > 0.16 && a.view.maos.L) { delete a.view.maos.L; }
    };
    f.bola = () => {                                                 // no caminho quem manda é a palma: a bola fica encostada nela
      const p = J(o), z = J([0, 0, 0]), n = J(R.n).sub(z).normalize(), h = palma(a).addScaledVector(n, 0.147);
      p.lerp(h, sv(clamp(kk / 0.1, 0, 1)) * (1 - sv(clamp((kk - 0.7) / 0.3, 0, 1)))); ball.set(p.x, p.y, p.z);
    }; f(0); return f;
  }
  /* Cumprimento entre dois atores de frente: as palmas se encontram no meio (tipo 'bate' no alto, 'aperta' na altura da cintura). */
  const toques = [];
  function cumprimenta(a, b, tipo) { const alto = tipo === 'bate', d = alto ? 0.9 : 1.3; a.act(alto ? 'bate_mao' : 'shake', d); b.act(alto ? 'bate_mao' : 'shake', d); toques.push({ a, b, alto, d, t: 0 }); }
  function mexeToques(dt) {
    for (let i = toques.length - 1; i >= 0; i--) {
      const q = toques[i], k = (q.t += dt) / q.d, on = q.alto ? k > 0.26 && k < 0.6 : k > 0.14 && k < 0.8, y = q.alto ? 1.52 : 1.03 + Math.sin(q.t * 13) * 0.025 * (k > 0.3 ? 1 : 0);
      for (const [a, b] of [[q.a, q.b], [q.b, q.a]]) {
        if (!on) { delete a.view.maos; continue; } if (a.view.maos) continue;
        const f = a.view; a.view.maos = { R: { p: () => V((a.x + b.x) / 2 - f.fx * (q.alto ? 0.012 : -0.01), q.alto ? 1.52 : 1.03 + Math.sin(q.t * 13) * 0.025, (a.z + b.z) / 2 - f.fz * (q.alto ? 0.012 : -0.01)), n: () => (q.alto ? V(f.fx, 0, f.fz) : V(f.fz, 0, -f.fx)), d: () => (q.alto ? V(f.fx * 0.15, 1, f.fz * 0.15) : V(f.fx, -0.1, f.fz)), v: q.alto ? 16 : 11 } };
      }
      if (k >= 1) toques.splice(i, 1);
    }
  }
  /* Quem não está na cena segue andando pelo campo, longe do quadro [x, z, raio]. */
  function resto(x, z, raio) {
    vm.players.filter(v => eTitular(v) && !borrowed.has(v)).forEach((v, i) => {
      const a = atleta('resto' + i, v), dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz) || 1; a.livre = v.ref.pos === 'GK'; a.perto = false; if (d < raio) a.place(x + dx / d * (raio + i % 4), Math.min(z + dz / d * (raio + i % 4), 24 - i % 5), 0, 1);
      v.calm = true; a.corre([a.x * 0.86 + (i % 3 - 1) * 3, a.z * 0.8], { vel: 0.95 + (i % 4) * 0.12, espera: (i % 3) * 0.25 }); if (i % 4 === 1) gesto(a, 'maos_cintura', 40);
    });
  }
  const naMao = a => { const h = a.hands(); ball.set(h.x, h.y, h.z); };
  /* Tarja de transmissão durante a cena. */
  function tarja(html, cls = '') { const e = document.createElement('div'); e.className = 'sc-tarja ' + cls; e.innerHTML = html; const o = dir.ui.querySelector('.sc-tarja'); if (o) o.remove(); dir.ui.appendChild(e); }
  const limpa = () => { toques.length = 0; for (const k in dir.actors) { delete dir.actors[k].view.maos; delete dir.actors[k].view.dedos; } const e = dir.ui.querySelector('.sc-tarja'); if (e) e.remove(); obj.some(); esconde(TEC, false); esconde('quarto', false); for (const k in elenco) elenco[k].model.root.visible = false; };
  /* Toca uma cena de um só bloco e devolve a partida. */
  function cena(tipo, batidas, foca, depois) { conta(tipo); foco = foca || null; return dir.play(batidas).then(() => { if (dead) return; for (const v of borrowed) delete v.calm; limpa(); end(depois); }); }
  const tempoAte = (d, v, k = 1.6) => { const d0 = Math.max(0, (v - 0.5) / k), q = Math.min(d, d0); return Math.max(0, d - d0) / v + Math.log((0.5 + k * q) / 0.5) / k; };
  const distEm = (t, v, k) => { let a = 0, b = 40; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (tempoAte(c, v, k) < t) a = c; else b = c; } return a; };

  /* ---------- Substituição ----------
   * O 4º árbitro ergue a placa, quem sai chega (correndo se perde, andando se ganha), cumprimento na linha e quem entra parte para o campo. */
  function substituicao(e) {
    const achar = id => m.players.find(p => p.ref.id === id), pe = achar(e.inId), ps = achar(e.outId), u = m.userPlayer; if (!pe || !ps) return false;
    const caso = u === ps ? 'sai' : u === pe ? 'entra' : 'outro'; if (!pode('sub', caso !== 'outro') || caso === 'outro' && (e.team !== userTeam || forward0)) return false;
    begin(); const Pt = P0(), [qx, qz] = Pt.quarto, s = saldo(), vel = s > 0 ? 1.35 : s < 0 ? 4.6 : 2.7, mx = qx + 1.75, zl = 34.05, curta = caso === 'outro';
    const Q = pessoa('quarto'), S = atleta('sai', ps), E = atleta('entra', pe), T = curta ? null : pessoa('tecnico'), placa = obj.placa(ps.ref.num, pe.ref.num);
    const tM = curta ? 2.35 : caso === 'sai' ? 4.1 : 4.4, abr = false, D = abr ? 0.27 : 0.42, off = abr ? 0.07 : 0.2, eIni = curta ? 1.5 : tM - 1.1;
    Q.place(qx, qz, 0, -1); para(Q, qx, -50); placa.visible = false;
    const k = 1.6, d0 = distEm(tM - 0.15, vel, k), ang = 0.42; S.place(mx + Math.sin(ang) * d0, zl - D - Math.cos(ang) * d0, -Math.sin(ang), Math.cos(ang)); S.view.calm = vel < 1.6; S.raio = E.raio = 0.1; S.embala(-Math.sin(ang) * vel, Math.cos(ang) * vel); S.walk(mx, zl - D, vel, k).look([mx, 1.6, zl + 2]);
    E.place(mx - 0.35, 35.45, -0.15, -1); E.view.calm = true;
    const m1 = m.tm[e.team].on.filter(p => p !== pe && p.line !== 'G').slice(0, 3).map((p, i) => { const a = atleta('c' + i, p); a.livre = false; a.place(S.x + [2.4, -2.2, 4.4][i], S.z - [1.6, 3.2, 4.6][i], -0.2, 1); a.view.calm = true; a.corre([mx + [3.4, -3.6, 5][i], 28.2 - i * 1.7], { vel: 1.1 }).look('sai'); gesto(a, 'clap', 20); return a; });
    if (s > 0) gesto(S, 'palmas_alto', 20); else if (s === 0) gesto(S, 'clap', 1.6);
    if (T) { if (caso === 'entra') { T.place(mx + 0.62, 35.72, -1, -0.15); E.place(mx - 0.42, 35.5, 1, 0.12); para(T, mx - 6, 35); para(E, mx + 6, 35.9); E.view.act = null; gesto(T, 'talk', 20); T.look('entra'); E.look('sai'); } else { T.place(mx + 1.35, 36.05, -0.5, -1); para(T, mx, 20); T.look('sai'); gesto(T, 'clap', 20); } }
    if (caso !== 'entra') { gesto(E, 'aquece', 20); para(E, mx - 1, -40); E.look('sai'); }
    const placar = s > 0 ? 'Segura a bola e fecha os espaços.' : s < 0 ? 'Entra e muda esse jogo!' : 'O jogo está na sua mão. Vai pra cima!', nm = p => esc(p.ref.name);
    const T1 = `<i class="in"></i><b>${nm(pe)}</b><em>${esc(pe.ref.num == null ? '' : pe.ref.num)}</em><br><i class="out"></i><b>${nm(ps)}</b><em>${esc(ps.ref.num == null ? '' : ps.ref.num)}</em>`;
    const cPlaca = { at: [qx - 1.25, 1.5, 30.7], look: [qx + 0.45, 1.62, qz], fov: 27, to: { at: [qx - 0.9, 1.55, 31.1] }, mao: 0.8 }, cMeio = { at: [mx + 3.1, 1.5, 32.9], look: [mx - 0.05, 1.22, 34.2], fov: 32, to: { at: [mx + 2.7, 1.45, 32.7] }, mao: 0.9 };
    const planos = curta ? [{ dur: 1.55, ...cPlaca }, { dur: 9, ...cMeio }]
      : caso === 'sai' ? [{ dur: 1.5, ...cPlaca }, { p: s < 0 ? 'lateral' : 'medio', dur: 2.0, alvo: 'sai' }, { dur: 1.75, ...cMeio }, { dur: 9, at: [mx + 3.7, 1.5, 33.7], look: [mx + 1.15, 1.32, 35.65], fov: 28, to: { at: [mx + 3.3, 1.5, 33.8] }, mao: 0.9 }]
      : [{ dur: 1.9, at: [mx + 0.35, 1.52, 32.6], look: [mx + 0.1, 1.48, 35.6], fov: 27, to: { at: [mx - 0.1, 1.5, 32.9] }, mao: 0.8 }, { dur: 1.7, ...cPlaca }, { dur: 2.0, ...cMeio }, { p: 'frente', dur: 9, alvo: 'entra' }];
    resto(mx - 2, 26, 15); const dur = curta ? 3.75 : caso === 'sai' ? 7.9 : 8.2, z0 = caso === 'entra' ? 1.75 : 0.2; let passo = 0, tq = 0, dtq = 0;
    const roteiro = (_, t) => {
      dtq = t - tq; tq = t;
      if (passo === 0 && t > z0) { passo = 1; gesto(Q, 'placa', 30, { ph0: 0, rt: 1 }); if (caso !== 'sai') tarja(T1, 'sub'); }
      if (passo === 1 && t > eIni) { passo = 2; if (caso === 'sai') tarja(T1, 'sub'); E.view.act = null; E.walk(mx - off, zl + D, 1.5, 2.2).look('sai'); if (T && caso === 'entra') { gesto(T, 'clap', 20); T.look(null); para(T, mx - 2, 20); } }
      if (passo === 2 && t > tM) { passo = 3; S.view.act = E.view.act = null; S.look('entra'); para(S, mx, 90); para(E, mx - off, -90); E.look('sai'); }
      if (passo === 3 && t > tM + 0.14) { passo = 4; if (abr) { S.act('abraco', 1.7); E.act('abraco', 1.7); } else cumprimenta(S, E, 'bate'); }
      if (passo === 4 && t > tM + (abr ? 1.6 : 0.8)) {
        passo = 5; Q.view.act = null; placa.visible = false; E.view.calm = S.view.calm = false; E.livre = false; E.encara(null).corre([[E.x, E.z], [mx - 1.1, 31], [mx - 3.5, 24], [mx - 8, 14]], { vel: 6, ac: 4.6 }).look(null); if (caso === 'entra') gesto(E, 'clap', 1.5);
        S.look(null); S.walk(mx + (T ? 0.98 : 1.9), 35.25, 1.35, 2.2); S.view.calm = true; if (T && caso === 'sai') { para(T, S.x, 34.6); T.view.act = null; T.look('sai'); }
      }
      if (passo === 5 && T && caso === 'sai' && t > tM + (abr ? 2.55 : 1.8)) { passo = 6; para(S, T.x + 0.1, T.z); para(T, S.x, S.z); cumprimenta(S, T, 'aperta'); }
    };
    cena('sub', [{ dur, cut: planos, alvo: 'sai', tick: roteiro, pos: () => { if (passo > 0 && Q.view.act && Q.view.act.t > 0.1) prende(placa, Q, 'duas', 0.05); } }], S); return true;
  }

  /* ---------- Buscar a bola na rede ----------
   * Gol no fim, ainda perdendo ou empatando: ninguém comemora, a bola volta correndo para o meio. */
  const temPressa = who => modo !== 'nenhuma' && who.team === userTeam && m.minute >= 70 && saldo() <= 0 && saldo() >= -2;
  function resgate(who, after) {
    begin(); const sx = m.tm[who.team].dir, all = vm.players.filter(eTitular), bx = sx * clamp(Math.abs(m.ball.x), 53.1, 53.9), eu = vm.userPlayer;
    const perto = all.filter(v => v.team === who.team && v.ref.pos !== 'GK').sort((a, b) => Math.hypot(a.x - bx, a.z - m.ball.z) - (a === eu ? 6 : 0) - (a === who ? 5 : 0) - Math.hypot(b.x - bx, b.z - m.ball.z) + (b === eu ? 6 : 0) + (b === who ? 5 : 0));
    const P = atleta('eu', perto[0]), bz = clamp(m.ball.z, -1.2, 1.2), dz = sx, tP = 1.5; P.peso = 5; P.raio = 0.3; gestoFace(P, 'grito');
    const b = { x: bx - sx * 0.35, y: Math.max(0.11, m.ball.y), z: bz, vy: 0 }; let dono = null, passo = 0, T = 0, leva = null;
    // passa pela bola em curva, sem parar: entra na diagonal, apanha no passo e já sai virando para o campo (dz = sx: a bola fica do lado da câmera)
    const hx = sx * 0.4, hz = -dz * 0.917, px = b.x - hx * 0.34 + hz * 0.29, pz = b.z - hz * 0.34 - hx * 0.29, rel = L => L.map(q => [px + sx * q[0], pz + dz * q[1]]), entra = trilha(rel([[-9.5, 2.6], [-5.5, 2.9], [-2.2, 1.9], [-0.55, 0.85], [0, 0]])), rota = trilha(rel([[-9.5, 2.6], [-5.5, 2.9], [-2.2, 1.9], [-0.55, 0.85], [0, 0], [-0.1, -0.75], [-0.9, -1.35], [-2.6, -1.5]]).concat([[sx * 46, bz - dz * 1.1], [sx * 36, bz * 0.6], [sx * 18, 0.3], [sx * 1.5, 0]]));
    const V0 = 4.9, V1 = 1.15, tf = 0.95, sEm = t => entra.len - (t > tP ? V1 * (tP - t) : t > tP - tf ? V1 * (tP - t) + (V0 - V1) * (tP - t) * (tP - t) / (2 * tf) : (V0 + V1) / 2 * tf + V0 * (tP - tf - t)), vEm = t => (t < tP - tf ? V0 : V1 + (V0 - V1) * Math.max(0, tP - t) / tf);
    { const p = rota.em(sEm(0)), q = rota.em(sEm(0) + 0.3), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, fx = (q[0] - p[0]) / l, fz = (q[1] - p[1]) / l; P.place(p[0], p[1], fx, fz); P.embala(fx * V0, fz * V0); P.look([bx, 0.2, bz]);
      let tt = 0; P.guia = (dt, v) => { if (dt <= 0) return; tt += dt; const s = sEm(tt), c = rota.em(s), a = rota.em(s - 0.3), e = rota.em(s + 0.3), g = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, u = vEm(tt); v.x = c[0]; v.z = c[1]; v.fx = (e[0] - a[0]) / g; v.fz = (e[1] - a[1]) / g; v.vx = v.fx * u; v.vz = v.fz * u; }; }      // até a bola, pisa exatamente no caminho
    const M = perto.slice(1, 4).map((v, i) => { const a = atleta('m' + i, v); a.livre = false; a.place(sx * (45.5 - i * 2.6), bz + [3.2, -4, 6.4][i], sx, 0); a.embala(sx * 3.4, 0); a.corre([[a.x, a.z], [sx * (49.2 - i * 2), bz + [2.6, -3.1, 5][i]]], { vel: 3.6, fr: 4 }).look('eu'); a.view.act = null; if (i !== 1) gesto(a, 'vamos'); gestoFace(a, 'grito'); return a; });
    perto.slice(4).forEach((v, i) => { const a = atleta('r' + i, v); a.livre = false; a.perto = false; if (Math.abs(a.x) > 34) a.place(sx * (30 - i * 3), v.z, -sx, 0); a.corre([-sx * (3 + i * 2.3), clamp(v.z, -24, 24)], { vel: 4 + (i % 3) * 0.6, espera: 0.3 * i }); if (i % 2) gesto(a, 'vamos'); });
    let gk = null; all.filter(v => v.team !== who.team).forEach((v, i) => { const a = atleta('a' + i, v); a.perto = i < 3; if (v.ref.pos === 'GK') { gk = a; if (Math.hypot(a.x - px, a.z - pz) < 9) a.place(sx * 49.6, bz + dz * 4.4, -sx, 0); gesto(a, 'gk_chao', 20, { ph0: 0, rt: 1 }); return; } a.livre = false; if (Math.abs(a.z - bz) < 5 && Math.abs(a.x) > 45) a.place(sx * 44, bz - dz * (5 + i), -sx, 0); v.calm = true; a.corre([sx * (22 - i * 3), clamp(v.z * 0.7, -22, 22)], { vel: 1.0 + (i % 4) * 0.13 }); gesto(a, i % 3 ? 'sad' : 'maos_cintura', 20 + (i % 3) / 97); });
    const planos = [{ dur: 2.15, at: [sx * 56.2, 1.25, bz - dz * 1.9], look: [sx * 52.7, 0.66, bz + dz * 0.75], fov: 47, to: { at: [sx * 56.1, 1.05, bz - dz * 1.2], look: [sx * 52.2, 0.95, bz - dz * 0.35], fov: 44 }, mao: 1 }, { p: 'frente', dur: 2.1, alvo: 'eu', dist: 4.6 }, { p: 'lateral', dur: 9, alvo: 'eu', dist: 6.4, ang: 72 }];
    const roteiro = (d, t) => {
      const dt = Math.max(0, t - T); T = t;
      if (!dono) { b.vy -= 9.8 * dt; b.y += b.vy * dt; if (b.y < 0.11) { b.y = 0.11; b.vy = Math.abs(b.vy) > 1 ? -b.vy * 0.35 : 0; } }
      if (passo === 0 && t > tP - 0.56) { passo = 1; P.act('cata', 1.4); }
      if (passo === 1 && t > tP - 0.3 && !P.view.maos) { P.view.dedos = 'bola'; const lado = q => ({ p: () => V(b.x - hz * 0.118 * q, b.y + 0.015, b.z + hx * 0.118 * q), n: V(hz * q, 0, -hx * q), d: V(hx * 0.6, -0.8, hz * 0.6), v: 13 }); P.view.maos = { R: lado(1), L: lado(-1) }; }
      if (passo === 1 && t > tP) { passo = 2; dono = P; leva = braco(P, b); }
      if (leva) leva((t - tP) / 0.62);
      if (passo === 2 && t > tP + 0.12) { if (P.guia) { P.guia = null; P.corre(rota, { s: sEm(t), vel: 1.3, ac: 9, fr: 9, curva: 9 }); } P.ritmo(clamp(1.3 + (t - tP - 0.12) * 5.2, 1, 6.5), 9); }
      if (passo === 2 && t > tP + 0.5) { passo = 3; P.view.act = null; P.look(null); P.ritmo(6.5, 5); M.forEach((a, i) => { a.corre([[a.x, a.z], [sx * (36 - i * 5), clamp(a.z * 1.6, -20, 20)], [-sx * (4 + i * 4), a.z * 1.8]], { vel: 5 + i * 0.3, ac: 4, espera: 0.1 + 0.12 * i }).look(null); gesto(a, i === 1 ? 'clap' : 'vamos', 1.6); }); }
      if (passo === 3 && t > tP + 1.5) { passo = 4; gesto(P, 'bola_vamos', 1.9, { ph0: 0, rt: 1 }); }
      if (passo === 4 && t > tP + 3) { passo = 5; P.look(null); }
    };
    conta('resgate'); foco = P;
    dir.play([{ dur: 6.6, cut: planos, alvo: 'eu', lado: 1, tick: roteiro, pos() { if (!dono) ball.set(b.x, b.y, b.z); else leva.bola(); } }]).then(() => { for (const v of borrowed) delete v.calm; if (m.phase === 'goal') m.pt = Math.min(m.pt, 0.05); limpa(); end(after); });
    return true;
  }
  const gestoFace = (a, mood) => a.model.face && a.model.face({ mood });

  /* ---------- Fim de jogo ----------
   * Vitória, empate ou derrota do time do usuário; se ele foi o melhor em campo, a cena continua no prêmio; título: taça e papel picado. */
  function fim(res) {
    if (modo !== 'todas' || dead || !vm.players.length) return Promise.resolve(false);
    if (dir.active) return Promise.resolve(false);
    const all = vm.players.filter(eTitular), eu = eTitular(vm.userPlayer) ? vm.userPlayer : null, meus = all.filter(v => v.team === userTeam && v.ref.pos !== 'GK' && v !== eu), deles = all.filter(v => v.team !== userTeam && v.ref.pos !== 'GK'); if (meus.length < 4 || deles.length < 4) return Promise.resolve(false);
    const s0 = saldo(), notas = (res.players || []).filter(p => p.rating != null).sort((a, b) => b.rating - a.rating), craque = notas[0], euCraque = craque && m.userPlayer && craque.id === m.userPlayer.ref.id && craque.rating >= 7 && craque.rating > ((notas[1] || {}).rating || 0), titulo = ctx.titulo && ctx.titulo(m.score), s = titulo ? Math.max(1, s0) : ctx.perdeu && ctx.perdeu(m.score) ? Math.min(-1, s0) : s0;      // final: vale a taça (agregado e pênaltis), não só o placar do dia
    begin(); conta('fim');
    const prot = eu || (notas.map(n => meus.find(v => v.ref.id === n.id)).find(Boolean)) || meus[0], cx = clamp(prot.x, -26, 26), cz = clamp(prot.z, -14, 16), pt = (a, x, z, fx, fz) => a.place(cx + x, cz + z, fx, fz);
    const U = atleta('eu', prot), M = meus.filter(v => v !== prot).slice(0, 5).map((v, i) => { const a = atleta('m' + i, v); a.livre = false; return a; }), R = deles.slice(0, 5).map((v, i) => { const a = atleta('a' + i, v); a.livre = false; return a; });
    meus.concat(deles).filter(v => v !== prot && !borrowed.has(v)).forEach((v, i) => { const a = atleta('o' + i, v), L = Math.hypot(v.x - cx, v.z - cz); a.livre = false; a.perto = false; if (L < 9) a.place(cx + Math.cos(i * 2.4) * (11 + i), cz + Math.sin(i * 2.4) * (11 + i), 0, 1); v.calm = true; a.corre([a.x * 0.6 + cx * 0.4, a.z * 0.5], { vel: 1 + (i % 4) * 0.12 }); const ven = v.team === userTeam ? s : -s; gesto(a, ven > 0 ? (i % 2 ? 'clap' : 'fe_punho') : ven < 0 ? 'sad' : 'maos_cintura', 40 + (i % 3) / 97); });
    U.peso = 4; ball.set(cx + 7, 0.11, cz - 9); foco = U;
    const nota = n => String(Math.round(n * 10) / 10).replace('.', ','), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, dados = p => [`nota ${nota(p.rating)}`, p.goals ? pl(p.goals, 'gol', 'gols') : '', p.assists ? pl(p.assists, 'assistência', 'assistências') : '', !p.goals && !p.assists && p.saves ? pl(p.saves, 'defesa', 'defesas') : ''].filter(Boolean).join('  ·  ');
    const cv = craque && !titulo && vm.players.find(v => v.ref.id === craque.id && eTitular(v)), premia = !!cv, fala = craque && !premia ? () => tarja(`<small>Melhor em campo</small><b>${esc(craque.name)}</b><em>${dados(craque)}</em>`, 'craque') : () => {};
    /* Qual final: depende de como foi o jogo, e as últimas usadas (guardadas na carreira) ficam de fora. */
    const gols = (res.events || []).filter(e => e.type === 'goal'), virou = (() => { let d = 0, atras = false; for (const g of gols) { d += g.team === userTeam ? 1 : -1; if (d < 0) atras = true; } return atras; })(), tarde = gols.some(g => g.team === userTeam && g.minute >= 84), dif = Math.abs(s0), forca = memo.forca || {};
    const qual = forca.fim || (s > 0 ? sorteia(dif >= 3 ? ['torcida', 'respeito', 'abraco'] : virou || tarde ? ['ceu', 'abraco', 'torcida'] : ctx.classico ? ['torcida', 'abraco', 'ceu'] : ['abraco', 'torcida', 'ceu', 'respeito'], memo.fv = memo.fv || [], 2) : s < 0 ? sorteia(dif >= 3 ? ['chao', 'desculpa'] : ['consolo', 'chao', 'desculpa'], memo.fd = memo.fd || [], dif >= 3 ? 1 : 2) : sorteia(['cumprimento', 'conversa'], memo.fe = memo.fe || [], 1)), lz = cz > 4 ? -1 : cz < -4 ? -1 : -1;
    /* o time anda junto até a arquibancada do lado oposto aos bancos */
    const naTorcida = (gU, gM, vel, cara) => {
      const lug = [[0, 0], [-1.25, 0.5], [1.3, 0.3], [-2.55, 0.1], [2.6, 0.7], [3.9, 0.2]], fim = lz * 29, ini = lz * 17.5;
      [U, ...M].forEach((a, i) => { const q = lug[i]; a.place(cx + q[0], ini - lz * q[1] * 2, 0, lz); a.raio = 0.45; a.embala(0, lz * vel * 0.8); a.corre([[a.x, a.z], [cx + q[0] * 0.95, fim - lz * q[1]]], { vel: vel * (1 - i * 0.02), ac: 4, fr: 3 }); a.look([cx + q[0] * 2, 5, lz * 50]); gesto(a, i ? gM[i % gM.length] : gU, 40); gestoFace(a, cara); });
      R.forEach((a, i) => { a.place(cx - 9 + i * 4.5, lz * 2, 0.3, -lz); a.view.calm = true; a.corre([a.x + 3, -lz * 14], { vel: 1.1 }); gesto(a, s > 0 ? 'sad' : 'clap', 40 + i / 97); });
      planos.push({ dur: 2.5, at: [cx + 2.3, 1.75, lz * 12], look: [cx, 2.5, lz * 34], fov: 44, to: { at: [cx + 1.5, 1.8, lz * 15.5] }, mao: 0.9 }, { dur: 2.6, at: [cx - 2.7, 1.25, lz * 33.4], look: [cx, 1.3, lz * 27.5], fov: 42, to: { at: [cx - 1.5, 1.35, lz * 33] }, mao: 0.9 });
    };
    const cumprimentos = feliz => {
      pt(U, -0.5, -1.7, 0.3, 1); U.view.calm = true; U.walk(cx, cz, 0.95).look([cx + 6, 1.4, cz + 20]); gesto(U, feliz ? 'fe_punho' : 'maos_cintura', 40); gestoFace(U, feliz ? 'feliz' : 'folego'); pt(R[0], 1.2, 5.2, -0.2, -1); U.raio = R[0].raio = 0.1; R[0].view.calm = true; em(0.05, () => R[0].walk(cx + 0.2, cz + 0.84, 1.8, 2.2).look('eu')); em(2.6, () => { U.view.act = null; U.look('a0'); para(U, U.x, 90); }); em(3.35, () => { para(R[0], U.x + 0.2, -90); }); em(3.5, () => cumprimenta(U, R[0], feliz ? 'aperta' : 'bate'));
      em(4.5, () => { U.look(null); U.view.calm = true; U.corre([[U.x, U.z], [cx + 0.9, cz + 1.7], [cx + 1.4, cz + 9]], { vel: 1.25 }); gesto(U, 'palmas_alto', 20); R[0].raio = U.raio = 0.9; R[0].corre([[R[0].x, R[0].z], [cx - 2.5, cz + 1.3], [cx - 9, cz]], { vel: 1.4 }); });
      M.slice(0, 2).forEach((a, i) => { const b = R[i + 1]; if (!b) return; const x = -4.4 + i * 9.5, z = -2.6 - i * 1.4; a.raio = b.raio = 0.1; pt(a, x, z, 0, 1); pt(b, x + 0.2, z + 2.6, 0, -1); para(a, a.x, 90); b.view.calm = true; b.walk(a.x + 0.2, a.z + 0.84, 1.3, 2.2); em(2.2 + i * 1.6, () => { para(b, a.x + 0.2, -90); cumprimenta(a, b, 'aperta'); }); em(3.2 + i * 1.6, () => { a.view.calm = true; a.corre([a.x + 2, a.z + 9], { vel: 1.1 }); b.corre([b.x - 3, b.z - 8], { vel: 1.1 }); }); });
      M.slice(2).concat(R.slice(3)).forEach((a, i) => { pt(a, -8 + i * 4, -8 - (i % 2) * 3, 0, 1); a.view.calm = true; a.corre([a.x + (i % 2 ? 5 : -4), a.z + 7], { vel: 1 }); gesto(a, i % 2 ? 'maos_cintura' : feliz && M.includes(a) ? 'fe_ceu' : 'clap', 40); });
      planos.push({ p: 'medio', dur: 2.3, alvo: 'eu' }, { dur: 2.2, at: [cx + 3.2, 1.5, cz + 0.9], look: [cx, 1.3, cz + 0.4], fov: 33, to: { at: [cx + 2.8, 1.5, cz + 0.5] }, mao: 0.9 }, { p: 'grua', dur: 9, alvo: 'eu', dist: 7, run: fala }); dur = premia || titulo ? 5.0 : 7.6;
    };
    const planos = [], prog = []; let dur, feito = 0, pos = null, papel = null, tq = 0; const em = (t, f) => prog.push([t, f]);
    if (s > 0 && qual === 'torcida') {
      naTorcida('palmas_alto', ['fe_chama', 'palmas_alto', 'fe_punho', 'clap'], 3.4, 'grito');
      em(3.2, () => { [U, ...M].forEach((a, i) => gesto(a, ['fe_dupla', 'fe_ceu', 'fe_soco', 'fe_soco2', 'fe_dupla', 'fe_ceu'][i], 40, { rt: 0.92 + i * 0.03 })); });
      if (premia || titulo) dur = 4.9; else { planos.push({ p: 'orbita', dur: 9, alvo: ['eu', 'm0', 'm1'], dist: 6.2, run: fala }); dur = 8; }
    } else if (s > 0 && qual === 'ceu') {                                // alívio: corre, cai de joelhos, e o time chega
      pt(U, 0, -3, 0.1, 1); U.embala(0.2, 4.6); U.corre([[U.x, U.z], [cx + 0.3, cz + 9]], { vel: 5, ac: 4 }); gesto(U, 'fe_ceu', 40); gestoFace(U, 'grito'); em(0.55, () => { U.act('fe_joelho', 2.9); }); em(0.87, () => U.desliza(3.2));
      em(3.45, () => { U.corre([U.x, U.z], { vel: 0.05 }).act('fe_ergue', 1); }); em(4.4, () => { U.view.act = null; gesto(U, 'fe_ceu', 40); U.encara(null).corre([[U.x, U.z], [U.x + 0.6, U.z + 7]], { vel: 1.5 }); });
      const lug = [[-0.1, 0.95], [-0.25, -0.95], [-1.05, 0.15], [0.9, 1.35], [-1.5, -1.25]];
      M.forEach((a, i) => { pt(a, -4 + i * 2, -11 - (i % 2) * 2, 0, 1); a.embala(0, 3); a.corre([[a.x, a.z], [a.x, a.z + 2]], { vel: 2 }); gesto(a, ['fe_soco', 'fe_ceu', 'fe_punho', 'fe_dupla', 'fe_ceu'][i], 40); gestoFace(a, 'grito'); em(1.7 + i * 0.12, () => { a.raio = 0.5; a.corre('eu', { slot: lug[i], vel: 5.4, ac: 5 }); }); });
      R.forEach((a, i) => { pt(a, -8 + i * 4, 9 + (i % 2) * 2, 0.2, i % 2 ? -1 : 1); if (i < 2) { gesto(a, i ? 'maos_joelho' : 'senta_chao', 40, { ph0: 0 }); para(a, a.x, i ? 90 : -90); } else { a.view.calm = true; a.corre([a.x + 2, a.z + 12], { vel: 1 }); gesto(a, 'sad', 40.01); } });
      planos.push({ p: 'frente', dur: 2.1, alvo: 'eu', dist: 5, h: 0.8 }, { p: 'lateral', dur: 1.7, alvo: 'eu', dist: 4.6, h: 0.7 }); if (premia || titulo) { planos.push({ p: 'orbita', dur: 9, alvo: ['eu', 'm0', 'm1'], dist: 5.6 }); dur = 5.6; } else { planos.push({ p: 'orbita', dur: 2.2, alvo: ['eu', 'm0', 'm1'], dist: 5.6 }, { p: 'grua', dur: 9, alvo: 'eu', dist: 7, run: fala }); dur = 8; }
    } else if (s > 0 && qual === 'respeito') cumprimentos(true);
    else if (s < 0 && qual === 'chao') {                                 // sentado no gramado até alguém buscar
      pt(U, 0, 0, 0.2, 1); para(U, U.x + 1, U.z + 9); gesto(U, 'senta_chao', 40, { ph0: 0 }); gestoFace(U, 'triste'); U.look([cx + 1, 0.2, cz + 3]);
      pt(M[0], 3.6, 4.4, -0.6, -0.8); M[0].raio = U.raio = 0.1; M[0].view.calm = true; em(0.9, () => M[0].walk(cx + 0.35, cz + 1.2, 1.6, 2.2).look('eu')); em(4.0, () => { para(M[0], cx, cz - 9); gesto(M[0], 'entrega', 2.2, { ph0: 0, rt: 1 }); U.look('m0'); }); em(4.6, () => { U.act('fe_ergue', 1.1); }); em(5.7, () => { U.view.act = M[0].view.act = null; M[0].raio = U.raio = 0.45; U.encara(null); M[0].encara(null); U.view.calm = true; U.corre([[U.x, U.z], [cx - 1.6, cz + 1.6], [cx - 2.4, cz + 11]], { vel: 1.25 }); }); em(6.5, () => { M[0].corre('eu', { slot: [-0.05, 0.68], vel: 2.2 }); }); em(7.4, () => enlaca(M[0], U, 1));
      M.slice(1).forEach((a, i) => { pt(a, -7 + i * 4.6, -6 - (i % 2) * 3, 0, 1); if (i === 1) { gesto(a, 'maos_joelho', 40); para(a, a.x, 90); } else { a.view.calm = true; a.corre([a.x + 3, a.z + 9], { vel: 0.95 }); gesto(a, i ? 'maos_cintura' : 'maos_cabeca', 40.01 + i / 97); } });
      R.forEach((a, i) => { pt(a, -11 + i * 1.5, -13 - (i % 2), 1, 0); a.raio = 0.5; a.corre([a.x + 7, a.z + 1], { vel: 1.7 }); gesto(a, ['fe_ceu', 'fe_dupla', 'palmas_alto', 'fe_soco', 'fe_punho'][i], 40); gestoFace(a, 'grito'); });
      planos.push({ dur: 2.3, at: [cx - 2.1, 0.7, cz + 2.5], look: [cx, 0.62, cz], fov: 36, to: { at: [cx - 1.6, 0.75, cz + 2.3] }, mao: 0.8 }, { dur: 1.5, at: [cx - 6.5, 1.2, cz - 6.5], look: [cx - 7, 1.4, cz - 13], fov: 34, to: { at: [cx - 6, 1.2, cz - 7] }, mao: 0.9 }, { dur: 2.6, at: [cx + 3.4, 1.05, cz + 0.2], look: [cx, 0.95, cz + 0.5], fov: 36, to: { at: [cx + 3, 1.3, cz + 0.4] }, mao: 0.9 }, { p: 'frente', dur: 9, alvo: 'eu', dist: 5, h: 1.4, run: fala }); dur = 9;
    } else if (s < 0 && qual === 'desculpa') {                           // vão até a torcida pedir desculpa
      naTorcida('clap', ['palmas_alto', 'clap', 'maos_cintura', 'clap'], 1.9, 'triste'); em(3.4, () => gesto(U, 'maos_cabeca', 2.2, { ph0: 0 })); em(5.6, () => gesto(U, 'palmas_alto', 40));
      planos.push({ p: 'medio', dur: 9, alvo: 'eu', run: fala }); dur = 8;
    } else if (s > 0) {
      pt(U, 0, 0, 0.3, 1); para(U, U.x + 3, U.z + 9); em(0.1, () => { gesto(U, 'fe_ceu', 20, { ph0: 0, rt: 1 }); gestoFace(U, 'grito'); });
      const ini = [[-5.4, -3.6], [5.6, -4.4], [-3.4, -7.6], [7.4, -7], [0.6, -9.6]], lug = [[-0.04, 0.5], [-0.04, -0.5], [-0.62, 0.12], [0.3, 1.3], [0.4, -1.4]];
      M.forEach((a, i) => { pt(a, ini[i][0], ini[i][1], -ini[i][0], -ini[i][1]); a.raio = 0.45; a.embala(-ini[i][0] * 0.4, -ini[i][1] * 0.4); a.corre('eu', { slot: lug[i], vel: 5.2, ac: 5, espera: 0.12 * i }); gesto(a, ['fe_punho', 'fe_aviao', 'fe_ceu', 'fe_punho', 'clap'][i]); gestoFace(a, 'grito'); if (i < 3) a.raio = 0.1; });
      pt(R[0], -7.5, 6, 0.5, -1); gesto(R[0], 'senta_chao', 40, { ph0: 0 }); para(R[0], cx, cz); pt(R[1], -5.6, 7.4, 0.3, -1); gesto(R[1], 'maos_joelho', 40); para(R[1], cx, cz); R.slice(2).forEach((a, i) => { pt(a, 9 + i * 2, 5 + i * 2.4, 1, 0); a.view.calm = true; a.corre([a.x + 12, a.z + 2], { vel: 1.05 }); gesto(a, i % 2 ? 'maos_cintura' : 'sad', 40.01); });
      em(0.35, () => { U.raio = 0.1; U.corre([[U.x, U.z], [cx + 0.8, cz + 3], [cx + 1.6, cz + 9]], { vel: 1.5, ac: 2 }); }); em(1.55, () => dir.marca()); em(0.4, () => { chega = true; });
      planos.push({ p: 'frente', dur: 2.0, alvo: 'eu', dist: 4.6 }, { p: 'orbita', dur: premia || titulo ? 1.6 : 2.0, alvo: ['eu', 'm0', 'm1'], dist: 5.4 });
      if (!premia && !titulo) { planos.push({ dur: 1.5, at: [cx - 6.2, 0.75, cz + 2.6], look: [cx - 6.9, 0.62, cz + 6.3], fov: 34, to: { at: [cx - 6.0, 0.8, cz + 2.9] }, mao: 0.8 }, { p: 'frente', dur: 9, alvo: 'eu', dist: 6, h: 1.5, fov: 38, run: () => { agradece(); fala(); } }); dur = 8.2; } else dur = 3.6;
    } else if (s < 0) {
      const pose = ['maos_joelho', 'maos_cabeca', 'maos_cintura'][Math.floor(Math.random() * 3)]; pt(U, 0, 0, 0.2, 1); para(U, U.x + 2, U.z + 9); gesto(U, pose, 40, { ph0: 0 }); gestoFace(U, 'triste');
      pt(M[0], -2.6, -2.4, 0.6, 1); para(M[0], cx - 1, cz + 8); gesto(M[0], 'senta_chao', 40, { ph0: 0.3 }); pt(M[1], 3.2, -3.6, 0, 1); gesto(M[1], 'maos_cintura', 40); M[1].view.calm = true; M[1].corre([cx + 1, cz - 9], { vel: 0.9 }); M.slice(2).forEach((a, i) => { pt(a, -6 + i * 6, -7 - i, 0, 1); a.view.calm = true; a.corre([a.x + 5, a.z + 9], { vel: 1 }); gesto(a, 'sad', 40 + i / 97); });
      const [C1, E1, D1, X1] = R.slice(1); if (C1) { pt(C1, 8.4, -9.4, -1, 0.35); C1.corre([[C1.x, C1.z], [cx + 4, cz - 7.8], [cx - 4, cz - 6]], { vel: 1.5 }); C1.raio = 0.1; gestoFace(C1, 'grito'); [E1, D1, X1].forEach((a, i) => { if (!a) return; const k = [0.5, -0.5, 1.3][i]; pt(a, 8.4 + 0.33 * k, -9.4 + 0.94 * k, -1, 0.35); a.corre('a1', { slot: [-0.3, k * 2.2], vel: 2.8 }); gestoFace(a, 'grito'); gesto(a, ['fe_ceu', 'fe_soco', 'palmas_alto'][i], 40); }); }
      pt(R[0], 3.4, 4.2, -0.6, -0.8); R[0].raio = U.raio = 0.1; R[0].view.calm = true; em(1.0, () => { R[0].walk(cx + 0.2, cz + 0.84, 1.7, 2.2).look('eu'); }); em(4.1, () => { U.view.act = null; U.look('a0'); para(U, U.x, 90); }); em(4.95, () => { para(R[0], U.x + 0.2, -90); U.view.act = R[0].view.act = null; });
      em(5.1, () => { cumprimenta(U, R[0], 'bate'); }); em(6.0, () => { R[0].view.act = U.view.act = null; gesto(U, 'maos_cintura', 40); U.look(null); R[0].raio = U.raio = 0.9; R[0].corre([[R[0].x, R[0].z], [cx - 2.5, cz + 1.3], [cx - 9, cz]], { vel: 1.4 }); U.view.calm = true; U.corre([[U.x, U.z], [cx + 0.9, cz + 1.7], [cx + 1.4, cz + 8]], { vel: 1.1 }); });
      planos.push({ p: 'medio', dur: 2.0, alvo: 'eu', avanca: -0.2 }, { dur: 1.7, at: [cx - 1.2, 0.8, cz + 0.6], look: [cx - 2.4, 0.62, cz - 2.4], fov: 36, to: { at: [cx - 1.4, 0.75, cz + 0.3], look: [cx - 2.2, 0.8, cz - 2.6] }, mao: 0.8 }, { dur: 2.3, at: [cx + 3.2, 1.5, cz + 0.9], look: [cx, 1.3, cz + 0.4], fov: 33, to: { at: [cx + 2.8, 1.5, cz + 0.5] }, mao: 0.9 }, { p: 'grua', dur: 9, alvo: 'eu', dist: 7, run: fala }); dur = 8.4;
    } else if (qual === 'conversa') {                                    // o gol não saiu: conversa com o companheiro sobre o lance
      pt(U, 0, 0, 0.5, 1); gesto(U, 'maos_cabeca', 2.1, { ph0: 0 }); para(U, cx + 3, cz + 9); gestoFace(U, 'triste'); pt(M[0], 4.2, 3.2, -1, -0.6); M[0].raio = U.raio = 0.1; M[0].view.calm = true; em(0.5, () => M[0].walk(cx + 0.95, cz + 0.75, 1.7, 2.2).look('eu')); em(2.2, () => { U.look('m0'); gesto(U, 'talk', 40); para(U, cx + 0.95, cz + 0.75); }); em(3.2, () => { para(M[0], cx, cz); gesto(M[0], 'listen', 2.2); }); em(5.2, () => { gesto(M[0], 'talk', 40); gesto(U, 'listen', 40); });
      R.slice(0, 2).forEach((a, i) => { const b = M[i + 1], x = -5 + i * 11, z = -4 - i * 2; if (!b) return; a.raio = b.raio = 0.1; pt(a, x, z, 0, 1); pt(b, x + 0.2, z + 2.6, 0, -1); para(a, a.x, 90); b.view.calm = true; b.walk(a.x + 0.2, a.z + 0.84, 1.3, 2.2); em(2.4 + i, () => { para(b, a.x + 0.2, -90); cumprimenta(a, b, i ? 'bate' : 'aperta'); }); em(3.6 + i, () => { a.corre([a.x + 2, a.z - 9], { vel: 1.1 }); b.corre([b.x - 3, b.z + 8], { vel: 1.1 }); }); });
      M.slice(3).concat(R.slice(2)).forEach((a, i) => { pt(a, -9 + i * 4.5, -9 - (i % 2) * 3, 0, 1); a.view.calm = true; a.corre([a.x + 2, a.z + 8], { vel: 1 }); gesto(a, ['maos_cintura', 'clap', 'maos_joelho'][i % 3], 40); });
      planos.push({ p: 'frente', dur: 2.2, alvo: 'eu', dist: 3.6 }, { dur: 2.8, at: [cx - 1.6, 1.5, cz + 3.1], look: [cx + 0.5, 1.4, cz + 0.3], fov: 33, to: { at: [cx - 1.1, 1.5, cz + 3.3] }, mao: 0.9 }, { p: 'grua', dur: 9, alvo: 'eu', dist: 7, run: fala }); dur = 7.8;
    } else if (qual === 'cumprimento') cumprimentos(false);
    else {
      pt(U, 0, 0, 0.2, 1); para(U, U.x + 2, U.z + 9); U.place(cx - 0.5, cz - 1.7, 0.3, 1); U.view.calm = true; U.walk(cx, cz, 0.95).look([cx + 6, 1.4, cz + 20]); gesto(U, 'maos_cintura', 40); gestoFace(U, 'folego'); pt(R[0], 1.2, 5.2, -0.2, -1); U.raio = R[0].raio = 0.1; R[0].view.calm = true; em(0.05, () => R[0].walk(cx + 0.2, cz + 0.84, 1.8, 2.2).look('eu')); em(2.6, () => { U.view.act = null; U.look('a0'); para(U, U.x, 90); }); em(3.35, () => { para(R[0], U.x + 0.2, -90); }); em(3.5, () => cumprimenta(U, R[0], 'bate'));
      em(4.5, () => { U.look(null); U.view.calm = true; U.corre([[U.x, U.z], [cx + 0.9, cz + 1.7], [cx + 1.4, cz + 9]], { vel: 1.25 }); gesto(U, 'palmas_alto', 20); R[0].raio = U.raio = 0.9; R[0].corre([[R[0].x, R[0].z], [cx - 2.5, cz + 1.3], [cx - 9, cz]], { vel: 1.4 }); });
      M.slice(0, 2).forEach((a, i) => { const b = R[i + 1], x = -4.4 + i * 9.5, z = -2.6 - i * 1.4; a.raio = b.raio = 0.1; pt(a, x, z, 0, 1); pt(b, x + 0.2, z + 2.6, 0, -1); para(a, a.x, 90); b.view.calm = true; b.walk(a.x + 0.2, a.z + 0.84, 1.3, 2.2); em(2.2 + i * 1.6, () => { para(b, a.x + 0.2, -90); cumprimenta(a, b, 'aperta'); }); em(3.2 + i * 1.6, () => { a.view.calm = true; a.corre([a.x + 2, a.z + 9], { vel: 1.1 }); b.corre([b.x - 3, b.z - 8], { vel: 1.1 }); }); });
      M.slice(2).concat(R.slice(3)).forEach((a, i) => { pt(a, -8 + i * 4, -8 - (i % 2) * 3, 0, 1); a.view.calm = true; a.corre([a.x + (i % 2 ? 5 : -4), a.z + 7], { vel: 1 }); gesto(a, i % 2 ? 'maos_cintura' : 'clap', 40); });
      planos.push({ p: 'medio', dur: 2.3, alvo: 'eu' }, { dur: 2.2, at: [cx + 3.2, 1.5, cz + 0.9], look: [cx, 1.3, cz + 0.4], fov: 33, to: { at: [cx + 2.8, 1.5, cz + 0.5] }, mao: 0.9 }, { p: 'grua', dur: 9, alvo: 'eu', dist: 7, run: fala }); dur = 7.6;
    }
    let chega = false; const juntos = new Set();
    /* fecho da vitória: abrem a roda e vão aplaudindo na direção da torcida */
    const agradece = () => { solta([U, ...M]); const v = Math.sign(cz) || 1; U.raio = 0.95; U.view.calm = false; U.encara(null).corre([[U.x, U.z], [U.x + 1, U.z + v * 5], [U.x + 2, U.z + v * 14]], { vel: 1.7, ac: 2 }); gesto(U, 'palmas_alto', 20); M.forEach((a, i) => { a.raio = 0.95; a.encara(null).corre('eu', { slot: [[0.1, 1.3], [-0.3, -1.4], [-1, 2.6], [-1.3, -2.7], [-2, 0.3]][i], vel: 2.6 }); gesto(a, ['clap', 'palmas_alto', 'fe_punho', 'clap', 'wave'][i], 20); }); juntos.clear(); chega = false; };
    const roteiro = (_, t) => {
      const dt = Math.max(0, t - tq); tq = t; while (feito < prog.length && t >= prog[feito][0]) prog[feito++][1](); if (papel) papel(dt);
      if (chega && s > 0) M.forEach((a, i) => { if (juntos.has(a) || Math.hypot(a.x - U.x, a.z - U.z) > (i < 3 ? 1.35 : 1.75)) return; juntos.add(a); if (a.mov) a.mov.vel = 2.4; gesto(a, ['fe_soco', 'palmas_alto', 'fe_ceu', 'clap', 'fe_punho'][i % 5], 40, { rt: 0.88 + i * 0.07 }); });
    };
    prog.sort((a, b) => a[0] - b[0]);
    const lista = [{ dur, cut: planos, alvo: 'eu', tick: roteiro }];
    if (titulo) lista.push(() => (solta([U, ...M]), ctx.palco && ctx.palco(titulo, U, M) || levanta(titulo, U, M, f => { papel = f; }, () => papel))); else if (premia) lista.push(() => (solta([U, ...M]), premio(craque, dados(craque), Object.values(dir.actors).filter(a => a.view !== cv && a.view.team === cv.team && a.view.ref.pos !== 'GK'), cv)));
    return dir.play(lista).then(() => new Promise(ok => { solta([U, ...M, ...R]); for (const v of borrowed) delete v.calm; if (papel) papel.fim(); limpa(); if (dead) ok(true); else end(() => ok(true)); }));
  }
  /* Prêmio de melhor em campo: painel na beira do gramado, entrega, troféu ao alto. */
  function premio(p, txt, M, cv) {
    /* Onde e como: painel, gramado com a torcida atrás ou boca do túnel. Troféu, quem entrega e os companheiros também mudam. */
    const ops = ['painel', 'torcida', 'tunel', 'centro', 'escanteio', 'area'], onde0 = (memo.forca || {}).premio || sorteia(ops, memo.premios = memo.premios || [], ops.length - 1); memo.vest = 0;
    const [px, pz] = onde0 === 'torcida' ? [-31, 33.6] : onde0 === 'tunel' ? [0, 39.1] : onde0 === 'centro' ? [0.5, 4] : onde0 === 'escanteio' ? [46.5, 31.5] : onde0 === 'area' ? [-44, 7] : P0().painel, tipoT = (memo.forca || {}).trofeu != null ? memo.forca.trofeu : sorteia([0, 1, 2], memo.trofeus = memo.trofeus || [], 2), obT = obj['trofeu' + (tipoT || '')]((m.teams[userTeam] || {}).kit), pa = obj.painel(), z = pz - 0.95; pa.visible = onde0 === 'painel' && P0().proprio; pa.position.set(px, 0, pz); pa.rotation.y = Math.PI;
    for (const k in dir.actors) if (dir.actors[k].z > 28 && k !== 'eu') dir.actors[k].place(dir.actors[k].x, 20, 0, -1);
    const U = Object.values(dir.actors).find(a => a.view === cv) || atleta('craque', cv), W = pessoa('premio' + sorteia([0, 1, 2, 3, 4, 5], memo.entrega = memo.entrega || [], 5), 'premio'), id = U.id; U.livre = true; U.raio = W.raio = 0.1; let passo = 0; foco = U;
    const x0 = px - 0.47, x1 = px + 0.49; U.place(x0, z, 1, 0); W.place(x1, z, -1, 0); para(U, px + 90, z); para(W, px - 90, z); U.look('premio'); W.look(id); gestoFace(U, 'feliz'); gestoFace(W, 'feliz'); gesto(W, 'talk', 40); gesto(U, 'listen', 40);
    /* o troféu: peito de quem entrega > meio dos dois > peito do craque > alto */
    const kU = U.model.look.height, kW = W.model.look.height, sv = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); }; let T2 = 0, alto = 0; const ease = (t0, d) => sv((T2 - t0) / d);
    const onde = () => { const a = no(W, 0, 1.08 * kW, 0.34), b = V(px + 0.02, 1.13 * (kU + kW) / 2, z), c = no(U, 0.02, 1.1 * kU, 0.34), h = no(U, 0, 1.9 * kU, 0.2), k = ease(1.35, 0.75), s1 = alto * alto * (3 - 2 * alto); a.lerp(b, ease(0.25, 0.6)).lerp(c, k); if (alto) { a.lerp(h, s1); a.add(eixoDe(U, 0.1 * Math.sin(Math.PI * s1), 0, 0.12 * Math.sin(Math.PI * s1))); if (T2 > 3) a.y += Math.sin((T2 - 3) * 5.2) * 0.022; } return a; };
    W.view.maos = lados(W, onde, 0.05, 0.04, 0.12, () => 0.16 * ease(1.24, 0.3), 80); W.view.dedos = 'bola'; const mU = lados(U, onde, 0.05, 0.05, 0.12, () => 0.14 * (1 - ease(0.72, 0.35)), 16); for (const q of [mU.R, mU.L]) q.d = () => { const e = sv(alto); return eixoDe(U, 0, 0.15 + 0.85 * e, 1 - 0.85 * e); }; const mR = apoia(U, onde, () => -0.75 + 3.0 * sv(alto), () => 0.24 * (1 - ease(0.78, 0.36)));
    M.slice(0, onde0 === 'tunel' ? 0 : onde0 === 'torcida' || onde0 === 'escanteio' ? 2 : onde0 === 'centro' ? 5 : 4).forEach((a, i) => { a.livre = true; if (onde0 === 'centro') { const g = Math.PI * (0.12 + i * 0.19); a.place(px - Math.cos(g) * 3.1, z + Math.sin(g) * 2.6, Math.cos(g), -Math.sin(g)); } else a.place(px - 2.7 - i * 0.85, z + 0.1 - (i % 2) * 0.7, 1, -0.3); para(a, px, z); a.look(id); gesto(a, i % 2 ? 'clap' : 'palmas_alto', 40); });
    tarja(`<small>Melhor em campo</small><b>${esc(p.name)}</b><em>${txt}</em>`, 'craque');
    return { dur: 6.4, alvo: id, cut: [{ dur: 2.0, at: [px - 0.5, 1.5, z - 3.3], look: [px, 1.32, z], fov: 37, to: { at: [px - 0.2, 1.48, z - 3.0] }, mao: 0.8 }, { dur: 2.0, at: [px - 1.35, 1.35, z - 3.1], look: [px - 0.5, 1.62, z], fov: 29, to: { at: [px - 1.1, 1.3, z - 3.0], look: [px - 0.5, 1.84, z], fov: 31 }, mao: 0.8 }, { dur: 9, at: [px - 3.0, 1.2, z - 5.8], look: [px - 1.2, 1.32, z], fov: 42, to: { at: [px - 2.4, 1.3, z - 6.6] }, mao: 0.6 }],
      tick(_, t) {
        T2 = t; alto = clamp((t - 2.35) / 0.6, 0, 1);
        if (passo === 0 && t > 0.42) { passo = 1; U.view.dedos = 'base'; U.view.maos = mU; }
        if (passo === 1 && t > 1.54) { passo = 2; delete W.view.maos; W.view.dedos = null; }
        if (passo === 2 && t > 1.75) { passo = 3; gesto(U, 'trofeu', 40, { ph0: 0 }); U.look([px - 0.6, 1.5, z - 9]); U.encara([px - 0.8, z - 9]); W.look(id); W.encara([px - 1.4, z - 2.2]); gesto(W, 'clap', 40); }
        if (passo === 3 && t > 2.35) { passo = 4; gesto(U, 'taca', 40, { ph0: 0, rt: 1 }); gestoFace(U, 'grito'); }
      },
      pos() { const o = onde(); obT.visible = true; obT.position.copy(o); obT.rotation.set(0, U.model._S.yaw || 0, 0); } };
  }
  /* Título: todos em volta, a taça sobe com papel picado. */
  function levanta(nomeT, U, M, poe, papel) {
    const x = 0, z = 6, tc = obj.taca(nomeT), K = m.teams[userTeam].kit || {}; const f = obj.papel([K.shirt || '#ffffff', K.shirt2 || '#ffd21f', '#ffd21f', '#ffffff'], x, z + 1, 5.5, ctx.quality === 'baixa' ? 200 : 380); poe(f);
    Object.values(dir.actors).forEach((a, i) => { if (a === U || M.includes(a)) return; a.place(x + (i % 2 ? 1 : -1) * (14 + i), -12 - i, 0, -1); a.corre([a.x, -30], { vel: 1.1 }); });
    U.encara(null); U.place(x, z, 0, 1); para(U, x, 90); U.look([x, 7, 40]); gesto(U, 'trofeu', 40, { ph0: 0 }); M.forEach((a, i) => { const s = [[-0.95, -0.25], [0.98, -0.3], [-1.75, 0.15], [1.8, 0.1], [0.25, -1.05]][i]; a.livre = true; a.place(x + s[0], z + s[1], -s[0] * 0.35, 1); para(a, x - s[0] * 0.2, z + 8); a.look('eu'); gesto(a, ['fe_soco2', 'fe_soco', 'clap', 'fe_soco', 'fe_soco2'][i]); gestoFace(a, 'grito'); });
    tarja(`<small>${esc(nomeT)}</small><b>Campeão!</b><em>${esc(m.teams[userTeam].name)}</em>`, 'craque'); let subiu = false, tq = 0, alto = 0; const kU = U.model.look.height, sv = q => q * q * (3 - 2 * q), onde = () => { const s1 = sv(alto), a = no(U, 0, 0.9 * kU, 0.38).lerp(no(U, 0, 1.98 * kU, 0.16), s1); a.add(eixoDe(U, 0, 0, 0.16 * Math.sin(Math.PI * s1))); if (subiu) a.y += Math.sin((tq - 1.6) * 6) * 0.03 * s1; return a; };
    const mt = lados(U, onde, 0.1, 0.045); for (const q of [mt.R, mt.L]) q.d = () => eixoDe(U, 0, 0.15 + 0.85 * sv(alto), 1 - 0.85 * sv(alto)); U.view.maos = mt; U.view.dedos = 'bola';
    return { dur: 7.4, alvo: 'eu', cut: [{ dur: 1.9, at: [x + 0.7, 1.25, z + 4], look: [x, 1.32, z], fov: 34, to: { at: [x + 0.3, 1.15, z + 3.7] }, mao: 0.9 }, { dur: 2.4, at: [x - 1.6, 0.55, z + 4.6], look: [x, 1.6, z], fov: 42, to: { at: [x - 0.6, 0.6, z + 4.4] }, mao: 0.9 }, { dur: 9, at: [x + 4.2, 2.6, z + 7.6], look: [x, 1.35, z], fov: 34, to: { at: [x + 2, 4.2, z + 9] }, mao: 0.4 }],
      tick(_, t) { f(Math.max(0, t - tq)); tq = t; alto = clamp((t - 1.6) / 0.55, 0, 1); if (!subiu && t > 1.6) { subiu = true; gesto(U, 'taca', 40, { ph0: 0, rt: 1 }); gestoFace(U, 'grito'); M.forEach((a, i) => gesto(a, ['fe_ceu', 'fe_dupla', 'fe_soco', 'fe_ceu', 'fe_dupla'][i])); } },
      pos() { tc.visible = true; tc.position.copy(onde()); tc.rotation.set(0, U.model._S.yaw || 0, 0); } };
  }

  /* ---------- Quase gol: quem chutou, a torcida e o técnico ---------- */
  function quase(q) {
    if (!pode('quase') || !q.p.onPitch) return false; begin(); const v = ensureView(q.p), sx = m.tm[q.p.team].dir, U = atleta('eu', v), T = pessoa('tecnico'), Pt = P0().tecnico; U.livre = false; foco = U;
    const x = clamp(U.x * sx, 20, 47) * sx, z = clamp(U.z, -24, 24); U.place(x, z, -sx * 0.35, 1); U.view.calm = true; U.corre([[x, z], [x - sx * 0.6, z + 2.2], [x - sx * 5, z + 4]], { vel: 0.95, ac: 2 }).look([sx * 52, 1, 0]); gesto(U, 'maos_cabeca', 20, { ph0: 0 }); gestoFace(U, 'triste');
    vm.players.filter(eTitular).filter(p => p !== v).forEach((p, i) => { const a = atleta('o' + i, p), L = Math.hypot(p.x - x, p.z - z); a.livre = p.ref.pos === 'GK'; a.perto = L < 9; if (L < 2.4) a.place(x + sx * 4 + i * 0.4, z - 4 - i * 0.3, -sx, 0); p.calm = true; const meu = p.team === v.team; a.corre([a.x - sx * (meu ? 4 : 1), a.z * 0.9], { vel: 1 + (i % 4) * 0.12, espera: (i % 3) * 0.2 }); if (p.ref.pos === 'GK' ? !meu : i % 3 === 0) gesto(a, meu ? 'sad' : 'clap', 20.01); });
    T.place(Pt[0], Pt[1], sx * 0.7, -0.8); para(T, x * 0.5, 0); gesto(T, 'listen', 20); let r = false;
    cena('quase', [{ dur: 3.9, alvo: 'eu', cut: [{ p: 'medio', dur: 2.0 }, { dur: 9, at: [Pt[0] + sx * 2.1, 1.5, Pt[1] - 4.2], look: [Pt[0], 1.42, Pt[1]], fov: 21, to: { at: [Pt[0] + sx * 1.6, 1.5, Pt[1] - 3.9] }, mao: 0.9 }], tick(_, t) { if (!r && t > 1.75) { r = true; gesto(T, 'reclama', 20, { ph0: 0, rt: 1 }); } } }], U); return true;
  }

  let lance = null, forward0 = false;
  const K = { m, vm, ctx, dir, obj, modo, uso, MAXIMO, pode, conta, begin, end, cena, atleta, pessoa, para, resto, cumprimenta, gesto, gestoFace, prende, no, eixoDe, lados, palma, naMao, tarja, limpa, pontos: P0, ensureView, rnd, clamp, distEm, tempoAte, ball, V, userTeam, saldo, GENTE, set foco(a) { foco = a; } };

  /* Entrada em campo: as duas filas saem do túnel */
  function entrance(qual) {
    if (window.Entradas) return window.Entradas.toca(K, ctx, qual);
    begin(); ball.set(0, .11, 0);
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
    dir, pen, entrance: modo === 'todas' ? entrance : () => Promise.resolve(), goal, fim, K,
    owns: v => borrowed.has(v), get foco() { return foco; },
    /* Chamado depois de cada passo do motor; true = começou uma cena. */
    check(forward) {
      forward0 = forward; if (dir.active || forward) { fila = null; return dir.active; }
      const r = m.restart, u = m.userPlayer;
      if (armed && m.restart !== armed.r) { armed.t += 1 / 60; if (!pen.taken) pen.taken = true; if (armed.t > 3.5) { if (pen.scored === null || armed.open) pen.scored = false; armed = null; } }
      if (r && r !== asked && r.kind === 'penalty' && r.ready && u && u.onPitch && !m.userOut && r.team === u.team) return penalty(r);
      if (fila) { const e = fila; fila = null; if (m.phase !== 'goal' && substituicao(e)) return true; }
      if (lance && m.phase === 'deadball' && r && r.kind !== 'penalty' && !r.userTakes) { const q = lance; lance = null; if (m.t - q.t < 6 && quase(q)) return true; }
      return false;
    },
    event(e) {
      if (e.type === 'sub' && (!fila || fila.inId !== (m.userPlayer && m.userPlayer.ref.id) && fila.outId !== (m.userPlayer && m.userPlayer.ref.id))) fila = e;
      if (e.type === 'goal') lance = null; else if (e.type === 'shot' && e.team === userTeam) { const p = m.players.find(q => q.ref.id === e.id); lance = p && e.xg > 0.2 ? { p, t: m.t, xg: e.xg } : null; } else if (e.type === 'post' && lance) lance.xg = 1;
      if (armed && e.type === 'goal' && m.userPlayer && e.id === m.userPlayer.ref.id) { pen.taken = pen.scored = true; armed = null; } },
    update(dt) { mexeToques(dt); dir.update(dt); },
    result: () => (pen.asked || pen.taken ? { ...pen } : null),
    dispose() { dead = true; dir.dispose(); borrowed.clear(); obj.dispose(); for (const k in elenco) elenco[k].model.dispose(); }
  };
}

return { director, mount, forMatch, yieldChance, PLANOS };
})();
if (typeof window !== 'undefined') window.Scenes = Scenes;
if (typeof module !== 'undefined' && module.exports) module.exports = Scenes;
