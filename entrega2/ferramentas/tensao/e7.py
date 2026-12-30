from ed import *
troca('js/scenes2.js',[
 ("pt = (casa ? q.torcidaCasa : q.torcidaVisitante) || { x: casa ? -20 : 30, z: -36, fx: 0, fz: -1 }, arq = pt.arquibancada || { x: pt.x + pt.fx * 9, y: 3.5, z: pt.z + pt.fz * 9 };",
  "p1 = (casa ? q.torcidaCasa : q.torcidaVisitante) || { x: casa ? -20 : 30, z: -36, fx: 0, fz: -1 }, a1 = p1.arquibancada || { x: p1.x + p1.fx * 9, y: 3.5, z: p1.z + p1.fz * 9 }, canto = Math.abs(p1.x) > 40 && Math.abs(p1.z) > 24, sx = canto ? -Math.sign(p1.x) * 13 : 0;\n    const pt = { x: p1.x + sx, z: canto ? Math.sign(p1.z) * Math.max(Math.abs(p1.z), 35.6) : p1.z }, arq = canto ? { x: pt.x - sx * 0.12, y: a1.y, z: Math.sign(p1.z) * Math.max(Math.abs(a1.z), Math.abs(pt.z) + 9) } : a1;      // longe da bandeirinha\n   "),
 ("v = Math.min(11, 5.5 + d * 0.42); pano.solta(fx * v, 6.6, fz * v);","v = Math.min(15, 6.5 + d * 0.55); pano.solta(fx * v, 7.6, fz * v);"),
 ("to: { at: C(-3, 1.2, 1.05), look: C(6, 3.6, -0.3) }, dur: 2.2","to: { at: C(-3, 1.2, 1.05), look: C(6, 3.1, -0.3), fov: 40 }, dur: 2.2"),
 ("* smoothstep(.86, 1.0, position.y)","* smoothstep(.86, 1.0, position.y) * (1. - smoothstep(1.36, 1.44, position.y))"),
 ("? '#16181d' : '#f1f2f3'","? '#262c36' : '#eceef0'"),
 ("U.act('ca_tira', 1.35); dir.cut(","U.act('ca_tira', 1.35); const barra = s => ({ p: () => jt(U, 0, [s * 0.1, 0.0 + 0.28 * sm((tick.t - 0.42) / 0.5), 0.17]), n: () => V3(-fx, 0, -fz), d: V3(0, -1, 0), cot: [0.8, -0.4, 0.2], v: 14 }); U.view.maos = { L: barra(-1), R: barra(1) }; U.view.dedos = 'semi'; dir.cut("),
 ("{ dur: 0.95, tick, run() { z(); U.guia","{ dur: 0.85, tick, run() { z(); U.guia"),
])
