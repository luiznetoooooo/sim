/* Scenes2: cenas de tensão (confusão depois da falta, cartão) e a camisa para a torcida.
 * Scenes2.junta(cenas, ctx) embrulha o objeto de Scenes.forMatch e tem a mesma API. Scenes2.corpo prende as mãos a pontos do mundo. */
const Scenes2 = (() => {
'use strict';
const RAD = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const rnd = a => a[Math.floor(Math.random() * a.length)], first = n => String(n || '').trim().split(' ')[0];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- Corpo: tronco, cabeça e mãos por cima do clipe ----------
 * p.jeito = {tronco: [graus frente, giro, lado], cabeca: [idem]}
 * p.maos = {L: {p: () => Vector3 do mundo, n: palma (direção do mundo), d: dedos, cot: cotovelo no corpo [esq, cima, frente], v: rapidez}, R: ...}
 * ou {j: junta, o: [esq, cima, frente] a partir dela, n, d no mesmo eixo}: alvo que acompanha o corpo sem atraso de quadro. */
const Gq = Array.from({ length: 14 }, () => new THREE.Quaternion()), Gp = Array.from({ length: 14 }, () => new THREE.Vector3()), CAD = [0, 1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13];
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), EX = V3(1, 0, 0), EY = V3(0, 1, 0), EZ = V3(0, 0, 1);
const base = (out, a, b) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return out.makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)); };
const giro = (a, b, a0, b0) => { base(m1, a, b); base(m2, a0, b0); return new THREE.Quaternion().setFromRotationMatrix(m1.multiply(m2.transpose())); };
function pre(q, j, ax, ang) { const k = j * 4; q1.setFromAxisAngle(ax, ang * RAD); q2.set(q[k], q[k + 1], q[k + 2], q[k + 3]); q2.premultiply(q1); q[k] = q2.x; q[k + 1] = q2.y; q[k + 2] = q2.z; q[k + 3] = q2.w; }
function solta(q, j, pai, g, w) { // osso local que dá o giro global g, misturado ao clipe
  const k = j * 4, r = pai.clone().invert().multiply(g); q2.set(q[k], q[k + 1], q[k + 2], q[k + 3]).slerp(r, w); q[k] = q2.x; q[k + 1] = q2.y; q[k + 2] = q2.z; q[k + 3] = q2.w;
}
function corpo(p, S, L, P, J, par, clav, eixo, dt) {
  const q = P.q, T = p.jeito || {}, a = S.jt || (S.jt = [0, 0, 0, 0, 0, 0]), alvo = (T.tronco || [0, 0, 0]).concat(T.cabeca || [0, 0, 0]), kt = 1 - Math.exp(-dt * 7);
  for (let i = 0; i < 6; i++) a[i] += ((alvo[i] || 0) - a[i]) * kt;
  for (const j of [1, 2, 3]) { pre(q, j, EX, a[0] / 3); pre(q, j, EY, a[1] / 3); pre(q, j, EZ, a[2] / 3); }
  for (const j of [4, 5]) { pre(q, j, EX, a[3] / 2); pre(q, j, EY, a[4] / 2); pre(q, j, EZ, a[5] / 2); }
  const W = S.mw || (S.mw = [{ w: 0 }, { w: 0 }]), M = S.palmas && p.maos ? { L: S.palmas.L || p.maos.L, R: p.maos.R } : p.maos || S.palmas || {}, yaw = S.yaw, c = Math.cos(yaw), s = Math.sin(yaw), hw = L.height * L.width;
  let vivo = false;
  [M.L, M.R].forEach((t, i) => {
    const o = W[i]; o.w += ((t ? 1 : 0) - o.w) * (1 - Math.exp(-dt * (t && t.v || 8))); if (t && o.w > 0.995) o.w = 1; if (o.w < 0.01) return; vivo = true; if (!t || t.j != null) return;
    const w = t.p(), dx = w.x - p.x, dz = w.z - p.z, dir = v => (v ? V3((v.x * c - v.z * s), v.y, (v.x * s + v.z * c)).normalize() : null);
    o.t = V3((dx * c - dz * s) / hw, (w.y - (p.alt || 0)) / L.height, (dx * s + dz * c) / hw); o.n = dir(typeof t.n === 'function' ? t.n() : t.n); o.d = dir(typeof t.d === 'function' ? t.d() : t.d); o.cot = t.cot;
  });
  if (!vivo) { if (!p.maos && !S.palmas && !p.jeito && a.every(x => Math.abs(x) < 0.05)) S.mw = S.jt = null; return; }
  for (const j of CAD) {
    const k = j * 4, g = Gq[j].set(q[k], q[k + 1], q[k + 2], q[k + 3]), b = par[j]; if (j === 6 || j === 10) g.premultiply(q1.setFromAxisAngle(EZ, j === 6 ? -clav : clav));
    if (b < 0) { Gp[j].set(P.h[0], J[0][1] + P.h[1], J[0][2] + P.h[2]); continue; }
    g.premultiply(Gq[b]); Gp[j].set(J[j][0] - J[b][0], J[j][1] - J[b][1], J[j][2] - J[b][2]).applyQuaternion(Gq[b]).add(Gp[b]);
  }
  [M.L, M.R].forEach((t, i) => { if (!t || t.j == null || W[i].w < 0.01) return; const o = W[i], g = Gq[t.j], k = v => (v ? V3(v[0], v[1], v[2]).applyQuaternion(g).normalize() : null); o.t = V3(t.o[0], t.o[1], t.o[2]).applyQuaternion(g).add(Gp[t.j]); o.n = k(t.n); o.d = k(t.d); o.cot = t.cot; });      // alvo preso a uma junta do próprio corpo (a.j, deslocamento o)
  for (let i = 0; i < 2; i++) {
    const o = W[i]; if (o.w < 0.01 || !o.t) continue; const A = i ? 11 : 7, sg = i ? -1 : 1, B = j => V3(J[j][0], J[j][1], J[j][2]), u0 = B(A + 1).sub(B(A)), f0 = B(A + 2).sub(B(A + 1)), L1 = u0.length(), L2 = f0.length(), h0 = V3().crossVectors(u0, f0).normalize(), O = Gp[A];
    const Y0 = eixo[i][0], N0 = eixo[i][1]; let n = o.n, d = o.d;
    if (n) { if (!d) d = o.t.clone().sub(O); d = d.clone().addScaledVector(n, -d.dot(n)).normalize(); }
    const pulso = o.t.clone(); if (n) pulso.addScaledVector(d, -0.085).addScaledVector(n, -0.02); else pulso.addScaledVector(o.t.clone().sub(O).normalize(), -0.08);
    const R = pulso.clone().sub(O), D = clamp(R.length(), 0.16, L1 + L2 - 0.003); R.normalize();
    const cot = o.cot || [0.55, -0.75, -0.35], pole = V3(cot[0] * sg, cot[1], cot[2]); pole.addScaledVector(R, -pole.dot(R)).normalize();
    const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca), u = R.clone().multiplyScalar(ca).addScaledVector(pole, sa), f = R.clone().multiplyScalar(D).addScaledVector(u, -L1).normalize(), h = V3().crossVectors(pole, R).normalize();
    const gu = giro(u, h, u0, h0); let gf = giro(f, h, f0, h0), gh = null;
    if (n) { // a mão manda; o antebraço divide a torção
      gh = giro(d, n, Y0, N0); const x = N0.clone().applyQuaternion(gf), y = n.clone(); x.addScaledVector(f, -x.dot(f)).normalize(); y.addScaledVector(f, -y.dot(f)); if (y.length() > 0.25) { y.normalize(); const tw = Math.atan2(V3().crossVectors(x, y).dot(f), x.dot(y)); gf = q1.setFromAxisAngle(f, clamp(tw, -1.9, 1.9) * 0.62).clone().multiply(gf); }
    }
    const w = sm(o.w), cl = Gq[A - 1]; solta(q, A, cl, gu, w); const gu2 = cl.clone().multiply(new THREE.Quaternion(q[A * 4], q[A * 4 + 1], q[A * 4 + 2], q[A * 4 + 3])); solta(q, A + 1, gu2, gf, w);
    if (gh) { const gf2 = gu2.multiply(new THREE.Quaternion(q[A * 4 + 4], q[A * 4 + 5], q[A * 4 + 6], q[A * 4 + 7])); solta(q, A + 2, gf2, gh, w); }
  }
}

