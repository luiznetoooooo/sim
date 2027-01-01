/* Cenas dos gols que mudam a carreira (no fim do jogo, do título, o primeiro) e a festa da taça em cima do palco.
 * Scenes3.junta(cenas, ctx): embrulha goal() e entrega ctx.palco a js/scenes.js. K vem de js/scenes.js. */
window.Scenes3 = (() => {
'use strict';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sv = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TI = '#241a14', PAPEL = '#fbf3dc', OURO = '#f2b21b';

function junta(C0, ctx) {
  if (!C0 || !C0.K) return C0;
  const K = C0.K, { m, vm, dir, V, userTeam } = K, scene = ctx.scene, T3 = window.THREE, festa = q => ctx.festa && ctx.festa(q);
  /* pulinho de verdade: o corpo sai do chão; base = altura do piso (palco) */
  const pula = (a, t, f, h, base = 0) => { a.view.alt = base + Math.max(0, Math.sin(t * f)) * h; };
  const baixa = () => { for (const v of vm.players) delete v.alt; };

  /* ---------- Que gol foi esse? ---------- */
  function tipoDe(who, o) {
    if (o && ['primeiro', 'titulo', 'fim'].includes(o.festa)) return [o.festa, { primeiro: 'O primeiro gol!', titulo: 'Gol do título!', fim: 'Gol no fim do jogo!' }[o.festa]];
    if (o && o.festa || K.modo === 'nenhuma' || who.team !== userTeam) return null;
    const eu = who === vm.userPlayer, min = m.minute, s = K.saldo(), antes = m.score.slice(); antes[userTeam]--;
    if (ctx.titulo && min >= 60 && ctx.titulo(m.score) && !ctx.titulo(antes)) return ['titulo', min >= 84 ? 'Gol do título!' : 'Gol que vale a taça!'];
    if (ctx.primeiro && eu && !ctx.primeiro.feito) return ['primeiro', 'O primeiro gol!'];
    if (min >= 83 && s === 1) return ['fim', 'Gol da vitória no fim!'];
    if (min >= 86 && s === 0) return ['fim', 'Empate no fim!'];
    return null;
  }

  /* ---------- Gol que para o estádio ----------
   * Corrida com o time inteiro atrás, o gesto do autor, o adversário no chão e todo mundo pulando diante da torcida. */
  function gol(who, after, [tipo, titulo]) {
    K.begin(); K.conta('grande'); if (ctx.primeiro && who === vm.userPlayer) ctx.primeiro.feito = true;
    const sx = m.tm[who.team].dir, sz = Math.abs(who.z) > 2.5 ? Math.sign(who.z) : who.vz < 0 ? -1 : 1, P = (x, z) => [sx * x, sz * z], vivo = vm.players.filter(v => v.onPitch !== false);
    const grito = (a, q = 'grito') => K.gestoFace(a, q), rt = { ph0: 0, rt: 1 };
    const U = K.atleta('eu', who), fx = 9 / Math.hypot(9, 20), fz = 20 / Math.hypot(9, 20); U.peso = 6; U.raio = .3; U.place(...P(38.5, 13), sx * fx, sz * fz); U.embala(sx * fx * 6.4, sz * fz * 6.4); U.corre([P(38.5, 13), P(43.5, 24), P(45.4, 30.4)], { vel: 6.8, ac: 5 }); U.look([sx * 46, 5, sz * 50]); grito(U); K.gesto(U, 'fe_ceu', 20, rt);
    const time = vivo.filter(v => v.team === who.team && v !== who && v.ref.pos !== 'GK').sort((a, b) => Math.hypot(a.x - who.x, a.z - who.z) - Math.hypot(b.x - who.x, b.z - who.z));
    // o time vem correndo atrás, cada um na sua raia, sem alcançar antes do corte
    const M = time.map((v, i) => { const a = K.atleta('m' + i, v), r = [-1.7, 1.9, -.2, -3.4, 3.5, 1, -2.4, 2.8, 0][i] || 0, d = 4.6 + i * 1.15, x = 38.5 - fx * d + fz * r, z = 13 - fz * d - fx * r; a.raio = .25; a.perto = i < 3; a.place(...P(x, z), sx * fx, sz * fz); a.embala(sx * fx * 5.6, sz * fz * 5.6); a.corre([P(x, z), P(x + fx * 15, z + fz * 15)], { vel: 6 + (i % 3) * .2, ac: 5 }); grito(a); K.gesto(a, ['fe_ceu', 'fe_soco', 'vamos'][i % 3], 20); return a; });
    const gkN = vivo.find(v => v.team === who.team && v.ref.pos === 'GK'); if (gkN) { const a = K.atleta('gm', gkN); a.perto = false; K.para(a, a.x + sx * 9, a.z); K.gesto(a, 'fe_ceu', 20); grito(a); }
    const R = vivo.filter(v => v.team !== who.team).sort((a, b) => (b.ref.pos === 'GK') - (a.ref.pos === 'GK')).map((v, i) => { const a = K.atleta('a' + i, v); a.livre = true; a.perto = i < 4; a.view.calm = true; const q = i ? [[47.6, -3.4], [46.2, 3.4], [43.6, -.5], [41, -4.6], [40, 4], [34, -9], [32, 0], [28, 8], [25, -5], [22, 4]][i - 1] || [20, -i] : [51, .8]; a.place(...P(q[0], q[1]), -sx, i % 2 ? .3 : -.3); K.para(a, ...P(0, i % 3 * 6 - 6)); K.gesto(a, i ? ['senta_chao', 'maos_cabeca', 'maos_joelho', 'maos_cintura'][(i - 1) % 4] : 'gk_chao', 40, i ? { ph0: (i * .37) % 1 } : rt); grito(a, 'triste'); return a; });
    const b = m.ball, bx = clamp(Math.abs(b.x), 53, 54.2) * sx, bz = clamp(b.z, -2.6, 2.6);

    const t1 = 2.3, t2 = t1 + 2.6, t3 = t2 + 1.5, fim = t3 + (tipo === 'fim' ? 4.6 : 5.8), cx = 45.6, cz = 29.6; let passo = 0, t0 = 0;
    const junto = () => { // corte: a roda já está formada, cada um no seu lugar, sem ninguém atravessar ninguém
      U.encara(null); U.place(...P(cx, cz), sx * .25, sz); K.para(U, ...P(cx + 3, 90)); U.view.act = null; K.gesto(U, 'fe_ceu', 40, rt); U.look([sx * 47, 6, sz * 50]);
      M.forEach((a, i) => { const q = [[-1.05, -.35], [1.05, -.3], [-.55, -1.2], [.62, -1.25], [-2.05, .1], [2.05, .15], [-1.75, -1.5], [1.85, -1.45], [.05, -2.2]][i] || [3, -i]; a.perto = i < 4; a.encara(null); a.place(...P(cx + q[0], cz + q[1]), 0, sz); K.para(a, ...P(cx + q[0] * .7, cz + (i < 2 ? 2.2 : 30))); a.look(i < 4 ? 'eu' : [sx * 46, 6, sz * 50]); K.gesto(a, ['fe_soco', 'vamos', 'fe_ceu', 'palmas_alto', 'vamos', 'fe_ceu', 'palmas_alto', 'fe_ceu', 'fe_soco'][i], 40); });
      festa({ papel: 12, sinalizador: 12, bandeirao: 14 }); if (ctx.ruge) ctx.ruge();
    };
    const roteiro = (d, t) => {
      if (passo === 0 && t > t1) { passo = 1; d.marca(true); U.act('fe_joelho', 2.9); M.forEach((a, i) => a.ritmo(3.4 - i * .1, 3)); }
      if (passo === 1 && t > t1 + .32) { passo = 2; U.desliza(3.2); }
      if (passo === 2 && t > t3) { passo = 3; t0 = t; junto(); }
      if (passo === 3) { const q = t - t0; pula(U, q, 8.2, tipo === 'primeiro' ? 0 : .26); M.forEach((a, i) => pula(a, q + i * .13, 8.2 + (i % 3) * .5, .24 + (i % 2) * .08)); }
    };
    const tarjaT = () => K.tarja(`<small>${Math.floor(m.minute)}'</small><b>${esc(titulo)}</b><em>${esc(who.ref.name)}</em>`, 'grande');
    const planos = [{ p: 'frente', dur: t1, alvo: 'eu', dist: 5.2, h: 1.1, fov: 44 }, { p: 'baixa', dur: t2 - t1, alvo: 'eu', dist: 4.2, h: .6, run: tarjaT },
      { dur: t3 - t2, at: [sx * 41.6, .75, 4.6], look: [sx * 48.6, .85, -.4], fov: 37, to: { at: [sx * 42.3, .8, 3.9] }, mao: .8 },
      { dur: 2.5, at: [sx * (cx + 1.3), .95, sz * (cz + 4.7)], look: [sx * cx, 1.45, sz * (cz - .3)], fov: 44, to: { at: [sx * (cx - .9), 1.05, sz * (cz + 4.3)] }, mao: 1.1 },
      { dur: 9, at: [sx * (cx - 5), 2.1, sz * (cz - 9)], look: [sx * (cx + .4), 2.5, sz * (cz + 3)], fov: 44, to: { at: [sx * (cx - 1), 3.7, sz * (cz - 11.5)] }, mao: .4 }];
    K.foco = U; if (ctx.ruge) ctx.ruge();
    dir.play([{ dur: fim, cut: planos, alvo: 'eu', tick: roteiro, pos() { K.ball.set(bx, .11, bz); } }]).then(() => { baixa(); for (const v of vm.players) delete v.calm; if (m.phase === 'goal') m.pt = Math.min(m.pt, .05); K.limpa(); K.end(after); });
    return true;
  }

  /* ---------- Palco da taça ---------- */
  let palco = null; const PX = 0, PZ = -9, H1 = .55, H2 = .95, lixo = [];
  const own = o => (lixo.push(o), o), cor = (c, x) => own(new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear(), ...x })), lum = c => { const k = new T3.Color(c); return k.r * .3 + k.g * .59 + k.b * .11; };
  function monta(nomeT) {
    if (palco) return palco; const g = new T3.Group(), kt = m.teams[userTeam].kit || {}, c1 = kt.shirt || '#17639a', c2 = kt.shirt2 && kt.shirt2 !== c1 ? kt.shirt2 : lum(c1) > .5 ? TI : PAPEL, nome = m.teams[userTeam].name || '';
    const cx = (w, h, d, c, x, y, z) => { const q = new T3.Mesh(own(new T3.BoxGeometry(w, h, d)), typeof c === 'string' ? cor(c) : c); q.position.set(x, y, z); g.add(q); return q; };
    const pinta = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = own(new T3.CanvasTexture(c)); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return own(new T3.MeshBasicMaterial({ map: t, toneMapped: false })); };
    const letra = (x, t, X, Y, L, f, c, borda) => { x.save(); x.font = `900 ${f}px Anybody,Impact,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width; x.translate(X, Y); if (w > L) x.scale(L / w, 1); if (borda) { x.lineWidth = borda; x.lineJoin = 'round'; x.strokeStyle = TI; x.strokeText(t, 0, 0); } x.fillStyle = c; x.fillText(t, 0, 0); x.restore(); };
    cx(13, H1, 5.4, TI, 0, H1 / 2, 0); cx(12.9, .06, 5.3, '#d9b98a', 0, H1 - .01, 0); cx(11.4, H2 - H1, 1.5, TI, 0, (H1 + H2) / 2, -1.75); cx(11.3, .06, 1.42, '#e9cfa2', 0, H2 - .01, -1.75);
    for (let i = 0; i < 2; i++) cx(2.6, H1 * (i + 1) / 3, .5, '#8a5a2e', 0, H1 * (i + 1) / 6, 3.45 - i * .5);
    const fr = new T3.Mesh(own(new T3.PlaneGeometry(13, H1 * .9)), pinta(2048, 80, (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = TI; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 7, w, 7); for (let i = 0; i < 4; i++) letra(x, i % 2 ? nome.toUpperCase() : 'CAMPEÃO', (i + .5) * w / 4, h / 2 + 2, w / 4 - 70, 50, lum(c1) > .5 ? TI : PAPEL); })); fr.position.set(0, H1 / 2, 2.705); g.add(fr);
    // painel de fundo: sol raiado nas cores do clube
    const fundo = new T3.Mesh(own(new T3.PlaneGeometry(13.6, 5.1)), pinta(2048, 768, (x, w, h) => {
      x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2; for (let i = 0; i < 28; i += 2) { const a = i / 28 * 6.2832, e = .112; x.beginPath(); x.moveTo(w / 2, h * .56); x.lineTo(w / 2 + Math.cos(a - e) * 1500, h * .56 + Math.sin(a - e) * 1500); x.lineTo(w / 2 + Math.cos(a + e) * 1500, h * .56 + Math.sin(a + e) * 1500); x.fill(); }
      x.fillStyle = TI; x.fillRect(0, 60, w, 224); x.fillStyle = OURO; x.fillRect(0, 74, w, 8); x.fillRect(0, 262, w, 8); letra(x, 'CAMPEÕES!', w / 2, 176, w * .72, 176, OURO); letra(x, String(nomeT).toUpperCase(), w / 2, 352, w * .7, 78, PAPEL, 18); x.lineWidth = 26; x.strokeStyle = TI; x.strokeRect(13, 13, w - 26, h - 26); })); fundo.position.set(0, 2.55 + .35, -2.72); g.add(fundo); cx(13.9, 5.4, .18, TI, 0, 2.9, -2.84);
    for (const s of [-1, 1]) { cx(.5, 5.9, .5, OURO, s * 7, 2.95, -2.7); cx(.72, .3, .72, TI, s * 7, 6.02, -2.7); cx(.5, .7, .5, TI, s * 6.1, H1 + .35, 2.1); }
    const ped = new T3.Mesh(own(new T3.CylinderGeometry(.3, .36, .86, 20)), cor(c1)); ped.position.set(0, H1 + .43, 1.15); g.add(ped); const tp = new T3.Mesh(own(new T3.CylinderGeometry(.34, .34, .06, 20)), cor(OURO)); tp.position.set(0, H1 + .88, 1.15); g.add(tp);
    // fogos e serpentina: uma malha só
    const N = ctx.quality === 'baixa' ? 260 : 460, mat = own(new T3.MeshBasicMaterial({ side: T3.DoubleSide, toneMapped: false })), fg = new T3.InstancedMesh(own(new T3.PlaneGeometry(1, 1)), mat, N), k = new T3.Color(), M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), P = []; fg.frustumCulled = false;
    for (let i = 0; i < N; i++) { const ar = i % 2 === 0, e = Math.floor(Math.random() * 7), a = Math.random() * 6.283, y = Math.acos(1 - 2 * Math.random()), v = 7 + Math.random() * 1.6, s = i % 4 === 1 ? 1 : -1;
      P.push(ar ? { t: .2 + e * .62, o: [[-15, 15], [13, 17], [-5, 20], [20, 13], [6, 15], [-21, 18], [0, 22]][e], z: -34, v: [Math.sin(y) * Math.cos(a) * v, Math.cos(y) * v, Math.sin(y) * Math.sin(a) * 2], s: 1, d: 1.7, g: 2.6 } : { t: Math.random() * .5, o: [s * 6.1, H1 + .8], z: 2.1, v: [-s * (1 + Math.random() * 4.6), 7 + Math.random() * 4, (Math.random() - .5) * 4], s: .1, d: 9, g: 5, f: 2 + Math.random() * 6 });
      fg.setColorAt(i, k.set(ar ? [OURO, '#ef4b32', PAPEL, '#38b6ff', '#5fd08a', OURO, '#ff7ab8'][e] : [c1, c2, OURO, PAPEL][i >> 1 & 3]).convertSRGBToLinear()); }
    g.add(fg); g.position.set(PX, 0, PZ); scene.add(g); const pos = new T3.Vector3(), esc3 = new T3.Vector3();
    palco = { g, ped, tp, fogos(t) { for (let i = 0; i < N; i++) { const p = P[i], q = t - p.t; let e = 0; if (q > 0 && q < p.d) { e = p.s * (p.f ? 1 : 1 - q / p.d); if (p.f) { const q1 = Math.min(q, 1.1), r = 1 - Math.exp(-q1 * 1.6); pos.set(p.o[0] + p.v[0] * r * .9, p.o[1] + p.v[1] * r * .62 - Math.max(0, q - .7) * .85, p.z + p.v[2] * r + Math.sin(t * 2 + i) * .15); if (pos.y < .05) e = 0; } else { const r = (1 - Math.exp(-q * 1.5)) / 1.5; pos.set(p.o[0] + p.v[0] * r, p.o[1] + p.v[1] * r - p.g * q * q / 2, p.z + p.v[2] * r); } } E.set(p.f ? t * p.f : 0, p.f ? t * 2 : 0, p.f ? i : Math.atan2(p.v[1] - p.g * q, p.v[0])); M4.compose(pos, Q.setFromEuler(E), esc3.set(e || 1e-4, (p.f ? .7 : .3) * (e || 1e-4), 1)); fg.setMatrixAt(i, M4); } fg.instanceMatrix.needsUpdate = true; } };
    palco.fogos(-1); return palco;
  }
  /* O time já está no palco; o craque vai até a taça, ergue, e a cena fecha na foto oficial. */
  function taca(nomeT, U, M) {
    const S = monta(nomeT), tc = K.obj.taca(nomeT), kU = U.model.look.height, dupla = { ph0: 0, rt: 1 }; S.g.visible = S.tp.visible = S.ped.visible = true; let foto = 0;
    const time = vm.players.filter(v => v.team === userTeam && v.onPitch !== false && v !== U.view); const atores = Object.values(dir.actors), L = time.map((v, i) => atores.find(a => a.view === v) || K.atleta('p' + i, v)).slice(0, 10);
    atores.forEach((a, i) => { if (a === U || L.includes(a)) return; a.perto = false; a.livre = false; a.view.calm = true; a.encara(null).place((i % 2 ? 1 : -1) * (15 + i * 1.3), 9 + i % 4 * 2, 0, -1); K.para(a, 0, PZ); K.gesto(a, 'clap', 60); });
    const LUG = [[-1.25, .35, 0], [1.25, .35, 0], [-2.45, .1, 0], [2.45, .1, 0], [-3.7, .3, 0], [-.7, -1.75, 1], [.75, -1.75, 1], [-2.1, -1.75, 1], [2.15, -1.75, 1], [3.7, .3, 0]];
    L.forEach((a, i) => { const q = LUG[i]; a.livre = true; a.perto = i < 4; a.view.calm = true; a.view.act = null; delete a.view.maos; a.encara(null).place(PX + q[0], PZ + q[1], -q[0] * .1, 1); a.raio = .05; K.para(a, PX + q[0] * .5, PZ + 12); a.view.alt = q[2] ? H2 : H1; a.base = a.view.alt; a.look('eu'); K.gesto(a, i % 3 === 1 ? 'palmas_alto' : 'clap', 60); K.gestoFace(a, 'feliz'); });
    U.livre = true; U.raio = .05; U.peso = 9; U.view.act = null; U.encara(null).place(PX + 4.9, PZ + .75, -1, 0); U.view.alt = H1; U.view.calm = true; U.walk(PX, PZ + .72, 1.9, 2.4).look([PX, H1 + 1.2, PZ + 1.15]); K.gestoFace(U, 'feliz');
    K.tarja(`<small>${esc(nomeT)}</small><b>Campeão!</b><em>${esc(m.teams[userTeam].name)}</em>`, 'craque');
    // medalhas no peito de todos
    const med = [U, ...L].map(a => { const g = new T3.Group(), d = new T3.Mesh(own(new T3.CylinderGeometry(.045, .045, .014, 16)), cor(OURO)); d.rotation.x = Math.PI / 2; const f = cor(lum((m.teams[userTeam].kit || {}).shirt || '#000') > .5 ? '#17639a' : PAPEL); for (const s of [-1, 1]) { const q = new T3.Mesh(own(new T3.BoxGeometry(.018, .25, .008)), f); q.position.set(s * .045, .135, -.012); q.rotation.z = -s * .36; g.add(q); } g.add(d); scene.add(g); return { a, g }; });
    const tP = 3.15, tE = 5.3, tF = 11.2, FIM = 13.9, flash = document.createElement('div'); flash.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none'; dir.ui.appendChild(flash);
    let tq = 0, passo = 0, alto = 0; const y0 = H1 + .91;
    const onde = () => { const p0 = V(PX, y0, PZ + 1.15), s1 = sv(alto), pega = sv((tq - tP - .75) / .7), a = p0.lerp(K.no(U, 0, .98 * kU, .36), pega).lerp(K.no(U, 0, 1.98 * kU, .16), s1); a.add(K.eixoDe(U, 0, 0, .16 * Math.sin(Math.PI * s1))); if (alto >= 1) a.y += Math.sin((tq - tE) * 6) * .03; return a; };
    const limpaP = () => { S.g.visible = false; med.forEach(q => scene.remove(q.g)); flash.remove(); baixa(); };
    return [{ dur: FIM, alvo: 'eu', cut: [
      { dur: tP, at: [PX - 11, 1.1, PZ + 15], look: [PX + .2, 2.6, PZ], fov: 38, to: { at: [PX - 3.5, 2.1, PZ + 12] }, mao: .4 },
      { dur: 1.35, at: [PX + 1.15, 1.75, PZ + 4.1], look: [PX, 1.72, PZ + .8], fov: 31, to: { at: [PX + .7, 1.72, PZ + 3.8] }, mao: .8 },
      { dur: 2.6, at: [PX - 1.5, .95, PZ + 5.4], look: [PX, 2.15, PZ + .5], fov: 42, to: { at: [PX - .5, .9, PZ + 5.8], look: [PX, 2.4, PZ] }, mao: 1 },
      { dur: tF - 7.1, at: [PX + 7, 1.6, PZ + 11.5], look: [PX, 3.6, PZ - 2], fov: 50, to: { at: [PX + 2.5, 3.2, PZ + 14.5], look: [PX, 4, PZ - 2] }, mao: .25 },
      { dur: 9, run: () => { foto = tq || 1; }, at: [PX, 1.75, PZ + 8.6], look: [PX, 2, PZ], fov: 41, to: { at: [PX, 1.7, PZ + 7.9] }, mao: .15 }],
      tick(_, t) {
        tq = t; alto = clamp((t - tE) / .5, 0, 1);
        if (passo === 0 && t > tP) { passo = 1; K.para(U, PX, PZ + 40); U.look([PX, H1 + 1.2, PZ + 6]); }
        if (passo === 1 && t > tP + .3) { passo = 2; const mt = K.lados(U, onde, .1, .045); for (const q of [mt.R, mt.L]) q.d = () => K.eixoDe(U, 0, .15 + .85 * sv(alto), 1 - .85 * sv(alto)); U.view.maos = mt; U.view.dedos = 'bola'; L.forEach((a, i) => K.gesto(a, ['vamos', 'fe_chama'][i % 2], 60)); }
        if (passo === 2 && t > tE - .15) { passo = 3; K.gesto(U, 'taca', 60, dupla); K.gestoFace(U, 'grito'); S.tp.visible = S.ped.visible = false; festa({ papel: 14, sinalizador: 14, bandeirao: 16 }); if (ctx.ruge) ctx.ruge(); L.forEach((a, i) => { K.gesto(a, ['fe_ceu', 'vamos', 'fe_soco', 'fe_ceu'][i % 4], 60); K.gestoFace(a, 'grito'); a.look([PX, 9, PZ + 40]); }); }
        if (passo === 3) { S.fogos(t - tE); L.forEach((a, i) => pula(a, t - tE + i * .17, 7.6 + (i % 3) * .6, .22 + (i % 2) * .1, a.base)); }
        if (passo === 3 && foto) { passo = 4; L.forEach((a, i) => { a.view.alt = a.base; a.look([PX, 1.9, PZ + 12]); K.gesto(a, ['fe_ceu', 'fe_punho', 'fe_dedo', 'fe_soco'][i % 4], 60, { rt: .25 }); K.gestoFace(a, 'feliz'); }); U.look([PX, 1.9, PZ + 12]); }
        if (passo === 4) { S.fogos(t - tE); const q = t - foto - .9; flash.style.opacity = q < 0 ? 0 : clamp(.9 - q * 3, 0, .9); }
      },
      pos() { tc.visible = true; tc.position.copy(onde()); tc.rotation.set(0, U.model._S.yaw || 0, 0); for (const { a, g } of med) { const p = a.model.joint(3, null, [0, -.02, .185]); g.position.copy(p); g.rotation.set(0, a.model._S.yaw || 0, 0); g.visible = a.model.root.visible; } } },
      () => { limpaP(); return null; }];
  }
  ctx.palco = (nomeT, U, M) => { try { return taca(nomeT, U, M); } catch (e) { console.error(e); return null; } };

  const api = Object.create(C0, { foco: { get: () => C0.foco }, juiz: { get: () => C0.juiz } });
  return Object.assign(api, {
    goal(who, after, o) { const q = who && tipoDe(who, o); if (!q) return C0.goal(who, after, o); try { return gol(who, after, q); } catch (e) { console.error(e); baixa(); return C0.goal(who, after); } },
    dispose() { if (palco) scene.remove(palco.g); lixo.forEach(o => o.dispose()); C0.dispose(); }
  });
}
return { junta };
})();
