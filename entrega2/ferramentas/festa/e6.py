from ed import troca
troca('js/scenes.js',[
("if (mov && mov.id && actors[mov.id]) return actors[mov.id].futuro(t); return","if (mov && mov.id && actors[mov.id]) { const A = actors[mov.id], q = A.futuro(t), w = A.view, l = mov.slot || [0, 0], k = Math.min(1, t / 1.6); return [v.x + (q[0] + w.fx * l[0] - w.fz * l[1] - v.x) * k, v.z + (q[1] + w.fz * l[0] + w.fx * l[1] - v.z) * k]; } return"),
("        const vd = Math.hypot(dx, dz), e = vd","        if (reel && !reel.p.at && camera.position.y < 2.5) { const x = v.x - camera.position.x, z = v.z - camera.position.z, d = Math.hypot(x, z); if (d < 2.2 && d > 0.01) { const f = (2.2 - d) * 4 / a.peso; dx += x / d * f; dz += z / d * f; } }      // contorna o cinegrafista\n        const vd = Math.hypot(dx, dz), e = vd"),
("grua: { ang: 48, dist: 9.5, h: 4.2, lookH: 0.9, fov: 36,","grua: { ang: 48, dist: 8.2, h: 3.7, lookH: 0.95, fov: 34,"),
("      get mov() { return mov; }, peso: 1,","      embala(vx, vz) { v.vx = vx; v.vz = vz; if (model._S) model._S.v = Math.hypot(vx, vz); return a; },      // já entra em cena correndo\n      get mov() { return mov; }, peso: 1,"),
("U.view.vx = fx * 5.2; U.view.vz = fz * 5.2;","U.embala(fx * 5.2, fz * 5.2);"),
("a.view.vx = fx * 4; a.view.vz = fz * 4;","a.embala(fx * 5, fz * 5);"),
("sorteia(['frente', 'lateral', 'costas', 'baixa'], cams, 2)","sorteia(['frente', 'lateral', 'costas', 'baixa'].filter(k => k !== (F.esp === 'joelho' ? 'baixa' : F.esp && 'lateral')), cams, 2)"),
("    lista.push({ p: fecho, dur: 9, alvo: grupo });","    if (longa && lista.length < 3) lista.push({ p: fecho === 'orbita' ? 'grua' : 'orbita', dur: 1.75, alvo: grupo });\n    lista.push({ p: fecho, dur: 9, alvo: grupo });"),
])
