from ed import *
troca('js/career.js',[
 ("    // evolução\n    rep.xp +=","    const bg = pa && pa.briga; if (bg) { if (bg.escolha === 'encarar') { D.fans += 1.8; D.mates += 1.4; D.coach -= bg.expulso ? 3 : 1.8; addTalk(C, 'briga'); } else { D.coach += .8; D.fans -= .6; D.mates -= .5; } }   // confusão depois da falta\n    if (pa && pa.camisa) D.fans += 1.2;\n    // evolução\n    rep.xp +="),
 ("  isolado: { who: 'mates',","  briga: { who: 'coach', text: () => 'Vi a confusão no jogo. Empurra-empurra não ganha partida. O que aconteceu?', ch: [['Perdi a cabeça. Não repito.', { coach: 3 }, 'Ele aceitou o pedido de desculpas.'], ['Não deixo ninguém mexer com o time.', { mates: 3, fans: 2, coach: -2 }, 'O vestiário gostou. O técnico, nem tanto.'], ['Ele começou. Eu só respondi.', { coach: -1, fans: 1 }, 'Ele pediu mais frieza da próxima vez.']] },\n  isolado: { who: 'mates',"),
])
troca('js/scenes2.js',[
 ("g.material.color.set(c).convertSRGBToLinear();","g.material.color.set(c); g.material.emissiveIntensity = r ? 0 : 0.05; if (r) g.material.color.setRGB(0.5, 0.002, 0.008);"),
 ("fov: 31, dur: 9 }], E.id);","fov: 31, dur: 9 }], E.id, eu === 'v' ? 1 : -1);"),
 ("corta = (L, quem_) => dir.cut(L.map(k => ({ fixo: 1, ...k })), quem_, { lado })","corta = (L, quem_, s = 1) => dir.cut(L.map(k => ({ fixo: 1, ...k })), quem_, { lado: lado * s })"),
])
