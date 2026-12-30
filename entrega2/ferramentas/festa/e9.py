from ed import troca
troca('js/scenes.js',[
("if (t) g = Math.atan2(t[1] - v.z, t[0] - v.x); }","if (t) { g = Math.atan2(t[1] - v.z, t[0] - v.x); if (sp > 0.9) { const c = Math.atan2(v.vz, v.vx); g = c + clamp(wrap(g - c), -0.65, 0.65); } } }"),
])
