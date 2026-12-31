/* Interview — cena 3D de entrevista, em três cenários: zona mista, beira do campo e sala de coletiva.
 * play({ root, ref, kit, club, palco:'mista'|'campo'|'coletiva', questions:[{id,text,choices:[{id,text}]}], say(id) -> {msg, relDelta, news, promise, reply, follow}, low }) -> Promise<{answered, skipped}>
 * As perguntas e os efeitos vêm de Career.pendingTalks / Career.talk; aqui só há cena e interface. */
(function () {
  'use strict';
  const NB = 22, PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20], CH = { 7: 8, 8: 9, 11: 12, 12: 13, 14: 15, 15: 16, 18: 19, 19: 20 };
  const HAND_R = 13, HEAD = 5;
  const ADS = window.PATROCINIOS ? PATROCINIOS.marcas.filter((p, i) => i !== 4).map(p => [p[0], p[0] === 'TINTAS COLORÊ' ? p[3] : p[2]]) : [['ZUMBRA', '#1b1b20'], ['BANCO LUMIVO', '#4b1fa8'], ['VOAVIA', '#0b3f8f'], ['CAFÉ BRAVILHO', '#7a3a14'], ['FIBRALUX', '#0878a8'], ['TINTAS COLORÊ', '#d5301f'], ['PITANGUÁ', '#0c7a43']];
  // repórteres: [nome, pele, cabelo, barba, roupa]
  const REP = [['Murilo, do Correio do Gramado', 2, 3, 1, '#23304f'], ['Nando, da Rádio Arquibancada', 4, 1, 0, '#5a2230'], ['Caio, do Portal Escanteio', 1, 2, 2, '#2d3a36'], ['Tadeu, da TV Alambrado', 3, 2, 3, '#4a4f56']];
  const PALCO = { mista: 'Zona mista', campo: 'Beira do campo', coletiva: 'Sala de coletiva' };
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
        D[c].copy(D[3]); rot(rot(rot(D[c + 1].copy(D[c]), Z, sg * (a[1] + 7.4)), X, -a[0]), Y, -sg * a[2]); rot(D[c + 2].copy(D[c + 1]), X, -p['e' + s]); D[c + 3].copy(D[c + 2]); if (p.mao) { rot(D[c + 3], Z, sg * p.mao[0]); rot(D[c + 3], X, p.mao[1]); }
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
    a.pl = pl; a.set2 = (c, ph) => pl._raw(data.clips[c] ? c : name, ((ph % 1) + 1) % 1, false); a.set(); return a;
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
  const blur = (x, n) => { if ('filter' in x) x.filter = n ? `blur(${n}px)` : 'none'; };
  // corredor da zona mista: parede do clube, portas, cartazes e a boca do túnel com o gramado aceso
  const hallTex = (kit, tunel) => cv(2048, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#59645f'); g.addColorStop(.6, '#77827c'); g.addColorStop(1, '#4b544f'); x.fillStyle = g; x.fillRect(0, 0, w, h); blur(x, 5);
    x.fillStyle = kit.shirt || '#0e7039'; x.fillRect(0, 300, w, 130); x.fillStyle = kit.shirt2 || '#ffffff'; x.fillRect(0, 288, w, 12);
    for (let i = 0; i < 4; i++) { const c = 60 + i * 512; x.fillStyle = '#2b3330'; x.fillRect(c, 130, 120, 312); x.fillStyle = '#e9f3ee'; x.fillRect(c + 28, 168, 64, 74); x.fillStyle = ADS[i][1]; x.fillRect(c + 190, 120, 190, 130); x.fillStyle = '#fff'; x.fillRect(c + 215, 172, 140, 22); }
    if (tunel) [300, 1400].forEach(c => { x.fillStyle = '#10201a'; x.fillRect(c - 12, 84, 344, 360); x.fillStyle = '#b9d8ee'; x.fillRect(c, 96, 320, 110); x.fillStyle = '#7d5a4a'; x.fillRect(c, 190, 320, 70); x.fillStyle = '#4fae58'; x.fillRect(c, 256, 320, 186); x.fillStyle = '#fff'; x.fillRect(c, 330, 320, 8); for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(c + 30 + i * 52, 120, 13, 0, 7); x.fill(); } });
  });
  // arquibancada cheia: gente miúda nas cores do clube, cobertura, refletores e placas na beira
  const standTex = kit => cv(2048, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, '#0b1626'); g.addColorStop(1, '#27425f'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#141c22'; x.fillRect(0, 96, w, 60); x.fillStyle = '#39454d'; x.fillRect(0, 90, w, 9); x.fillStyle = '#23292e'; x.fillRect(0, 150, w, 290);
    let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647, cor = [kit.shirt || '#0e7039', kit.shirt || '#0e7039', kit.shirt2 || '#ffffff', '#e9e6dc', '#30353b', '#7c8790'], pele = ['#5b3a28', '#8a5a3c', '#c58d68', '#e2b48f'];
    blur(x, 2); for (let l = 0; l < 22; l++) { const y = 158 + l * 12.4 + (l > 10 ? 10 : 0), z = 5.4 + l * .13; for (let i = 0; i < w / 11; i++) { if (r() < .1) continue; const a = i * 11 + r() * 6, u = r() < .25 ? 7 : 0; x.fillStyle = cor[r() * 6 | 0]; x.fillRect(a - z * .7, y - u + 3, z * 1.4, 11); x.fillStyle = pele[r() * 4 | 0]; x.beginPath(); x.arc(a, y - u, z * .47, 0, 7); x.fill(); } }
    x.fillStyle = '#12181c'; x.fillRect(0, 290, w, 9);
    blur(x, 2); for (let i = 0; i < 8; i++) { const a = ADS[i % 7]; x.fillStyle = a[1]; x.fillRect(i * 256, 440, 254, 46); x.fillStyle = '#fff'; x.font = '900 30px Anybody, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(a[0], i * 256 + 127, 474, 236); } x.fillStyle = '#2f7d3b'; x.fillRect(0, 486, w, 26);
    blur(x, 6); for (let i = 0; i < 4; i++) { x.fillStyle = '#fffbe8'; x.fillRect(190 + i * 512, 36, 110, 34); }
  });
  const lawnTex = () => cv(512, 512, (x, w) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#2f7d3b' : '#3a8f47'; x.fillRect(0, i * 64, w, 64); } let n = 3; for (let i = 0; i < 5000; i++) { n = (n * 16807) % 2147483647; x.fillStyle = i % 2 ? 'rgba(20,60,25,.25)' : 'rgba(150,200,110,.16)'; x.fillRect(n % 512, (n >> 9) % 512, 2, 3); } });
  /* Figurantes: modelos leves da beira do campo numa malha só, com balanço no vértice. L = [modelo, x, z, olhaX, olhaZ, cor] */
  // de perto o rosto pintado no vértice vira máscara: ele é suavizado para o tom da pele
  function gente(L, uT, keep) { // pés: o modelo leve vem descalço, a sola e o peito do pé viram sapato escuro
    const M = window.StadiumProps && window.StadiumProps.modelos && window.StadiumProps.modelos(); L = M ? L.filter(p => M[p[0]]) : []; if (!L.length) return null;
    let nv = 0, ni = 0; L.forEach(p => { const m = M[p[0]][0]; nv += m.nv; ni += m.nt * 3; }); const H = T(), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), A = new Float32Array(nv), I = new Uint32Array(ni), lin = v => Math.pow(v, 2.2); let v = 0, k = 0;
    L.forEach((p, j) => { const m = M[p[0]][0], a = Math.atan2(p[3] - p[1], p[4] - p[2]), s = Math.sin(a), c = Math.cos(a), t = new H.Color(p[5]), pe = [1, .86, .94, .78][j % 4], tc = [t.r, t.g, t.b], pm = [0, 0, 0]; let topo = 0, np = 0;
      for (let i = 0; i < m.nv; i++) { topo = Math.max(topo, m.P[i * 3 + 1]); const c0 = i * 4; if (m.M[i] < 25 && m.C[c0] > 90 && m.C[c0] > m.C[c0 + 2] * 1.25) { np++; for (let h = 0; h < 3; h++) pm[h] += m.C[c0 + h] / 255; } }
      let hx = 0, hz = 0, hn = 0; for (let i = 0; i < m.nv; i++) if (topo - m.P[i * 3 + 1] < 500) { hx += m.P[i * 3] / 1e4; hz += m.P[i * 3 + 2] / 1e4; hn++; } hx /= hn; hz /= hn;
      for (let i = 0; i < m.nv; i++) { const q = i * 3, b = (v + i) * 3, x = m.P[q] / 1e4, z = m.P[q + 2] / 1e4, nx = m.N[q] / 127, nz = m.N[q + 2] / 127, f = m.M[i] > 110 ? m.M[i] / 255 : 0, y1 = (topo - m.P[q + 1]) / 1e4, rosto = np && y1 > .07 && y1 < .25 && Math.hypot(x - hx, z - hz) < .125 && nz > -.2 ? .84 : 0, ao = m.C[i * 4 + 3] / 255 * (1 - rosto) + rosto * .95; P[b] = p[1] + x * c + z * s; P[b + 1] = m.P[q + 1] / 1e4 + (p[6] || 0); P[b + 2] = p[2] - x * s + z * c; N[b] = nx * c + nz * s; N[b + 1] = m.N[q + 1] / 127; N[b + 2] = nz * c - nx * s; A[v + i] = j * 1.7;
        const r0 = m.C[i * 4], pl = f < .1 && r0 > m.C[i * 4 + 2] * 1.25 && r0 > 80 ? pe : 1; for (let h = 0; h < 3; h++) { const o = m.C[i * 4 + h] / 255, cr = (o * .9 * pl * (1 - f) + tc[h] * (.35 + .9 * o) * f) * ao; C[b + h] = m.P[q + 1] < 950 ? .012 : lin(cr * (1 - rosto) + rosto * .9 * pe * pm[h] / (np || 1)); } }
      for (let i = 0; i < m.nt * 3; i++) I[k++] = m.I[i] + v; v += m.nv; });
    const g = keep(new H.BufferGeometry()); [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aP', A, 1]].forEach(q => g.setAttribute(q[0], new H.BufferAttribute(q[1], q[2]))); g.setIndex(new H.BufferAttribute(I, 1));
    const mt = keep(new H.MeshLambertMaterial({ vertexColors: true })); mt.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aP;uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat al=smoothstep(.2,1.6,position.y);transformed.x+=sin(uT*(.8+fract(aP)*.6)+aP)*.03*al;transformed.z+=sin(uT*(.6+fract(aP*3.)*.5)+aP*2.)*.022*al;transformed.y+=sin(uT*1.6+aP)*.004*al;'); };
    return new H.Mesh(g, mt);
  }
  function world(o) {
    const H = T(), cvs = document.createElement('canvas'); cvs.className = 'iv-cv'; o.el.prepend(cvs);
    const ren = new H.WebGLRenderer({ canvas: cvs, antialias: true }); window.Grade.apply(ren, 'estudio');
    const mista = o.palco === 'mista', campo = o.palco === 'campo', sala = o.palco === 'coletiva', uT = { value: 0 }, sit = sala ? -.44 : 0;
    const sc = new H.Scene(), cam = new H.PerspectiveCamera(26, 1.6, .1, 60), junk = [], keep = x => (junk.push(x), x);
    sc.background = new H.Color(campo ? '#0e1a2a' : '#3b4540'); if (window.Imagem) keep(window.Imagem.estudio(ren, sc, .6));
    const box = (w, h, d, c, x, y, z, par, em) => { const m = new H.Mesh(keep(new H.BoxGeometry(w, h, d)), keep(new H.MeshStandardMaterial({ color: new H.Color(c).convertSRGBToLinear(), roughness: .7, emissive: em || '#000' }))); m.position.set(x, y, z); (par || sc).add(m); return m; };
    sc.add(new H.HemisphereLight(0xeaf2ff, campo ? 0x3f6a42 : 0x5a5f58, .62));
    [[0xfff0da, 1.05, 2.6, 3.4, 3.4], [0xdce9ff, .4, -3.2, 2.4, 2.6], [0xffffff, .7, -1.6, 3.4, -2.4]].forEach(l => { const d = new H.DirectionalLight(l[0], l[1]); d.position.set(l[2], l[3], l[4]); sc.add(d); });
    // cenário: tudo o que a câmera alcança, inclusive atrás do repórter
    const chao = (tex, cor, rep) => { if (tex) { tex.wrapS = tex.wrapT = H.RepeatWrapping; tex.repeat.set(rep, rep); } const m = new H.Mesh(keep(new H.CircleGeometry(campo ? 26 : 9, 40)), keep(new H.MeshStandardMaterial({ color: cor, map: tex, roughness: .92 }))); m.rotation.x = -Math.PI / 2; sc.add(m); };
    const volta = (tex, raio, alt, y, n, cor) => { tex.wrapS = H.RepeatWrapping; tex.repeat.x = -n; const m = new H.Mesh(keep(new H.CylinderGeometry(raio, raio, alt, 48, 1, true)), keep(new H.MeshBasicMaterial({ map: tex, side: H.BackSide, toneMapped: false, color: cor }))); m.position.y = y; sc.add(m); return m; };
    const painel = (x, z, w, ry) => { const g = new H.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0; sc.add(g); const pt = keep(panelTex()); pt.repeat.set(w / 5.6, 1); pt.wrapS = H.RepeatWrapping; const p = new H.Mesh(keep(new H.PlaneGeometry(w, 2.8)), keep(new H.MeshBasicMaterial({ map: pt, color: 0xb9bdb4, toneMapped: false }))); p.position.y = 1.42; g.add(p); box(w + .2, .06, .08, '#20282a', 0, 2.85, -.02, g); box(w + .2, .09, .1, o.kit.shirt || '#0e7039', 0, .03, .04, g); };
    // refletor de TV num tripé
    const luz = (x, z, y) => { const g = new H.Group(); g.position.set(x, 0, z); g.lookAt(0, 0, 0); sc.add(g); box(.04, y, .04, '#1a1d20', 0, y / 2, 0, g); box(.5, .36, .1, '#17191c', 0, y, 0, g); box(.44, .3, .02, '#fff6e0', 0, y, .06, g, '#fff1d0'); };
    const K1 = o.kit.shirt || '#0e7039', figs = [], perto = []; let i0 = 0;
    if (mista) {
      painel(-.2, -.95, 5.6); volta(keep(hallTex(o.kit, 1)), 6.2, 4.2, 2.1, 1.5, 0xc9cfca); chao(null, 0x394540);
      luz(-2.5, 3.0, 2.25); luz(2.7, 2.3, 2.3); for (let i = 0; i < 3; i++) box(2.2, .05, .4, '#f4f8ff', -2.4 + i * 2.4, 3.4, 2.4, 0, '#dfe9f2');
      figs.push(['cinegra', 1.75, 2.35, .1, 0, '#22303c'], ['fotoB', .55, 2.75, 0, 0, '#e8792b'], ['segA', 3.1, 1.2, 0, .6, '#e3e04a'], ['emPe', 1.2, 3.5, .4, 0, '#8a3b46'], ['tecCruz', -.2, 3.5, 0, 0, '#4d6f8c'], ['cinegra', -2.55, 2.1, 0, 0, '#3a3f45'], ['fotoB', 2.6, 3.4, .2, 0, '#58a8d8'], ['quarto', -3.2, 3.3, 0, 0, '#7a6a4a'], ['segB', -3.5, .5, 0, 1, '#e3e04a']);
    } else if (campo) {
      const st = keep(standTex(o.kit)); volta(st, 24, 11.6, 5.1, 2, 0xe6ebe8); chao(keep(lawnTex()), 0xb9c4b0, 7);
      // linha lateral, banco de reservas ao longe e câmeras
      box(30, .012, .12, '#f4f6f0', 0, .003, -2.6); box(5, .1, 1, '#1d2126', -5.2, .3, -7.4); box(5.2, 2, .06, '#30505c', -5.2, 1.05, -8); box(5.2, .06, 1.5, '#dfe6e8', -5.2, 2.05, -7.4);
      luz(2.9, 2.0, 2.3); luz(-2.7, 2.9, 2.2);
      ['sentA', 'sentB', 'sentC', 'sentD', 'sentA'].forEach((m, i) => figs.push([m, -7 + i * .9, -7.3, -7 + i * .9, 0, K1])); figs.push(['tecAponta', -2.2, -6.6, 4, -3, '#22262c'], ['segA', 2.9, -5.2, 2.6, 4, '#e3e04a'], ['cinegra', 4.6, -4.4, 0, -1, '#22303c'], ['gandula', -4.2, -4.6, 0, -2, '#f0e64a'], ['quarto', 6.4, -7.6, 0, -4, '#14161a'], ['fotoA', 1.35, -7.2, 0, 0, '#e8792b'], ['fotoB', 1.75, 2.6, .1, 0, '#58a8d8'], ['cinegra', .5, 3.3, 0, 0, '#22303c'], ['segB', 3.4, 4.2, 0, 8, '#f07a1c'], ['emPe', -.7, 4.4, 0, 0, K1], ['gandulaAg', 4.6, 6.5, 0, 0, '#f0e64a']);
    } else {
      painel(0, -1.15, 5.6); painel(-4, .3, 4, 1.1); painel(4, .3, 4, -1.1); volta(keep(hallTex(o.kit)), 7.4, 4.2, 2.1, 1.5, 0xaeb5b0); chao(null, 0x4a3b34); i0 = sc.children.length;
      const pano = new H.Color(K1).lerp(new H.Color('#101512'), .55).getStyle(); box(3.6, .05, .8, '#e9ece6', 0, .755, .72); box(3.56, .74, .04, pano, 0, .37, 1.08); box(3.6, .03, .02, o.kit.shirt2 || '#ffd21f', 0, .62, 1.105);
      box(.5, .06, .46, '#15181b', 0, .44, -.06); box(.5, .62, .06, '#15181b', 0, .82, -.3);
      [[-.95, '#5fa8d8'], [.85, '#5fa8d8'], [.98, '#d8e6ea']].forEach(q => { const b = new H.Mesh(keep(new H.CylinderGeometry(.03, .032, .2, 14)), keep(new H.MeshStandardMaterial({ color: q[1], roughness: .15, transparent: true, opacity: .75 }))); b.position.set(q[0], .88, .7); sc.add(b); }); box(.3, .1, .02, '#f7f8f4', -.55, .83, .98); perto.push(...sc.children.slice(i0));
      luz(-3.1, 4.6, 2.35); luz(3.1, 4.7, 2.35); for (let i = 0; i < 3; i++) box(2.2, .05, .4, '#f4f8ff', -2.4 + i * 2.4, 3.6, 3, 0, '#dfe9f2');
      const rp = ['#4d6f8c', '#8a3b46', '#5b6b4a', '#7a6a4a', '#3c4654', '#9a7b4e']; for (let l = 0; l < 2; l++) for (let i = 0; i < 6; i++) { const x = -2.6 + i * 1.02 + l * .3, z = 3.05 + l * 1.05; if (!l && i === 3) continue; figs.push([['sentA', 'sentB', 'sentC', 'sentD'][(i + l * 3) % 4], x, z, x * .4, 0, rp[(i * 2 + l) % 6]]); box(.44, .05, .42, '#22272b', x, .4, z + .04); box(.44, .4, .04, '#22272b', x, .74, z + .26); }
      figs.push(['cinegra', -1.5, 5.3, 0, 0, '#22303c'], ['cinegra', 1.2, 5.4, 0, 0, '#3a3f45'], ['fotoB', 0, 5.2, 0, 0, '#e8792b'], ['segB', 3.9, 3.4, 0, 1, '#1d2126'], ['emPe', -3.7, 3.6, 0, 1, '#4d6f8c'], ['fotoA', 1.75, 2.2, 0, 0, '#58a8d8']);
    }
    const pov = gente(figs.filter(f => f[2] <= 1.5), uT, keep), povF = gente(figs.filter(f => f[2] > 1.5), uT, keep); if (pov) sc.add(pov); if (povF) sc.add(povF);      // povF: quem fica atrás do repórter
    // sombra de contato de todo mundo e clarões das máquinas fotográficas
    const bt = keep(cv(64, 64, x => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); })), pes = figs.map(f => [f[1], f[2]]).concat([[0, 0], [.64, .6]]), sb = new H.InstancedMesh(keep(new H.PlaneGeometry(.95, .95)), keep(new H.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false })), pes.length), mx = new H.Matrix4().makeRotationX(-Math.PI / 2); pes.forEach((p, i) => { mx.setPosition(p[0], .008, p[1]); sb.setMatrixAt(i, mx); }); sc.add(sb); keep(sb);
    const ft = keep(cv(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.2, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); })), maq = figs.filter(f => /^foto/.test(f[0])).map(f => { const L = Math.hypot(f[1], f[2]) || 1; return [f[1] * (1 - .35 / L), f[0] === 'fotoA' ? .95 : 1.55, f[2] * (1 - .35 / L), .7]; });
    if (campo) for (let i = 0; i < 9; i++) { const a = i * .73 + .3; maq.push([Math.sin(a) * 23, 3.4 + (i * 7 % 5) * .9, -Math.cos(a) * 23, 1.3]); }
    const clar = maq.map((p, i) => { const s = new H.Sprite(keep(new H.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }))); s.position.set(p[0], p[1], p[2]); s.scale.setScalar(p[3]); s._t = 1 + i * 1.3; sc.add(s); return s; });

    i0 = sc.children.length;
    const dark = c => ({ shirt: c, shirt2: c, pattern: 'solid', shorts: '#101215', socks: '#101215', num: '#fff' }), q = o.low ? 'media' : 'alta', crew = (id, skin, hair, c, x, z, yaw, far, beard) => actor(sc, { ref: { id, name: '', num: '', height: 176, app: { skin, hair, hairColor: 1, beard: beard || 0, boots: 1, sleeves: 'longa' } }, kit: dark(c), quality: 'media', noName: true, far }, x, z, yaw);
    const me = actor(sc, { ref: Object.assign({}, o.ref, { isUser: true }), kit: o.kit, quality: q }, 0, 0, .12);
    const RP = REP[o.who], rx = sala ? .46 : .64, rz = sala ? 3.0 : .60, rep = crew('iv-r' + o.who, RP[1], RP[2], RP[4], rx, rz, Math.atan2(-rx, -rz), 0, RP[3]), c2 = !sala && crew('iv-c', 3, 2, '#1d1f22', -1.45, 1.6, Math.atan2(1.45, -1.6), 1, 2), c3 = !sala && crew('iv-j', 1, 2, '#6b6f74', -.95, 1.85, Math.atan2(.95, -1.85), 1, 1);
    if (sala) { me.root.position.y = sit; Object.assign(me.pose, { tL: [86, 10, 8], tR: [86, 10, 8], kL: 84, kR: 84 }); }
    // microfone na altura do queixo do jogador, na ponta da mão do repórter
    const chin = new H.Vector3(.13, 1.49 * me.k, .27), mk = (a, cube) => { const g = new H.Group(); a.root.add(g); const b = new H.Mesh(keep(new H.CylinderGeometry(.013, .011, .2, 12)), keep(new H.MeshStandardMaterial({ color: 0x15171a, roughness: .5 }))); const hd = new H.Mesh(keep(new H.SphereGeometry(.028, 16, 12)), keep(new H.MeshStandardMaterial({ color: 0x24272b, roughness: 1 }))); hd.position.y = .115; g.add(b, hd); const k = box(.056, .045, .056, cube, 0, .068, 0, g); k.material.roughness = .5; return g; };
    const grip = (a, mic, tgt) => { a.hand('semi'); const l = a.root.worldToLocal(tgt.clone()), i = HAND_R * 3; const dir = new H.Vector3(l.x, 0, l.z).normalize(); reach(a, (l.x - dir.x * .17) / a.k, (l.y - .19) / a.k, (l.z - dir.z * .17) / a.k); const g = a.set(), e = i - 3, h = new H.Vector3(g[i], g[i + 1], g[i + 2]), f = h.clone().sub(new H.Vector3(g[e], g[e + 1], g[e + 2])).normalize(); h.addScaledVector(f, .085).multiplyScalar(a.k); h.y += .012; const d = l.clone().sub(h).normalize(); mic.position.copy(h).addScaledVector(d, .035); mic.quaternion.setFromUnitVectors(new H.Vector3(0, 1, 0), d); };
    sc.updateMatrixWorld(true); const boca = rep.root.localToWorld(new H.Vector3(-.07, 1.4 * rep.k, .43)); grip(rep, mk(rep, '#ffd21f'), sala ? boca : chin);
    if (sala) [[-.17, '#ffd21f', -.2], [0, '#d5301f', 0], [.17, '#4b1fa8', .2]].forEach(q => { const g = new H.Group(); g.position.set(q[0], .78, .62); g.rotation.set(-.38, -q[2], 0); sc.add(g); box(.1, .02, .1, '#15171a', 0, .005, 0, g); box(.014, .24, .014, '#15171a', 0, .12, 0, g); box(.05, .045, .05, q[1], 0, .235, 0, g); const c = new H.Mesh(keep(new H.SphereGeometry(.026, 14, 10)), keep(new H.MeshStandardMaterial({ color: 0x24272b, roughness: 1 }))); c.position.y = .285; g.add(c); });
    else {
    grip(c3, mk(c3, '#d5301f'), new H.Vector3(-.52, 1.34, 1.25));
    c2.pose.aR = [72, 2, 8]; c2.pose.eR = 62; c2.pose.aL = [62, 0, 26]; c2.pose.eL = 74;
    const cg = new H.Group(); cg.position.set(-1.24, 1.52, 1.37); cg.rotation.y = Math.atan2(1.24, -1.37); sc.add(cg); box(.13, .17, .34, '#17191c', 0, 0, 0, cg); const ln = new H.Mesh(keep(new H.CylinderGeometry(.055, .065, .16, 20)), keep(new H.MeshStandardMaterial({ color: 0x0b0c0e, roughness: .25 }))); ln.rotation.x = Math.PI / 2; ln.position.z = .24; cg.add(ln); box(.02, .02, .01, '#ff2a1a', .045, .06, .175, cg, '#ff2a1a'); box(.03, 1.44, .03, '#17191c', 0, -.8, 0, cg);
    }
    // barreira entre jogador e imprensa
    if (mista) { box(3.2, .035, .05, '#3a4340', -.4, 1.0, 1.12); [-1.9, -.4, 1.1].forEach(x => box(.04, 1, .04, '#3a4340', x, .5, 1.12)); }

    // Fundo fora de foco, como lente de TV: cenário e figurantes vão para uma textura menor, borrada na placa de
    // vídeo (o filtro do canvas não existe no Safari), e só quem está em cena é desenhado nítido por cima.
    perto.push(...sc.children.slice(i0)); perto.forEach(x => x.traverse(y => y.layers.set(1))); sc.traverse(x => { if (x.isLight) x.layers.enable(1); });
    const fdo = keep(new H.WebGLRenderTarget(640, 400, { type: H.HalfFloatType, minFilter: H.LinearFilter, magFilter: H.LinearFilter })); fdo.samples = 4;
    const lente = keep(new H.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: fdo.texture }, r: { value: new H.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform vec2 r;void main(){vec3 s=vec3(0.);float n=0.;for(int i=0;i<30;i++){float f=float(i),a=f*2.39996,d=sqrt((f+.5)/30.);vec3 c=min(texture2D(t,u+vec2(cos(a),sin(a))*d*r).rgb,vec3(4.));float w=1.+dot(c,vec3(.6));s+=c*w;n+=w;}gl_FragColor=vec4(s/n,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }));
    const tela = new H.Scene(), camT = new H.Camera(); { const q = new H.Mesh(keep(new H.PlaneGeometry(2, 2)), lente); q.frustumCulled = false; tela.add(q); } const ceu = sc.background;
    const desenha = () => {
      if (povF) povF.visible = shot === SH.ask; const foco = shot === SH.wide ? .008 : .0135, au = ren.autoClear;
      fdo.setSize(Math.round(400 * cam.aspect), 400); lente.uniforms.r.value.set(foco, foco * cam.aspect);
      cam.layers.set(0); sc.background = ceu; ren.setRenderTarget(fdo); ren.clear(); ren.render(sc, cam); ren.setRenderTarget(null); ren.autoClear = true; ren.render(tela, camT);
      ren.autoClear = false; sc.background = null; cam.layers.set(1); ren.clearDepth(); ren.render(sc, cam); ren.autoClear = au;
    };

    const SH = Object.assign({ // [posição, alvo, campo de visão, deriva]
      wide: [[2.5, 1.95, 4.6], [-.1, 1.2, .1], 34, [-.9, -.15, -.7]], ask: [[.26, 1.62, -.86], [.62, 1.5, .6], 33, [.05, 0, .05]],
      over: [[1.0, 1.66, 2.35], [.2, 1.55, .0], 27, [-.12, 0, -.12]], close: [[-.12, 1.58, 2.1], [.1, 1.57, 0], 22, [.08, 0, -.2]], end: [[.5, 1.56, 2.1], [.14, 1.55, 0], 25, [-.12, .02, .25]] },
      campo && { wide: [[2.0, 1.6, 4.7], [-.1, 1.52, 0], 25, [-.9, .05, -.5]], over: [[1.15, 1.6, 2.35], [.15, 1.55, 0], 29, [-.2, 0, -.12]], end: [[.62, 1.45, 2.2], [.12, 1.53, 0], 31, [-.15, .04, .15]] },
      sala && { wide: [[2.7, 2.2, 5.0], [0, .95, .4], 38, [-1.3, -.2, -.6]], ask: [[-.55, 1.42, .95], [.46, 1.42, 3], 31, [.1, 0, .12]], over: [[-.42, 1.98, 4.0], [.12, 1.62, 0], 27, [.08, 0, -.3]], close: [[-.35, 1.62, 2.3], [.02, 1.56, 0], 25, [.12, 0, -.2]], end: [[.8, 1.6, 2.2], [.02, 1.55, 0], 26, [-.15, .02, .1]] });
    // o rosto muda com a altura do jogador
    const dy = (me.k - 1) * 1.55 + sit; let shot = SH.wide, t0 = 0, t = 0, last = 0, raf = 0, dead = false, talk = null, len = 6, fim = 0, still = calm();
    const g = me.set(), headY = g[HEAD * 3 + 1] * me.k;
    function anim() {
      const s = Math.sin, br = s(t * 1.7), mp = me.pose, rp = rep.pose, on = talk === 'me' && t < fim ? 1 : 0, rn = talk === 'rep' && t < fim ? 1 : 0;
      me.g = (me.g || 0) + (on - (me.g || 0)) * .08; rep.g = (rep.g || 0) + (rn - (rep.g || 0)) * .1; const G = me.g, Rg = rep.g;
      uT.value = t; if (!still) clar.forEach(c => { const k = t - c._t; c.material.opacity = k > 0 && k < .16 ? 1 - k / .16 : 0; if (k > .16) c._t = t + 1.6 + Math.random() * 6; });
      me.face({ talk: still ? 0 : on * .6, mood: me.mood || null }); rep.face({ talk: still ? 0 : rn * .6, mood: rn ? null : rep.mood || null }); // boca de quem está com a legenda na tela
      mp.sp = [2 + br * .8, 5 + s(t * .5) * 2 + G * s(t * 1.1) * 3, s(t * .37) * 1.2]; mp.h = [0, s(t * .31) * 1.5, s(t * .37) * .9];
      mp.nk = [6 + s(t * .7) * 1.5 + G * (s(t * 4.1) * 2.6 + s(t * 2.3) * 2 - 3), 20 + s(t * .43) * 3 + G * (s(t * .9) * 9 - 7), s(t * .61) * 2 + G * s(t * 1.7) * 2.5];
      mp.aL = [2 + G * (20 + s(t * 1.9) * 7), 10 + G * 5, 8 + G * (14 + s(t * 2.6) * 10)]; mp.eL = 24 + G * (52 + s(t * 2.2) * 16);
      mp.aR = [2 + G * (6 + s(t * 1.3) * 4), 10, 8 + G * 8]; mp.eR = 24 + G * (22 + s(t * 1.7) * 12);
      if (sala) { mp.sp[0] = 9 + br * .8; mp.nk[0] -= 3; mp.nk[1] -= 14; mp.aL = [36 + G * (6 + s(t * 1.9) * 5), 12, 26 + G * s(t * 2.6) * 8]; mp.eL = 70 + G * (14 + s(t * 2.2) * 12); mp.aR = [36, 12, 26]; mp.eR = 70 + G * (s(t * 1.7) * 8 + 5); } me.set();
      rp.nk = [2 + Rg * (s(t * 4.6) * 2.4 + s(t * 2.1) * 1.6) + (1 - Rg) * Math.max(0, s(t * 2.4)) * 3 * on, s(t * .5) * 2, s(t * .8) * 2]; rp.aL = [16 + Rg * s(t * 2) * 8, 8, 30]; rp.eL = 78 + Rg * s(t * 2.7) * 12; rep.set(); if (sala) return;
      c3.pose.nk = [3, s(t * .4) * 3, 0]; c3.set(); c2.pose.nk = [4 + br * .5, -4, 0]; c2.set();
    }
    function frame(ts) {
      if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (!still) t += dt; else t = .6;
      const w = cvs.clientWidth, h = cvs.clientHeight; if (w !== cvs._w || h !== cvs._h) { cvs._w = w; cvs._h = h; ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.low ? 1.25 : 2)); ren.setSize(w, h, false); cam.aspect = w / h; }
      anim();
      const u = still ? 0 : Math.min(1, (t - t0) / len), e = u * u * (3 - 2 * u), [p, a, f, d] = shot, dyy = shot === SH.ask || shot === SH.wide ? 0 : dy; cam.fov = f; cam.updateProjectionMatrix();
      cam.position.set(p[0] + d[0] * e + (still ? 0 : Math.sin(t * .9) * .006), p[1] + dyy + d[1] * e + (still ? 0 : Math.sin(t * 1.3) * .005), p[2] + d[2] * e);
      cam.lookAt(a[0], a[1] + dyy, a[2]);
      // sobe o quadro para o rosto ficar acima do painel de texto
      cam.setViewOffset(w, h, 0, h * (shot === SH.wide ? .08 : .17), w, h); desenha();
    }
    raf = requestAnimationFrame(frame);
    return { shot(n, who, L, F) { shot = SH[n] || SH.over; t0 = t; talk = who || null; len = L || 9; fim = t + (F == null ? len : F); }, humor(a, m) { (a === 'me' ? me : rep).mood = m; }, get state() { return { t, fim, talk, me: me.face({}).w, rep: rep.face({}).w }; }, still(v) { still = v; }, headY, dispose() { dead = true; cancelAnimationFrame(raf);[me, rep, c2, c3].forEach(a => a && a.dispose()); junk.forEach(x => x.dispose()); ren.dispose(); const x = ren.getContext().getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  }

  /* ---------- fluxo ---------- */
  const RELS = [['coach', 'Técnico'], ['fans', 'Torcida'], ['mates', 'Companheiros']];
  const fmt = n => (n > 0 ? '+' : '−') + (Math.round(Math.abs(n) * 10) / 10).toFixed(1).replace('.', ',');
  async function play(o) {
    const palco = PALCO[o.palco] ? o.palco : 'mista', el = document.createElement('div'); el.className = 'iv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Entrevista'); el.innerHTML = `<div class="iv-load">${PALCO[palco]}</div>`;
    o.root.appendChild(el); const who = (o.who != null ? o.who : String(o.questions[0].id).split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % REP.length;
    let w = null, dead = false, answered = 0, wake = null;
    const done = new Promise(res => { wake = res; }), quit = sk => { if (dead) return; dead = true; document.removeEventListener('keydown', key, true); wake({ answered, skipped: !!sk }); };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    try { await window.Players3D.load(); if (!dead) { const arg = { el, ref: o.ref, kit: o.kit || {}, low: o.low, who, palco, clube: o.clube }; w = window.Historia ? window.Historia.mundo(arg) : world(arg); } window.Interview._w = w; } catch (e) { el.classList.add('flat'); if (window.console) console.warn('entrevista sem 3D:', e && e.message); }
    el.insertAdjacentHTML('beforeend', `<header class="iv-top"><b>${PALCO[palco]}</b><span class="iv-n"></span><button class="iv-skip">Pular entrevista</button></header><section class="iv-box" aria-live="polite"></section>`);
    const ld = el.querySelector('.iv-load'); if (ld) ld.classList.add('out');
    const box = el.querySelector('.iv-box'), num = el.querySelector('.iv-n'), cut = (n, a, L, F) => w && w.shot(n, a, L, F);
    el.querySelector('.iv-skip').onclick = () => quit(true);
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); quit(true); } else if (/^[1-4]$/.test(e.key)) { const b = box.querySelectorAll('.iv-ch button')[+e.key - 1]; if (b) { e.stopPropagation(); b.click(); } } }
    document.addEventListener('keydown', key, true);
    (async () => {
      cut('wide', null, 7); await wait(calm() ? 200 : 2600);
      const fila = o.questions.slice(), total = fila.length;
      for (let i = 0, n = 0; i < fila.length && !dead; i++) {
        const q = fila[i]; if (!q.seg) n++; num.textContent = q.seg ? 'O repórter insiste' : total > 1 ? `Pergunta ${n} de ${total}` : '';
        const secs = s => Math.min(9, Math.max(1.6, .5 + String(s).length * .062)), ql = secs(q.text); // tempo de fala pelo tamanho da frase
        cut('ask', 'rep', 7, ql);
        box.className = 'iv-box in'; box.innerHTML = `<p class="iv-who">${REP[who][0]}</p><p class="iv-q">${esc(q.text)}</p><div class="iv-ch">${q.choices.map(c => `<button data-id="${esc(c.id)}">${esc(c.text)}</button>`).join('')}</div>`;
        const tm = setTimeout(() => cut('over', 'rep', 14, Math.max(0, ql - 2.6)), calm() ? 0 : 2600);
        const b = await new Promise(r => box.querySelectorAll('.iv-ch button').forEach(x => { x.onclick = () => r(x); })); clearTimeout(tm); if (dead) return;
        const r = o.say(b.dataset.id) || {}; answered++; if (r.follow) fila.splice(i + 1, 0, Object.assign({ seg: 1 }, r.follow));
        if (w) { const D = r.relDelta || {}, sm = (D.coach || 0) + (D.fans || 0) + (D.mates || 0); w.humor('me', sm > 2.5 ? 'feliz' : null); w.humor('rep', r.reply ? 'feliz' : null); }
        cut(i % 2 ? 'end' : 'close', 'me', 8, secs(b.textContent));
        const chips = RELS.map(([k, l]) => { const v = (r.relDelta || {})[k] || 0; return Math.abs(v) < .1 ? '' : `<li class="${v > 0 ? 'up' : 'down'}"><b>${fmt(v)}</b>${l}</li>`; }).join('');
        const lastQ = i === fila.length - 1;
        box.className = 'iv-box ans in'; box.innerHTML = `<p class="iv-who">${esc(o.ref.name)}</p><p class="iv-q">“${esc(b.textContent)}”</p><div class="iv-fx"><ul>${chips || '<li class="eq">Sem efeito nas relações</li>'}</ul><p>${esc(r.msg || '')}${r.news ? ' <em>Saiu nas notícias.</em>' : ''}</p><button class="iv-go">${lastQ ? 'Encerrar' : fila[i + 1].seg ? 'Ouvir o repórter' : 'Próxima pergunta'}</button></div>${r.reply ? `<p class="iv-re"><b>${REP[who][0].split(',')[0]}</b> ${esc(r.reply)}</p>` : ''}`;
        const tr = r.reply && setTimeout(() => { if (dead) return; const e = box.querySelector('.iv-re'); if (e) e.classList.add('on'); cut('ask', 'rep', 7, secs(r.reply)); }, calm() ? 0 : secs(b.textContent) * 1000);
        await new Promise(r2 => { box.querySelector('.iv-go').onclick = r2; }); clearTimeout(tr);
      }
      quit(false);
    })();
    const out = await done; el.classList.add('bye'); await wait(calm() ? 0 : 260); if (w) w.dispose(); el.remove(); return out;
  }
  window.Interview = { play, _kit: { actor, reach } };
})();
