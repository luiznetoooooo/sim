from ed import *
p=R+'js/scenes.js'; t=open(p).read(); 
for a in (", mao: 0.8, run: fala }",", mao: 0.9, run: fala }"):
    n=t.count(a); print(n); t=t.replace(a,a.replace(", run: fala",""))
open(p,'w').write(t)
edita('js/scenes.js',[
("{ p: 'grua', dur: 9, alvo: ['eu', 'm0', 'm1'], run: () => agradece() }); dur = 8;","{ p: 'frente', dur: 9, alvo: 'eu', dist: 6, h: 1.5, fov: 38, run: () => { agradece(); fala(); } }); dur = 8.2;"),
("{ p: 'grua', dur: 9, alvo: 'eu' }); dur = 7.6;","{ p: 'grua', dur: 9, alvo: 'eu', dist: 7, run: fala }); dur = 8.4;"),
("{ p: 'grua', dur: 9, alvo: 'eu' }); dur = 6.6;","{ p: 'grua', dur: 9, alvo: 'eu', dist: 7, run: fala }); dur = 7.6;"),
("em(2.9, () => { R[0].walk(U.x + 0.2, U.z + 0.9, 1.7, 2.2)","em(1.0, () => { R[0].walk(cx + 0.2, cz + 0.84, 1.7, 2.2)"),
("em(0.9, () => R[0].walk(U.x + 0.2, U.z + 0.84, 1.8, 2.2)","em(0.05, () => R[0].walk(cx + 0.2, cz + 0.84, 1.8, 2.2)"),
("gesto(U, 'maos_cintura', 40); gestoFace(U, 'folego');","U.place(cx - 0.5, cz - 1.7, 0.3, 1); U.view.calm = true; U.walk(cx, cz, 0.95).look([cx + 6, 1.4, cz + 20]); gesto(U, 'maos_cintura', 40); gestoFace(U, 'folego');"),
("R[0].corre([cx - 5, cz - 6], { vel: 1.3 }); U.view.calm = true; U.corre([cx + 1.5, cz + 7], { vel: 1.1 });","R[0].raio = U.raio = 0.9; R[0].corre([[R[0].x, R[0].z], [cx + 2.5, cz + 1.6], [cx + 9, cz + 2]], { vel: 1.4 }); U.view.calm = true; U.corre([[U.x, U.z], [cx - 1, cz + 1.6], [cx - 2, cz + 8]], { vel: 1.1 });"),
("U.corre([cx + 2, cz + 9], { vel: 1.25 }); gesto(U, 'palmas_alto', 20); R[0].corre([cx - 3, cz - 8], { vel: 1.3 });","U.corre([[U.x, U.z], [cx - 1, cz + 1.6], [cx - 2, cz + 9]], { vel: 1.25 }); gesto(U, 'palmas_alto', 20); R[0].raio = U.raio = 0.9; R[0].corre([[R[0].x, R[0].z], [cx + 2.5, cz + 1.4], [cx + 9, cz + 1]], { vel: 1.4 });"),
])
