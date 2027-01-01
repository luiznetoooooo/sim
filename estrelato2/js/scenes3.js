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
  const baixa = () => { for (const v of vm.players) delete v.alt; };

  /* ---------- Que gol foi esse? ---------- */
  function tipoDe(who, o) {
    if (o && /^d-/.test(o.festa)) return [['d-familia', 'd-tecnico', 'd-irmao'].includes(o.festa) ? 'primeiro' : ['d-camisa', 'd-aviao', 'd-reservas'].includes(o.festa) ? 'fim' : 'titulo', { 'd-familia': 'O primeiro gol!', 'd-tecnico': 'O primeiro gol!', 'd-irmao': 'O primeiro gol!', 'd-camisa': 'Gol da vitória no fim!', 'd-aviao': 'Gol da vitória no fim!', 'd-reservas': 'Gol da vitória no fim!' }[o.festa] || 'Gol do título!', o.festa.slice(2)];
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
   * Nove versões, sorteadas sem repetir: técnico, família, irmão, camisa, choro, time de joelhos, bandeira, esquadrilha e reservas. Ninguém comemora parado: quem chega, chega correndo. */
  const ATOS = { primeiro: ['familia', 'tecnico', 'irmao'], titulo: ['choro', 'camisa', 'deslize', 'tecnico', 'familia', 'bandeira', 'reservas', 'irmao'], fim: ['camisa', 'deslize', 'choro', 'tecnico', 'aviao', 'reservas', 'bandeira'] }, EU = ['familia', 'irmao'];
  const lat = a => { const w = a.model._S.yaw || 0; return V(Math.cos(w), 0, -Math.sin(w)); }, frt = a => { const w = a.model._S.yaw || 0; return V(Math.sin(w), 0, Math.cos(w)); };
  const J3 = (a, j, o) => a.model.joint(j, null, o);
  /* abraço de peito: os braços de a por cima dos ombros, os de b pelas costas */
  function aperta(a, b) {
    const por = (q, o, alto) => ({ p: () => J3(q, alto ? 3 : 2, [o * .09, alto ? .1 : .02, -.17]), n: () => frt(q), d: () => lat(q).multiplyScalar(o > 0 ? -1 : 1).add(V(0, alto ? -.25 : .25, 0)), v: 7 });
    a.view.maos = { R: { ...por(b, 1, 1), cot: [.7, .2, -.2] }, L: { ...por(b, -1, 1), cot: [-.7, .2, -.2] } }; b.view.maos = { R: { ...por(a, 1, 0), cot: [.8, -.4, 0] }, L: { ...por(a, -1, 0), cot: [-.8, -.4, 0] } };
  }
  const afaga = (a, b) => { const s = lat(b).dot(V(a.x - b.x, 0, a.z - b.z)) > 0 ? 1 : -1, q = (frt(a).x * lat(b).x + frt(a).z * lat(b).z) * s < 0 ? 1 : 1; let t = Math.random() * 3; a.view.maos = { R: { p: () => { t += q / 60; return J3(b, 5, [s * .04, .31 + Math.max(0, Math.sin(t * 9)) * .05, -.02]); }, n: V(0, -1, 0), d: () => frt(a), cot: [.7, -.4, 0], v: 7 } }; a.view.dedos = 'aberta'; };
  const rostoNasMaos = a => { const q = s => ({ p: () => J3(a, 5, [s * .055, .15 + Math.sin(performance.now() / 160) * .006, .165]), n: () => frt(a).multiplyScalar(-1), d: () => V(0, 1, 0).add(lat(a).multiplyScalar(-s * .25)), cot: [s * .5, -.7, .3], v: 8 }); a.view.maos = { R: q(-1), L: q(1) }; a.view.dedos = 'aberta'; };
  const larga = a => { delete a.view.maos; a.view.dedos = null; };

  function gol(who, after, [tipo, titulo, forca]) {
    const me = who === vm.userPlayer, memo = ctx.memoria || (window._festas = window._festas || {}), us = memo.dec = memo.dec || [], ps = ATOS[tipo].filter(q => me || !EU.includes(q)), liv = ps.filter(q => !us.includes(q));
    const ato = forca || (liv.length ? liv : ps)[Math.floor(Math.random() * (liv.length || ps.length))]; us.push(ato); while (us.length > 5) us.shift();
    K.begin(); K.conta('grande'); if (ctx.primeiro && me) ctx.primeiro.feito = true;
    const sx = m.tm[who.team].dir, lado = Math.abs(who.z) > 2.5 ? Math.sign(who.z) : who.vz < 0 ? -1 : 1, vivo = vm.players.filter(v => v.onPitch !== false), grito = (a, q = 'grito') => K.gestoFace(a, q), rt = { ph0: 0, rt: 1 };
    const U = K.atleta('eu', who); U.peso = 6; U.raio = .3; grito(U);
    const M = vivo.filter(v => v.team === who.team && v !== who && v.ref.pos !== 'GK').sort((a, b) => Math.hypot(a.x - who.x, a.z - who.z) - Math.hypot(b.x - who.x, b.z - who.z)).map((v, i) => { const a = K.atleta('m' + i, v); a.raio = .3; a.perto = i < 4; grito(a); return a; });
    const gkN = vivo.find(v => v.team === who.team && v.ref.pos === 'GK'); if (gkN) { const a = K.atleta('gm', gkN); a.perto = false; a.place(-sx * 30, 0, sx, 0); a.corre([[-sx * 30, 0], [-sx * 4, lado * 6]], { vel: 5 }); K.gesto(a, 'fe_ceu', 20); grito(a); }
    vivo.filter(v => v.team !== who.team).sort((a, b) => (b.ref.pos === 'GK') - (a.ref.pos === 'GK')).forEach((v, i) => { const a = K.atleta('a' + i, v); a.livre = true; a.perto = i < 4; a.view.calm = true; const q = i ? [[47.6, -3.4], [46.2, 3.4], [43.6, -.5], [41, -4.6], [40, 4], [34, -6], [32, 0], [28, 6], [25, -5], [22, 4]][i - 1] || [20, -i] : [51, .8]; a.place(sx * q[0], lado * q[1], -sx, i % 2 ? .3 : -.3); K.para(a, 0, lado * (i % 3 * 6 - 6)); K.gesto(a, i ? ['senta_chao', 'maos_cabeca', 'maos_joelho', 'maos_cintura'][(i - 1) % 4] : 'gk_chao', 40, i ? { ph0: (i * .37) % 1 } : rt); grito(a, 'triste'); });
    const b = m.ball, bx = clamp(Math.abs(b.x), 53, 54.2) * sx, bz = clamp(b.z, -2.6, 2.6), lixo2 = [];
    /* larga o autor em [x,z] correndo para [tx,tz], com o time atrás em leque */
    const parte = (x, z, tx, tz, vel = 6.6, atras = 4.4) => {
      const l = Math.hypot(tx - x, tz - z) || 1, fx = (tx - x) / l, fz = (tz - z) / l; U.place(x, z, fx, fz); U.embala(fx * vel * .9, fz * vel * .9); U.corre([[x, z], [tx, tz]], { vel, ac: 5 }); K.gesto(U, 'fe_ceu', 20, rt); U.look([tx + fx * 8, 4, tz + fz * 8]);
      M.forEach((a, i) => { const r = [-1.7, 1.9, -.2, -3.4, 3.5, 1, -2.4, 2.8, 0][i] || 0, d = atras + i * 1.15, X = x - fx * d + fz * r, Z = z - fz * d - fx * r; a.place(X, Z, fx, fz); a.embala(fx * 5.4, fz * 5.4); a.corre([[X, Z], [X + fx * l, Z + fz * l]], { vel: 5.9 + (i % 3) * .2, ac: 5 }); K.gesto(a, ['fe_ceu', 'fe_soco', 'vamos'][i % 3], 20); });
      return [fx, fz];
    };
    const slot = (a, s, vel = 6.4) => a.corre('eu', { slot: s, vel, ac: 6 }), FEZ = ['fe_soco', 'vamos', 'fe_ceu', 'palmas_alto', 'fe_soco', 'vamos', 'fe_ceu', 'palmas_alto', 'fe_soco'];
    const fogo = () => { festa({ papel: 12, sinalizador: 12, bandeirao: 14 }); if (ctx.ruge) ctx.ruge(); };
    const nome = () => K.tarja(`<small>${Math.floor(m.minute)}'</small><b>${esc(titulo)}</b><em>${esc(who.ref.name)}</em>`, 'grande');
    const passos = L => { let i = 0; return (_, t) => { while (i < L.length && t > L[i][0]) L[i++][1](t); }; };      // [segundo, o que acontece]
    /* corta para a roda: cada um corre de fora para o seu lugar em volta de [x,z] */
    const cerca = (x, z, R, n, fora = 5) => M.forEach((a, i) => { const q = R[0] + (R[1] - R[0]) * (i % n + .5) / n, r = i < n ? 1.25 : 2.1, c = Math.cos(q), s = Math.sin(q); larga(a); a.encara(null); a.place(x + c * (r + fora + i * .5), z + s * (r + fora + i * .5), -c, -s); a.embala(-c * 4, -s * 4); a.corre([[a.x, a.z], [x + c * r, z + s * r]], { vel: 5, ac: 5, fr: 5 }); a.look('eu'); K.gesto(a, FEZ[i % 9], 20); });
    let A;

    if (ato === 'tecnico') {
      // pela lateral até o técnico, que abre os braços; o time fecha a roda e todos saem correndo juntos
      const T = K.pessoa('tecnico'), P0 = K.pontos().tecnico, tx = P0[0], tz = 33.4, d = Math.sign(sx * 30 - tx) || 1, f = parte(tx + d * 17, 22, tx + d * .5, tz, 6.6, 6.5), t1 = 2.55, hx = tx, hz = tz;
      T.raio = .2; T.place(tx - d * 3.4, 35.2, d, -.3); T.walk(hx - d * .2, hz + .15, 1.5, 2); T.look('eu'); K.gesto(T, 'fe_ceu', 20, rt); K.gestoFace(T, 'feliz');
      const TX = () => { larga(U); larga(T); };
      A = { fim: 9.4, planos: [{ p: 'frente', dur: 1.5, alvo: 'eu', dist: 5.4, h: 1.2, fov: 42 }, { dur: 1.2, at: [hx - d * 2.9, 1.7, hz + 2.1], look: [hx + d * 2.6, 1.2, hz - 1.2], fov: 46, mao: .8 },
        { dur: 2.5, at: [hx - d * .9, 1.5, hz + 3.4], look: [hx, 1.38, hz], fov: 36, to: { at: [hx + d * .7, 1.5, hz + 3] }, mao: .8, run: nome }, { dur: 1.9, at: [hx + d * 4.8, 1.9, hz + 3.2], look: [hx, 1.15, hz - .6], fov: 42, to: { at: [hx + d * 3.8, 1.7, hz + 3.6] }, mao: .7 }, { p: 'frente', dur: 9, alvo: 'eu', dist: 5.6, h: 1.5, fov: 48 }],
        t: passos([[1.5, () => { M.forEach((a, i) => a.ritmo(4.6 - i * .15, 3)); }], [t1 + .1, () => {      // no corte: peito com peito
          U.view.act = T.view.act = null; U.encara(null).place(hx + d * .2, hz - .16, -d, 0); T.encara(null).place(hx - d * .2, hz + .16, d, 0); K.para(U, hx - d * 9, hz - .16); K.para(T, hx + d * 9, hz + .16); U.raio = T.raio = .05; U.look(null); T.look(null); aperta(U, T); grito(U, 'feliz'); cerca(hx, hz, [Math.PI * 1.12, Math.PI * 1.88], 5, 6); fogo(); }],
          [6.9, () => { TX(); U.raio = .3; T.encara(null); T.walk(hx - d * 1.6, 35, 1.2).look('eu'); K.gesto(T, 'palmas_alto', 20); U.encara(null).corre([[U.x, U.z], [hx + d * 4, hz - 3.2], [hx + d * 13, hz - 6.5], [hx + d * 30, hz - 7]], { vel: 5, ac: 5 }); U.look([hx + d * 60, 9, 20]); K.gesto(U, 'fe_soco', 20, rt); grito(U); M.forEach((a, i) => { a.look([hx + d * 60, 9, 10]); slot(a, [[-.7, -1.3], [-.9, 1.4], [-2, -.4], [-2.4, 1.9], [-2.6, -1.9], [-3.6, .5], [-4, -1.2], [-4.2, 2], [-5, 0]][i] || [-6, i - 9], 5.8); }); }]]) };
    } else if (ato === 'familia') {
      // a família desceu até a beira do campo, do lado oposto aos bancos
      for (const [id, q] of [['pai', { height: 177, hair: 1, hairColor: 5, beard: 1, kit: { ...((m.teams[userTeam] || {}).kit || {}), calca: '#2b3a5c', shorts: '#2b3a5c', socks: '#2b3a5c', arregaca: 1 } }], ['mae', { height: 165, hair: 9, hairColor: 1, beard: 0, kit: { shirt: '#b8402f', shirt2: '#b8402f', pattern: 'solid', num: '#fff', calca: '#241a14', shorts: '#241a14', socks: '#241a14' } }]])
        if (!K.GENTE[id]) K.GENTE[id] = () => ({ ref: { id, name: '', num: '', height: q.height, app: { skin: (who.ref.app || {}).skin == null ? 2 : who.ref.app.skin, hair: q.hair, hairColor: q.hairColor, beard: q.beard, boots: 1, sleeves: 'curta' } }, kit: q.kit });
      const D = K.pessoa('pai'), E = K.pessoa('mae'), hx = sx * 33, hz = -34.8; parte(sx * 41, -15, hx + sx * .3, hz + 1, 6.7, 7); D.raio = E.raio = .2;
      D.place(hx - sx * 1, hz - 1.6, sx * .3, 1); D.walk(hx, hz - .1, 1.6, 2).look('eu'); K.gesto(D, 'fe_ceu', 20, rt); E.place(hx - sx * 2.4, hz - 1.4, sx, .6); E.walk(hx - sx * 1.3, hz - .5, 1.1, 2).look('eu'); K.gesto(E, 'clap', 20); K.gestoFace(D, 'feliz'); K.gestoFace(E, 'feliz');
      A = { fim: 9.8, planos: [{ p: 'frente', dur: 1.6, alvo: 'eu', dist: 5.4, h: 1.2, fov: 42 }, { dur: 1.35, at: [hx + sx * 2.6, 1.55, hz + 3.1], look: [hx - sx * .5, 1.4, hz - .6], fov: 40, to: { at: [hx + sx * 2.1, 1.5, hz + 2.8] }, mao: .9 },
        { dur: 3.2, at: [hx + sx * 1.1, 1.5, hz - 2.6], look: [hx, 1.4, hz], fov: 40, to: { at: [hx - sx * .5, 1.5, hz - 2.4] }, mao: .7, run: nome }, { p: 'frente', dur: 9, alvo: 'eu', dist: 5.4, h: 1.5, fov: 48 }],
        t: passos([[1.5, () => M.forEach((a, i) => a.ritmo(3.6 - i * .15, 3))], [2.95, () => {
          U.view.act = D.view.act = null; U.encara(null).place(hx + sx * .2, hz - .16, -sx, 0); D.encara(null).place(hx - sx * .2, hz + .16, sx, 0); K.para(U, hx - sx * 9, hz - .16); K.para(D, hx + sx * 9, hz + .16); U.raio = D.raio = .05; U.look(null); D.look(null); aperta(D, U); grito(U, 'triste'); E.encara(null).place(hx - sx * .9, hz + .75, sx, -.2); E.walk(hx - sx * .12, hz + .72, 1.1, 2).look('eu'); cerca(hx, hz + 1.5, [.25, Math.PI - .25], 4, 7); M.forEach((a, i) => K.gesto(a, i % 2 ? 'clap' : 'palmas_alto', 20)); fogo(); }],
          [4.3, () => { K.para(E, hx, hz + .2); E.view.act = null; afaga(E, U); }],
          [6.1, () => { larga(U); larga(D); larga(E); grito(U, 'feliz'); U.raio = D.raio = E.raio = .3; U.encara(null).corre([[U.x, U.z], [hx + sx * .8, hz + 1.3], [hx + sx * 3.2, hz + 3.6], [hx + sx * 9, hz + 9]], { vel: 2.6, ac: 3 }); U.look([hx + sx * 20, 9, -60]); K.gesto(U, 'fe_ceu', 20, rt); K.gesto(D, 'fe_soco', 20); K.gesto(E, 'palmas_alto', 20); D.encara('eu'); M.forEach((a, i) => { a.look('eu'); slot(a, [[-.5, -1.05], [-.5, 1.05], [-1.7, 0], [-2.2, -1.6], [-2.2, 1.6], [-3.3, .5], [-3.6, -1.2], [-4, 1.8], [-4.8, 0]][i] || [-6, i - 9], 4.6); K.gesto(a, FEZ[i % 9], 20); }); }]]) };
    } else if (ato === 'camisa') {
      // tira a camisa e corre rente à torcida girando o pano; o time vem na cola
      const sz = -1, z = sz * 33, kit = ctx.kit ? ctx.kit(who) : (m.teams[who.team] || {}).kit || {}, dx = -sx, x0 = sx * 42;
      const N = window.Players3D.create({ ref: { ...(ctx.limpo ? ctx.limpo(who.ref) : who.ref), num: '', name: '' }, kit: { ...kit, nu: 1, pattern: 'solid' }, quality: ctx.quality || 'media', noName: true, look: U.model.look && { ...U.model.look } }); N.root.visible = false; scene.add(N.root);
      const pano = ctx.tecido ? ctx.tecido(kit, who.ref) : null, mao = new T3.Vector3(); if (pano) { scene.add(pano.obj); pano.obj.visible = false; } let B = null; lixo2.push(() => { if (pano) pano.fim(); N.root.visible = false; scene.remove(N.root); N.dispose(); });
      parte(sx * 36, -17, x0 - sx, z + 1, 6.7, 5);
      A = { fim: 9.6, planos: [{ p: 'frente', dur: 1.7, alvo: 'eu', dist: 5, h: 1.1, fov: 43 }, { dur: .75, at: [x0 + dx * 3.1, 1.3, z - sz * 1.2], look: [x0, 1.3, z], fov: 33, mao: 1 }, { dur: 2.9, p: 'frente', alvo: 'jog', dist: 5.4, h: 1.3, fov: 46, run: nome }, { dur: 2, p: 'lateral', alvo: 'jog', dist: 6.5, h: 1.2, fov: 42 }, { dur: 9, p: 'baixa', alvo: 'jog', dist: 4.6, h: .6, fov: 48 }],
        t: passos([[1.68, () => { U.encara(null).place(x0, z, dx, 0); K.para(U, x0 + dx * 9, z); U.act('ca_tira', 1.35); M.forEach((a, i) => { a.place(x0 - dx * (5 + i * 1.1), z - sz * (1.5 + i % 3 * 1.4), dx, 0); a.embala(dx * 4, 0); a.corre([[a.x, a.z], [a.x + dx * 30, a.z]], { vel: 4, ac: 4 }); }); }],
          [2.44, () => { U.show(false); B = dir.actor('jog', { view: { ref: who.ref, x: x0, z, fx: dx, fz: 0, vx: 0, vz: 0, act: null, onPitch: true, hasBall: false }, model: N }); B.perto = B.livre = true; B.raio = .3; B.peso = 6; N.root.visible = true; B.embala(dx * 4, 0); B.corre([[x0, z], [x0 + dx * 20, z + sz * .6], [x0 + dx * 40, z - sz * .5], [x0 + dx * 62, z - sz * 2]], { vel: 6, ac: 5 }); K.gesto(B, 'ca_gira', 40, { rt: 1, ph0: 0 }); N.face({ mood: 'grito' }); B.look([x0 + dx * 40, 7, z + sz * 16]); K.foco = B;
            M.forEach((a, i) => { a.corre('jog', { slot: [[-2.2, -.9], [-2.6, 1.1], [-3.8, 0], [-4.6, -1.5], [-5, 1.5], [-6, .3], [-7, -1], [-7.4, 1.4], [-8.4, 0]][i] || [-9, i - 9], vel: 6.5, ac: 5 }); K.gesto(a, FEZ[i % 9], 30); }); if (pano) { N.update(B.view, { phase: 'cena', ball: { x: 0, y: 3, z: 0 } }, .05, ctx.camera); pano.poe(N.bone('handR', mao)); pano.obj.visible = true; } fogo(); }],
          [7.6, () => { B.act('fe_joelho', 2.4); }], [7.92, () => B.desliza(3)]]),
        pos(dt) { if (B && pano) pano.passo(dt, N.bone('handR', mao)); } };
    } else if (ato === 'choro') {
      // desaba de joelhos e chora com o rosto nas mãos; os companheiros chegam, se abaixam e o levantam
      const cx = sx * 41, cz = lado * 23, f = parte(sx * 36.4, lado * 9.5, cx, cz, 6.4, 6); let gx = cx, gz = cz;
      A = { fim: 10.4, planos: [{ p: 'frente', dur: 1.5, alvo: 'eu', dist: 5, h: 1.1, fov: 43 }, { p: 'baixa', dur: 1.9, alvo: 'eu', dist: 4, h: .6, fov: 42, run: nome }, { dur: 1.5, at: [cx + f[0] * 2.7 + f[1] * .9, .8, cz + f[1] * 2.7 - f[0] * .9], look: [cx, .68, cz], fov: 32, to: { at: [cx + f[0] * 2.3 + f[1] * .3, .8, cz + f[1] * 2.3 - f[0] * .3] }, mao: .6 },
        { dur: 3.1, at: [cx + f[0] * 4.2 - f[1] * 2.2, 1.6, cz + f[1] * 4.2 + f[0] * 2.2], look: [cx, 1, cz], fov: 37, to: { at: [cx + f[0] * 3.9 - f[1] * .6, 1.4, cz + f[1] * 3.9 + f[0] * .6] }, mao: .5 }, { p: 'frente', dur: 9, alvo: 'eu', dist: 5.2, h: 1.4, fov: 46 }],
        t: passos([[1.5, () => { U.act('fe_joelho', 2.9); M.forEach((a, i) => a.ritmo(2.6 - i * .1, 3)); }], [1.82, () => U.desliza(3.4)], [3.4, () => { U.encara(null).place(cx, cz, f[0], f[1]); U.raio = .1; K.para(U, cx + f[0] * 9, cz + f[1] * 9); U.view.act = null; K.gesto(U, 'senta_chao', 40, { ph0: .2, rt: .5 }); grito(U, 'triste'); U.look([cx + f[0], .2, cz + f[1]]); rostoNasMaos(U); const w = Math.atan2(-f[1], -f[0]); cerca(cx, cz, [w - 1.75, w + 1.75], 5, 5.5); }],
          [5.6, () => { M.slice(0, 2).forEach(a => { a.view.act = null; }); fogo(); }], [6.1, () => { M.slice(1, 4).forEach((a, i) => i === 1 ? afaga(a, U) : K.gesto(a, 'maos_joelho', 20)); }],
          [8, () => { larga(U); M.forEach(larga); U.view.act = null; U.act('fe_ergue', .9); grito(U, 'feliz'); }], [8.85, () => { U.raio = .3; grito(U); U.corre([[cx, cz], [cx + f[0] * 5, cz + f[1] * 5], [cx + f[0] * 9 - sx * 3, lado * 32]], { vel: 4.6, ac: 5 }); K.gesto(U, 'fe_ceu', 20, rt); U.look([cx, 9, lado * 60]); M.forEach((a, i) => { a.encara(null); a.look([cx, 9, lado * 60]); slot(a, [[-.4, -1.1], [-.6, 1.15], [-1.9, 0], [-2.3, -1.7], [-2.3, 1.7], [-3.4, .4], [-3.8, -1.4], [-4, 1.8], [-5, 0]][i] || [-6, i - 9], 5.4); K.gesto(a, FEZ[i % 9], 20); }); }]]) };
    } else if (ato === 'irmao') {
      // o irmão caçula invade o campo; os dois correm de mãos dadas e escorregam juntos perto da bandeirinha
      const meuKit = (ctx.kit ? ctx.kit(who) : (m.teams[who.team] || {}).kit) || {}, ap = who.ref.app || {};
      if (!K.GENTE.cacula) K.GENTE.cacula = () => ({ ref: { id: 'cacula', name: '', num: who.ref.num, height: 132, app: { skin: ap.skin == null ? 2 : ap.skin, hair: 3, hairColor: 1, beard: 0, boots: 1, sleeves: 'curta' } }, kit: meuKit });
      const D = K.pessoa('cacula'), hx = sx * 27, hz = -27, zz = -29; D.raio = .15; parte(sx * 38, -11, hx + sx * .6, hz + .6, 6.4, 7);
      D.place(hx - sx * 7.5, -35.2, sx, .9); D.corre([[D.x, D.z], [hx - sx * .6, hz - .6]], { vel: 4.1, ac: 5 }); D.look('eu'); K.gesto(D, 'fe_ceu', 20, rt); K.gestoFace(D, 'feliz');
      const maoDada = () => { const meio = () => V((U.x + D.x) / 2, .82, (U.z + D.z) / 2), s = lat(U).dot(V(D.x - U.x, 0, D.z - U.z)) > 0 ? 1 : -1, q = (a, e) => { a.view.maos = { [e > 0 ? 'L' : 'R']: { p: meio, n: () => frt(a).multiplyScalar(-1), d: V(0, -1, 0), cot: [e * .5, -.4, -.5], v: 9 } }; }; q(U, s); q(D, -s); };
      A = { fim: 9.6, planos: [{ p: 'frente', dur: 1.5, alvo: 'eu', dist: 5.4, h: 1.2, fov: 42 }, { dur: 1.5, at: [hx + sx * 4.6, 1.2, hz - 3.4], look: [hx - sx * 2.6, .9, hz - 2], fov: 44, to: { at: [hx + sx * 3.8, 1.1, hz - 3.1] }, mao: .8 },
        { p: 'frente', dur: 2.9, alvo: 'eu', dist: 4.6, h: 1, fov: 42, run: nome }, { dur: 1.9, at: [sx * 49.4, .7, zz + 2.1], look: [sx * 43.4, .75, zz], fov: 38, to: { at: [sx * 48.6, .7, zz + 1.7] }, mao: .7 }, { p: 'frente', dur: 9, alvo: 'eu', dist: 5.4, h: 1.2, fov: 48 }],
        t: passos([[1.5, () => M.forEach((a, i) => a.ritmo(4 - i * .1, 3))], [3, () => {
          const x0 = sx * 28; U.raio = D.raio = .1; U.view.act = D.view.act = null; U.encara(null).place(x0, zz, sx, 0); D.encara(null).place(x0, zz - .78, sx, 0); for (const a of [U, D]) { a.embala(sx * 3.6, 0); a.corre([[x0, a.z], [sx * 50, a.z]], { vel: 3.9, ac: 5 }); } U.look([sx * 60, 6, -44]); D.look([sx * 60, 2, -30]); grito(U, 'feliz'); maoDada();
          M.forEach((a, i) => { const r = [1.9, -2.6, .6, 2.9, -3.3, -.9, 2.1, -2, .3][i] || 0, X = x0 - sx * (3.4 + i * .8); a.encara(null).place(X, zz + r, sx, 0); a.embala(sx * 3.4, 0); a.corre([[X, zz + r], [sx * (44 - i * .7), zz + r]], { vel: 3.8, ac: 4 }); K.gesto(a, FEZ[i % 9], 20); a.look('eu'); }); fogo(); }],
          [6, () => { larga(U); larga(D); for (const a of [U, D]) { const z = a === U ? zz : zz - 1; a.place(sx * 41, z, sx, 0); a.embala(sx * 5, 0); a.act('fe_joelho', 2.2); a.look([sx * 60, 6, z]); } M.forEach((a, i) => { const X = sx * (36.6 - i * .9); a.place(X, a.z, sx, 0); a.embala(sx * 3, 0); a.corre([[X, a.z], [sx * (46 - i * .8), a.z + (a.z > zz ? 1.6 : -.6)]], { vel: 3.4, ac: 4 }); K.gesto(a, FEZ[(i + 3) % 9], 20); }); }], [6.3, () => { U.desliza(2.6); D.desliza(2.6); }],
          [7.75, () => { for (const a of [U, D]) { a.encara(null).corre([a.x, a.z], { vel: .05 }); a.act('fe_ergue', .85); } }],
          [8.5, () => { U.raio = .3; D.raio = .2; U.corre([[U.x, U.z], [sx * 47, -32], [sx * 40, -33]], { vel: 4, ac: 5 }); K.gesto(U, 'fe_soco', 20, rt); D.corre('eu', { slot: [-.2, -1.1], vel: 4.3, ac: 6 }); K.gesto(D, 'fe_ceu', 20, rt); M.forEach((a, i) => slot(a, [[-.9, 1.2], [-1.9, 0], [-2.3, -1.7], [-2.3, 1.7], [-3.4, .4], [-3.8, -1.4], [-4, 1.8], [-5, 0]][i] || [-6, i - 9], 5)); }]]) };
    } else if (ato === 'bandeira') {
      // pega a bandeira gigante da torcida e corre com ela rente à arquibancada, com o time na cola
      const z = -33, dx = -sx, x0 = sx * 42, kit = (ctx.kit ? ctx.kit(who) : (m.teams[who.team] || {}).kit) || {}, c1 = kit.shirt || '#17639a', c2 = kit.shirt2 && kit.shirt2 !== c1 ? kit.shirt2 : lum(c1) > .5 ? TI : PAPEL, nomeC = String((m.teams[who.team] || {}).name || '').toUpperCase();
      const B = new T3.Group(), gv = new T3.CylinderGeometry(.022, .026, 3.2, 8), mv = new T3.MeshLambertMaterial({ color: new T3.Color('#c99a5b').convertSRGBToLinear() }), vara = new T3.Mesh(gv, mv); vara.position.y = 1.05;
      const tx = window.Cordel.tela(768, 480, (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2; x.fillRect(0, h * .34, w, h * .32); x.strokeStyle = TI; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); x.fillStyle = lum(c2) > .5 ? TI : PAPEL; x.font = '900 104px Anybody,Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nomeC, w / 2, h / 2 + 6, w - 90); });
      const gp = new T3.PlaneGeometry(2.3, 1.45, 16, 6).translate(1.17, 1.88, 0), mp = new T3.MeshBasicMaterial({ map: tx, side: T3.FrontSide, toneMapped: false }), pano = new T3.Mesh(gp, mp), P0 = gp.attributes.position.array.slice(); pano.frustumCulled = false; const gv2 = gp.clone(), mv2 = mp.clone(), verso = new T3.Mesh(gv2, mv2), uv2 = gv2.attributes.uv; gv2.setAttribute('position', gp.attributes.position); mv2.side = T3.BackSide; for (let i = 0; i < uv2.count; i++) uv2.setX(i, 1 - uv2.getX(i)); verso.frustumCulled = false; B.add(vara, pano, verso); B.visible = false; scene.add(B);
      lixo2.push(() => { scene.remove(B); gv.dispose(); mv.dispose(); gp.dispose(); mp.dispose(); gv2.dispose(); mv2.dispose(); tx.dispose(); }); parte(sx * 36, -17, x0 - sx, z + 1, 6.7, 5); let tt = 0; const M1 = V(0, 0, 0), up = V(0, 1, 0), ei = V(0, 1, 0);
      const pega = y => () => M1.clone().addScaledVector(ei, y);
      A = { fim: 9.4, planos: [{ p: 'frente', dur: 1.7, alvo: 'eu', dist: 5, h: 1.1, fov: 43 }, { dur: 2.9, p: 'frente', alvo: 'eu', dist: 6.6, h: 1.1, fov: 50, run: nome }, { dur: 2.2, p: 'lateral', alvo: 'eu', dist: 8.5, h: 1.1, fov: 56 }, { dur: 9, p: 'frente', alvo: 'eu', dist: 7.4, h: .8, fov: 52 }],
        t: passos([[1.68, () => { U.encara(null).place(x0, z, dx, 0); U.view.act = null; U.embala(dx * 4, 0); U.corre([[x0, z], [x0 + dx * 20, z + .6], [x0 + dx * 40, z - .4], [x0 + dx * 64, z + 2]], { vel: 5.2, ac: 5 }); U.look([x0 + dx * 50, 6, z - 16]); B.visible = true;
          const e = { n: () => frt(U), d: () => lat(U), v: 9 }; U.view.maos = { R: { p: pega(.3), ...e, cot: [-.6, -.5, -.2] }, L: { p: pega(-.06), ...e, d: () => lat(U).multiplyScalar(-1), cot: [.6, -.5, -.2] } }; U.view.dedos = 'punho';
          M.forEach((a, i) => { const X = x0 - dx * (3.4 + i * 1), Z = z + [1.7, -.9, 2.7, .6, -1.2, 3.2, 1.4, .1, 2.4][i % 9]; a.encara(null).place(X, Z, dx, 0); a.embala(dx * 4, 0); a.corre([[X, Z], [X + dx * 62, Z + 1.4]], { vel: 5.3, ac: 5 }); K.gesto(a, FEZ[i % 9], 30); a.look([x0 + dx * 50, 6, z - 12]); }); fogo(); }]]),
        pos(dt) { tt += dt; const f = frt(U), l = lat(U), s = Math.sin(tt * 3.1); M1.copy(J3(U, 2, [0, .06, 0])).addScaledVector(f, .36); ei.copy(up).addScaledVector(l, s * .5).addScaledVector(f, .16).normalize(); B.position.copy(M1);
          const ax = V(-f.x, 0, -f.z).addScaledVector(l, -Math.cos(tt * 3.1) * .9); ax.addScaledVector(ei, -ax.dot(ei)).normalize(); B.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(ax, ei, new T3.Vector3().crossVectors(ax, ei)));
          const a = gp.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const u = P0[i] / 2.3; a[i + 2] = Math.sin(u * 6 - tt * 9) * .17 * u; a[i + 1] = P0[i + 1] - u * u * .16 + Math.sin(u * 4 - tt * 7) * .05 * u; } gp.attributes.position.needsUpdate = true; } };
    } else if (ato === 'aviao') {
      // esquadrilha: o time inteiro em V, de braços abertos, serpenteando até a bandeirinha
      const V0 = [[-1.5, -1.35], [-1.5, 1.35], [-3, -2.7], [-3, 2.7], [-4.5, -4], [-4.5, 4], [-5.6, -1.2], [-5.6, 1.2], [-7, 0]], zz = lado, rota = [[sx * 14, zz * 6], [sx * 21, zz * 11], [sx * 27, zz * 10], [sx * 33, zz * 17], [sx * 38, zz * 24], [sx * 45, zz * 26], [sx * 49, zz * 31]]; parte(sx * 41, zz * 3, sx * 30, zz * 9, 6.4, 4.4);
      A = { fim: 9.2, planos: [{ p: 'frente', dur: 1.5, alvo: 'eu', dist: 5.2, h: 1.2, fov: 43 }, { p: 'frente', dur: 3, alvo: 'eu', dist: 8, h: 2.6, fov: 50, run: nome }, { p: 'lateral', dur: 1.9, alvo: 'eu', dist: 8.5, h: 1.5, fov: 48 }, { p: 'frente', dur: 9, alvo: 'eu', dist: 6, h: 1, fov: 54 }],
        t: passos([[1.5, () => { const d = Math.hypot(7, 5), fx = sx * 7 / d, fz = zz * 5 / d; U.encara(null).place(rota[0][0], rota[0][1], fx, fz); U.embala(fx * 4.4, fz * 4.4); U.corre(rota, { vel: 4.7, ac: 5 }); K.gesto(U, 'fe_aviao', 30, rt); U.look([sx * 60, 5, zz * 30]); grito(U, 'feliz');
          M.forEach((a, i) => { const s = V0[i] || [-8, i - 9]; a.encara(null).place(U.x + fx * s[0] - fz * s[1], U.z + fz * s[0] + fx * s[1], fx, fz); a.embala(fx * 4.4, fz * 4.4); a.raio = .2; slot(a, s, 6); K.gesto(a, 'fe_aviao', 30, rt); a.look([sx * 60, 4, zz * 30]); grito(a, 'feliz'); }); fogo(); }],
          [7, () => { K.gesto(U, 'fe_soco', 20, rt); grito(U); M.forEach((a, i) => { slot(a, [[-.6, -1.2], [-.8, 1.25], [-2, 0], [-2.4, -1.7], [-2.5, 1.7], [-3.5, .4], [-3.9, -1.3], [-4.2, 1.8], [-5, 0]][i] || [-6, i - 9], 6); K.gesto(a, FEZ[i % 9], 20); }); }]]) };
    } else if (ato === 'reservas') {
      // o banco inteiro invade o campo, encontra o autor na corrida e a festa segue pela lateral
      const P0 = K.pontos().tecnico, d = Math.sign(sx * 30 - P0[0]) || 1, hx = P0[0] + d * 3, hz = 27, kt = (ctx.kit ? ctx.kit(who) : (m.teams[who.team] || {}).kit) || {}, R = [0, 1, 2, 3, 4].map(i => { const id = 'rv' + i; if (!K.GENTE[id]) K.GENTE[id] = () => ({ ref: { id, name: '', num: '', height: [181, 176, 186, 173, 179][i], app: { skin: [1, 4, 2, 5, 3][i], hair: [2, 4, 1, 6, 3][i], hairColor: [1, 0, 2, 0, 1][i], beard: i % 3 === 2 ? 1 : 0, boots: i % 4, sleeves: 'curta' } }, kit: { ...kt, shirt: '#f2b21b', shirt2: '#f2b21b', pattern: 'solid', num: TI } }); return K.pessoa(id); });
      parte(hx + d * 17, 13, hx + d * 1.5, hz, 6.6, 5.5); R.forEach((a, i) => { a.raio = .25; a.place(hx - d * (2 + i * 1.5), 36.2 + (i % 2) * .7, d * .4, -1); a.corre([[a.x, a.z], [hx - d * (.4 + i * .5), hz + 1.6 + i * .5]], { vel: 4.6 - i * .12, ac: 4, espera: .5 + i * .12 }); K.gesto(a, FEZ[i], 20); a.look('eu'); grito(a); });
      A = { fim: 9.2, planos: [{ p: 'frente', dur: 1.5, alvo: 'eu', dist: 5.4, h: 1.2, fov: 42 }, { dur: 1.5, at: [hx - d * 8, 2, hz - 1.6], look: [hx - d * .5, 1, hz + 3.6], fov: 50, to: { at: [hx - d * 7, 1.8, hz - 1.8] }, mao: .9 }, { p: 'frente', dur: 2.7, alvo: 'eu', dist: 5.2, h: 1.3, fov: 48, run: nome }, { p: 'lateral', dur: 1.7, alvo: 'eu', dist: 6.4, h: 1.3, fov: 46 }, { p: 'frente', dur: 9, alvo: 'eu', dist: 5.8, h: .8, fov: 52 }],
        t: passos([[3, () => { const x0 = hx - d * 1, zz = 30.5; U.encara(null).place(x0, zz, -d, 0); U.embala(-d * 4, 0); U.corre([[x0, zz], [x0 - d * 18, 31.6], [x0 - d * 44, 31]], { vel: 4.6, ac: 5 }); K.gesto(U, 'fe_soco', 30, rt); U.look([x0 - d * 40, 8, 50]);
          [[R[0], -.35, 1.15], [R[1], -.55, -1.2], [M[0], -1.7, 0], [R[2], -2, 1.7], [M[1], -2.1, -1.8], [R[3], -3.2, .7], [M[2], -3.4, -.9], [R[4], -4.3, 1.7], [M[3], -4.5, -.2], [M[4], -4.8, -2], [M[5], -5.8, .8], [M[6], -6.2, -1], [M[7], -7, 1.6], [M[8], -7.6, 0]].forEach(([a, s, l], i) => { if (!a) return; a.encara(null).place(x0 - d * s, zz - d * l, -d, 0); a.embala(-d * 4, 0); slot(a, [s, l], 5.6); K.gesto(a, FEZ[i % 9], 30); a.look([x0 - d * 40, 7, 46]); }); fogo(); }]]) };
    } else {
      // lado a lado, o time inteiro desliza de joelhos até a torcida, levanta e corre para a bandeirinha
      const cx = sx * 40, z0 = lado * 15, L = [U, ...M.slice(0, 6)], q = [0, 1, -1, 2, -2, 3, -3]; parte(sx * 40, z0 - lado * 2, cx, lado * 40, 6.2, 4); let salta = 0;
      const fila = (z, v) => L.forEach((a, i) => { const X = cx + q[i] * 1.5; a.encara(null); a.raio = .2; a.place(X, z - lado * Math.abs(q[i]) * .4, 0, lado); a.embala(0, lado * v); a.corre([[X, a.z], [X, lado * 60]], { vel: v, ac: 6 }); a.look([X, 5, lado * 60]); K.gesto(a, ['fe_ceu', 'fe_soco', 'vamos'][i % 3], 20); });
      M.slice(6).forEach((a, i) => a.corre([[a.x, a.z], [cx - sx * (8 + i * 2), lado * 22]], { vel: 4 }));
      A = { fim: 9.2, planos: [{ p: 'frente', dur: 1.5, alvo: 'eu', dist: 5.2, h: 1.1, fov: 43 }, { dur: 2.5, at: [cx - sx * 1.5, .75, lado * 37.2], look: [cx, .95, lado * 28], fov: 37, to: { at: [cx, .7, lado * 36.6] }, mao: .7, run: nome }, { dur: 2.05, at: [cx - sx * 7.6, 1, lado * 33.4], look: [cx + sx, .85, lado * 31.4], fov: 42, to: { at: [cx - sx * 6.6, 1, lado * 34] }, mao: .7 }, { p: 'frente', dur: 9, alvo: 'eu', dist: 5.6, h: 1.4, fov: 48 }],
        t: passos([[1.5, () => { fila(lado * 18.5, 6); salta = 2.5; fogo(); }], [5.1, () => L.forEach((a, i) => { a.de = 5.1 + Math.abs(q[i]) * .09; })],
          [6.05, () => { U.corre([[U.x, U.z], [cx + sx * 2, lado * 31], [cx + sx * 6, lado * 32], [cx + sx * 10, lado * 32]], { vel: 4, ac: 5 }); K.gesto(U, 'fe_ceu', 20, rt); grito(U); M.slice(0, 6).forEach((a, i) => { slot(a, [[-.5, -1.1], [-.7, 1.15], [-1.9, 0], [-2.3, -1.6], [-2.5, 1.5], [-3.4, .2]][i], 5.2); K.gesto(a, FEZ[i % 9], 20); }); }]]),
        cada(t) { L.forEach((a, i) => { const s0 = salta && salta + Math.abs(q[i]) * .08; if (s0 && !a.joe && t > s0) { a.joe = 1; a.act('fe_joelho', 3.2); } if (s0 && a.joe === 1 && t > s0 + .32) { a.joe = 2; a.desliza(3.3); } if (a.de && t > a.de) { a.de = 0; a.encara(null).corre([a.x, a.z], { vel: .05 }); a.act('fe_ergue', .85); } }); } };
    }
    K.foco = U; if (ctx.ruge) ctx.ruge(); let tu = 0;
    dir.play([{ dur: A.fim, cut: A.planos, alvo: 'eu', tick: (d, t) => { A.t(d, t); if (A.cada) A.cada(t); }, pos(_, t) { K.ball.set(bx, .11, bz); if (A.pos) { const dt = clamp(t - tu, 0, .05); tu = t; A.pos(dt || 1 / 60); } } }]).then(() => { lixo2.forEach(f => f()); baixa(); for (const a of Object.values(dir.actors)) larga(a); for (const v of vm.players) { delete v.calm; delete v.maos; v.dedos = null; } if (m.phase === 'goal') m.pt = Math.min(m.pt, .05); K.limpa(); K.end(after); });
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
        if (passo === 2 && t > tE - .15) { passo = 3; K.gesto(U, 'taca', 60, dupla); K.gestoFace(U, 'grito'); S.tp.visible = S.ped.visible = false; festa({ papel: 14, sinalizador: 14, bandeirao: 16 }); if (ctx.ruge) ctx.ruge(); L.forEach((a, i) => { K.gesto(a, ['fe_ceu', 'vamos', 'fe_soco', 'fe_ceu'][i % 4], 60); K.gestoFace(a, 'grito'); a.look([PX, 9, PZ + 40]); const q = LUG[i]; if (!q[2]) a.corre([[a.x, a.z], [PX + q[0] * .74, PZ + q[1] - .05]], { vel: .9, ac: 2, espera: .2 + i * .15 }).encara([PX + q[0] * .5, PZ + 12]); }); }
        if (passo === 3) { S.fogos(t - tE);  }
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
