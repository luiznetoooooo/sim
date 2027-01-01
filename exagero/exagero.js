/* Teste separado: corrida, drible e sons exagerados. Só desenho e som; o controle e a física são os do jogo.
 * Exagero.corpo(...)  estica a passada e inclina o corpo (chamado dentro da pose, em players3d.js)
 * Exagero.quadro(...) poeira, traços de velocidade e sons (chamado a cada quadro, em match.js) */
window.Exagero = (() => {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  // afasta a rotação do osso da posição de descanso
  function abre(q, k, f) { let w = clamp(q[k + 3], -1, 1), s = w < 0 ? -1 : 1, a = Math.acos(w * s), n = Math.sin(a); if (n < 1e-4) return; const b = Math.min(a * f, 1.45), e = Math.sin(b) / n * s; q[k] *= e; q[k + 1] *= e; q[k + 2] *= e; q[k + 3] = Math.cos(b); }
  function corpo(p, S, P, v, dt, pre) {
    const g = S.ex = S.ex || { c: 0, f: 0 }, alvo = p.act || p.kick && !p.kick.done || p.seat ? 0 : sm((v - 2.2) / 3.6); g.c += (alvo - g.c) * (1 - Math.exp(-dt * 9)); const c = g.c; if (c < .01) return;
    for (const k of [56, 72]) abre(P.q, k, 1 + .34 * c); for (const k of [60, 76]) abre(P.q, k, 1 + .2 * c); for (const k of [28, 44]) abre(P.q, k, 1 + .3 * c); for (const k of [32, 48]) abre(P.q, k, 1 + .22 * c);
    const inc = (.1 + .1 * sm((v - 5) / 3)) * c; pre(P.q, 0, 1, 0, 0, inc); P.h[2] += Math.sin(inc) * .9; pre(P.q, 4, 1, 0, 0, .07 * c); pre(P.q, 20, 1, 0, 0, -inc * .9);
    pre(P.q, 0, 0, 0, 1, clamp(S.lean * .7, -.22, .22) * c); P.h[1] += (-.035 + .05 * Math.abs(Math.sin(S.ph * Math.PI * 2))) * c;
  }
  /* corpo que encolhe antes da finta e estica na saída */
  function estica(v, root, dt) { const k = v.sk && v.sk.dur ? clamp((v.sk.dur - (v.sk.fim - (v._t || 0))) / v.sk.dur, 0, 1) : null, e = v._es = v._es || { y: 1, vy: 0 }; const alvo = k == null ? 1 : k < .35 ? .84 : 1.14; e.vy += ((alvo - e.y) * 260 - e.vy * 17) * dt; e.y = clamp(e.y + e.vy * dt, .78, 1.22); root.scale.set(1 / Math.sqrt(e.y), e.y, 1 / Math.sqrt(e.y)); }
  function cria(scene, som) {
    const T = THREE, N = 56, pu = [], tr = [];
    const disco = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#17120e'; x.beginPath(); for (let i = 0; i < 9; i++) { const a = i * .698, r = 24 + (i * 7 % 5); x.arc(32 + Math.cos(a) * 11, 32 + Math.sin(a) * 11, r - 9, 0, 7); } x.fill(); x.fillStyle = '#e9dcae'; x.beginPath(); for (let i = 0; i < 9; i++) { const a = i * .698, r = 24 + (i * 7 % 5); x.arc(32 + Math.cos(a) * 11, 32 + Math.sin(a) * 11, r - 13, 0, 7); } x.fill(); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }, tx = disco();
    for (let i = 0; i < N; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); pu.push({ s, t: 9, d: 1, vx: 0, vy: 0, vz: 0, k: 1 }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, .035, 0, 0, -.035, 0, -1, 0, 0]), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    for (let i = 0; i < 9; i++) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: i % 3 ? 0xfbf3dc : 0x17120e, side: T.DoubleSide, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.frustumCulled = false; scene.add(m); tr.push({ m, f: i / 9, h: .25 + (i * 5 % 9) * .17, l: (i % 3 - 1) * .26 }); }
    let pi = 0, tw = 0, sp0 = 0, skv = null, don = null, ult = -9, cont = 0; const pe = new T.Vector3(), antes = new Map();
    const puff = (x, z, vx, vz, k) => { const q = pu[pi = (pi + 1) % N]; Object.assign(q, { t: 0, d: .34 + Math.random() * .22, x: x + (Math.random() - .5) * .14, y: .08, z: z + (Math.random() - .5) * .14, vx, vy: .7 + Math.random() * .9, vz, k: k * (.75 + Math.random() * .5) }); q.s.visible = true; };
    const sopra = (v, n, k) => { const s = Math.hypot(v.vx, v.vz) || 1; for (let i = 0; i < n; i++) puff(v.x - v.vx / s * .25, v.z - v.vz / s * .25, -v.vx / s * (1 + Math.random()) + (Math.random() - .5) * 1.6, -v.vz / s * (1 + Math.random()) + (Math.random() - .5) * 1.6, k); };
    return function quadro(vm, models, vb, dt, jogo, mt) {
      if (dt <= 0) return; const U = vm.userPlayer;
      for (const [v, q] of models) {
        if (!v || !q.joint || !q.root.visible) continue; v._t = mt; if (v.sk || v._es && Math.abs(v._es.y - 1) > .003) estica(v, q.root, dt); else if (v._es) { v._es = null; q.root.scale.set(1, 1, 1); }
        const sp = Math.hypot(v.vx, v.vz), perto = v === U; if (!perto && (sp < 4.5 || !U || Math.hypot(v.x - U.x, v.z - U.z) > 16)) continue;
        const A = antes.get(v) || antes.set(v, [0, 0, 0]).get(v); A[2] -= dt;
        [17, 21].forEach((j, i) => { q.joint(j, pe); const baixo = pe.y < .115; if (baixo && !A[i] && sp > 1.6 && A[2] <= 0) { A[2] = .1; const k = clamp(sp / 8, .2, 1); if (sp > 3.6) for (let n = 0; n < (perto ? 3 : 1); n++) puff(pe.x, pe.z, -v.vx * .16 + (Math.random() - .5), -v.vz * .16 + (Math.random() - .5), .2 + .24 * k); if (perto && jogo) som.passo(k, cont++ % 2); } A[i] = baixo ? 1 : 0; });
      }
      if (U && jogo) {
        const sp = Math.hypot(U.vx, U.vz); if (sp > 5.4 && sp0 <= 5.4) { som.arranca(); sopra(U, 7, .5); } sp0 += (sp - sp0) * Math.min(1, dt * 7);
        if (U.sk && U.sk !== skv) { som.drible(U.sk.kind); sopra(U, 10, .55); } skv = U.sk || null;
        if (U.hasBall && U.touchT !== don && mt - ult > .09) { som.toque(); ult = mt; } don = U.touchT;
        tw += ((U.sk ? 1 : sm((sp - 6) / 1.6)) - tw) * Math.min(1, dt * 8); const a = Math.atan2(-U.vz, U.vx), cx = Math.cos(a), sx = Math.sin(a);
        for (const r of tr) { r.f += dt * (2.1 + r.h); if (r.f > 1) { r.f -= 1; r.h = .22 + Math.random() * 1.45; r.l = (Math.random() - .5) * .75; } const d = .35 + r.f * 1.5; r.m.visible = tw > .04; r.m.position.set(U.x - cx * d + sx * r.l, r.h, U.z + sx * d + cx * r.l); r.m.rotation.y = a; r.m.scale.set(.5 + 1.0 * tw, 1, 1); r.m.material.opacity = tw * Math.sin(Math.PI * r.f) * .9; }
      } else for (const r of tr) r.m.visible = false;
      for (const q of pu) { if (q.t > q.d) { if (q.s.visible) q.s.visible = false; continue; } q.t += dt; const k = q.t / q.d; q.vy -= 3.2 * dt; q.x += q.vx * dt; q.y = Math.max(.05, q.y + q.vy * dt); q.z += q.vz * dt; q.s.position.set(q.x, q.y, q.z); const z = q.k * (.3 + .52 * Math.sqrt(k)); q.s.scale.set(z, z, 1); q.s.material.opacity = 1 - sm((k - .55) / .45); }
    };
  }
  return { corpo, cria };
})();