/* ---------- Passo: o ator anda para qualquer lado olhando para onde a cena manda ---------- */
function anda(a, o) {
  const g = a.g || (a.g = { x: a.x, z: a.z, vel: 1.4, ac: 5, olha: null, gira: 8, solto: 0 }); Object.assign(g, o);
  a.guia = (dt, v) => {
    if (dt <= 0) return; const pt = typeof g.alvo === 'function' ? g.alvo() : null; if (pt) { g.x = pt[0]; g.z = pt[1]; }
    if (g.solto > 0) { g.solto -= dt; const s = Math.hypot(v.vx, v.vz), k = Math.max(0, s - g.freia * dt) / (s || 1); v.vx *= k; v.vz *= k; if (g.solto <= 0 && !pt) { g.x = v.x; g.z = v.z; } }
    else {
      let dx = g.x - v.x, dz = g.z - v.z; const d = Math.hypot(dx, dz), s = d < 0.025 ? 0 : Math.min(g.vel, Math.sqrt(2 * g.ac * 0.7 * d), d * 6); dx = d ? dx / d * s : 0; dz = d ? dz / d * s : 0;
      const ex = dx - v.vx, ez = dz - v.vz, e = Math.hypot(ex, ez), m = Math.min(1, g.ac * dt / (e || 1)); v.vx += ex * m; v.vz += ez * m;
    }
    v.x += v.vx * dt; v.z += v.vz * dt;
    let t = typeof g.olha === 'function' ? g.olha() : g.olha; if (!t && Math.hypot(v.vx, v.vz) > 0.4) t = [v.x + v.vx, v.z + v.vz];
    if (t) { const h = Math.atan2(v.fz, v.fx), w = Math.atan2(t[1] - v.z, t[0] - v.x) - h, e = Math.atan2(Math.sin(w), Math.cos(w)), k = h + clamp(e * (1 - Math.exp(-dt * g.gira)), -6 * dt, 6 * dt); v.fx = Math.cos(k); v.fz = Math.sin(k); }
  };
  return a;
}
const empurrao = (a, vx, vz, t, freia) => { const g = a.g; a.view.vx = vx; a.view.vz = vz; g.solto = t; g.freia = freia; g.alvo = null; };
const jt = (a, j, off) => a.model.joint(j, null, off);
const longe = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function cartaoMesh() {
  const g = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.108, 0.0016), new THREE.MeshStandardMaterial({ color: 0xffd21a, roughness: 0.45, emissive: 0xffd21a, emissiveIntensity: 0.12 })); g.visible = false;
  g.cor = r => { const c = r ? 0xd3121f : 0xffd21a; g.material.color.set(c); g.material.emissiveIntensity = r ? 0 : 0.05; if (r) g.material.color.setRGB(0.5, 0.002, 0.008); g.material.emissive.copy(g.material.color); }; return g;
}

