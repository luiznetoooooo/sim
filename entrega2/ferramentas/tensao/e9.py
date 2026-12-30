from ed import *
troca('js/scenes2.js',[
 ("dir.cut([{ p: 'medio', ang: 26, dist: 3.6, h: 1.5, lookH: 1.45, fov: 24, avanca: -0.15, dur: 9 }], 'q', { lado: -lado }); }, tick()","anda(J, { alvo: null, x: J.x + fx * 1.5 + fz * lado * 2.5, z: J.z + fz * 1.5 - fx * lado * 2.5, vel: 2, olha: null }); const w = -lado, at = [px + fx * 2.9 - fz * w * 1.3, 1.5, pz + fz * 2.9 + fx * w * 1.3]; dir.cut([{ at, look: 'q', fov: 29, mao: 0.9, to: { at: [at[0] - fx * 0.25, 1.5, at[2] - fz * 0.25] }, dur: 1.3 }], 'q'); }, tick()"),
 ("tick() { cartao.visible = !c.red && !c.dois; if (cartao.visible) seguraCartao(J); }","tick() { cartao.visible = false; }"),
])
