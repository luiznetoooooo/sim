from ed import troca
troca('js/players3d.js',[
("fe_escudo: { c: ['fe_escudo'], upper: 1, rate: 0.55 }, fe_abraco","fe_escudo: { c: ['fe_escudo'], upper: 1, rate: 0.55, solto: 1 }, fe_abraco"),
("fe_aviao: { c: ['fe_aviao'], upper: 1, rate: 0.75 }, fe_ceu: { c: ['fe_ceu'], upper: 1, rate: 0.5 },","fe_aviao: { c: ['fe_aviao'], upper: 1, rate: 0.6, solto: 1 }, fe_ceu: { c: ['fe_ceu'], upper: 1, rate: 0.5, solto: 1 },"),
("fe_joelho: { c: ['fe_joelho'] }, sad: { c: ['sad1', 'sad2'], upper: 1, rate: 0.3 },","""fe_joelho: { c: ['fe_joelho'] }, sad: { c: ['sad1', 'sad2', 'sad3'], upper: 1, rate: 0.3 },
    // solto: o tronco continua com o balanço da corrida por baixo do gesto; passo: ciclos do gesto por passada
    fe_punho: { c: ['fe_punho'], upper: 1, rate: 1.1, passo: 0.75, solto: 1 }, fe_dedo: { c: ['fe_dedo'], upper: 1, rate: 0.5, solto: 1 }, fe_orelha: { c: ['fe_orelha'], upper: 1, rate: 0.5, solto: 1 }, fe_chama: { c: ['fe_chama'], upper: 1, rate: 0.85, solto: 1 },
    fe_ombro: { c: ['fe_ombro'], upper: 1, rate: 0.7, solto: 1 }, fe_ombro2: { c: ['fe_ombro'], upper: 1, rate: 0.7, solto: 1, mir: 1 },
    fe_pulinho: { c: ['fe_pulinho'], loop: 1, rate: 1.65 }, fe_salto: { c: ['fe_salto'] }, fe_ergue: { c: ['fe_ergue'] }, gk_chao: { c: ['gk_chao'], loop: 1, rate: 0.38 },"""),
("sad: 'triste', shoot: 'esforco'","fe_punho: 'grito', fe_dedo: 'feliz', fe_orelha: 'feliz', fe_chama: 'grito', fe_ombro: 'grito', fe_ombro2: 'feliz', fe_pulinho: 'grito', fe_salto: 'grito', fe_ergue: 'grito', gk_chao: 'triste', sad: 'triste', shoot: 'esforco'"),
("if (act === 'fe_soco' || act === 'fe_vibra') return 'punho';","if (act === 'fe_soco' || act === 'fe_vibra' || act === 'fe_punho' || act === 'fe_salto' || act === 'gk_chao') return 'punho'; if (act === 'fe_dedo') return 'dedo'; if (act === 'fe_ombro' || act === 'fe_ombro2') return 'relaxada';"),
("    aberta: { d: [[3, 8, 4], [4, 9, 4], [5, 10, 5], [6, 10, 5]], ab: 0.8, pol: [0.72, 0.62, 0.30, 4] }\n","    aberta: { d: [[3, 8, 4], [4, 9, 4], [5, 10, 5], [6, 10, 5]], ab: 0.8, pol: [0.72, 0.62, 0.30, 4] },\n    dedo: { d: [[4, 8, 4], [92, 110, 74], [97, 108, 72], [112, 100, 60]], ab: 0, pol: [-0.5, 0.6, 0.62, 44] }\n"),
("S.actPh = 0; cut = A.kick","S.actPh = a.ph0 || 0; cut = A.kick"),
("S.actPh = A.upper || A.loop ? S.actPh + dt * A.rate :","S.actPh = A.upper || A.loop ? S.actPh + (A.passo ? Math.max(dt * A.rate * 0.6, vr * dt / stride * A.passo) : dt * A.rate) * (a.rt || 1) :"),
("if (S.actUpper) { blend(P, T2, S.actW * 0.96, 1, 14);","if (S.actUpper) { if (A && A.solto) { blend(P, T2, S.actW * lerp(0.96, 0.62, sm01((v - 1) / 3)), 1, 4); blend(P, T2, S.actW * 0.98, 4, 14); } else blend(P, T2, S.actW * 0.96, 1, 14);"),
])
