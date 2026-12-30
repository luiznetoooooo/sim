from ed import troca
troca('js/scenes.js',[
# --- utilidades e biblioteca de planos
("/* ---------- Diretor ---------- */\n", r'''const wrap = a => { a %= 6.28318531; return a > Math.PI ? a - 6.28318531 : a < -Math.PI ? a + 6.28318531 : a; };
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
  rosto: { ang: 30, dist: 6.2, h: 1.55, lookH: 1.52, fov: 15, mola: 0.18, mao: 0.7 },
  medio: { ang: 38, dist: 4.4, h: 1.35, lookH: 1.2, fov: 32, mola: 0.3, mao: 0.9 },
  orbita: { ang: 30, dist: 4.9, h: 1.25, lookH: 1.15, fov: 36, mola: 0.35, mao: 0.8, gira: 13 },
  grua: { ang: 48, dist: 9.5, h: 4.2, lookH: 0.9, fov: 36, mola: 0.8, mao: 0.15, sobe: 0.75, avanca: 0.35 },
  reacao: { ang: 24, dist: 3.8, h: 1.4, lookH: 1.35, fov: 28, mola: 0.4, mao: 0.8, avanca: -0.18 }
};
const CAMPO = { x: 56.1, z: 37.1, s: 90.2 };                          // até onde uma câmera baixa vai sem tocar nas placas

/* ---------- Diretor ---------- */
'''),
("let to = null, turn = null, eyes = null, held = null, vis = true;","let to = null, turn = null, eyes = null, held = null, vis = true, mov = null, encara = null;"),
("v.gph = null; held = null; to = turn = null;","v.gph = null; held = null; to = turn = mov = encara = null;"),
("walk(x, z, vel = 1.5) { to = { x, z, vel }; turn = null; return a; },", r'''walk(x, z, vel = 1.5) { to = { x, z, vel }; turn = mov = null; return a; },
      /* Corrida com peso: acelera, freia e faz curva com inércia.
       * alvo = [[x,z],...] (caminho), [x,z], ou id de ator + slot [frente, direita] para correr ao lado dele. */
      corre(alvo, o = {}) {
        const n = Object.assign({ vel: 5.5, ac: 5, fr: 5.5, curva: 7, espera: 0, slot: null }, o); to = turn = null;
        if (typeof alvo === 'string') n.id = alvo; else if (Array.isArray(alvo[0])) { n.rota = alvo.q ? alvo : trilha(alvo); n.s = o.s || 0; } else n.p = alvo;
        mov = n; return a;
      },
      ritmo(vel, ac) { if (mov) { mov.vel = vel; if (ac) { mov.ac = mov.fr = ac; } } return a; },
      desliza(atrito = 3.6) { mov = { atrito }; return a; },
      encara(t) { encara = t; return a; },                            // corpo virado para um ponto/ator enquanto anda
      get mov() { return mov; }, peso: 1, raio: 0.95, livre: false,
      futuro(t) {
        const s = Math.hypot(v.vx, v.vz); if (mov && mov.atrito) { const k = Math.min(t, s / mov.atrito), d = s * k - mov.atrito * k * k / 2; return [v.x + v.vx / (s || 1) * d, v.z + v.vz / (s || 1) * d]; }
        if (mov && mov.rota) return mov.rota.em(mov.s + mov.vel * t); if (mov && mov.id && actors[mov.id]) return actors[mov.id].futuro(t); return [v.x + v.vx * t, v.z + v.vz * t];
      },'''),
("settle() { if (to)","settle() { mov = null; if (to)"),
("        if (to) {\n          const dx = to.x - v.x","        if (mov) anda(dt);\n        else if (to) {\n          const dx = to.x - v.x"),
("    return (actors[id] = a);\n", r'''    function anda(dt) {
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
        const vd = Math.hypot(dx, dz), e = vd > 0.05 ? wrap(Math.atan2(dz, dx) - h) : 0;
        if (vd < 1.6 && sp < 1.8) { const k = 1 - Math.exp(-dt * 5); v.vx += (dx - v.vx) * k; v.vz += (dz - v.vz) * k; v.x += v.vx * dt; v.z += v.vz * dt; vira(dt, vd); return; }
        h += clamp(e * (1 - Math.exp(-dt * 9)), -mov.curva / Math.max(sp, 1.2) * dt, mov.curva / Math.max(sp, 1.2) * dt);
        const alvo = Math.abs(e) > 1.1 ? vd * 0.45 : vd; sp += clamp(alvo - sp, -mov.fr * dt, mov.ac * dt);
      }
      v.vx = Math.cos(h) * sp; v.vz = Math.sin(h) * sp; v.x += v.vx * dt; v.z += v.vz * dt; vira(dt, sp);
    }
    function vira(dt, sp) {
      let g = null; if (encara) { const t = typeof encara === 'string' ? actors[encara] && [actors[encara].x, actors[encara].z] : encara; if (t) g = Math.atan2(t[1] - v.z, t[0] - v.x); } else if (sp > 0.35 && Math.hypot(v.vx, v.vz) > 0.3) g = Math.atan2(v.vz, v.vx);
      if (g != null) { const h = Math.atan2(v.fz, v.fx), e = wrap(g - h), k = h + clamp(e * (1 - Math.exp(-dt * 10)), -7 * dt, 7 * dt); v.fx = Math.cos(k); v.fz = Math.sin(k); }
      if (!a.livre) { v.x = clamp(v.x, -55.4, 55.4); v.z = clamp(v.z, -36.4, 36.4); if (Math.abs(v.x) > 52 && Math.abs(v.z) < 4.4) v.x = Math.sign(v.x) * 52; }
    }
    return (actors[id] = a);
'''),
("dispose() { delete actors[id]; v.closeup = false; if (own) model.dispose(); else if (model.face) model.face({ talk: null }); }","dispose() { delete actors[id]; v.closeup = false; if (own) model.dispose(); else if (model.face) model.face({ talk: null, mood: undefined }); }"),
("a.view.closeup = poucos;","a.view.closeup = poucos || !!a.perto;"),
# --- sequência de planos
("  // boca: só mexe em quem está com a legenda", r'''  /* ---------- Sequência de planos (dir.cut) ---------- */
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
    for (const k in actors) { const a = actors[k]; if (Math.hypot(a.x - x, a.z - z) < 0.62 && y < 2.2) a.model.root.visible = false; }
  }
  // boca: só mexe em quem está com a legenda'''),
("r.b = b; r.t = 0; if (b.cam) r.cam = Object.assign({}, b.cam);","r.b = b; r.t = 0; if (b.cam) { r.cam = Object.assign({}, b.cam); reel = null; } if (b.cut) dir.cut(b.cut, b.alvo);"),
("const r = run; run = null; ui.classList.remove('on');","const r = run; run = reel = null; ui.classList.remove('on');"),
("  const dir = {\n    actors, actor, ui, tap, choose,\n", r'''  const dir = {
    actors, actor, ui, tap, choose, foco: V(0, 1, 0),
    /* Sequência de planos sobre um alvo (id, [ids]). Item: nome de PLANOS ou {p, dur, alvo, ...ajustes} ou plano fixo {at, look, fov, to, dur}. */
    cut(lista, alvo, o = {}) { reel = { lista: lista.map(k => (typeof k === 'string' ? { p: k } : k)).map(k => Object.assign({ dur: 2 }, PLANOS[k.p] || (k.at ? {} : PLANOS.medio), k)), i: -1, alvo, lado: o.lado || 0, livre: true, ph: 0 }; troca(); quadro(0); return dir; },
    /* Acento do movimento (troca de gesto, salto, abraço): bom momento para cortar. forte = corta já. */
    marca(forte) { if (reel) reel.marca = Math.max(reel.marca, forte ? 2 : 1); },
    get plano() { return reel && reel.p; },
'''),
("      if (run) shoot(run.cam, run.ct, run.cd);          // antes","      if (run && reel) tempo(dt); else if (run) shoot(run.cam, run.ct, run.cd);          // antes"),
("for (const k in actors) actors[k].update(dt);\n      if (run) shoot(run.cam, run.ct, run.cd);","for (const k in actors) actors[k].update(dt);\n      if (run && reel) quadro(dt); else if (run) shoot(run.cam, run.ct, run.cd);"),
("return { director, mount, forMatch, yieldChance };","return { director, mount, forMatch, yieldChance, PLANOS };"),
])
