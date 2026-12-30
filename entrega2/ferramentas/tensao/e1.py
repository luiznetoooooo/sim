from ed import *
troca('js/players3d.js',[
 ("if (N.dot(Fg[2][3].clone().sub(Fg[2][0])) < 0) N.negate(); // X para o polegar, N para a palma","if (N.dot(Fg[2][3].clone().sub(Fg[2][0])) < 0) N.negate(); // X para o polegar, N para a palma\n      (H.eixo = H.eixo || [])[sd] = [Y.clone(), N.clone()];"),
 ("      computeBones(P, J, skel.boneMatrices, 1); if (!isGK && S.lod < 2) poseHands(skel.boneMatrices, hand, V, o.hand || handShape(","      if ((p.maos || p.jeito || S.mw) && window.Scenes2) Scenes2.corpo(p, S, L, P, J, D.man.par, CLAV, hands(V).eixo, dt);      // cenas: mãos presas a um ponto do mundo\n      computeBones(P, J, skel.boneMatrices, 1); if (!isGK && S.lod < 2) poseHands(skel.boneMatrices, hand, V, o.hand || p.dedos || handShape("),
 ("joint: function (j, out) { var e = skel.boneMatrices, k = j * 16, a = J[j], b = body.scale;","joint: function (j, out, off) { var e = skel.boneMatrices, k = j * 16, a = off ? [J[j][0] + off[0], J[j][1] + off[1], J[j][2] + off[2]] : J[j], b = body.scale;"),
 ("    point: { c: ['point'], half: 1 }, shake:","""    // confusão, cartão e camisa (js/scenes2.js)
    br_levanta: { c: ['br_levanta'] }, br_testa: { c: ['br_testa'], loop: 1, rate: 0.45 }, br_empurra: { c: ['br_empurra'], half: 1 }, br_tranco: { c: ['br_tranco'], half: 1 }, br_xinga: { c: ['br_xinga'], upper: 1, rate: 0.62 }, br_nada: { c: ['br_nada'], upper: 1, rate: 0.5 },
    br_calma: { c: ['br_calma'], upper: 1, rate: 0.6 }, br_segura: { c: ['br_segura'], upper: 1, rate: 0.7 }, br_contem: { c: ['br_contem'], upper: 1, rate: 0.7 }, br_puxa: { c: ['br_puxa'], upper: 1, rate: 0.8 }, br_reclama: { c: ['br_reclama'], upper: 1, rate: 0.6 },
    jz_apito: { c: ['jz_apito'], half: 1 }, jz_separa: { c: ['jz_separa'], upper: 1, rate: 0.5 }, jz_cartao: { c: ['jz_cartao'], half: 1 }, ca_tira: { c: ['ca_tira'], half: 1 }, ca_gira: { c: ['ca_gira'], upper: 1, rate: 1.7 }, ca_joga: { c: ['ca_joga'], half: 1 },
    point: { c: ['point'], half: 1 }, shake:"""),
 ("wave: 'feliz', clap: 'feliz' };","wave: 'feliz', clap: 'feliz', br_levanta: 'esforco', br_testa: 'esforco', br_empurra: 'grito', br_tranco: 'esforco', br_xinga: 'grito', br_puxa: 'grito', br_reclama: 'grito', ca_gira: 'grito', ca_joga: 'grito', ca_tira: 'grito' };"),
])
troca('js/scenes.js',[("        if (mov) anda(dt);\n","        if (a.guia) a.guia(dt, v);                                    // movimento próprio da cena (js/scenes2.js)\n        else if (mov) anda(dt);\n")])
