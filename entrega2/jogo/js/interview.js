/* Interview — cena 3D de entrevista na zona mista.
 * play({ root, ref, kit, club, questions:[{id,text,choices:[{id,text}]}], say(id) -> {msg, relDelta, news, promise}, low }) -> Promise<{answered, skipped}>
 * As perguntas e os efeitos vêm de Career.pendingTalks / Career.talk; aqui só há cena e interface. */
(function () {
  'use strict';
  const NB = 22, PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20], CH = { 7: 8, 8: 9, 11: 12, 12: 13, 14: 15, 15: 16, 18: 19, 19: 20 };
  const HAND_R = 13, HEAD = 5;
  const ADS = [['ZUMBRA', '#1b1b20'], ['BANCO LUMIVO', '#4b1fa8'], ['VOAVIA', '#0b3f8f'], ['CAFÉ BRAVILHO', '#7a3a14'], ['FIBRALUX', '#0878a8'], ['TINTAS COLORÊ', '#d5301f'], ['PITANGUÁ', '#0c7a43']];
  const REP = ['Marina, do Correio do Gramado', 'Duda, da Rádio Arquibancada', 'Caio, do Portal Escanteio'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- pose por parâmetros (graus), escrita quadro a quadro num clipe de 1 quadro ---------- */
  const T = () => window.THREE, R = Math.PI / 180;
  function rig(J) {
    const D = [], N = [], X = new (T().Vector3)(1, 0, 0), Y = new (T().Vector3)(0, 1, 0), Z = new (T().Vector3)(0, 0, 1), dn = new (T().Vector3)(0, -1, 0), q = () => new (T().Quaternion)();
    for (let b = 0; b < NB; b++) { D.push(q()); N.push(q()); const c = CH[b]; if (c) N[b].setFromUnitVectors(new (T().Vector3)(J[c][0] - J[b][0], J[c][1] - J[b][1], J[c][2] - J[b][2]).normalize(), dn); }
    // o antebraço se desdobra no eixo do cotovelo: sem isso ele fica torcido para dentro (palma para trás)
    [7, 11].forEach(b => { const f = new (T().Vector3)(J[b + 2][0] - J[b + 1][0], J[b + 2][1] - J[b + 1][1], J[b + 2][2] - J[b + 1][2]).normalize().applyQuaternion(N[b]); N[b + 1].setFromUnitVectors(f, dn).multiply(N[b]); N[b + 2].copy(N[b + 1]); });
    const t = q(), g = Array.from({ length: NB }, q), rot = (o, ax, a) => o.multiply(t.setFromAxisAngle(ax, a * R));
    return (clip, p) => {
      rot(rot(rot(D[0].identity(), Y, p.h[1]), Z, p.h[2]), X, p.h[0]);
      for (let b = 1; b < 4; b++) rot(rot(rot(D[b].copy(D[b - 1]), Y, p.sp[1] / 3), Z, p.sp[2] / 3), X, p.sp[0] / 3);
      for (let b = 4; b < 6; b++) rot(rot(rot(D[b].copy(D[b - 1]), Y, p.nk[1] / 2), Z, p.nk[2] / 2), X, p.nk[0] / 2);
      [['L', 1, 6, 14], ['R', -1, 10, 18]].forEach(([s, sg, c, th]) => {
        const a = p['a' + s], l = p['t' + s];
        D[c].copy(D[3]); rot(rot(rot(D[c + 1].copy(D[c]), Z, sg * (a[1] + 7.4)), X, -a[0]), Y, -sg * a[2]); rot(D[c + 2].copy(D[c + 1]), X, -p['e' + s]); D[c + 3].copy(D[c + 2]);
        rot(rot(rot(D[th].copy(D[0]), X, -l[0]), Z, sg * l[1]), Y, sg * l[2]); rot(D[th + 1].copy(D[th]), X, p['k' + s]); rot(D[th + 2].copy(D[th + 1]), X, l[0] - p['k' + s]); D[th + 3].copy(D[th + 2]);
      });
      for (let b = 0; b < NB; b++) { g[b].copy(D[b]).multiply(N[b]); if (b) t.copy(g[PAR[b]]).invert().multiply(g[b]); else t.copy(g[0]); clip.q[b * 4] = t.x; clip.q[b * 4 + 1] = t.y; clip.q[b * 4 + 2] = t.z; clip.q[b * 4 + 3] = t.w; }
    };
  }
  const REST = () => ({ h: [0, 0, 0], sp: [2, 0, 0], nk: [2, 0, 0], aL: [2, 9, 8], aR: [2, 9, 8], eL: 22, eR: 22, tL: [3, 6, 12], tR: [2, 6, 12], kL: 5, kR: 5 });
  let uid = 0;
  function actor(scene, o, x, z, yaw) {
    const P = window.Players3D, pl = P.create(o), name = '_iv' + (uid++), clip = { n: 1, loop: true, dur: 1, q: new Float32Array(NB * 4), h: new Float32Array(3) }, data = P._data();
    data.clips[name] = clip; pl.root.position.set(x, 0, z); pl.root.rotation.y = yaw; scene.add(pl.root); pl._setLod(o.far ? 1 : 0);
    const solve = rig(data.man.joints[pl.look.variant]), a = { root: pl.root, pose: REST(), k: pl.look.height, face: f => pl.face(f), hand: h => { pl._hand = h; }, set() { solve(clip, a.pose); return pl._raw(name, 0, false); }, dispose() { delete data.clips[name]; pl.dispose(); } };
    a.set(); return a;
  }
  // procura o ângulo de braço direito que leva a mão ao ponto pedido (espaço do modelo)
  function reach(a, tx, ty, tz) {
    const p = a.pose, v = [70, 5, 0, 30], err = () => { p.aR = [v[0], v[1], v[2]]; p.eR = v[3]; const g = a.set(), i = HAND_R * 3; return Math.hypot(g[i] - tx, g[i + 1] - ty, g[i + 2] - tz) + Math.abs(v[2]) * .0006; };
    let best = err(), st = 16; for (let n = 0; n < 60 && st > .5; n++) { let ok = false; for (let i = 0; i < 4; i++) for (const s of [st, -st]) { const o = v[i]; v[i] += s; if (i === 3 && (v[3] < 5 || v[3] > 130)) { v[i] = o; continue; } const e = err(); if (e < best) { best = e; ok = true; } else v[i] = o; } if (!ok) st /= 2; }
    err(); return best;
  }

  /* ---------- cenário ---------- */
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new (T().CanvasTexture)(c); t.encoding = T().sRGBEncoding; t.anisotropy = 4; return t; };
  const panelTex = club => cv(2048, 1024, (x, w, h) => {
    x.fillStyle = '#f2f4ee'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let r = 0; r < 6; r++) for (let c = -1; c < 6; c++) {
      const a = ADS[(r * 3 + c + 7) % ADS.length], cx = c * 410 + (r % 2 ? 205 : 0) + 205, cy = 88 + r * 170, W = 330, H = 104;
      x.fillStyle = a[1]; x.beginPath(); if (x.roundRect) x.roundRect(cx - W / 2, cy - H / 2, W, H, 14); else x.rect(cx - W / 2, cy - H / 2, W, H); x.fill();
      x.fillStyle = '#fff'; let px = 58; x.font = `900 ${px}px Anybody, Arial, sans-serif`; const m = x.measureText(a[0]).width; if (m > W - 36) { px *= (W - 36) / m; x.font = `900 ${px}px Anybody, Arial, sans-serif`; } x.fillText(a[0], cx, cy + 3);
    }
  });
  // fundo atrás dos repórteres: túnel com o gramado aceso ao fundo, já pintado fora de foco
  const hallTex = () => cv(2048, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a0f0d'); g.addColorStop(.5, '#1b2621'); g.addColorStop(.72, '#26332c'); g.addColorStop(1, '#141a17'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.filter = 'blur(16px)';
    x.fillStyle = '#0e1512'; for (let i = 0; i < 16; i++) x.fillRect(i * 128, 60, 14, 330);
    x.fillStyle = '#ffd21f'; x.globalAlpha = .55; x.fillRect(0, 285, w, 14); x.globalAlpha = 1;
    [470, 1500].forEach(c => { x.fillStyle = '#7f9fae'; x.fillRect(c - 190, 110, 380, 110); x.fillStyle = '#3f9a4d'; x.fillRect(c - 190, 218, 380, 130); x.fillStyle = '#fff'; x.fillRect(c - 190, 262, 380, 7); for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(c - 150 + i * 60, 132, 17, 0, 7); x.fill(); } });
    x.filter = 'blur(9px)'; for (let i = 0; i < 40; i++) { x.globalAlpha = .25 + .5 * ((i * 37 % 10) / 10); x.fillStyle = i % 3 ? '#ffe9b8' : '#cfe6ff'; x.beginPath(); x.arc((i * 397) % w, 28 + (i * 53) % 60, 8 + i % 4 * 5, 0, 7); x.fill(); }
  });
  function world(o) {
    const H = T(), cvs = document.createElement('canvas'); cvs.className = 'iv-cv'; o.el.prepend(cvs);
    const ren = new H.WebGLRenderer({ canvas: cvs, antialias: true }); ren.outputEncoding = H.sRGBEncoding; ren.toneMapping = H.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02;
    const sc = new H.Scene(), cam = new H.PerspectiveCamera(26, 1.6, .1, 40), junk = [], keep = x => (junk.push(x), x);
    sc.background = new H.Color('#0c1210');
    const box = (w, h, d, c, x, y, z, par, em) => { const m = new H.Mesh(keep(new H.BoxGeometry(w, h, d)), keep(new H.MeshStandardMaterial({ color: new H.Color(c).convertSRGBToLinear(), roughness: .7, emissive: em || '#000' }))); m.position.set(x, y, z); (par || sc).add(m); return m; };
    sc.add(new H.HemisphereLight(0xeaf2ff, 0x40483f, .55));
    [[0xfff0da, 1.05, 2.6, 3.4, 3.4], [0xdce9ff, .4, -3.2, 2.4, 2.6], [0xffffff, .7, -1.6, 3.4, -2.4]].forEach(l => { const d = new H.DirectionalLight(l[0], l[1]); d.position.set(l[2], l[3], l[4]); sc.add(d); });
    const pt = keep(panelTex()), pan = new H.Mesh(keep(new H.PlaneGeometry(5.6, 2.8)), keep(new H.MeshBasicMaterial({ map: pt, color: 0xb9bdb4, toneMapped: false }))); pan.position.set(-.2, 1.42, -.95); sc.add(pan);
    box(5.8, .06, .08, '#20282a', -.2, 2.85, -.96); box(5.8, .09, .1, o.kit.shirt || '#0e7039', -.2, .03, -.9);
    const ht = keep(hallTex()); ht.wrapS = H.RepeatWrapping; const hall = new H.Mesh(keep(new H.CylinderGeometry(9, 9, 6, 40, 1, true)), keep(new H.MeshBasicMaterial({ map: ht, side: H.BackSide, toneMapped: false }))); hall.position.y = 2.2; sc.add(hall);
    const fl = new H.Mesh(keep(new H.CircleGeometry(9, 40)), keep(new H.MeshStandardMaterial({ color: 0x0b100d, roughness: .95 }))); fl.rotation.x = -Math.PI / 2; sc.add(fl);

    const dark = c => ({ shirt: c, shirt2: c, pattern: 'solid', shorts: '#101215', socks: '#101215', num: '#fff' }), q = o.low ? 'media' : 'alta', crew = (id, skin, hair, c, x, z, yaw, far) => actor(sc, { ref: { id, name: '', num: '', height: 176, app: { skin, hair, hairColor: 1, beard: id === 'iv-c' ? 2 : 0, boots: 1, sleeves: 'longa' } }, kit: dark(c), quality: 'media', noName: true, far }, x, z, yaw);
    const me = actor(sc, { ref: Object.assign({}, o.ref, { isUser: true }), kit: o.kit, quality: q }, 0, 0, .12);
    const rep = crew(['iv-m', 'iv-d', 'iv-k'][o.who], [2, 4, 1][o.who], [8, 7, 3][o.who], ['#23304f', '#5a2230', '#2d3a36'][o.who], .64, .60, Math.atan2(-.64, -.60)), c2 = crew('iv-c', 3, 2, '#1d1f22', -1.45, 1.6, Math.atan2(1.45, -1.6), 1), c3 = crew('iv-j', 1, 2, '#6b6f74', -.95, 1.85, Math.atan2(.95, -1.85), 1);
    // microfone na altura do queixo do jogador, na ponta da mão do repórter
    const chin = new H.Vector3(.13, 1.49 * me.k, .27), mk = (a, cube) => { const g = new H.Group(); a.root.add(g); const b = new H.Mesh(keep(new H.CylinderGeometry(.013, .011, .2, 12)), keep(new H.MeshStandardMaterial({ color: 0x15171a, roughness: .5 }))); const hd = new H.Mesh(keep(new H.SphereGeometry(.028, 16, 12)), keep(new H.MeshStandardMaterial({ color: 0x24272b, roughness: 1 }))); hd.position.y = .115; g.add(b, hd); const k = box(.056, .045, .056, cube, 0, .068, 0, g); k.material.roughness = .5; return g; };
    const grip = (a, mic, tgt) => { a.hand('semi'); const l = a.root.worldToLocal(tgt.clone()), i = HAND_R * 3; const dir = new H.Vector3(l.x, 0, l.z).normalize(); reach(a, (l.x - dir.x * .17) / a.k, (l.y - .19) / a.k, (l.z - dir.z * .17) / a.k); const g = a.set(), e = i - 3, h = new H.Vector3(g[i], g[i + 1], g[i + 2]), f = h.clone().sub(new H.Vector3(g[e], g[e + 1], g[e + 2])).normalize(); h.addScaledVector(f, .085).multiplyScalar(a.k); h.y += .012; const d = l.clone().sub(h).normalize(); mic.position.copy(h).addScaledVector(d, .035); mic.quaternion.setFromUnitVectors(new H.Vector3(0, 1, 0), d); };
    sc.updateMatrixWorld(true); grip(rep, mk(rep, '#ffd21f'), chin); grip(c3, mk(c3, '#d5301f'), new H.Vector3(-.52, 1.34, 1.25));
    c2.pose.aR = [72, 2, 8]; c2.pose.eR = 62; c2.pose.aL = [62, 0, 26]; c2.pose.eL = 74;
    const cg = new H.Group(); cg.position.set(-1.24, 1.52, 1.37); cg.rotation.y = Math.atan2(1.24, -1.37); sc.add(cg); box(.13, .17, .34, '#17191c', 0, 0, 0, cg); const ln = new H.Mesh(keep(new H.CylinderGeometry(.055, .065, .16, 20)), keep(new H.MeshStandardMaterial({ color: 0x0b0c0e, roughness: .25 }))); ln.rotation.x = Math.PI / 2; ln.position.z = .24; cg.add(ln); box(.02, .02, .01, '#ff2a1a', .045, .06, .175, cg, '#ff2a1a'); box(.03, 1.44, .03, '#17191c', 0, -.8, 0, cg);
    // barreira entre jogador e imprensa
    box(3.2, .035, .05, '#3a4340', -.4, 1.0, 1.12); [-1.9, -.4, 1.1].forEach(x => box(.04, 1, .04, '#3a4340', x, .5, 1.12));

    const SH = { // [posição, alvo, campo de visão, deriva]
      wide: [[1.5, 1.85, 5.2], [-.1, 1.2, .1], 27, [-.6, -.1, -.6]], ask: [[.66, 1.62, -.74], [.62, 1.53, .6], 28, [-.08, 0, .04]],
      over: [[1.0, 1.66, 2.35], [.2, 1.55, .0], 25, [-.12, 0, -.12]], close: [[-.12, 1.58, 2.1], [.1, 1.57, 0], 21, [.08, 0, -.2]], end: [[.24, 1.56, 2.1], [.14, 1.55, 0], 23, [-.12, .02, .25]] };
    // o rosto muda com a altura do jogador
    const dy = (me.k - 1) * 1.55; let shot = SH.wide, t0 = 0, t = 0, last = 0, raf = 0, dead = false, talk = null, len = 6, fim = 0, still = calm();
    const g = me.set(), headY = g[HEAD * 3 + 1] * me.k;
    function anim() {
      const s = Math.sin, br = s(t * 1.7), mp = me.pose, rp = rep.pose, on = talk === 'me' && t < fim ? 1 : 0, rn = talk === 'rep' && t < fim ? 1 : 0;
      me.g = (me.g || 0) + (on - (me.g || 0)) * .08; rep.g = (rep.g || 0) + (rn - (rep.g || 0)) * .1; const G = me.g, Rg = rep.g;
      me.face({ talk: still ? 0 : on, mood: me.mood }); rep.face({ talk: still ? 0 : rn }); // boca de quem está com a legenda na tela
      mp.sp = [2 + br * .8, 5 + s(t * .5) * 2 + G * s(t * 1.1) * 3, s(t * .37) * 1.2]; mp.h = [0, s(t * .31) * 1.5, s(t * .37) * .9];
      mp.nk = [6 + s(t * .7) * 1.5 + G * (s(t * 4.1) * 2.6 + s(t * 2.3) * 2 - 3), 20 + s(t * .43) * 3 + G * (s(t * .9) * 9 - 7), s(t * .61) * 2 + G * s(t * 1.7) * 2.5];
      mp.aL = [2 + G * (20 + s(t * 1.9) * 7), 10 + G * 5, 8 + G * (14 + s(t * 2.6) * 10)]; mp.eL = 24 + G * (52 + s(t * 2.2) * 16);
      mp.aR = [2 + G * (6 + s(t * 1.3) * 4), 10, 8 + G * 8]; mp.eR = 24 + G * (22 + s(t * 1.7) * 12); me.set();
      rp.nk = [2 + Rg * (s(t * 4.6) * 2.4 + s(t * 2.1) * 1.6) + (1 - Rg) * Math.max(0, s(t * 2.4)) * 3 * on, s(t * .5) * 2, s(t * .8) * 2]; rp.aL = [16 + Rg * s(t * 2) * 8, 8, 30]; rp.eL = 78 + Rg * s(t * 2.7) * 12; rep.set();
      c3.pose.nk = [3, s(t * .4) * 3, 0]; c3.set(); c2.pose.nk = [4 + br * .5, -4, 0]; c2.set();
    }
    function frame(ts) {
      if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (!still) t += dt; else t = .6;
      const w = cvs.clientWidth, h = cvs.clientHeight; if (w !== cvs._w || h !== cvs._h) { cvs._w = w; cvs._h = h; ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.low ? 1.25 : 2)); ren.setSize(w, h, false); cam.aspect = w / h; }
      anim();
      const u = still ? 0 : Math.min(1, (t - t0) / len), e = u * u * (3 - 2 * u), [p, a, f, d] = shot, dyy = shot === SH.ask ? 0 : dy; cam.fov = f; cam.updateProjectionMatrix();
      cam.position.set(p[0] + d[0] * e + (still ? 0 : Math.sin(t * .9) * .006), p[1] + dyy + d[1] * e + (still ? 0 : Math.sin(t * 1.3) * .005), p[2] + d[2] * e);
      cam.lookAt(a[0], a[1] + dyy, a[2]);
      // sobe o quadro para o rosto ficar acima do painel de texto
      cam.setViewOffset(w, h, 0, h * (shot === SH.wide ? .08 : .17), w, h); ren.render(sc, cam);
    }
    raf = requestAnimationFrame(frame);
    return { shot(n, who, L, F) { shot = SH[n] || SH.over; t0 = t; talk = who || null; len = L || 9; fim = t + (F == null ? len : F); }, get state() { return { t, fim, talk, me: me.face({}).w, rep: rep.face({}).w }; }, still(v) { still = v; }, headY, dispose() { dead = true; cancelAnimationFrame(raf);[me, rep, c2, c3].forEach(a => a.dispose()); junk.forEach(x => x.dispose()); ren.dispose(); const x = ren.getContext().getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  }

  /* ---------- fluxo ---------- */
  const RELS = [['coach', 'Técnico'], ['fans', 'Torcida'], ['mates', 'Companheiros']];
  const fmt = n => (n > 0 ? '+' : '−') + (Math.round(Math.abs(n) * 10) / 10).toFixed(1).replace('.', ',');
  async function play(o) {
    const el = document.createElement('div'); el.className = 'iv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Entrevista'); el.innerHTML = '<div class="iv-load">Zona mista</div>';
    o.root.appendChild(el); const who = (o.who != null ? o.who : String(o.questions[0].id).split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 3;
    let w = null, dead = false, answered = 0, wake = null;
    const done = new Promise(res => { wake = res; }), quit = sk => { if (dead) return; dead = true; document.removeEventListener('keydown', key, true); wake({ answered, skipped: !!sk }); };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    try { await window.Players3D.load(); if (!dead) w = world({ el, ref: o.ref, kit: o.kit || {}, low: o.low, who }); window.Interview._w = w; } catch (e) { el.classList.add('flat'); if (window.console) console.warn('entrevista sem 3D:', e && e.message); }
    el.insertAdjacentHTML('beforeend', `<header class="iv-top"><b>Zona mista</b><span class="iv-n"></span><button class="iv-skip">Pular entrevista</button></header><section class="iv-box" aria-live="polite"></section>`);
    const ld = el.querySelector('.iv-load'); if (ld) ld.classList.add('out');
    const box = el.querySelector('.iv-box'), num = el.querySelector('.iv-n'), cut = (n, a, L, F) => w && w.shot(n, a, L, F);
    el.querySelector('.iv-skip').onclick = () => quit(true);
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); quit(true); } else if (/^[1-4]$/.test(e.key)) { const b = box.querySelectorAll('.iv-ch button')[+e.key - 1]; if (b) { e.stopPropagation(); b.click(); } } }
    document.addEventListener('keydown', key, true);
    (async () => {
      cut('wide', null, 7); await wait(calm() ? 200 : 1900);
      for (let i = 0; i < o.questions.length && !dead; i++) {
        const q = o.questions[i]; num.textContent = o.questions.length > 1 ? `Pergunta ${i + 1} de ${o.questions.length}` : '';
        const secs = s => Math.min(9, Math.max(1.6, .5 + String(s).length * .062)), ql = secs(q.text); // tempo de fala pelo tamanho da frase
        cut('ask', 'rep', 7, ql);
        box.className = 'iv-box in'; box.innerHTML = `<p class="iv-who">${REP[who]}</p><p class="iv-q">${esc(q.text)}</p><div class="iv-ch">${q.choices.map(c => `<button data-id="${esc(c.id)}">${esc(c.text)}</button>`).join('')}</div>`;
        const tm = setTimeout(() => cut('over', 'rep', 14, Math.max(0, ql - 2.6)), calm() ? 0 : 2600);
        const b = await new Promise(r => box.querySelectorAll('.iv-ch button').forEach(x => { x.onclick = () => r(x); })); clearTimeout(tm); if (dead) return;
        const r = o.say(b.dataset.id) || {}; answered++;
        cut(i % 2 ? 'end' : 'close', 'me', 8, secs(b.textContent));
        const chips = RELS.map(([k, l]) => { const v = (r.relDelta || {})[k] || 0; return Math.abs(v) < .1 ? '' : `<li class="${v > 0 ? 'up' : 'down'}"><b>${fmt(v)}</b>${l}</li>`; }).join('');
        const lastQ = i === o.questions.length - 1;
        box.className = 'iv-box ans in'; box.innerHTML = `<p class="iv-who">${esc(o.ref.name)}</p><p class="iv-q">“${esc(b.textContent)}”</p><div class="iv-fx"><ul>${chips || '<li class="eq">Sem efeito nas relações</li>'}</ul><p>${esc(r.msg || '')}${r.news ? ' <em>Saiu nas notícias.</em>' : ''}</p><button class="iv-go">${lastQ ? 'Encerrar' : 'Próxima pergunta'}</button></div>`;
        await new Promise(r2 => { box.querySelector('.iv-go').onclick = r2; });
      }
      quit(false);
    })();
    const out = await done; el.classList.add('bye'); await wait(calm() ? 0 : 260); if (w) w.dispose(); el.remove(); return out;
  }
  window.Interview = { play };
})();
