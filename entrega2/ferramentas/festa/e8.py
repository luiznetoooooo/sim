from ed import troca
troca('js/scenes.js',[
("if (model._S) model._S.v = Math.hypot(vx, vz); return a; }","if (model._S) Object.assign(model._S, { v: Math.hypot(vx, vz), a2: 0, acc: 0, tr: null, cd: 1.2 }); return a; }"),
])
