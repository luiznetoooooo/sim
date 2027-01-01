/* Entradas em campo: sete cenas antes do apito. Entradas.toca(K, ctx, qual?) devolve uma Promise; K vem de js/scenes.js.
 * As quatro últimas usadas ficam na memória da carreira (ctx.memoria.entradas), para não repetir. */
window.Entradas = (() => {
  'use strict';
  const LISTA = [['tunel', 'Saída do túnel'], ['hino', 'Times perfilados'], ['capitaes', 'Capitães e a moeda'], ['corrida', 'Entrada correndo'], ['heroi', 'Você sozinho no túnel'], ['roda', 'Roda do time'], ['saudacao', 'Saudação à torcida']];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function toca(K, ctx, qual) {
    const { m, vm, dir, V } = K, memo = ctx.memoria || (window._festas = window._festas || {}), us = memo.entradas = memo.entradas || [], u = vm.userPlayer, T = K.userTeam;
    const em = t => vm.players.filter(v => v.team === t && v.onPitch !== false), eu = u && u.onPitch !== false ? u : null, nota = v => (v.ref.age || 20) + (v.ref.ovr || 60) * .5, cap = t => em(t).slice().sort((a, b) => nota(b) - nota(a))[0], H = eu || cap(T);
    let P = ctx.classico ? ['heroi', 'hino', 'roda', 'tunel'] : LISTA.map(x => x[0]); if (!eu) P = P.filter(x => x !== 'heroi'); const L0 = P.filter(x => !us.includes(x)), id = qual || K.rnd(L0.length ? L0 : P); us.push(id); while (us.length > (ctx.classico ? 2 : 4)) us.shift();
    K.begin(); let n = 0; const ator = (v, perto) => { usados.add(v); const a = K.atleta(v === H ? 'eu' : 'e' + n++, v); a.perto = !!perto; a.raio = .1; a.view.calm = true; return a; };
    const anda = (a, x, z, vel) => { const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz) || 1; return a.embala(dx / l * vel, dz / l * vel).walk(x, z, vel, 2.2); };
    const eixo = (a, l, y, f) => { const w = a.model._S.yaw == null ? Math.atan2(a.view.fx, a.view.fz) : a.model._S.yaw, s = Math.sin(w), c = Math.cos(w); return V(s * f - c * l, y, c * f + s * l); }, no = (a, l, y, f) => eixo(a, l, y, f).add(V(a.x, 0, a.z));
    const ev = []; let dur = 6, planos = [], cada = null, pos = null, alvo = 'eu', fim = null; const aos = (t, f) => ev.push([t, f]);
    const gk = v => (v.ref.pos === 'GK' ? 1 : 0), ult = (a, b) => gk(a) - gk(b), nosso = em(T).filter(v => v !== H).sort(ult), rival = em(1 - T).sort(ult), usados = new Set();

    if (id === 'tunel') {
      const r = [em(0), em(1)].map(q => q.sort(ult).slice(0, 7)); if (!r[H.team].includes(H)) r[H.team].pop(), r[H.team].unshift(H); else { const q = r[H.team]; q.splice(q.indexOf(H), 1); q.unshift(H); }
      r.forEach((q, t) => q.forEach((v, i) => { const x = (t ? 1 : -1) * .95, a = ator(v, i < 2); a.place(x, 32.6 + i * 1.3 + (t ? .35 : 0), 0, -1); anda(a, x + (t ? 1 : -1) * .2 * i, 8 + i * 1.3, 1.45 + i % 3 * .03); if (v === H) a.look([0, 9, -40]); else if (i === 2) K.gesto(a, 'clap', 3); }));
      dur = 7.2; planos = K.rnd([
        [{ dur: 2.9, at: [-2.9, .75, 25.2], look: [.3, 1.35, 33], fov: 40, to: { at: [-3.5, 1.5, 23.6], look: [0, 1.3, 29] }, mao: .7 }, { dur: 2.3, p: 'frente', alvo: 'eu' }, { dur: 9, at: [9, 5.5, 17], look: [0, 1, 27], fov: 38, to: { at: [7, 4.2, 15] }, mao: .2 }],
        [{ dur: 2.6, at: [0, 4.6, 20], look: [0, 1.6, 33], fov: 38, to: { at: [0, 2.2, 21.5], look: [0, 1.4, 31] }, mao: .3 }, { dur: 2.2, p: 'lateral', alvo: 'eu' }, { dur: 9, p: 'medio', alvo: 'eu' }]]);
    } else if (id === 'hino') {
      const sel = !!m.teams[0].selecao || /copa do mundo|seleç/i.test(ctx.competicao || ''), z = 20; [T, 1 - T].forEach((t, q) => [...(q ? rival : [H, ...nosso])].forEach((v, i) => {
        const a = ator(v, i < 3), x = (q ? 1 : -1) * (1.5 + i * .8); a.place(x, z + (i % 3 - 1) * .03, 0, 1); K.para(a, x, 90); a.look([x * .8, 7, 60]);
        if (sel || v === H) a.view.maos = { R: { p: () => no(a, -.05, 1.33 * a.model.look.height, .165), n: () => eixo(a, 0, 0, -1), d: () => eixo(a, -.95, .3, 0), v: 9 } }; else if (i % 4 === 3) K.gesto(a, 'maos_cintura', 9);
        aos(5.75 + (i % 5) * .08, () => { delete a.view.maos; a.look(null); K.gesto(a, i % 3 || v === H ? 'clap' : 'palmas_alto', 9); }); }));
      const J = K.pessoa('quarto', 'juiz'); J.place(0, z, 0, 1); K.para(J, 0, 90); J.perto = false;
      dur = 7.4; planos = [{ dur: 3.1, at: [-10.5, 1.55, 23.1], look: [-8.4, 1.45, 20], fov: 36, to: { at: [-3.2, 1.55, 22.9], look: [-1.6, 1.5, 20] }, mao: .25 }, { dur: 2.2, at: [-1.05, 1.62, 22.3], look: [-1.5, 1.52, 20], fov: 27, to: { at: [-1.25, 1.6, 22] }, mao: .5 }, { dur: 9, at: [0, 2.4, 11], look: [0, 3.4, 30], fov: 46, to: { at: [0, 4, 9.5], look: [0, 4.2, 30] }, mao: .2 }];
    } else if (id === 'capitaes') {
      const A = ator(cap(T), true), B = ator(cap(1 - T), true), J = K.pessoa('quarto', 'juiz'), hero = eu && A.view !== H ? ator(H, true) : null, ida = A.id; J.place(.05, -1.0, 0, 1); K.para(J, .05, 90);
      A.place(-4.4, 1.2, 1, -.2); anda(A, -.42, .05, 1.4); B.place(4.4, 1, -1, -.2); anda(B, .42, -.15, 1.4); A.look(B.id); B.look(A.id); [A, B, J].forEach(a => { a.raio = .05; });
      nosso.filter(v => v !== A.view).slice(0, 4).forEach((v, i) => { const a = ator(v); a.place(-9 - i * 2.3, -7 - i % 2 * 2.4, 1, .4); K.para(a, 0, 0); K.gesto(a, ['aquece', 'clap', 'maos_cintura', 'aquece'][i], 20); }); rival.filter(v => v !== B.view).slice(0, 4).forEach((v, i) => { const a = ator(v); a.place(9 + i * 2.3, -7 - i % 2 * 2.6, -1, .4); K.para(a, 0, 0); K.gesto(a, ['clap', 'aquece', 'aquece', 'maos_cintura'][i], 20); });
      if (hero) { hero.place(-7, 3.5, 1, -.3); K.para(hero, 0, 0); K.gesto(hero, 'aquece', 20); }
      const mo = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .01, 20), new THREE.MeshBasicMaterial({ color: 0xf2b21b })); mo.visible = false; ctx.scene.add(mo); fim = () => { ctx.scene.remove(mo); mo.geometry.dispose(); mo.material.dispose(); };
      aos(3.5, () => { K.para(A, 9, .05); K.para(B, -9, -.15); }); aos(3.65, () => K.cumprimenta(A, B, 'aperta')); aos(5.15, () => { K.para(A, 0, -1); K.para(B, 0, -1); A.look('juiz'); B.look('juiz'); K.gesto(J, 'entrega', 1.6, { ph0: 0, rt: 1 }); K.tarja(`<small>Sorteio da moeda</small><b>${esc(A.view.ref.name)} e ${esc(B.view.ref.name)}</b>`, 'craque'); });
      cada = t => { const q = (t - 5.6) / 1.15; mo.visible = q > 0 && q < 1; if (mo.visible) { mo.position.set(.05, 1.2 + 4 * 1.15 * q * (1 - q), -.55); mo.rotation.set(q * 34, 0, .2); } }; aos(6.9, () => { K.cumprimenta(A, B, 'bate'); K.para(A, 9, .05); K.para(B, -9, -.15); });
      dur = hero ? 9.6 : 8; alvo = ida; planos = [{ dur: 3.3, at: [-3.4, 3.1, 7.4], look: [0, 1, -.2], fov: 40, to: { at: [-1.6, 1.7, 5.2], look: [0, 1.2, -.2] }, mao: .4 }, { dur: 1.8, at: [1.5, 1.42, 2.7], look: [0, 1.2, -.1], fov: 31, to: { at: [1.1, 1.4, 2.6] }, mao: .7 }, { dur: hero ? 2.9 : 9, at: [0, 1.15, 3.7], look: [.02, 1.55, -.6], fov: 34, to: { at: [0, 1.25, 3.3] }, mao: .6 }]; if (hero) planos.push({ p: 'medio', dur: 9, alvo: 'eu' });
    } else if (id === 'corrida') {
      [H, ...nosso].forEach((v, i) => { const a = ator(v, i < 3), x = i ? (i % 2 ? -.75 : .75) : 0, w = i ? (i % 2 ? -1 : 1) * (1.6 + i * 1.1) : 0; a.view.calm = false; a.raio = .45; a.place(x, 31.8 + i * 1.05, 0, -1); a.embala(0, -3.6); a.corre([[x, 31.8 + i * 1.05], [x * 1.3, 25 + i * .4], [w * .55, 15], [w, 2 - (i % 3) * 2], [w * 1.15, -12]], { vel: i ? 4.5 + i % 3 * .14 : 4.9, ac: 3.2, curva: 5 }); if (i % 4 === 2) aos(1.4 + i * .1, () => K.gesto(a, 'clap', 2.5)); if (!i) { aos(1.7, () => K.gesto(a, 'palmas_alto', 2.4)); aos(4.3, () => K.gesto(a, 'fe_ceu', 2.4)); } });
      dur = 6.8; planos = [{ dur: 1.9, at: [-3.6, .5, 20], look: [0, 1.25, 30], fov: 44, to: { at: [-3.9, .6, 19], look: [0, 1.1, 25] }, mao: .8 }, { dur: 2.3, p: 'frente', alvo: 'eu' }, { dur: 9, p: 'grua', alvo: 'eu' }];
    } else if (id === 'heroi') {
      const a = ator(H, true); a.place(.3, 34.4, 0, -1); K.para(a, .3, -90); a.look([.3, .3, 31]); K.gestoFace && K.gestoFace(a, 'folego'); K.gesto(a, 'maos_cintura', 1.7); [...nosso.slice(0, 3)].forEach((v, i) => { const b = ator(v, true); b.place([-.75, 1.05, .95][i], 36.2 + i * .9, 0, -1); K.para(b, b.x, -90); aos(3 + i * .35, () => anda(b, 2.4 + i * 1.3, 24 + i * 1.5, 1.4)); });
      aos(1.5, () => { a.look([0, 9, -50]); a.view.act = null; }); aos(1.8, () => { a.raio = .1; a.encara(null); a.walk(.3, 26.9, 1.4, 2.2); }); aos(6.9, () => { K.para(a, .3, -90); a.look([.3, 0, 26]); a.act('pickup', 1.7); }); aos(8.6, () => { a.look([0, 14, -40]); K.gesto(a, 'fe_ceu', 3, { ph0: 0, rt: 1 }); });
      dur = 10.6; planos = [{ dur: 1.9, at: [-.55, 1.5, 31.9], look: [.3, 1.5, 34.4], fov: 25, to: { at: [-.3, 1.52, 32.1] }, mao: .6 }, { dur: 2.6, at: [1.1, 1.75, 37.2], look: [-.6, 2.1, 10], fov: 50, to: { at: [1, 1.9, 34.4], look: [-.4, 2.6, 5] }, mao: .5 }, { dur: 2.3, p: 'baixa', alvo: 'eu' }, { dur: 9, at: [-2.7, .55, 24.3], look: [.3, .95, 26.9], fov: 38, to: { at: [-2.3, .75, 23.9], look: [.3, 1.35, 26.9] }, mao: .6 }];
    } else if (id === 'roda') {
      const cz = 9, N = Math.min(11, nosso.length + 1), R = .42 / Math.sin(Math.PI / N), g = [H, ...nosso].slice(0, N).map((v, i) => { const a = ator(v, true), w = Math.PI / 2 + i * 2 * Math.PI / N; a.w = w; a.place(Math.cos(w) * R, cz + Math.sin(w) * R, -Math.cos(w), -Math.sin(w)); K.para(a, 0, cz); a.look([0, .9, cz]); return a; });
      g.forEach((a, i) => { const b = d => g[(i + d + N) % N], mao = (o, l) => ({ p: () => V(o.x + Math.cos(o.w) * .19, 1.27 * o.model.look.height, cz + Math.sin(o.w) * .19 + (o.z - cz - Math.sin(o.w) * R)), n: () => V(-Math.cos(o.w), 0, -Math.sin(o.w)), d: () => eixo(a, l, .1, .1), v: 9 }), d1 = eixo(a, 1, 0, 0), dr = d1.x * (b(1).x - a.x) + d1.z * (b(1).z - a.z) > 0 ? 1 : -1; a.view.maos = { R: mao(b(dr), .95), L: mao(b(-dr), -.95) }; });
      aos(.3, () => K.gestoFace && K.gestoFace(g[0], 'grito')); aos(5, () => g.forEach((a, i) => { delete a.view.maos; a.look(null); K.gesto(a, i % 3 ? 'fe_punho' : 'clap', 4, { ph0: 0, rt: 1 }); })); aos(5.7, () => g.forEach(a => { a.view.calm = false; a.raio = .4; a.encara(null).corre([[a.x, a.z], [a.x + Math.cos(a.w) * 3, a.z + Math.sin(a.w) * 3], [Math.cos(a.w) * 16, cz + Math.sin(a.w) * 14]], { vel: 3.4, ac: 2.6 }); }));
      dur = 7.9; planos = [{ dur: 2.2, at: [-4.6, 3.6, 15.2], look: [0, .9, cz], fov: 38, to: { at: [-3.2, 2.4, 14] }, mao: .3 }, { dur: 2.7, at: [-.25, .34, cz - .55], look: [0, 1.5, cz + R], fov: 58, to: { at: [.25, .34, cz - .5], look: [.3, 1.55, cz + R] }, mao: .6 }, { dur: 9, at: [3.4, 1.1, 15.2], look: [0, 1.3, cz], fov: 42, to: { at: [4.4, 1.7, 17], look: [0, 1.4, cz] }, mao: .6 }];
    } else {
      [H, ...nosso].forEach((v, i) => { const k = i ? (i % 2 ? -1 : 1) * Math.ceil(i / 2) : 0, a = ator(v, i < 5), x = k * 1.35; a.place(x, 17.5 - Math.abs(k) * .15, 0, 1); anda(a, x, 26.2 - Math.abs(k) * .15, 1.4); a.look([x * .7, 7, 45]); K.gesto(a, i % 3 === 2 ? 'clap' : 'palmas_alto', 20); aos(6.3, () => { if (i % 2 === 0) K.gesto(a, i ? 'clap' : 'wave', 9, i ? {} : { ph0: 0, rt: 1 }); }); });
      dur = 8; planos = [{ dur: 2.6, at: [-2.2, 2.3, 11.8], look: [0, 3.4, 34], fov: 46, to: { at: [-.8, 2.1, 14], look: [0, 3.8, 34] }, mao: .4 }, { dur: 2.6, at: [-6.4, 1.1, 29.5], look: [0, 1.3, 23], fov: 40, to: { at: [-4.2, 1.2, 30] }, mao: .5 }, { dur: 9, at: [-.7, 1.35, 29.4], look: [0, 1.42, 26], fov: 36, to: { at: [-.4, 1.4, 29], look: [0, 1.5, 26] }, mao: .6 }];
    }
    // quem não aparece na cena espera longe da câmera, cada time no seu campo
    vm.players.filter(v => v.onPitch !== false && !usados.has(v)).forEach((v, i) => { const a = ator(v); a.place((v.team ? 1 : -1) * (17 + i % 4 * 5), -13 - (i % 5) * 3.4, 0, 1); K.para(a, 0, 0); K.gesto(a, ['aquece', 'maos_cintura', 'clap', 'aquece'][i % 4], 20); });
    ev.sort((a, b) => a[0] - b[0]); let i = 0; const tick = (_, t) => { while (i < ev.length && t >= ev[i][0]) ev[i++][1](); if (cada) cada(t); };
    return dir.play([{ dur, cut: planos, alvo, tick }]).then(() => new Promise(ok => { if (fim) fim(); for (const v of vm.players) { delete v.calm; delete v.maos; delete v.dedos; v.act = null; } K.limpa(); K.end(() => ok(id)); }));
  }
  return { LISTA, toca };
})();
