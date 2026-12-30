from ed import troca, R
s=open(R+'js/scenes.js').read()
i=s.index("  /* Comemorações do usuário:"); j=s.index("  /* Entrada em campo: as duas filas")
novo=r'''  /* ---------- Comemorações ----------
   * O autor corre o tempo todo; os gestos trocam por cima da corrida. esp: salto ou escorregão no meio;
   * fim: 'ombro' (seguem correndo abraçados), 'grupo' (pulam em volta), 'passeio' (caminha diante da torcida). */
  const FESTAS = [
    { id: 'aviao', g: ['fe_aviao', 'fe_chama'], ginga: 1.5, fim: 'grupo' },
    { id: 'joelhos', g: ['fe_punho'], esp: 'joelho', fim: 'grupo' },
    { id: 'escudo', g: ['fe_escudo', 'fe_dedo'], fim: 'ombro' },
    { id: 'orelha', g: ['fe_orelha', 'fe_chama'], fim: 'passeio' },
    { id: 'salto', g: ['fe_punho', 'fe_aviao'], esp: 'salto', fim: 'ombro' },
    { id: 'ceu', g: ['fe_dedo', 'fe_escudo'], fim: 'passeio' },
    { id: 'maestro', g: ['fe_chama', 'fe_punho'], esp: 'salto', fim: 'grupo' },
    { id: 'bracos', g: ['fe_ceu', 'fe_orelha'], fim: 'ombro' }
  ];
  const VIBRA = ['fe_punho', 'fe_ceu', 'fe_aviao', 'fe_chama', 'fe_dedo'];
  const usadas = [], cams = [];
  const sorteia = (L, usados, n) => { const q = L.filter(x => !usados.includes(x)), x = rnd(q.length ? q : L); usados.push(x); while (usados.length > n) usados.shift(); return x; };

  /* Gol: who = quem comemora (autor ou, no gol contra, o companheiro mais perto da bola). Versão longa para o usuário, curta para os outros. */
  function goal(who, after, o = {}) {
    if (!who || dead) return false;
    begin();
    const eu = vm.userPlayer, longa = who === eu, team = who.team, sx = m.tm[team].dir, sz = Math.abs(who.z) > 2.5 ? Math.sign(who.z) : (who.vz || Math.random() - 0.5) >= 0 ? 1 : -1;
    const F = FESTAS.find(f => f.id === o.festa) || sorteia(FESTAS, usadas, 4), t1 = longa ? 2.5 : 1.7, t2 = longa ? 4.9 : 3.3, fimT = longa ? 8.2 : 5.2;
    const all = vm.players.filter(v => v.onPitch !== false), U = borrow('eu', who); U.peso = 4;
    const ini = a => { const v = a.view; v.act = v.act ? { ...v.act } : null; v.gph = null; v.fx = v.fx || 1; };
    ini(U);
    // caminho: do lugar real até perto da bandeirinha e de volta pela lateral, em curva
    const x0 = Math.min(50, who.x * sx), z0 = clamp(who.z * sz, -8, 34), ax = clamp(x0 + 3, 34, 47.5);
    const pts = (x0 > 46 ? [[x0, z0], [49.4, z0 + 7], [48.6, 22], [44, 30]] : z0 > 20 ? [[x0, z0], [Math.min(48, x0 + 8), 29], [Math.min(44, x0 + 4), 32.2]] : [[x0, z0], [ax, z0 + (24 - z0) * 0.45], [46.5, 25], [43.5, 31]]), px = pts[pts.length - 1][0];
    pts.push([px - 8, 32.6], [px - 18, 32.8], [px - 30, 32.6]);
    const base = trilha(pts.map(p => [p[0] * sx, p[1] * sz])), R = F.ginga ? trilha(base.q.filter((_, i) => i % 6 === 0 || i === base.q.length - 1).map((p, i, L) => { const q = L[i + 1] || p, b = L[i - 1] || p, l = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, k = i ? Math.sin(i * 1.25) * F.ginga : 0; return [p[0] - (q[1] - b[1]) / l * k, p[1] + (q[0] - b[0]) / l * k]; })) : base;
    let canto = 0; while (canto < R.len && R.em(canto)[1] * sz < 29) canto += 0.5;
    const s0 = Math.max(0, canto - (longa ? 21 : 16)), p0 = R.em(s0), p1 = R.em(s0 + 1), dl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, fx = (p1[0] - p0[0]) / dl, fz = (p1[1] - p0[1]) / dl;     // gol de longe: o corte já o pega mais perto do canto
    const mx = p0[0] - who.x, mz = p0[1] - who.z; U.place(p0[0], p0[1], fx, fz); U.view.vx = fx * 5.2; U.view.vz = fz * 5.2; U.corre(R, { vel: 6.3, s: s0, ac: 4 }); U.perto = true; U.look([sx * 46, 4, sz * 50]);
    const gesto = (a, nome, dur = 9, p = {}) => { a.act(nome, dur); Object.assign(a.view.act, { ph0: Math.random(), rt: 0.9 + Math.random() * 0.22 }, p); return a; };
    const grito = (a, mood) => a.model.face && a.model.face({ mood }); grito(U, 'grito');

    // companheiros: os quatro mais próximos chegam primeiro, cada um no seu tempo; o resto vem atrás
    const mates = all.filter(v => v.team === team && v !== who && v.ref.pos !== 'GK').sort((a, b) => Math.hypot(a.x - who.x, a.z - who.z) - (a === eu ? 40 : 0) - Math.hypot(b.x - who.x, b.z - who.z) + (b === eu ? 40 : 0)), n = longa ? 4 : 3;
    const atras = [[-0.9, 1.35], [-1.5, -1.25], [-2.7, 0.4], [-3.1, -1.7]];
    const M = mates.slice(0, n).map((v, i) => {
      const a = borrow('m' + i, v); ini(a); let dx = v.x + mx - U.x, dz = v.z + mz - U.z; const d = Math.hypot(dx, dz) || 1, max = 7.5 + i * 3.2, min = 3.2 + i * 1.6; let k = clamp(d, min, max) / d;
      if (dx * fx + dz * fz > -1) { dx = -fx * d - fz * (i % 2 ? -1 : 1) * d * 0.5; dz = -fz * d + fx * (i % 2 ? -1 : 1) * d * 0.5; k *= 0.9; }                 // ninguém surge na frente dele
      a.place(U.x + dx * k, U.z + dz * k, fx, fz); a.view.vx = fx * 4; a.view.vz = fz * 4; a.corre('eu', { slot: atras[i], vel: 7.6 - i * 0.2, ac: 5.5, espera: i * 0.18 }); a.look('eu'); a.perto = i < 2; grito(a, 'grito');
      a.ent = 0.25 + i * 0.35 + Math.random() * 0.4; a.vib = VIBRA[(i * 2 + Math.floor(Math.random() * 2)) % VIBRA.length]; return a;
    });
    mates.slice(n).forEach((v, i) => { const a = borrow('r' + i, v); ini(a); a.corre('eu', { slot: [-4.5 - (i % 3) * 1.6, (i % 2 ? 1 : -1) * (1.4 + i * 0.5)], vel: 5.2 + (i % 4) * 0.5, espera: Math.random() * 1.4 }).look('eu'); if (i % 3) gesto(a, VIBRA[i % VIBRA.length], 2.5 + i * 0.6); });
    // goleiro do time e adversários
    all.filter(v => v.team === team && v !== who && v.ref.pos === 'GK').forEach(v => { const a = borrow('gm', v); ini(a); a.corre([v.x * 0.6, v.z], { vel: 3.2 }); gesto(a, 'fe_punho'); });
    const bola = { x: m.ball.x, y: m.ball.y, z: m.ball.z, vy: 0, vx: clamp(m.ball.vx, -3, 3), vz: clamp(m.ball.vz, -3, 3) }; let dono = null, gk = null;
    all.filter(v => v.team !== team).forEach((v, i) => {
      const a = borrow('a' + i, v); ini(a); grito(a, 'triste'); if (!a.view.act || a.view.act.name.indexOf('fe_')) { const cai = a.view.act && /fall|slide|dive/.test(a.view.act.name); if (!cai) gesto(a, 'sad', 9 + (i % 3) / 97 + 0.002, {}); }
      if (v.ref.pos === 'GK') { gk = a; a.calma = 'gk'; return; }
      v.calm = true; a.corre([-sx * (4 + (i * 7) % 15), clamp(v.z * 0.6, -20, 20)], { vel: 0.95 + (i % 5) * 0.14, espera: (i * 0.37) % 1.7 });
      const L = R.q.reduce((b, p) => Math.min(b, Math.hypot(p[0] - v.x, p[1] - v.z)), 99); if (L < 2) a.place(v.x - sx * 3, v.z - sz * 3.4, -sx, 0).corre([-sx * 8, v.z * 0.5], { vel: 1.1 });     // sai do caminho da festa
      gesto(a, 'sad', 20 + (i % 3) / 97 + 0.002);
    });
    if (gk) {
      gk.livre = true; const perto = Math.hypot(gk.x - bola.x, gk.z - bola.z) < 11, busca = perto && Math.random() < 0.5; gk.plano = busca ? 'busca' : 'chao'; if (!gk.view.act || !/dive/.test(gk.view.act.name)) gk.view.act = null;
      if (!busca && gk.view.act) gk.view.act = null; if (!busca) gesto(gk, 'gk_chao', 20, { ph0: 0, rt: 1 }); else { const bx = clamp(Math.abs(bola.x), 50, 54.2) * Math.sign(bola.x || sx), e = [sx * 51.4, clamp(bola.z, -2.9, 2.9)]; gk.corre([[gk.x, gk.z], [(gk.x + e[0]) / 2, (gk.z + e[1]) / 2], e, [bx - sx * 0.42, bola.z]], { vel: 1.9, fr: 3 }); }
    }

    /* Planos: abertura, virada no gesto do meio, às vezes a torcida, e o fecho com o grupo */
    const cap = ctx.cap || 30000, cheia = team === 0 || cap >= 9000, tor = team === 0 ? { at: [sx * 33, 2.3, sz * 23], look: [sx * 41, 4.6, sz * 50], to: { look: [sx * 34, 5.2, sz * 50] }, fov: 17 } : { at: [46, 2.3, -25], look: [60, 4.4, -41], to: { look: [57, 5, -43] }, fov: 17 };
    const abre = sorteia(['frente', 'lateral', 'costas', 'baixa'], cams, 2), meio = F.esp === 'joelho' ? { p: 'baixa', dist: 4.3, h: 0.7 } : F.esp === 'salto' ? { p: 'lateral', h: 0.7, dist: 5.2 } : rnd(['rosto', 'lateral', 'frente', 'rosto'].filter(x => x !== abre));
    const fecho = rnd(F.fim === 'passeio' ? ['medio', 'costas', 'grua'] : ['grua', 'orbita', 'medio']), grupo = ['eu', 'm0', 'm1'].filter(k => dir.actors[k]);
    const lista = [{ p: abre, dur: t1 }, Object.assign({ dur: t2 - t1 + (longa ? 0.2 : 0) }, typeof meio === 'string' ? { p: meio } : meio)];
    if (longa && cheia && !F.esp && Math.random() < 0.6) lista.push({ dur: 1.15, mao: 0.8, ...tor });
    lista.push({ p: fecho, dur: 9, alvo: grupo });
    const reage = team !== (eu ? eu.team : 0) && !longa;                                     // gol do adversário: fecha com o lado que sofreu
    if (reage) { const id = Object.keys(dir.actors).find(k => dir.actors[k].view === eu); lista.pop(); lista.push({ p: 'reacao', dur: 9, alvo: id || (gk ? 'a' + all.filter(v => v.team !== team).indexOf(gk.view) : 'eu') }); if (lista[2].alvo && dir.actors[lista[2].alvo]) dir.actors[lista[2].alvo].perto = true; }

    let passo = 0, T = 0, chegou = 0, saltoT = 0;
    const roteiro = (d, t) => {
      const dt = Math.max(0, t - T); T = t;
      // bola: assenta na rede ou vai na mão do goleiro
      if (dono) { const h = dono.hands(); ball.set(h.x, h.y - 0.05, h.z); }
      else { bola.vy -= 9.8 * dt; bola.y += bola.vy * dt; if (bola.y < 0.11) { bola.y = 0.11; bola.vy = Math.abs(bola.vy) > 1 ? -bola.vy * 0.4 : 0; } const k = Math.exp(-dt * 2); bola.vx *= k; bola.vz *= k; bola.x = clamp(bola.x + bola.vx * dt, -54.4, 54.4); bola.z += bola.vz * dt; ball.set(bola.x, bola.y, bola.z); }
      if (gk && gk.plano === 'busca' && t > 1 && Math.hypot(gk.x - bola.x, gk.z - bola.z) < 0.75) { gk.plano = 'pega'; gk.pt = t; gk.corre([gk.x, gk.z], { vel: 0.1 }).act('pickup', 1.4); }
      if (gk && gk.plano === 'pega' && t > gk.pt + 0.63) { gk.plano = 'leva'; dono = gk; }
      if (gk && gk.plano === 'leva' && t > gk.pt + 1.4) { gk.plano = 'fim'; gk.act('hold', 30).corre([[gk.x, gk.z], [sx * 50.8, clamp(gk.z, -2.6, 2.6)], [sx * 44, gk.z]], { vel: 1.4 }); }
      M.forEach(a => { if (a.vib && t > a.ent) { gesto(a, a.vib); a.vib = null; } });
      // autor
      if (passo === 0 && t > 0.12) { passo = 1; gesto(U, F.g[0], 9, { ph0: 0, rt: 1 }); }
      if (passo === 1 && t > t1) {
        passo = 2; d.marca(true);
        if (F.esp === 'joelho') { U.act('fe_joelho', 2.6); saltoT = t + 0.32; }
        else if (F.esp === 'salto') { U.ritmo(5.2); U.act('fe_salto', 1.06); saltoT = t + 1.06; }
        else { U.ritmo(5.3, 3); gesto(U, F.g[1], 9, { ph0: 0, rt: 1 }); }
      }
      if (passo === 2 && saltoT && t > saltoT) {
        if (F.esp === 'joelho') { U.desliza(3.4); saltoT = 0; M.forEach((a, i) => { if (a.mov) a.mov.slot = [-1.9 - i * 0.5, (i % 2 ? -1 : 1) * (1.5 + i * 0.2)]; }); }
        else { gesto(U, F.g[1], 9, { ph0: 0, rt: 1 }); saltoT = 0; }
      }
      if (passo === 2 && t > t2) {
        passo = 3; d.marca(true); M.forEach(a => { a.raio = 0.5; }); U.raio = 0.3; U.look(null);
        if (F.fim === 'ombro' && F.esp !== 'joelho') {
          U.ritmo(2.7, 2.2); gesto(U, rnd(['fe_dedo', 'fe_punho'])); const s = [[-0.05, 0.6], [-0.05, -0.6], [-1.25, 0.35], [-1.6, -0.8]];
          M.forEach((a, i) => { a.corre('eu', { slot: s[i], vel: 6.5, ac: 5 }); a.lado = i; });
        } else if (F.fim === 'passeio') {
          U.ritmo(1.5, 2); U.encara([U.x - sx * 14, sz * 50]); gesto(U, F.g[1] === 'fe_chama' ? 'fe_chama' : 'fe_escudo');
          M.forEach((a, i) => a.corre('eu', { slot: [[-0.7, -0.75], [0.95, -0.95], [-1.7, 0.6], [-2.2, -1.2]][i].map((q, j) => (j ? q * -sx * sz : q)), vel: 6, ac: 5 }));
        } else {
          if (F.esp === 'joelho') { U.corre([U.x, U.z], { vel: 0.05 }).act('fe_ergue', 1.0); U.ergue = t + 1; } else { U.ritmo(0.9, 3.4); U.solta = t + 0.9; }
          M.forEach((a, i) => { const g = [0.35, 2.35, 4.3, 5.4][i]; a.corre('eu', { slot: [Math.cos(g) * (i ? 1.25 + i * 0.08 : 0.78), Math.sin(g) * (i ? 1.25 + i * 0.08 : 0.78)], vel: 5.6, ac: 5 }); a.roda = g; });
        }
      }
      if (passo === 3) {
        if (U.ergue && t > U.ergue) { U.ergue = 0; U.solta = 0; gesto(U, 'fe_pulinho', 20, { ph0: 0 }); }
        if (U.solta && t > U.solta) { U.solta = 0; gesto(U, 'fe_pulinho', 20, { ph0: 0 }); }
        M.forEach((a, i) => {
          if (a.junto) return; const s = a.mov && a.mov.slot, w = U.view; if (!s) return;
          const q = Math.hypot(w.x + w.fx * s[0] - w.fz * s[1] - a.x, w.z + w.fz * s[0] + w.fx * s[1] - a.z); if (q > 0.55) return;
          a.junto = true; if (!chegou++) d.marca();
          if (F.fim === 'ombro' && F.esp !== 'joelho') { a.mov.vel = 5; if (i < 2) gesto(a, i ? 'fe_ombro2' : 'fe_ombro', 20); else gesto(a, rnd(['fe_punho', 'fe_chama', 'clap']), 20); }
          else if (F.fim === 'passeio') { if (i < 2) a.encara([a.x - sx * 14, sz * 50]); gesto(a, ['clap', 'fe_punho', 'fe_chama', 'fe_ceu'][i], 20); }
          else { a.mov.vel = 1.4; a.encara('eu'); gesto(a, i ? 'fe_pulinho' : 'fe_abraco', 20, { rt: 0.88 + i * 0.09 }); }
        });
      }
    };
    dir.play([{ dur: fimT, cut: lista, alvo: 'eu', tick: roteiro }]).then(() => {
      for (const v of borrowed) { delete v.calm; }
      if (m.phase === 'goal') m.pt = Math.min(m.pt, 0.05);                                    // depois do replay o jogo volta direto na saída de bola
      end(after);
    });
    return true;
  }

'''
troca('js/scenes.js',[(s[i:j],novo),("else if (Array.isArray(alvo[0])) {","else if (alvo.q || Array.isArray(alvo[0])) {")])
