from ed import troca
troca('js/scenes.js',[
("    get plano() { return reel && reel.p; },","    get plano() { return reel && reel.p; }, get lado() { return reel && reel.lado || 1; },      // lado da câmera: +1 = direita de quem corre"),
("    let passo = 0, T = 0, chegou = 0, saltoT = 0;","""    // quem chega fica do lado oposto ao da câmera, para não tapar o autor
    const abre2 = () => { const c = dir.lado, s = dir.plano && dir.plano.p === 'costas' ? [[-1, -1.6], [-5.4, 2.3], [-2.5, -2.5], [-6.2, 1]] : [[-0.7, -1.25], [-2.5, 1.15], [-2.7, -0.7], [-3.9, 0.4]]; M.forEach((a, i) => { if (a.mov && a.mov.id) a.mov.slot = [s[i][0], s[i][1] * c]; }); };
    let passo = 0, T = 0, chegou = 0, saltoT = 0, vista = null;"""),
("      M.forEach(a => { if (a.vib && t > a.ent)","      if (passo < 3 && dir.plano !== vista && !(F.esp === 'joelho' && passo === 2)) { vista = dir.plano; abre2(); }\n      M.forEach(a => { if (a.vib && t > a.ent)"),
("const g = [0.35, 2.35, 4.3, 5.4][i];","const g = dir.lado * [-1.9, -0.75, 2.4, -2.8][i];"),
])