/* Camiseta térmica: a mesma malha do uniforme, encolhida rente ao corpo. */
function justa(T) {
  const n = T.meshes[0].geometry.attributes.normal, sm = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  for (const m of T.meshes) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.abs(p.getX(i)) < .26 ? .02 * sm(.86, 1, y) * (1 - sm(1.36, 1.44, y)) : 0; if (k) p.setXYZ(i, p.getX(i) - n.getX(i) * k, y - n.getY(i) * k, p.getZ(i) - n.getZ(i) * k); } p.needsUpdate = true; }
}
/* Camisa de pano: pontos ligados (Verlet), presa pela gola na mão e solta no arremesso. */
function tecido(kit, ref) {
  const NX = 17, NY = 13, E = 0.055, N = [], id = {}, tem = (i, j) => (j < 4 ? !(i < 1 && j > 2 || i > 15 && j > 2) : i > 3 && i < 13) && !(j === 0 && i > 6 && i < 10), L = [], ix = [], uv = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if (tem(i, j)) { id[i + '_' + j] = N.length; N.push({ x: (i - 8) * E, y: -j * E - (j < 4 ? Math.max(0, Math.abs(i - 8) - 3) * 0.02 : 0), z: 0 }); uv.push(i / (NX - 1), 1 - j / (NY - 1)); }
  const n = N.length, p = new Float32Array(n * 3), o = new Float32Array(n * 3), liga = (a, b, k) => { if (a == null || b == null) return; L.push([a, b, Math.hypot(N[a].x - N[b].x, N[a].y - N[b].y), k]); }, g = (i, j) => id[i + '_' + j];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = g(i, j); if (a == null) continue; liga(a, g(i + 1, j), 1); liga(a, g(i, j + 1), 1); liga(a, g(i + 1, j + 1), 0.5); liga(a, g(i - 1, j + 1), 0.5); liga(a, g(i + 2, j), 0.12); liga(a, g(i, j + 2), 0.12); const b = g(i + 1, j), c = g(i, j + 1), d = g(i + 1, j + 1); if (b != null && c != null && d != null) ix.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  const pinta = costas => { // estampa simples: cores, faixas, número e nome
    const c = document.createElement('canvas'); c.width = 512; c.height = 416; const x = c.getContext('2d'), a = kit.shirt || '#c8102e', b = kit.shirt2 || a, pt = kit.pattern; x.fillStyle = a; x.fillRect(0, 0, 512, 416); x.fillStyle = b;
    if (pt === 'stripes') for (let i = 0; i < 9; i++) x.fillRect(i * 60 + 16, 0, 30, 416); if (pt === 'hoops') for (let i = 0; i < 5; i++) x.fillRect(0, i * 90 + 30, 512, 45); if (pt === 'half') x.fillRect(256, 0, 256, 416); if (pt === 'sleeves') { x.fillRect(0, 0, 118, 416); x.fillRect(394, 0, 118, 416); } if (pt === 'sash') { x.beginPath(); x.moveTo(110, 40); x.lineTo(190, 0); x.lineTo(410, 380); x.lineTo(330, 416); x.fill(); }
    x.fillRect(0, 100, 30, 26); x.fillRect(482, 100, 30, 26); x.fillStyle = kit.num || '#fff'; x.textAlign = 'center'; if (costas) { x.save(); x.translate(512, 0); x.scale(-1, 1); x.font = '900 40px "Arial Narrow",Arial,sans-serif'; x.fillText(String(ref.shirtName || ref.name || '').split(' ').pop().toUpperCase(), 256, 92, 200); x.font = '900 190px "Arial Narrow",Arial,sans-serif'; x.fillText(String(ref.num || ''), 256, 272, 210); x.restore(); } else { x.font = '900 60px "Arial Narrow",Arial,sans-serif'; x.fillText(String(ref.num || ''), 256, 170); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  };
  const mt = [0, 1].map(k => new THREE.MeshStandardMaterial({ map: pinta(k), roughness: 0.85, side: k ? THREE.BackSide : THREE.FrontSide })), obj = new THREE.Group(); mt.forEach(k => { const q = new THREE.Mesh(geo, k); q.frustumCulled = false; q.castShadow = true; obj.add(q); });
  const pega = [g(6, 0), g(6, 1), g(5, 0)]; let T = 0, solto = false;
  const passo = (dt, mao) => {
    if (!dt) return; const h = dt / 3;
    for (let s = 0; s < 3; s++) {
      T += h; const arr = Math.exp(-h * (solto ? 0.75 : 1.6));
      for (let i = 0; i < n; i++) { const k = i * 3, w = 4.5 * h * h * Math.sin(T * 9 + N[i].y * 14 + N[i].x * 9); for (let c = 0; c < 3; c++) { const v = (p[k + c] - o[k + c]) * arr; o[k + c] = p[k + c]; p[k + c] += v + (c === 1 ? -9.8 * h * h * (solto ? 0.75 : 1) : 0) + w * (c === 1 ? 0.3 : 1); } }
      for (let it = 0; it < 7; it++) { if (mao) for (const i of pega) { p[i * 3] = mao.x; p[i * 3 + 1] = mao.y; p[i * 3 + 2] = mao.z; } for (const [a, b, d, r] of L) { const A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], q = Math.sqrt(x * x + y * y + z * z) || 1e-5, f = (q - d) / q * 0.5 * r; p[A] += x * f; p[A + 1] += y * f; p[A + 2] += z * f; p[B] -= x * f; p[B + 1] -= y * f; p[B + 2] -= z * f; } }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return { obj, passo, poe(v) { for (let i = 0; i < n; i++) { p[i * 3] = o[i * 3] = v.x + N[i].x * 0.5; p[i * 3 + 1] = o[i * 3 + 1] = v.y + N[i].y; p[i * 3 + 2] = o[i * 3 + 2] = v.z + Math.sin(i * 1.7) * 0.05; } },
    solta(x, y, z) { solto = true; const h = 1 / 180; for (let i = 0; i < n; i++) { const k = i * 3, c = [x, y, z]; for (let j = 0; j < 3; j++) { const v = (p[k + j] - o[k + j]) / h * 0.25; o[k + j] = p[k + j] - (c[j] * (0.93 + 0.14 * Math.random()) + clamp(v, -2.5, 2.5)) * h; } } },
    fim() { if (obj.parent) obj.parent.remove(obj); geo.dispose(); mt.forEach(k => { k.map.dispose(); k.dispose(); }); } };
}

/* ---------- Cenas da partida ---------- */
function junta(C0, ctx) {
  if (!C0) return C0;
  const { m, vm, scene, camera, host, hud, director: D, ensureView, ensureModel, toPlay, juiz, som } = ctx;
  const dir = Scenes.director({ scene, camera, host }), meus = new Set(); ctx.tecido = tecido;
  let ativa = false, foco = null, morto = false, falta = null, card = null, cartao = null, rel = null, feita = false, visto = null;      // visto: reinício que já teve cena
  const usa = (id, v) => { const a = dir.actor(id, { view: v, model: ensureModel(v) }); meus.add(v); v.act = v.act ? { ...v.act } : null; v.gph = null; return a; };
  function abre() { ativa = true; D.kind = 'cena'; D.t = 0; hud.releaseAll(); hud.setCinema('cena'); }
  function fecha(depois) {
    foco = null; if (morto) return; ativa = false;
    for (const v of meus) { delete v.maos; delete v.jeito; delete v.dedos; } for (const k in dir.actors) { dir.actors[k].guia = null; }
    if (juiz) { delete juiz.view.maos; delete juiz.view.jeito; juiz.view.act = null; juiz.view.vx = juiz.view.vz = 0; } if (cartao) cartao.visible = false;
    dir.clear(); meus.clear(); ctx.resync(); hud.wipe(); (depois || toPlay)();
  }
  function arbitro(x, z, fx, fz) { if (!juiz || !juiz.model) return null; const a = dir.actor('juiz', { view: juiz.view, model: juiz.model }); a.place(x, z, fx, fz); anda(a, { x, z }); a.livre = true; if (!cartao) { cartao = cartaoMesh(); scene.add(cartao); } return a; }
  const V = new THREE.Vector3();
  function seguraCartao(j) { // cartão entre os dedos da mão direita, virado para quem leva
    const h = j.model.bone('handR', V), e = jt(j, 12), dx = h.x - e.x, dy = h.y - e.y, dz = h.z - e.z, l = Math.hypot(dx, dy, dz) || 1; cartao.position.set(h.x + dx / l * 0.085, h.y + dy / l * 0.085, h.z + dz / l * 0.085); cartao.rotation.set(0, Math.atan2(j.view.fx, j.view.fz), 0);
  }

  /* Juiz ergue o cartão para `quem`. novo = o cartão ainda não está no motor; dois = segundo amarelo, vira vermelho. */
  function erguer(J, quem, o, tick0) {
    const red = o.red && !o.dois;
    return { dur: o.dois ? 3.4 : o.dur || 1.75, run() {
      const s = quem.x - J.x, c = quem.z - J.z, l = Math.hypot(s, c) || 1, ux = s / l, uz = c / l; if (o.novo) Engine.advertir(m, quem.view.src || quem.view); J.verm = false; cartao.cor(red); cartao.visible = false; J.view.maos = null;
      anda(J, { alvo: null, x: quem.x - ux * 1.3, z: quem.z - uz * 1.3, vel: 1.9, ac: 7, olha: () => [quem.x, quem.z] }); J.act('jz_cartao', 1.45); J.view.act.t = 0.12; J.look(quem.id); quem.look('juiz'); quem.act('br_reclama', 30); quem.view.maos = quem.view.dedos = null; quem.perto = J.perto = true;
      if (quem.g) anda(quem, { alvo: null, x: quem.x, z: quem.z, olha: () => [J.x, J.z] }); quem.model.face({ mood: 'triste' }); J.model.face({ mood: null });
      const w = o.lado || 1; dir.cut([{ at: [quem.x + ux * 0.95 - uz * w * 0.72, 1.32, quem.z + uz * 0.95 + ux * w * 0.72], look: [quem.x - ux * 1.3, 1.72, quem.z - uz * 1.3], fov: 37, mao: 0.8, to: { fov: 33 }, dur: 9 }], 'juiz');
    }, tick(d, t) {
      if (tick0) tick0(d, t); const f = J.view.act && /^jz_(cartao|vermelho)$/.test(J.view.act.name) ? J.view.act.t / J.view.act.dur : 1; if (!J.view.act) J.hold(J.verm ? 'jz_vermelho' : 'jz_cartao', 1);
      cartao.visible = J.verm ? f > 0.46 : f > 0.36; if (cartao.visible) seguraCartao(J);
      if (o.dois && t > 1.5 && !J.verm) { J.verm = true; cartao.cor(true); J.act('jz_vermelho', 1.3); }
    } };
  }

  /* ---------- Confusão ----------
   * v = quem sofreu a falta, a = quem fez. O empurrão sai de quem perde a cabeça; os companheiros separam e o juiz decide. */
  function briga(f, forca) {
    const u = m.userPlayer, pv = ensureView(f.on), pa = ensureView(f.por), eu = f.on === u ? 'v' : f.por === u ? 'a' : null;
    feita = true; abre();
    const VV = usa('v', pv), A = usa('a', pa); foco = VV; VV.perto = A.perto = true;
    const ox = clamp(pv.x, -46, 46), oz = clamp(pv.z, -28, 28); let ex = pa.x - pv.x, ez = pa.z - pv.z, l = Math.hypot(ex, ez); if (l < 0.3) { ex = pv.fx; ez = pv.fz; l = Math.hypot(ex, ez) || 1; } ex /= l; ez /= l;
    // câmera do lado de dentro do campo, com a arquibancada mais perto ao fundo
    const lado = (-ez * -ox * 0.6 + ex * -oz) >= 0 ? 1 : -1, kx = -ez * lado, kz = ex * lado, P = (s, c) => [ox + ex * s + kx * c, oz + ez * s + kz * c], corta = (L, quem_, s = 1) => dir.cut(L.map(k => ({ fixo: 1, ...k })), quem_, { lado: lado * s }), em = (a, s, c, o) => { const p = P(s, c); return anda(a, { alvo: null, x: p[0], z: p[1], ...o }); };
    const D0 = 2.7, aV = () => [VV.x, VV.z], aA = () => [A.x, A.z], meio = () => [(VV.x + A.x) / 2, (VV.z + A.z) / 2];
    VV.place(ox, oz, ex, ez); A.place(...P(D0, 0), ex * 0.6 + kx * 0.8, ez * 0.6 + kz * 0.8); VV.act('fall', 1.4); for (let i = 0; i < 6; i++) { VV.view.act.t = 1.38; VV.model.update(VV.view, { phase: 'cena', ball: { x: A.x, y: 1, z: A.z } }, 0.1, camera); }
    em(VV, 0, 0, { olha: aA, gira: 4 }); em(A, D0 + 0.5, 0, { vel: 0.9, olha: aV }); A.act('br_nada', 30); VV.look('a'); A.look('v');
    // companheiros: um de cada time separa, os outros cercam do lado de lá da câmera
    const cand = vm.players.filter(p => p !== pv && p !== pa && p.onPitch !== false), time = t => cand.filter(p => p.team === t && p.ref.pos !== 'GK').sort((x, y) => Math.hypot(x.x - ox, x.z - oz) - (x === vm.userPlayer ? 60 : 0) - Math.hypot(y.x - ox, y.z - oz) + (y === vm.userPlayer ? 60 : 0));
    const tv = time(pv.team), ta = time(pa.team), S1 = tv[0] && usa('s1', tv[0]), S2 = ta[0] && usa('s2', ta[0]);
    if (S1) { S1.place(...P(-6.2, -2.2), ex, ez); S1.perto = true; em(S1, -5, -2, { vel: 1.4, olha: aV }); } if (S2) { S2.place(...P(D0 / 2 + 1.5, -7.5), -kx, -kz); S2.perto = true; em(S2, D0 / 2 + 1.2, -6.4, { vel: 1.4, olha: aA }); }
    const roda = []; [[tv[1], -3.6, -7, -1.7, -2.1], [ta[1], D0 + 3.4, -7.5, D0 + 1.7, -2], [tv[2], -6.6, -4.4, -2.7, -1.2], [ta[2], D0 + 6, -5, D0 + 2.9, -0.9], [tv[3], 0, -10, 0, -3.4], [ta[3], D0 + 1, -10.5, D0 - 0.4, -3.8]].forEach(([p, s, c, s2, c2], i) => { if (!p) return; const a = usa('r' + i, p); a.view.act = null; a.place(...P(s, c), ex, ez); a.vai = 0.5 + i * 0.4; a.fim = [s2, c2]; em(a, s, c, { olha: meio }); a.look('v'); roda.push(a); });
    cand.forEach((p, i) => { if (meus.has(p)) return; const a = usa('l' + i, p), h = Math.atan2(p.z - oz, p.x - ox), d = Math.hypot(p.z - oz, p.x - ox); a.view.act = null; if (d < 12) a.place(clamp(ox - kx * 13 + ex * (i - 5) * 2.2, -51, 51), clamp(oz - kz * 13 + ez * (i - 5) * 2.2, -33, 33), kx, kz); anda(a, { x: lerp(a.x, ox, p.ref.pos === 'GK' ? 0 : 0.12), z: lerp(a.z, oz, p.ref.pos === 'GK' ? 0 : 0.12), vel: 1 + (i % 3) * 0.3, olha: [ox, oz] }); });
    const J = arbitro(...P(D0 / 2 - 1.2, -9.5), kx, kz); if (J) { J.perto = true; J.look('v'); em(J, D0 / 2 - 1, -7, { vel: 1.6, olha: meio }); }
    { const b = P(-1.1, 1.3); ctx.ball.set(b[0], 0.11, b[1]); }

    const ja = !!(eu && u.card === 'yellow'), risco = ja ? 0.3 : 0.42, outro = first((eu === 'v' ? pa : pv).ref.name);
    let passo = 0, T = 0, t0 = 0, dist = 0.62, quem = null, bate = null, leva = false, feito = 0;
    const daFalta = card && card.p === f.por ? card : null; card = null;
    const testa = a => jt(a, 5, [0, 0.07, 0.085]), palma = (de, em_, s, y = 0, x = 0.085) => ({ p: () => jt(em_, 3, [s * x, y, 0.135]), n: () => V3(em_.x - de.x, 0, em_.z - de.z).normalize(), d: V3(0, 1, 0), cot: [0.5, -0.8, -0.1], v: 16 });
    const braco = (em_, sd) => { const j = sd > 0 ? 7 : 11, c = () => jt(em_, j, [sd * 0.08, -0.09, 0]); return { p: () => jt(em_, j, [sd * 0.122, -0.052, 0]), n: () => c().sub(jt(em_, j, [sd * 0.122, -0.052, 0])).normalize(), d: () => V3(em_.view.fx, -0.2, em_.view.fz), cot: [0.7, -0.6, -0.3], v: 9 }; };

    const tick = (_, tb) => {
      const dt = clamp(tb - t0, 0, 0.1); t0 = tb; T += dt;
      if (passo >= 2 && passo < 9) roda.forEach((a, i) => { if (a.vai != null && (a.vai -= dt) <= 0) { a.vai = null; em(a, a.fim[0], a.fim[1], { vel: 3.8 - (i % 3) * 0.5, ac: 4 }); a.ges = 1.3 + i * 0.22; } else if (a.ges && (a.ges -= dt) <= 0) { a.ges = 0; a.act(['br_calma', 'br_nada', 'br_xinga'][i % 3], 30); a.view.act.ph0 = i * 0.21; } });
      if (passo === 3) { // testa com testa: a distância sai da posição real das cabeças
        const a = testa(A), b = testa(VV), x = (a.x - b.x) * ex + (a.z - b.z) * ez, e = b.y - a.y; dist = clamp(dist - (x - 0.012) * Math.min(1, dt * (x < 0 ? 12 : 4)), 0.45, 1.1); VV.view.jeito.cabeca = [clamp(e * 110, -8, 16), 0, 5]; A.view.jeito.cabeca = [clamp(-e * 110, -8, 16), 0, 5];
      }
      if (passo === 5) {
        const s = quem === VV ? 1 : -1;
        if (feito === 0 && tb > 0.17) { feito = 1; quem.view.maos = { L: palma(quem, bate, -1), R: palma(quem, bate, 1) }; }
        if (feito === 1 && tb > 0.35) { feito = 2; bate.act('br_tranco', 1.05); bate.model.face({ mood: 'grito' }); empurrao(bate, ex * s * 3.5, ez * s * 3.5, 0.66, 4.4); bate.look(quem.id); }
        if (feito === 2 && tb > 0.5) { feito = 3; quem.view.maos = null; }
        if (feito === 3 && tb > 0.98) { feito = 4; separa(); }
      }
    };
    const zera = () => { t0 = 0; };
    // quem chega: S1 abraça V por trás e puxa pelo braço; S2 entra no meio e empurra A para trás com as mãos no peito
    function corre1() {
      if (S1) em(S1, 0, 0, { alvo: () => [VV.x - VV.view.fx * 0.62 + kx * -0.25, VV.z - VV.view.fz * 0.62 + kz * -0.25], vel: 5, ac: 5, olha: aA }); if (S2) em(S2, D0 / 2 + 0.6, -2.3, { vel: 4.6, ac: 5, olha: aA }); if (J) em(J, D0 / 2 - 1.1, -3.2, { vel: 4, ac: 4, olha: meio });
    }
    function separa() {
      passo = 6; const sv = (VV.x - ox) * ex + (VV.z - oz) * ez, sa = (A.x - ox) * ex + (A.z - oz) * ez; quem.view.dedos = null;
      em(VV, sv - 1.25, 0.1, { vel: 0.62, ac: 2.5, olha: aA }); em(A, sa + 1.3, 0.1, { vel: 0.66, ac: 2.5, olha: aV }); VV.look('a'); A.look('v');
      VV.act('br_puxa', 30); A.act(quem === A ? 'br_puxa' : 'br_xinga', 30); A.view.act.ph0 = 0.4; VV.model.face({ mood: 'grito' }); A.model.face({ mood: 'grito' });
      if (S1) { S1.act('br_segura', 30); anda(S1, { alvo: () => [VV.x - VV.view.fx * 0.4 - VV.view.fz * 0.07, VV.z - VV.view.fz * 0.4 + VV.view.fx * 0.07], vel: 3, ac: 14, olha: () => [VV.x + VV.view.fx * 3, VV.z + VV.view.fz * 3] }); S1.look('a'); S1.view.maos = { R: { p: () => jt(VV, 3, [-0.03, -0.05, 0.14]), n: () => V3(-VV.view.fx, 0, -VV.view.fz), d: () => V3(-VV.view.fz * -1, 0.25, VV.view.fx * -1), cot: [0.9, -0.35, 0.1], v: 7 }, L: braco(VV, 1) }; }
      if (S2) { S2.act('br_contem', 30); anda(S2, { alvo: () => [A.x + A.view.fx * 0.64, A.z + A.view.fz * 0.64], vel: 4, ac: 12, olha: aA }); S2.look('a'); S2.view.maos = { L: palma(S2, A, -1, 0.02, 0.1), R: palma(S2, A, 1, 0.02, 0.1) }; }
      if (J) { em(J, (sv + sa) / 2 - 0.25, -0.75, { vel: 3.2, ac: 5, olha: () => [J.x + kx, J.z + kz] }); J.act('jz_apito', 0.95); J.apito = 0.95; if (som) som('apito'); }
    }

    const levanta = { dur: 1.3, tick, run() { zera(); passo = 1; const c = P(D0 + 1.9, 1.2); dir.cut([{ at: [c[0], 1.05, c[1]], look: [ox, 0.75, oz], fov: 33, mao: 1, to: { look: [ox, 1.35, oz] }, dur: 3 }], 'v'); VV.act('br_levanta', 1.2); A.act('br_nada', 30); } };
    const pergunta = eu && { tick, run() {
      zera(); passo = 1; VV.act('br_xinga', 30); A.act('br_nada', 30);
      if (eu === 'a') { anda(VV, { alvo: () => [A.x - ex * 1.1, A.z - ez * 1.1], vel: 1.9, ac: 5 }); corta([{ p: 'medio', ang: 64, dist: 4.4, fov: 27, avanca: -0.16, dur: 9 }], ['v', 'a']); }
      else { em(VV, 0.5, 0, { vel: 0.8 }); corta([{ p: 'medio', ang: 40, dist: 3.9, h: 1.5, lookH: 1.45, fov: 22, avanca: -0.14, dur: 9 }], 'v'); }
    }, ask: { title: eu === 'v' ? `Falta dura de ${outro}` : `${outro} veio tirar satisfação`, options: [{ id: 'encarar', text: 'Encarar', sub: ja ? 'Você já tem amarelo: outro expulsa' : 'A torcida gosta, mas pode dar amarelo' }, { id: 'deixar', text: 'Deixar para lá', sub: 'O técnico aprova' }], auto: 4, def: 'deixar' } };

    // sem confusão: o usuário se afasta de mãos erguidas, o colega chega e segue o jogo
    const calmo = () => {
      rel = { papel: eu === 'v' ? 'sofreu' : 'fez', escolha: 'deixar', cartao: false }; const E = eu === 'v' ? VV : A;
      return [{ dur: 2.2, tick, run() {
        zera(); passo = 9;
        if (eu === 'v') { VV.act('br_calma', 1.1); em(VV, -2.6, 0.5, { vel: 1.3, ac: 3, olha: null, gira: 5 }); VV.look('s1'); if (S1) em(S1, -2.9, -0.55, { vel: 3.8, ac: 5, olha: aV }); }
        else { A.act('br_calma', 30); em(A, D0 + 2.2, 0, { vel: 1, ac: 3, olha: aV }); if (S2) { em(S2, D0 / 2 + 1.1, -0.4, { vel: 5, ac: 6, olha: aV }); S2.act('br_calma', 30); } }
        corta([{ p: 'medio', ang: eu === 'v' ? 62 : 32, dist: 4.8, h: 1.4, fov: 31, dur: 9 }], E.id, eu === 'v' ? 1 : -1);
      } }, ...(daFalta && J ? [erguer(J, A, { red: daFalta.red, dois: daFalta.dois, lado }, tick)] : [])];
    };
    const confusao = () => [
      { dur: 1.0, tick, run() {
        zera(); passo = 2; if (longe(VV, A) > 1.4) { VV.act('br_xinga', 30); corta([{ p: 'lateral', ang: 74, dist: 5.2, h: 1.25, lookH: 1.15, fov: 31, dur: 9 }], ['v', 'a']); }
        anda(VV, { alvo: () => [A.x - ex * 0.78, A.z - ez * 0.78], vel: 2.6, ac: 6, gira: 8 }); em(A, (A.x - ox) * ex + (A.z - oz) * ez, 0, { vel: 0.6, olha: aV }); corre1();
      } },
      { dur: 1.7, tick, run() {
        zera(); passo = 3; dist = clamp(longe(VV, A), 0.8, 0.92); VV.view.jeito = {}; A.view.jeito = {}; VV.act('br_testa', 30); A.act('br_testa', 30); A.view.act.ph0 = 0.45; VV.model.face({ mood: 'esforco' }); A.model.face({ mood: 'esforco' }); VV.view.dedos = A.view.dedos = 'punho';
        anda(A, { alvo: null, x: A.x, z: A.z, vel: 0.5 }); anda(VV, { alvo: () => [A.x - ex * dist, A.z - ez * dist], vel: 1.6, ac: 8, gira: 12 }); VV.look(null); A.look(null);
        corta([{ p: 'rosto', ang: 86, dist: 4.4, h: 1.64, lookH: 1.56, fov: 14, mao: 1.1, avanca: -0.22, dur: 9 }], ['v', 'a']);
      } },
      { dur: 1.0, tick, run() {
        zera(); passo = 5; feito = 0; bate = quem === VV ? A : VV; const s = quem === VV ? 1 : -1; VV.view.dedos = A.view.dedos = null; quem.view.dedos = 'aberta'; VV.view.jeito = {}; A.view.jeito = {};
        for (const a of [VV, A]) anda(a, { alvo: null, x: a.x, z: a.z }); anda(quem, { x: bate.x - ex * s * 0.64, z: bate.z - ez * s * 0.64, vel: 1.4, ac: 9 }); quem.act('br_empurra', 0.95); quem.model.face({ mood: 'grito' });
        corta([{ p: 'medio', ang: 72, dist: 4.9, h: 1.3, lookH: 1.12, fov: 33, mao: 1.4, dur: 9 }], ['v', 'a']);
      } },
      { dur: 2.3, tick(d, t) { if (passo === 5) { t0 = 1; tick(d, 1.01); t0 = t; } else tick(d, t); if (J && J.apito && t > J.apito) { J.apito = 0; J.act('jz_separa', 30); } }, run() { zera(); if (passo === 5) separa(); corta([{ p: 'grua', ang: 80, dist: 6, h: 2, sobe: 0.2, avanca: -0.3, lookH: 1.05, fov: 34, mola: 0.5, mao: 0.9, dur: 1.3 }, { p: 'medio', ang: 40, dist: 4.2, h: 1.5, lookH: 1.35, fov: 27, mao: 1.2, dur: 9, alvo: 'v' }], ['v', 'a']); } },
      () => { // um cartão por confusão na tela; o outro só entra na súmula
        const L = []; if (leva) L.push({ quem, novo: true, dois: quem.view.src.card === 'yellow' }); if (daFalta && !(leva && quem === A)) L.push({ quem: A, red: daFalta.red, dois: daFalta.dois }); if (!J && leva) Engine.advertir(m, quem.view.src); if (!L.length || !J) return null;
        const c = L[0]; if (S1) { S1.view.maos = null; S1.act('br_calma', 30); em(S1, -3.2, -0.9, { vel: 1.2, olha: aV }); } if (S2) { S2.view.maos = null; S2.act('br_calma', 30); em(S2, D0 + 3.6, -1.2, { vel: 1.4, olha: aA }); } for (const a of [VV, A]) if (a !== c.quem) { a.act('br_nada', 30); em(a, a === A ? D0 + 3 : -2.8, -0.6, { vel: 1.2 }); }
        return erguer(J, c.quem, { ...c, lado: -lado }, tick);
      }
    ];
    const comeca = c => {
      if (eu) { const uv = eu === 'v' ? VV : A, meu = forca ? !!forca.meu : Math.random() < risco; quem = meu ? uv : uv === VV ? A : VV; leva = meu || !daFalta && Math.random() < 0.55; rel = { papel: eu === 'v' ? 'sofreu' : 'fez', escolha: 'encarar', cartao: meu, expulso: meu && ja }; }
      else { quem = VV; leva = Math.random() < 0.4; } return confusao();
    };
    dir.play([levanta, eu ? pergunta : null, eu ? (_, c) => (c === 'encarar' ? comeca(c) : calmo()) : () => comeca(null)].filter(Boolean)).then(() => fecha());
    return true;
  }

  /* ---------- Cartão ---------- */
  function advertencia(c) {
    abre(); card = null; const pv = ensureView(c.p), Q = usa('q', pv); foco = Q; const px = clamp(pv.x, -48, 48), pz = clamp(pv.z, -30, 30); let fx = clamp(pv.x, -30, 30) * 0.3 - px, fz = -pz * 0.6 - Math.sign(pz || 1) * 3; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
    Q.place(px, pz, fx, fz); anda(Q, { x: px, z: pz, vel: 1 });
    vm.players.forEach((p, i) => { if (p === pv || p.onPitch === false) return; const a = usa('l' + i, p); a.view.act = null; let x = p.x, z = p.z; const d = Math.hypot(x - px, z - pz); if (d < 4) { x = px + (x - px) / (d || 1) * 4.5 - fx * 2; z = pz + (z - pz) / (d || 1) * 4.5 - fz * 2; } a.place(clamp(x, -52, 52), clamp(z, -33, 33), px - x, pz - z); anda(a, { x: a.x, z: a.z, vel: 1, olha: [px, pz] }); });
    const J = arbitro(px + fx * 2.7, pz + fz * 2.7, -fx, -fz); if (!J) { fecha(); return true; }
    const lado = fx * -pz - fz * -px >= 0 ? 1 : -1;
    dir.play([erguer(J, Q, { ...c, dur: 1.75, lado }), { dur: 1.25, run() { if (c.red || c.dois) { Q.act('sad', 30); Q.view.act.ph0 = 0.2; anda(Q, { x: px - fx * 3 + fz * 1.5, z: pz - fz * 3 - fx * 1.5, vel: 1.2, olha: null }); } anda(J, { alvo: null, x: J.x + fx * 1.5 - fz * lado * 3, z: J.z + fz * 1.5 + fx * lado * 3, vel: 2, olha: null }); const w = -lado, at = [px + fx * 2.9 - fz * w * 1.3, 1.5, pz + fz * 2.9 + fx * w * 1.3]; dir.cut([{ at, look: 'q', fov: 29, mao: 0.9, to: { at: [at[0] - fx * 0.25, 1.5, at[2] - fz * 0.25] }, dur: 1.3 }], 'q'); }, tick() { cartao.visible = false; } }]).then(() => fecha());
    return true;
  }

  /* ---------- Camisa para a torcida ----------
   * Vitória com gol que decidiu (ou jogo grande): corre até a arquibancada, puxa a camisa, o corte esconde a troca, gira e joga. */
  function querCamisa(res) {
    const u = m.userPlayer, x = res && res.user; if (!u || !x || !u.onPitch || u.ref.pos === 'GK' || m.userOut || ctx.titulo && ctx.titulo(m.score)) return false;
    const s = m.score[u.team] - m.score[1 - u.team], fez = x.goals || 0; if (s <= 0 || !(fez && s - fez <= 0 || fez >= 3 || fez && ctx.grande)) return false;
    return pode('camisa', true) && Math.random() < 0.8;
  }
  function camisa() {
    const u = vm.userPlayer, casa = u.team === 0, q = (ctx.pontos ? ctx.pontos() : null) || {}, p1 = (casa ? q.torcidaCasa : q.torcidaVisitante) || { x: casa ? -20 : 30, z: -36, fx: 0, fz: -1 }, a1 = p1.arquibancada || { x: p1.x + p1.fx * 9, y: 3.5, z: p1.z + p1.fz * 9 }, canto = Math.abs(p1.x) > 40 && Math.abs(p1.z) > 24, sx = canto ? -Math.sign(p1.x) * 13 : 0;
    const pt = { x: p1.x + sx, z: canto ? Math.sign(p1.z) * Math.max(Math.abs(p1.z), 35.6) : p1.z }, arq = canto ? { x: pt.x - sx * 0.12, y: a1.y, z: Math.sign(p1.z) * Math.max(Math.abs(a1.z), Math.abs(pt.z) + 9) } : a1;      // longe da bandeirinha
   
    let fx = arq.x - pt.x, fz = arq.z - pt.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; const cx = pt.x - fx * 3.4, cz = pt.z - fz * 3.4, P = (f, d) => [cx + fx * f - fz * d, cz + fz * f + fx * d], C = (f, y, d) => { const p = P(f, d); return [p[0], y, p[1]]; };
    abre(); conta('camisa'); rel = { ...(rel || {}) }; const U = usa('eu', u); foco = U; U.perto = true; U.livre = true; const p0 = P(-9, -1.6); U.place(p0[0], p0[1], fx, fz); U.embala(fx * 4.8, fz * 4.8); U.corre([p0, P(-4, -0.5), P(0, 0)], { vel: 5.4, ac: 4, fr: 5 }); U.act('fe_chama', 9); U.model.face({ mood: 'grito' });
    const meus2 = vm.players.filter(p => p !== u && p.onPitch !== false), M = meus2.filter(p => p.team === u.team && p.ref.pos !== 'GK').slice(0, 3).map((p, i) => { const a = usa('m' + i, p), s = P(-13 - i * 1.6, [-3, 2.6, -0.4][i]); a.view.act = null; a.place(s[0], s[1], fx, fz); a.embala(fx * 4, fz * 4); const e = P([-1.9, -2.3, -3.6][i], [-1.9, 3.3, -0.9][i]); anda(a, { x: e[0], z: e[1], vel: 4 - i * 0.3, ac: 3.5, olha: () => [U.x + fx * 4, U.z + fz * 4] }); a.act(['fe_punho', 'clap', 'fe_ceu'][i], 60); a.model.face({ mood: 'feliz' }); return a; });
    meus2.forEach((p, i) => { if (meus.has(p)) return; const a = usa('l' + i, p); a.view.act = null; const d = Math.hypot(p.x - cx, p.z - cz); if (d < 16) { const s = P(-20 - i, (i % 7 - 3) * 4); a.place(clamp(s[0], -50, 50), clamp(s[1], -32, 32), -fx, -fz); } a.view.calm = true; anda(a, { x: a.x - fx * 6 + (i % 3 - 1) * 4, z: a.z - fz * 6, vel: 1.1 }); });
    ctx.ball.set(cx - fx * 30, 0.11, cz - fz * 30);
    // o segundo modelo entra no corte: mesma pessoa, de camiseta térmica justa
    const kit = ctx.kit ? ctx.kit(u) : {}, claro = new THREE.Color(kit.shirt || '#c00'), base_ = claro.r * 0.3 + claro.g * 0.59 + claro.b * 0.11 > 0.45 ? '#262c36' : '#eceef0';
    const T = Players3D.create({ ref: { ...ctx.limpo(u.ref), num: '', name: '' }, kit: { ...kit, shirt: base_, shirt2: base_, pattern: 'solid' }, quality: ctx.quality || 'media', noName: true, look: U.model.look && { ...U.model.look } }); justa(T); T.root.visible = false; scene.add(T.root);
    const pano = tecido(kit, u.ref); scene.add(pano.obj); pano.obj.visible = false; let B = null, passo = 0, tv = 0;
    const mao = new THREE.Vector3(), tick = (_, t) => {
      const dt = clamp(t - (tick.t || 0), 0, 0.05); tick.t = t; tv -= dt; if (tv <= 0 && ctx.torcida) { tv = 1.1; ctx.torcida(u.team); }
      if (passo >= 2) { if (B) B.model.bone('handR', mao); pano.passo(dt, passo === 2 ? mao : null); }
      if (passo === 2 && B && B.view.act && B.view.act.name === 'ca_joga' && B.view.act.t / B.view.act.dur > 0.56) { passo = 3; const d = Math.hypot(arq.x - B.x, arq.z - B.z), v = Math.min(15, 6.5 + d * 0.55); pano.solta(fx * v, 7.6, fz * v); if (som) som('torcida'); }
    };
    const z = () => { tick.t = 0; };
    dir.play([
      { dur: 1.75, tick, run() { z(); dir.cut([{ at: C(1.5, 0.9, 1.5), look: 'eu', fov: 36, mao: 1, dur: 9 }], 'eu'); } },
      { dur: 0.62, tick, run() { z(); U.guia = null; anda(U, { x: cx, z: cz, vel: 1, olha: [arq.x, arq.z] }); U.act('ca_tira', 1.35); const barra = s => ({ p: () => jt(U, 0, [s * 0.1, -0.05 + 0.1 * sm((tick.t - 0.45) / 0.2), 0.165]), n: () => V3(-fx, 0, -fz), d: V3(0, -1, 0), cot: [0.8, -0.4, 0.2], v: 14 }); U.view.maos = { L: barra(-1), R: barra(1) }; U.view.dedos = 'semi'; dir.cut([{ at: C(2.6, 1.25, 1.7), look: [cx, 1.25, cz], fov: 32, mao: 1, to: { at: C(2.3, 1.3, 1.5) }, dur: 1 }], 'eu'); } },
      { dur: 1.7, tick, run() {
        z(); U.show(false); B = dir.actor('jog', { view: { ref: u.ref, x: cx, z: cz, fx, fz, vx: 0, vz: 0, act: null, onPitch: true, hasBall: false }, model: T }); B.perto = true; B.livre = true; T.root.visible = true; foco = B; anda(B, { x: cx, z: cz, vel: 1, olha: [arq.x, arq.z] }); B.act('ca_gira', 30); T.face({ mood: 'grito' }); B.look([arq.x, arq.y, arq.z]);
        for (let i = 0; i < 5; i++) T.update(B.view, { phase: 'cena', ball: { x: arq.x, y: 3, z: arq.z } }, 0.08, camera); T.bone('handR', mao); pano.poe(mao); pano.obj.visible = true; passo = 2; for (let i = 0; i < 20; i++) { B.view.act.t += 1 / 60; T.update(B.view, { phase: 'cena', ball: { x: arq.x, y: 3, z: arq.z } }, 1 / 60, camera); pano.passo(1 / 60, T.bone('handR', mao)); }
        dir.cut([{ at: C(2.5, 0.85, -1.9), look: [cx, 1.62, cz], fov: 40, mao: 1.1, to: { at: C(2.2, 0.9, -1.5) }, dur: 2 }], 'jog');
      } },
      { dur: 2.2, tick, run() { z(); B.act('ca_joga', 1.05); dir.cut([{ at: C(-3.3, 1.15, 1.2), look: C(4, 2.5, -0.2), fov: 50, mao: 1.1, to: { at: C(-3, 1.2, 1.05), look: C(6, 3.1, -0.3), fov: 40 }, dur: 2.2 }], 'jog'); } },
      { dur: 1.7, tick, run() { z(); pano.obj.visible = false; B.act('fe_ceu', 30); M.forEach((a, i) => { const e = P([-0.35, -0.5, -1.4][i], [-0.85, 0.95, 0.2][i]); anda(a, { x: e[0], z: e[1], vel: 3, ac: 5 }); }); dir.cut([{ at: C(3.1, 1.0, 1.0), look: [cx, 1.42, cz], fov: 36, mao: 1, to: { at: C(2.7, 1.05, 0.8) }, dur: 2 }], 'jog'); } }
    ]).then(() => { if (morto) { T.dispose(); return; } });
    return new Promise(ok => { const w = setInterval(() => { if (morto || !dir.active) { clearInterval(w); pano.fim(); rel.camisa = true; if (!morto) { T.root.visible = false; fecha(() => ok(true)); } T.dispose(); ok(true); } }, 60); });
  }

  const pode = (t, livre) => !C0.K || C0.K.pode(t, livre), conta = t => { if (C0.K) C0.K.conta(t); };      // opção "Cenas", limites e intervalo entre cenas
  /* Decide se a falta que acabou de sair vira confusão ou só o cartão na tela. */
  function decide() {
    const r = m.restart; if (!r || r === visto || m.phase !== 'deadball' || r.t < 0.35) return false;
    const f = falta, c = card; falta = card = null; if (C0.dir && C0.dir.active) return false;
    const u = m.userPlayer, pen = r.kind === 'penalty';
    if (f && r.kind === 'freekick' && !feita && m.minute > 8 && f.on.onPitch && f.por.ref.pos !== 'GK' && f.on.ref.pos !== 'GK') {
      const meu = f.on === u || f.por === u, dura = f.sev >= 0.7 || !!c, tenso = m.minute >= 60 && Math.abs(m.score[0] - m.score[1]) <= 1, p = (dura ? (tenso ? 0.9 : 0.7) : tenso ? 0.28 : 0) * (meu ? 1.3 : 1);
      if (Math.random() < p && pode('briga', dura)) { conta('briga'); visto = r; card = c; return briga(f); }
    }
    if (c && (c.p === u || c.red || c.dois) && !(pen && u && r.team === u.team) && pode('cartao', true)) { conta('cartao'); visto = r; return advertencia(c); }
    return false;
  }
  const quemE = id => m.players.find(p => p.ref.id === id);

  const api = Object.create(C0, { foco: { get: () => foco || C0.foco }, juiz: { get: () => ativa && !!dir.actors.juiz } });
  return Object.assign(api, {
    dir2: dir, briga, advertencia, zera() { feita = false; },
    owns: v => (ativa ? meus.has(v) : C0.owns(v)),
    check(forward) {
      if (ativa) return true; if (forward) { falta = card = null; return C0.check(forward); }
      if (decide()) return true; if (m.phase === 'play') falta = card = null;
      if (visto && m.restart === visto && visto.kind !== 'penalty') return false;                     // nunca duas cenas no mesmo lance
      const k = C0.check(forward); if (k) visto = m.restart; return k;
    },
    event(e) {
      C0.event(e); if (ativa) return;
      if (e.type === 'foul') { const on = quemE(e.oid), por = quemE(e.id); falta = on && por ? { on, por, sev: e.sev || 0 } : null; card = null; }
      else if (e.type === 'yellow') card = { p: quemE(e.id), red: false, dois: false };
      else if (e.type === 'red') card = card && card.p && card.p.ref.id === e.id ? { ...card, dois: true } : { p: quemE(e.id), red: true, dois: false };
    },
    update(dt) { if (ativa) dir.update(dt); else C0.update(dt); },
    fim(res) { if (!(ctx.memoria && ctx.memoria.forca) && querCamisa(res)) return camisa().then(r => { res.penAsk = { ...(res.penAsk || {}), ...api.result() }; return r; }); return C0.fim ? C0.fim(res) : Promise.resolve(false); }, camisa,
    result: () => { const r = C0.result ? C0.result() : null; return rel ? { ...(r || {}), ...(rel.escolha ? { briga: rel } : {}), ...(rel.camisa ? { camisa: true } : {}) } : r; },
    dispose() { morto = true; dir.dispose(); meus.clear(); if (cartao) { cartao.geometry.dispose(); cartao.material.dispose(); } C0.dispose(); }
  });
}

return { junta, corpo };
})();
if (typeof window !== 'undefined') window.Scenes2 = Scenes2;
