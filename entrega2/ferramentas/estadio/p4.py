from lib import *
P='/tmp/claude-0/s/508990973152/scratchpad/e2/jogo/js/stadium-props.js'
e=Ed(P)
e.entre("function pessoas(cx, L) {","  const sel = L.map" if False else "  const alto = cx.q.povo","""function pessoas(cx, L) {
  const M = modelos(); if (!M || !L.length) return () => {};
  // um grupo por lado do campo; de perto troca para o modelo detalhado (a câmera chega por cx.povoLod)
  const lado = p => Math.abs(p.x) > 50 ? (p.x > 0 ? 0 : 1) : p.z > 0 ? 2 : 3, hid = { value: new Float32Array(8) }, G = [];
  for (let s = 0; s < 4; s++) { const l = L.filter(p => lado(p) === s); if (!l.length) continue; const lo = malha(cx, l, M, 1, hid), hi = cx.q.povo ? malha(cx, l, M, 0, hid) : null; if (hi) hi.visible = false; G.push({ lo, hi, b: lo.geometry.boundingBox }); }
  const perto = cx.q.povo > 1 ? 34 : 20; cx.povoLod = c => { for (const g of G) if (g.hi) { const d = g.b.distanceToPoint(c.position) * (c.fov || 45) / 45, v = d < perto + (g.hi.visible ? 2 : 0); g.hi.visible = v; g.lo.visible = !v; } };
  cx.info.pessoas = L.length;
  const ID = { tecnico: 1, tecnicoVisitante: 2, banco: 3, bancoVisitante: 4, quarto: 5 };
  return (quem, sim) => { if (ID[quem]) hid.value[ID[quem]] = sim === false ? 0 : 1; };
}
function malha(cx, L, M, lod, hid) {
""")
e.r("  const alto = cx.q.povo, sel = L.map(p => M[p.m][alto > 1 || (alto && p.near) ? 0 : 1]); let","  const sel = L.map(p => M[p.m][lod]); let")
e.r("const hid = { value: new Float32Array(8) }, mat = cx.k","const mat = cx.k")
e.entre("  const m = new T.Mesh(g, mat); m.name = 'pessoas';","}\nreturn { build, barra }","  const m = new T.Mesh(g, mat); m.name = 'pessoas'; g.computeBoundingBox(); g.boundingBox.expandByScalar(.5); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()); cx.add(m); return m;\n")
e.r("if (q.shadow) mp.castShadow = mp.receiveShadow = true;","if (q.shadow) mp.receiveShadow = true;")
e.r("depthWrite: false, toneMapped: false, polygonOffset","depthWrite: false, polygonOffset")
e.r("m.renderOrder = 1; m.name = 'contato'","m.renderOrder = 0; m.name = 'contato'")
e.r("lum(kh.shirt) > .5 ? '#15171b' : '#ffffff';","lum(kh.shirt) > .5 ? '#15171b' : '#ffffff';\n  const LT = lum(A1) > .5 ? '#101216' : '#ffffff';                   // letra sempre legível sobre a cor do clube")
e.r("g.fillStyle = inv ? A1 : A2; g.fillRect(x, y + 6, 1024, 6); g.fillRect(x, y + 116, 1024, 6); texto(","g.fillStyle = inv ? A1 : A2; g.fillRect(x, y + 6, 1024, 6); g.fillRect(x, y + 116, 1024, 6); g.fillStyle = inv ? (lum(A2) > .5 ? '#101216' : '#ffffff') : LT; texto(")
e.r("g.fillRect(bx, by + bh * .70 - 10, bw, 10); texto(","g.fillRect(bx, by + bh * .70 - 10, bw, 10); g.fillStyle = LT; texto(")
e.ok()
e=Ed()
e.r("tufos: 120, fx: 2 }","tufos: 100, fx: 2 }"); e.r("tufos: 170, fx: 2 }","tufos: 150, fx: 2 }"); e.r("tufos: 70, fx: 1 }","tufos: 60, fx: 1 }")
e.r("for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = .012","for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = .012")
e.r("m.renderOrder = .5; m.name = 'tufos'","m.renderOrder = 0; m.name = 'tufos'")
e.r("if (cx.tufos) cx.tufos(cam);","if (cx.tufos) cx.tufos(cam); if (cx.povoLod) cx.povoLod(cam);")
# quem segura o bandeirão aparece por baixo da borda da frente
e.r("iPos.w>.05&&iPos.w<=uBan*1.05||tomb>.5)sc=0.;","iPos.w>.05&&iPos.w<=uBan*1.05){if(iPos.w>.5)sc=0.;else{row=5.;jump=0.;}}if(tomb>.5)sc=0.;")
e.r("y0 = rowY(t, b.r0) + 2.35, y1 = rowY(t, b.r1 + 1) + 2.5","y0 = rowY(t, b.r0) + 2.55, y1 = rowY(t, b.r1 + 1) + 2.6")
e.r("const pool = []; mods.forEach(m => {","const pool = []; mods.forEach((m, mi) => {")
e.r("pool.push({ a, y:","if (cx.bans[mi] && ro > cx.bans[mi].r0 - 5 && ro < cx.bans[mi].r1 + 3) continue; pool.push({ a, y:")
# dobra na cintura só no anel de baixo; em cima, um quad
e.r("pr, ban });","pr, ban, up: ti > 0 ? 1 : 0 });")
e.r("  const quad = [[], [], [], []]; seats.forEach(s => quad[","  const quad = [[], [], [], [], [], [], [], []]; seats.forEach(s => quad[(s.up ? 4 : 0) + ")
e.r("base.translate(0, .5, 0);","base.translate(0, .5, 0); const base1 = new T.PlaneGeometry(1, 1); base1.translate(0, .5, 0);")
e.r("g.setAttribute('position', base.attributes.position); g.setIndex(base.index);\n    g.setAttribute('iPos'","const bs = L[0].up ? base1 : base; g.setAttribute('position', bs.attributes.position); g.setIndex(bs.index);\n    g.setAttribute('iPos'")
# céu menos saturado e LED dentro do teto da etapa de imagem
e.r("vec3(.3,.55,.15))),c,1.25);","vec3(.3,.55,.15))),c,uN>.5?1.2:1.06);")
e.ok()
