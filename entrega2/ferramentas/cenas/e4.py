from ed import *
import re
p=R+'js/scenes.js'; t=open(p).read()
edita('js/scenes.js',[
("  const naMao = a => {","""  /* Cumprimento entre dois atores de frente: as palmas se encontram no meio (tipo 'bate' no alto, 'aperta' na altura da cintura). */
  const toques = [];
  function cumprimenta(a, b, tipo) { const alto = tipo === 'bate', d = alto ? 0.9 : 1.3; a.act(alto ? 'bate_mao' : 'shake', d); b.act(alto ? 'bate_mao' : 'shake', d); toques.push({ a, b, alto, d, t: 0 }); }
  function mexeToques(dt) {
    for (let i = toques.length - 1; i >= 0; i--) {
      const q = toques[i], k = (q.t += dt) / q.d, on = q.alto ? k > 0.26 && k < 0.6 : k > 0.14 && k < 0.8, y = q.alto ? 1.52 : 1.03 + Math.sin(q.t * 13) * 0.025 * (k > 0.3 ? 1 : 0);
      for (const [a, b] of [[q.a, q.b], [q.b, q.a]]) {
        if (!on) { delete a.view.maos; continue; } if (a.view.maos) continue;
        const f = a.view; a.view.maos = { R: { p: () => V((a.x + b.x) / 2 - f.fx * (q.alto ? 0.012 : -0.01), q.alto ? 1.52 : 1.03 + Math.sin(q.t * 13) * 0.025, (a.z + b.z) / 2 - f.fz * (q.alto ? 0.012 : -0.01)), n: () => (q.alto ? V(f.fx, 0, f.fz) : V(f.fz, 0, -f.fx)), d: () => (q.alto ? V(f.fx * 0.15, 1, f.fz * 0.15) : V(f.fx, -0.1, f.fz)), v: q.alto ? 16 : 11 } };
      }
      if (k >= 1) toques.splice(i, 1);
    }
  }
  /* Quem não está na cena segue andando pelo campo, longe do quadro [x, z, raio]. */
  function resto(x, z, raio) {
    vm.players.filter(v => eTitular(v) && !borrowed.has(v)).forEach((v, i) => {
      const a = atleta('resto' + i, v), dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz) || 1; a.livre = v.ref.pos === 'GK'; a.perto = false; if (d < raio) a.place(x + dx / d * (raio + i % 4), Math.min(z + dz / d * (raio + i % 4), 24 - i % 5), 0, 1);
      v.calm = true; a.corre([a.x * 0.86 + (i % 3 - 1) * 3, a.z * 0.8], { vel: 0.95 + (i % 4) * 0.12, espera: (i % 3) * 0.25 }); if (i % 4 === 1) gesto(a, 'maos_cintura', 40);
    });
  }
  const naMao = a => {"""),
("const limpa = () => {","const limpa = () => { toques.length = 0; for (const k in dir.actors) delete dir.actors[k].view.maos;"),
("const dur = curta ? 4.4 :","resto(mx - 2, 26, 15); const dur = curta ? 3.75 :"),
("passo = 4; S.act(abr ? 'abraco' : 'bate_mao', abr ? 1.7 : 0.85); E.act(abr ? 'abraco' : 'bate_mao', abr ? 1.7 : 0.85); }","passo = 4; if (abr) { S.act('abraco', 1.7); E.act('abraco', 1.7); } else cumprimenta(S, E, 'bate'); }"),
("S.act('shake', 1.3); T.act('shake', 1.3);","cumprimenta(S, T, 'aperta');"),
("U.act('bate_mao', 0.9); R[0].act('bate_mao', 0.9); }); em(6.0","cumprimenta(U, R[0], 'bate'); }); em(6.0"),
("em(3.5, () => { U.act('bate_mao', 0.9); R[0].act('bate_mao', 0.9); });","em(3.5, () => cumprimenta(U, R[0], 'bate'));"),
("a.act('bate_mao', 0.9); b.act('bate_mao', 0.9); });","cumprimenta(a, b, 'aperta'); });"),
("    update(dt) { dir.update(dt); },\n    result","    update(dt) { mexeToques(dt); dir.update(dt); },\n    result"),
])
