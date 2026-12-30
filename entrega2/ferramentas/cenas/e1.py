from ed import *
edita('js/players3d.js',[
("    paintExtras(x, k, L);\n    e = {","    paintExtras(x, k, L); if (L.calca) pintaCalca(x, size, L.calca);\n    e = {"),
("  // pintura no atlas da pele: segunda pele","""  // agasalho da comissão técnica: a perna (abaixo do calção) na cor da calça
  function pintaCalca(x, size, cor) {
    var c = part('core', 0, 0), i, j, m = D.man.q / 32767, s = size / 65535; x.fillStyle = x.strokeStyle = cor; x.lineWidth = 3;
    for (i = 0; i < c.i.length; i += 3) { var ok = true; for (j = 0; j < 3; j++) if (c.p[c.i[i + j] * 3 + 1] * m + 0.9 > 0.8 || Math.abs(c.p[c.i[i + j] * 3] * m) > 0.4) ok = false; if (!ok) continue; x.beginPath(); for (j = 0; j < 3; j++) x.lineTo(c.uv[c.i[i + j] * 2] * s, c.uv[c.i[i + j] * 2 + 1] * s); x.closePath(); x.fill(); x.stroke(); }
  }
  // pintura no atlas da pele: segunda pele"""),
("L.under ? L.under + L.underCol : 0, size].join","L.under ? L.under + L.underCol : 0, L.calca || 0, size].join"),
("    var skinNames = ['core'];","    L.calca = kit.calca || '';\n    var skinNames = ['core'];"),
])
