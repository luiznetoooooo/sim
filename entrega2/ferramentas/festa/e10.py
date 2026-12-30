from ed import troca
troca('js/scenes.js',[("F.fim === 'passeio' ? ['medio', 'costas', 'grua']","F.fim === 'passeio' ? ['medio', 'orbita', 'grua']"),
("< 0.62 && y < 2.2) a.model","< 0.8 && y < 2.2) a.model"),
("    dir.play([{ dur: fimT, cut: lista","    foco = U;\n    dir.play([{ dur: fimT, cut: lista"),
("  function end(after) { if (dead) return;","  let foco = null;                                  // quem a sombra do estádio deve acompanhar\n  function end(after) { foco = null; if (dead) return;"),
("    owns: v => borrowed.has(v),","    owns: v => borrowed.has(v), get foco() { return foco; },"),
])
troca('js/match.js',[
("if (who && cenas && cenas.goal(who, startReplay)) return;","if (who && cenas && cenas.goal(who, startReplay)) { cenas.update(0); return; }"),
("if (stadium.update) stadium.update(viewDt, vm);","if (stadium.update) stadium.update(viewDt, vm); if (stadium.setShadowFocus && cenas && cenas.foco && st.quality === 'alta') stadium.setShadowFocus(clamp(cenas.foco.x, -50, 50), clamp(cenas.foco.z, -30, 30));"),
("rig.cinema({ ...director.shot, cam: 1 }); }","director.alt = (director.alt || 0) % 3 + 1; rig.cinema({ ...director.shot, cam: director.alt }); }      // o segundo ângulo varia a cada gol"),
])
troca('js/camera.js',[
("else { c.px = sx * 56.2; c.pz = -lat * 8.5; c.py = 3.3; }","else if (c.cam === 1) { c.px = sx * 56.2; c.pz = -lat * 8.5; c.py = 3.3; }\n        else if (c.cam === 2) { c.px = sx * 47; c.pz = -lat * 17; c.py = 0.75; }          // lateral baixo, quase na linha de fundo\n        else { c.px = sx * 56.4; c.pz = lat * 2.2; c.py = 1.5; }                           // por trás da rede"),
("look.set(lerp(sx * 48, o.x.v, 0.7), Math.max(0.8, o.y.v * 0.7), o.z.v * 0.8); fov = 42;","look.set(lerp(sx * 48, o.x.v, 0.7), Math.max(0.8, o.y.v * 0.7), o.z.v * 0.8); fov = c.cam === 2 ? 27 : c.cam === 3 ? 50 : 42;"),
])
