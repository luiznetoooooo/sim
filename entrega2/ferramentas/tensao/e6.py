from ed import *
troca('js/scenes2.js',[
 ("  const pode = (t, livre) =>",r'''  /* ---------- Camisa para a torcida ----------
   * Vitória com gol que decidiu (ou jogo grande): corre até a arquibancada, puxa a camisa, o corte esconde a troca, gira e joga. */
  function querCamisa(res) {
    const u = m.userPlayer, x = res && res.user; if (!u || !x || !u.onPitch || u.ref.pos === 'GK' || m.userOut || ctx.titulo && ctx.titulo(m.score)) return false;
    const s = m.score[u.team] - m.score[1 - u.team], fez = x.goals || 0; if (s <= 0 || !(fez && s - fez <= 0 || fez >= 3 || fez && ctx.grande)) return false;
    return pode('camisa', true) && Math.random() < 0.8;
  }
  function camisa() {
    const u = vm.userPlayer, casa = u.team === 0, q = (ctx.pontos ? ctx.pontos() : null) || {}, pt = (casa ? q.torcidaCasa : q.torcidaVisitante) || { x: casa ? -20 : 30, z: -36, fx: 0, fz: -1 }, arq = pt.arquibancada || { x: pt.x + pt.fx * 9, y: 3.5, z: pt.z + pt.fz * 9 };
    let fx = arq.x - pt.x, fz = arq.z - pt.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; const cx = pt.x - fx * 3.4, cz = pt.z - fz * 3.4, P = (f, d) => [cx + fx * f - fz * d, cz + fz * f + fx * d], C = (f, y, d) => { const p = P(f, d); return [p[0], y, p[1]]; };
    abre(); conta('camisa'); rel = { ...(rel || {}) }; ouro = true; const U = usa('eu', u); foco = U; U.perto = true; U.livre = true; const p0 = P(-9, -1.6); U.place(p0[0], p0[1], fx, fz); U.embala(fx * 4.8, fz * 4.8); U.corre([p0, P(-4, -0.5), P(0, 0)], { vel: 5.4, ac: 4, fr: 5 }); U.act('fe_chama', 9); U.model.face({ mood: 'grito' });
    const meus2 = vm.players.filter(p => p !== u && p.onPitch !== false), M = meus2.filter(p => p.team === u.team && p.ref.pos !== 'GK').slice(0, 3).map((p, i) => { const a = usa('m' + i, p), s = P(-13 - i * 1.6, [-3, 2.6, -0.4][i]); a.view.act = null; a.place(s[0], s[1], fx, fz); a.embala(fx * 4, fz * 4); const e = P([-1.9, -2.3, -3.6][i], [-1.9, 1.8, 0.2][i]); anda(a, { x: e[0], z: e[1], vel: 4 - i * 0.3, ac: 3.5, olha: () => [U.x + fx * 4, U.z + fz * 4] }); a.act(['fe_punho', 'clap', 'fe_ceu'][i], 60); a.model.face({ mood: 'feliz' }); return a; });
    meus2.forEach((p, i) => { if (meus.has(p)) return; const a = usa('l' + i, p); a.view.act = null; const d = Math.hypot(p.x - cx, p.z - cz); if (d < 16) { const s = P(-20 - i, (i % 7 - 3) * 4); a.place(clamp(s[0], -50, 50), clamp(s[1], -32, 32), -fx, -fz); } a.view.calm = true; anda(a, { x: a.x - fx * 6 + (i % 3 - 1) * 4, z: a.z - fz * 6, vel: 1.1 }); });
    ctx.ball.set(cx - fx * 30, 0.11, cz - fz * 30);
    // o segundo modelo entra no corte: mesma pessoa, de camiseta térmica justa
    const k = m.players.find(p => p.isUser), kit = ctx.kit ? ctx.kit(u) : {}, claro = new THREE.Color(kit.shirt || '#c00'), base_ = claro.r * 0.3 + claro.g * 0.59 + claro.b * 0.11 > 0.45 ? '#16181d' : '#f1f2f3';
    const T = Players3D.create({ ref: { ...ctx.limpo(u.ref), num: '', name: '' }, kit: { ...kit, shirt: base_, shirt2: base_, pattern: 'solid' }, quality: ctx.quality || 'media', noName: true, look: U.model.look && { ...U.model.look } }); justa(T); T.root.visible = false; scene.add(T.root);
    const pano = tecido(kit, u.ref); scene.add(pano.obj); pano.obj.visible = false; let B = null, passo = 0, tv = 0;
    const mao = new THREE.Vector3(), lad = 1, tick = (_, t) => {
      const dt = clamp(t - (tick.t || 0), 0, 0.05); tick.t = t; tv -= dt; if (tv <= 0 && ctx.torcida) { tv = 1.1; ctx.torcida(u.team); }
      if (passo >= 2) { if (B) B.model.bone('handR', mao); pano.passo(dt, passo === 2 ? mao : null); }
      if (passo === 2 && B && B.view.act && B.view.act.name === 'ca_joga' && B.view.act.t / B.view.act.dur > 0.56) { passo = 3; const d = Math.hypot(arq.x - B.x, arq.z - B.z), v = Math.min(11, 5.5 + d * 0.42); pano.solta(fx * v, 6.6, fz * v); if (som) som('torcida'); }
    };
    const z = () => { tick.t = 0; };
    dir.play([
      { dur: 1.75, tick, run() { z(); dir.cut([{ at: C(1.5, 0.9, 1.5), look: 'eu', fov: 36, mao: 1, dur: 9 }], 'eu'); } },
      { dur: 0.95, tick, run() { z(); U.guia = null; anda(U, { x: cx, z: cz, vel: 1, olha: [arq.x, arq.z] }); U.act('ca_tira', 1.35); dir.cut([{ at: C(2.6, 1.25, 1.7), look: [cx, 1.25, cz], fov: 32, mao: 1, to: { at: C(2.3, 1.3, 1.5) }, dur: 1 }], 'eu'); } },
      { dur: 1.7, tick, run() {
        z(); U.show(false); B = dir.actor('jog', { view: { ref: u.ref, x: cx, z: cz, fx, fz, vx: 0, vz: 0, act: null, onPitch: true, hasBall: false }, model: T }); B.perto = true; B.livre = true; T.root.visible = true; foco = B; anda(B, { x: cx, z: cz, vel: 1, olha: [arq.x, arq.z] }); B.act('ca_gira', 30); T.face({ mood: 'grito' }); B.look([arq.x, arq.y, arq.z]);
        for (let i = 0; i < 5; i++) T.update(B.view, { phase: 'cena', ball: { x: arq.x, y: 3, z: arq.z } }, 0.08, camera); T.bone('handR', mao); pano.poe(mao); pano.obj.visible = true; passo = 2; for (let i = 0; i < 20; i++) { B.view.act.t += 1 / 60; T.update(B.view, { phase: 'cena', ball: { x: arq.x, y: 3, z: arq.z } }, 1 / 60, camera); pano.passo(1 / 60, T.bone('handR', mao)); }
        dir.cut([{ at: C(2.5, 0.85, -1.9), look: [cx, 1.62, cz], fov: 40, mao: 1.1, to: { at: C(2.2, 0.9, -1.5) }, dur: 2 }], 'jog');
      } },
      { dur: 2.2, tick, run() { z(); B.act('ca_joga', 1.05); dir.cut([{ at: C(-3.3, 1.15, 1.2), look: C(4, 2.5, -0.2), fov: 50, mao: 1.1, to: { at: C(-3, 1.2, 1.05), look: C(6, 3.6, -0.3) }, dur: 2.2 }], 'jog'); } },
      { dur: 1.7, tick, run() { z(); pano.obj.visible = false; B.act('fe_ceu', 30); M.forEach((a, i) => { const e = P([-0.35, -0.5, -1.4][i], [-0.85, 0.95, 0.2][i]); anda(a, { x: e[0], z: e[1], vel: 3, ac: 5 }); }); dir.cut([{ at: C(3.1, 1.0, 1.0), look: [cx, 1.42, cz], fov: 36, mao: 1, to: { at: C(2.7, 1.05, 0.8) }, dur: 2 }], 'jog'); } }
    ]).then(() => { if (morto) { T.dispose(); return; } });
    return new Promise(ok => { const w = setInterval(() => { if (morto || !dir.active) { clearInterval(w); pano.fim(); ouro = false; rel.camisa = true; if (!morto) { T.root.visible = false; fecha(() => ok(true)); } T.dispose(); ok(true); } }, 60); });
  }

  const pode = (t, livre) =>'''),
 ("    result: () => {","    fim(res) { if (querCamisa(res)) return camisa().then(r => { res.penAsk = { ...(res.penAsk || {}), ...api.result() }; return r; }); return C0.fim ? C0.fim(res) : Promise.resolve(false); }, camisa,\n    result: () => {"),
 ("return rel ? { ...(r || {}), briga: rel } : r; }","return rel ? { ...(r || {}), ...(rel.escolha ? { briga: rel } : {}), ...(rel.camisa ? { camisa: true } : {}) } : r; }"),
 ("feita = false, visto = null;","feita = false, ouro = false, visto = null;"),
 ("/* ---------- Cenas da partida ---------- */",r'''/* Camiseta térmica: a mesma malha do uniforme, encolhida rente ao corpo. */
function justa(T) {
  const k = T.meshes[1].material, f = k.onBeforeCompile; k.customProgramCacheKey = () => 'termica';
  k.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n if (uv.x < .78 || uv.y > .49) transformed -= normal * .017 * smoothstep(.86, 1.0, position.y);'); }; k.needsUpdate = true;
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

/* ---------- Cenas da partida ---------- */'''),
])
troca('js/match.js',[("som: k => { if (k === 'apito') audio.whistle([0.5]); }","kit: kitOf, limpo: cleanRef, torcida: t => stadium.onEvent && stadium.onEvent({ type: 'chance', team: t }), grande: /final|decis|cl[aá]ssico/i.test([opts.competition, opts.label].join(' ')), som: k => { if (k === 'apito') audio.whistle([0.5]); else audio.roar(true); }")])
s=open(B+'js/scenes2.js').read(); s=s.replace("ouro = true; ","").replace("ouro = false; rel.camisa","rel.camisa").replace("ouro = false, visto","visto").replace("const k = m.players.find(p => p.isUser), kit","const kit").replace(", lad = 1, tick = ",", tick = "); open(B+'js/scenes2.js','w').write(s)
