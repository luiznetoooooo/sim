  /* ================= Cenas de jogo =================
   * modo (Opções > Cenas): 'todas' | 'gols' (só comemorações e pênalti) | 'nenhuma' (só a conversa do pênalti).
   * K é o que js/scenes2.js recebe por Scenes.registra(K => ({ check, event, dispose })). */
  const modo = ctx.modo || 'todas', obj = objetos(scene), uso = {}, elenco = {}, MAXIMO = { sub: 2, quase: 2, tecnico: 2, briga: 1, cartao: 2, camisa: 1 }; let ultima = -99, total = 0, fila = null;
  const userTeam = m.userTeam || 0, saldo = () => m.score[userTeam] - m.score[1 - userTeam], eTitular = v => !!v && v.onPitch !== false;
  /* Pode começar uma cena deste tipo? livre = não conta intervalo (usuário entrando ou saindo). */
  const pode = (tipo, livre) => modo === 'todas' && !ctx.momentos && !dead && !dir.active && (uso[tipo] || 0) < (MAXIMO[tipo] || 9) && (livre || total < 6 && m.t - ultima > 45);
  const conta = tipo => { uso[tipo] = (uso[tipo] || 0) + 1; total++; ultima = m.t; };
  /* Gente de fora do jogo: técnico, 4º árbitro, quem entrega o prêmio. O modelo é criado uma vez e fica escondido. */
  const ROUPA = c => ({ shirt: c, shirt2: c, pattern: 'solid', shorts: '#15181f', socks: '#15181f', calca: '#15181f', num: '#ffffff' });
  const GENTE = {
    tecnico: () => { const T = m.teams[userTeam], id = 'tec-' + ((T.coach && T.coach.name) || T.coach || T.name); let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { ref: { id, name: '', num: '', height: 174 + h % 12, app: { skin: h % 5, hair: [2, 4, 1, 5][h >> 3 & 3], hairColor: h >> 5 & 1, beard: h >> 7 & 3, boots: 1, sleeves: 'longa' } }, kit: ROUPA('#1c2436') }; },
    rival: () => ({ ref: { id: 'tec-rival', name: '', num: '', height: 179, app: { skin: 2, hair: 2, hairColor: 1, beard: 2, boots: 1, sleeves: 'longa' } }, kit: ROUPA('#3b3f45') }),
    quarto: () => ({ ref: { id: 'ref-quarto', name: '', num: '', height: 180, app: { skin: 3, hair: 1, hairColor: 0, beard: 0, boots: 1, sleeves: 'longa' } }, kit: { ...ROUPA('#17191d'), shirt2: '#d7f23c' } }),
    premio: () => ({ ref: { id: 'premio', name: '', num: '', height: 175, app: { skin: 1, hair: 4, hairColor: 1, beard: 0, boots: 1, sleeves: 'longa' } }, kit: ROUPA('#26324d') })
  };
  const cria = id => { const g = GENTE[id](), model = Players3D.create({ ...g, quality: ctx.quality || 'media', noName: true }); model.root.visible = false; scene.add(model.root); return (elenco[id] = { model, view: { ref: g.ref, x: 0, z: 40, fx: 0, fz: -1, vx: 0, vz: 0, act: null, onPitch: true, hasBall: false, calm: true } }); };
  function pessoa(id, nome = id) { const e = elenco[id] || cria(id), a = dir.actor(nome, e); a.livre = true; a.perto = true; return a; }
  if (modo === 'todas' && !ctx.momentos && Players3D.create) { cria('tecnico'); cria('quarto'); const u = vm.userPlayer; if (u && u.onPitch === false && !m.userOut) { u.onPitch = true; const k = ensureModel(u); u.onPitch = false; if (k) k.root.visible = false; } }      // prontos antes de a bola rolar: a cena não engasga
  /* Jogador da partida, mesmo no banco ou recém-substituído. */
  function atleta(id, p) { const v = p.src ? p : ensureView(p); v.onPitch = true; const a = borrow(id, v); a.livre = true; a.perto = true; a.view.act = null; v.gph = null; return a; }
  const LADO = userTeam ? 1 : -1, P0 = () => { const p = ctx.pontos && ctx.pontos() || {}; return { quarto: p.quarto || [0, 35.25], tecnico: (p.tecnico && p.tecnico[userTeam]) || [LADO * 9, 35.2], painel: p.painel || [0, 36.75] }; };
  const para = (a, x, z) => { a.raio = 0.1; return a.corre([a.x, a.z], { vel: 0.05 }).encara([x, z]); };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), palma = (a, l) => a.model.bone(l ? 'handL' : 'handR');
  const gesto = (a, nome, dur = 20, p = {}) => { a.act(nome, dur); Object.assign(a.view.act, { ph0: Math.random(), rt: 0.9 + Math.random() * 0.2 }, p); return a; };
  /* Prende um objeto nas mãos: 'duas' (entre as palmas), 'direita' (na palma direita), 'braco' (bola debaixo do braço direito). */
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), B4 = new THREE.Matrix4();
  function prende(o, a, modo2, dy = 0) {
    const r = palma(a), f = a.view, yaw = Math.atan2(f.fx, f.fz);
    if (modo2 === 'braco') { const c = a.model.joint(12), k = r.lerp(c, 0.42), s = 0.115; return ball.set(k.x + f.fz * s + f.fx * 0.035, k.y + 0.03, k.z - f.fx * s + f.fz * 0.035); }
    o.visible = true;
    if (modo2 === 'direita') { o.position.copy(r); o.position.y += dy; o.rotation.set(0, yaw, 0); return; }
    const l = palma(a, 1); X.copy(l).sub(r); if (X.lengthSq() < 0.006) X.set(f.fz, 0, -f.fx); X.normalize(); Y.set(0, 1, 0).addScaledVector(X, -X.y).normalize(); Z.crossVectors(X, Y); B4.makeBasis(X, Y, Z); o.quaternion.setFromRotationMatrix(B4); o.position.copy(l).add(r).multiplyScalar(0.5).addScaledVector(Y, dy);
  }
  const naMao = a => { const h = a.hands(); ball.set(h.x, h.y, h.z); };
  /* Tarja de transmissão durante a cena. */
  function tarja(html, cls = '') { const e = document.createElement('div'); e.className = 'sc-tarja ' + cls; e.innerHTML = html; const o = dir.ui.querySelector('.sc-tarja'); if (o) o.remove(); dir.ui.appendChild(e); }
  const limpa = () => { const e = dir.ui.querySelector('.sc-tarja'); if (e) e.remove(); obj.some(); for (const k in elenco) elenco[k].model.root.visible = false; };
  /* Toca uma cena de um só bloco e devolve a partida. */
  function cena(tipo, batidas, foca, depois) { conta(tipo); foco = foca || null; return dir.play(batidas).then(() => { if (dead) return; for (const v of borrowed) delete v.calm; limpa(); end(depois); }); }
  const tempoAte = (d, v, k = 1.6) => { const d0 = Math.max(0, (v - 0.5) / k), q = Math.min(d, d0); return Math.max(0, d - d0) / v + Math.log((0.5 + k * q) / 0.5) / k; };
  const distEm = (t, v, k) => { let a = 0, b = 40; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (tempoAte(c, v, k) < t) a = c; else b = c; } return a; };

  /* ---------- Substituição ----------
   * O 4º árbitro ergue a placa, quem sai chega (correndo se perde, andando se ganha), cumprimento na linha e quem entra parte para o campo. */
  function substituicao(e) {
    const achar = id => m.players.find(p => p.ref.id === id), pe = achar(e.inId), ps = achar(e.outId), u = m.userPlayer; if (!pe || !ps) return false;
    const caso = u === ps ? 'sai' : u === pe ? 'entra' : 'outro'; if (!pode('sub', caso !== 'outro') || caso === 'outro' && (e.team !== userTeam || forward0)) return false;
    begin(); const Pt = P0(), [qx, qz] = Pt.quarto, s = saldo(), vel = s > 0 ? 1.35 : s < 0 ? 4.6 : 2.7, mx = qx + 1.75, zl = 34.05, curta = caso === 'outro';
    const Q = pessoa('quarto'), S = atleta('sai', ps), E = atleta('entra', pe), T = curta ? null : pessoa('tecnico'), placa = obj.placa(ps.ref.num, pe.ref.num);
    const tM = curta ? 2.35 : caso === 'sai' ? 4.1 : 4.4, abr = !curta && s >= 0, D = abr ? 0.27 : 0.42, off = abr ? 0.07 : 0.2, eIni = curta ? 1.5 : tM - 1.1;
    Q.place(qx, qz, 0, -1); para(Q, qx, -50); placa.visible = false;
    const k = 1.6, d0 = distEm(tM - 0.15, vel, k), ang = 0.42; S.place(mx + Math.sin(ang) * d0, zl - D - Math.cos(ang) * d0, -Math.sin(ang), Math.cos(ang)); S.view.calm = vel < 1.6; S.raio = E.raio = 0.1; S.embala(-Math.sin(ang) * vel, Math.cos(ang) * vel); S.walk(mx, zl - D, vel, k).look([mx, 1.6, zl + 2]);
    E.place(mx - 0.35, 35.45, -0.15, -1); E.view.calm = true;
    const m1 = m.tm[e.team].on.filter(p => p !== pe && p.line !== 'G').slice(0, 3).map((p, i) => { const a = atleta('c' + i, p); a.livre = false; a.place(S.x + [2.4, -2.2, 4.4][i], S.z - [1.6, 3.2, 4.6][i], -0.2, 1); a.view.calm = true; a.corre([mx + [3.4, -3.6, 5][i], 28.2 - i * 1.7], { vel: 1.1 }).look('sai'); gesto(a, 'clap', 20); return a; });
    if (s > 0) gesto(S, 'palmas_alto', 20); else if (s === 0) gesto(S, 'clap', 1.6);
    if (T) { if (caso === 'entra') { T.place(mx + 0.62, 35.72, -1, -0.15); E.place(mx - 0.42, 35.5, 1, 0.12); para(T, mx - 6, 35); para(E, mx + 6, 35.9); E.view.act = null; gesto(T, 'talk', 20); T.look('entra'); E.look('sai'); } else { T.place(mx + 1.35, 36.05, -0.5, -1); para(T, mx, 20); T.look('sai'); gesto(T, 'clap', 20); } }
    if (caso !== 'entra') { gesto(E, 'aquece', 20); para(E, mx - 1, -40); E.look('sai'); }
    const placar = s > 0 ? 'Segura a bola e fecha os espaços.' : s < 0 ? 'Entra e muda esse jogo!' : 'O jogo está na sua mão. Vai pra cima!', nm = p => esc(p.ref.name);
    const T1 = `<i class="in"></i><b>${nm(pe)}</b><em>${esc(pe.ref.num == null ? '' : pe.ref.num)}</em><br><i class="out"></i><b>${nm(ps)}</b><em>${esc(ps.ref.num == null ? '' : ps.ref.num)}</em>`;
    const cPlaca = { at: [qx - 1.25, 1.5, 30.7], look: [qx + 0.45, 1.62, qz], fov: 27, to: { at: [qx - 0.9, 1.55, 31.1] }, mao: 0.8 }, cMeio = { at: [mx + 3.1, 1.5, 32.9], look: [mx - 0.05, 1.22, 34.2], fov: 32, to: { at: [mx + 2.7, 1.45, 32.7] }, mao: 0.9 };
    const planos = curta ? [{ dur: 1.55, ...cPlaca }, { dur: 9, ...cMeio }]
      : caso === 'sai' ? [{ dur: 1.5, ...cPlaca }, { p: s < 0 ? 'lateral' : 'medio', dur: 2.0, alvo: 'sai' }, { dur: 1.75, ...cMeio }, { dur: 9, at: [mx - 2.5, 1.5, 33.6], look: [mx + 0.55, 1.35, 35.7], fov: 30, to: { at: [mx - 2.2, 1.5, 33.9] }, mao: 0.9 }]
      : [{ dur: 1.9, at: [mx + 0.35, 1.52, 32.6], look: [mx + 0.1, 1.48, 35.6], fov: 27, to: { at: [mx - 0.1, 1.5, 32.9] }, mao: 0.8 }, { dur: 1.7, ...cPlaca }, { dur: 2.0, ...cMeio }, { p: 'frente', dur: 9, alvo: 'entra' }];
    const dur = curta ? 4.4 : caso === 'sai' ? 7.4 : 8.2, z0 = caso === 'entra' ? 1.75 : 0.2; let passo = 0, tq = 0, dtq = 0;
    const roteiro = (_, t) => {
      dtq = t - tq; tq = t;
      if (passo === 0 && t > z0) { passo = 1; gesto(Q, 'placa', 30, { ph0: 0, rt: 1 }); if (caso !== 'sai') tarja(T1, 'sub'); }
      if (passo === 1 && t > eIni) { passo = 2; if (caso === 'sai') tarja(T1, 'sub'); E.view.act = null; E.walk(mx - off, zl + D, 1.5, 2.2).look('sai'); if (T && caso === 'entra') { gesto(T, 'clap', 20); T.look(null); para(T, mx - 2, 20); } }
      if (passo === 2 && t > tM) { passo = 3; S.view.act = E.view.act = null; S.look('entra'); para(S, mx, 90); para(E, mx - off, -90); E.look('sai'); }
      if (passo === 3 && t > tM + 0.14) { passo = 4; S.act(abr ? 'abraco' : 'bate_mao', abr ? 1.7 : 0.85); E.act(abr ? 'abraco' : 'bate_mao', abr ? 1.7 : 0.85); }
      if (passo === 4 && t > tM + (abr ? 1.6 : 0.8)) {
        passo = 5; E.view.calm = S.view.calm = false; E.livre = false; E.encara(null).corre([[E.x, E.z], [mx - 1.1, 31], [mx - 3.5, 24], [mx - 8, 14]], { vel: 6, ac: 4.6 }).look(null); if (caso === 'entra') gesto(E, 'clap', 1.5);
        S.look(null); S.walk(mx + (T ? 0.98 : 1.9), 35.25, 1.35, 2.2); S.view.calm = true; if (T && caso === 'sai') { para(T, S.x, 34.6); T.view.act = null; T.look('sai'); }
      }
      if (passo === 5 && T && caso === 'sai' && t > tM + (abr ? 2.55 : 1.8)) { passo = 6; para(S, T.x + 0.1, T.z); para(T, S.x, S.z); S.act('shake', 1.3); T.act('shake', 1.3); }
    };
    cena('sub', [{ dur, cut: planos, alvo: 'sai', tick: roteiro, pos: () => { if (passo > 0 && Q.view.act && Q.view.act.t > 0.1) prende(placa, Q, 'duas', 0.05); } }], S); return true;
  }

  /* ---------- Buscar a bola na rede ----------
   * Gol no fim, ainda perdendo ou empatando: ninguém comemora, a bola volta correndo para o meio. */
  const temPressa = who => modo !== 'nenhuma' && who.team === userTeam && m.minute >= 70 && saldo() <= 0 && saldo() >= -2;
  function resgate(who, after) {
    begin(); const sx = m.tm[who.team].dir, all = vm.players.filter(eTitular), bz = clamp(m.ball.z, -2.7, 2.7), bx = sx * clamp(Math.abs(m.ball.x), 53.1, 53.9), eu = vm.userPlayer;
    const perto = all.filter(v => v.team === who.team && v.ref.pos !== 'GK').sort((a, b) => Math.hypot(a.x - bx, a.z - bz) - (a === eu ? 6 : 0) - (a === who ? 5 : 0) - Math.hypot(b.x - bx, b.z - bz) + (b === eu ? 6 : 0) + (b === who ? 5 : 0));
    const P = atleta('eu', perto[0]), dz = Math.sign(P.z - bz) || 1, tP = 1.35; P.peso = 5; P.raio = 0.3; gestoFace(P, 'grito');
    const b = { x: bx - sx * 0.35, y: Math.max(0.11, m.ball.y), z: bz, vy: 0 }; let dono = null, passo = 0, T = 0;
    const px = bx - sx * 0.62, pz = bz + dz * 0.3, d0 = distEm(tP - 0.25, 5, 1.8), ax = sx * -0.93, az = dz * 0.36; P.place(px + ax * d0, pz + az * d0, -ax, -az); P.embala(-ax * 5, -az * 5); P.walk(px, pz, 5, 1.8).look([bx, 0.2, bz]);
    const M = perto.slice(1, 4).map((v, i) => { const a = atleta('m' + i, v); a.livre = false; a.place(sx * (45.5 - i * 2.6), bz + [3.2, -4, 6.4][i], sx, 0); a.embala(sx * 3.4, 0); a.corre([[a.x, a.z], [sx * (49.2 - i * 2), bz + [2.6, -3.1, 5][i]]], { vel: 3.6, fr: 4 }).look('eu'); a.view.act = null; if (i !== 1) gesto(a, 'vamos'); gestoFace(a, 'grito'); return a; });
    perto.slice(4).forEach((v, i) => { const a = atleta('r' + i, v); a.livre = false; a.perto = false; if (Math.abs(a.x) > 34) a.place(sx * (30 - i * 3), v.z, -sx, 0); a.corre([-sx * (3 + i * 2.3), clamp(v.z, -24, 24)], { vel: 4 + (i % 3) * 0.6, espera: 0.3 * i }); if (i % 2) gesto(a, 'vamos'); });
    let gk = null; all.filter(v => v.team !== who.team).forEach((v, i) => { const a = atleta('a' + i, v); a.perto = i < 3; if (v.ref.pos === 'GK') { gk = a; if (Math.hypot(a.x - px, a.z - pz) < 1.7) a.place(sx * 50.6, bz - dz * 2.1, -sx, 0); gesto(a, 'gk_chao', 20, { ph0: 0, rt: 1 }); return; } a.livre = false; if (Math.abs(a.z - bz) < 5 && Math.abs(a.x) > 45) a.place(sx * 44, bz - dz * (5 + i), -sx, 0); v.calm = true; a.corre([sx * (22 - i * 3), clamp(v.z * 0.7, -22, 22)], { vel: 1.0 + (i % 4) * 0.13 }); gesto(a, i % 3 ? 'sad' : 'maos_cintura', 20 + (i % 3) / 97); });
    const planos = [{ dur: 2.15, at: [sx * 56.2, 1.25, bz - dz * 1.9], look: [sx * 52.7, 0.85, bz + dz * 0.25], fov: 47, to: { at: [sx * 56.1, 1.05, bz - dz * 1.4], look: [sx * 52.4, 1.0, bz + dz * 0.3], fov: 42 }, mao: 1 }, { p: 'frente', dur: 2.1, alvo: 'eu', dist: 4.6 }, { p: 'costas', dur: 9, alvo: 'eu', h: 2.1 }];
    const roteiro = (d, t) => {
      const dt = Math.max(0, t - T); T = t;
      if (!dono) { b.vy -= 9.8 * dt; b.y += b.vy * dt; if (b.y < 0.11) { b.y = 0.11; b.vy = Math.abs(b.vy) > 1 ? -b.vy * 0.35 : 0; } }
      if (passo === 0 && t > tP - 0.35) { passo = 1; P.act('pickup', 1.15); }
      if (passo === 1 && t > tP - 0.35 + 0.53) { passo = 2; dono = P; }
      if (passo === 2 && t > tP + 0.5) { passo = 3; P.livre = true; P.look(null); gesto(P, 'bola_vamos', 30, { ph0: 0.1 }); const s = -sx; P.corre([[P.x, P.z], [sx * 51.6, pz + dz * 0.7], [sx * 47, bz + dz * 1.2], [sx * 36, bz * 0.6 + dz], [sx * 18, 0.4], [sx * 1.5, 0]], { vel: 6.4, ac: 5.2, curva: 9 }); M.forEach((a, i) => { a.corre('eu', { slot: [[1.1, 1.7], [0.2, -1.9], [-2.4, 2.3]][i], vel: 7, ac: 5, espera: 0.12 * i }).look('eu'); gesto(a, i === 1 ? 'clap' : 'vamos'); }); }
    };
    conta('resgate'); foco = P;
    dir.play([{ dur: 6.6, cut: planos, alvo: 'eu', tick: roteiro, pos() { if (!dono) ball.set(b.x, b.y, b.z); else if (passo < 3) { const l = palma(P, 1), r = palma(P); ball.set((l.x + r.x) / 2, (l.y + r.y) / 2, (l.z + r.z) / 2); } else prende(null, P, 'braco'); } }]).then(() => { for (const v of borrowed) delete v.calm; if (m.phase === 'goal') m.pt = Math.min(m.pt, 0.05); limpa(); end(after); });
    return true;
  }
  const gestoFace = (a, mood) => a.model.face && a.model.face({ mood });

  /* ---------- Fim de jogo ----------
   * Vitória, empate ou derrota do time do usuário; se ele foi o melhor em campo, a cena continua no prêmio; título: taça e papel picado. */
  function fim(res) {
    if (modo !== 'todas' || dead || !vm.players.length) return Promise.resolve(false);
    if (dir.active) return Promise.resolve(false);
    const all = vm.players.filter(eTitular), eu = eTitular(vm.userPlayer) ? vm.userPlayer : null, meus = all.filter(v => v.team === userTeam && v.ref.pos !== 'GK' && v !== eu), deles = all.filter(v => v.team !== userTeam && v.ref.pos !== 'GK'); if (meus.length < 4 || deles.length < 4) return Promise.resolve(false);
    const s = saldo(), notas = (res.players || []).filter(p => p.rating != null).sort((a, b) => b.rating - a.rating), craque = notas[0], euCraque = craque && m.userPlayer && craque.id === m.userPlayer.ref.id && craque.rating >= 7 && craque.rating > ((notas[1] || {}).rating || 0), titulo = ctx.titulo && ctx.titulo(m.score);
    begin(); conta('fim');
    const prot = eu || (notas.map(n => meus.find(v => v.ref.id === n.id)).find(Boolean)) || meus[0], cx = clamp(prot.x, -26, 26), cz = clamp(prot.z, -14, 16), pt = (a, x, z, fx, fz) => a.place(cx + x, cz + z, fx, fz);
    const U = atleta('eu', prot), M = meus.filter(v => v !== prot).slice(0, 5).map((v, i) => { const a = atleta('m' + i, v); a.livre = false; return a; }), R = deles.slice(0, 5).map((v, i) => { const a = atleta('a' + i, v); a.livre = false; return a; });
    meus.concat(deles).filter(v => v !== prot && !borrowed.has(v)).forEach((v, i) => { const a = atleta('o' + i, v), L = Math.hypot(v.x - cx, v.z - cz); a.livre = false; a.perto = false; if (L < 9) a.place(cx + Math.cos(i * 2.4) * (11 + i), cz + Math.sin(i * 2.4) * (11 + i), 0, 1); v.calm = true; a.corre([a.x * 0.6 + cx * 0.4, a.z * 0.5], { vel: 1 + (i % 4) * 0.12 }); const ven = v.team === userTeam ? s : -s; gesto(a, ven > 0 ? (i % 2 ? 'clap' : 'fe_punho') : ven < 0 ? 'sad' : 'maos_cintura', 40 + (i % 3) / 97); });
    U.peso = 4; ball.set(cx + 7, 0.11, cz - 9); foco = U;
    const nota = n => String(Math.round(n * 10) / 10).replace('.', ','), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, dados = p => [`nota ${nota(p.rating)}`, p.goals ? pl(p.goals, 'gol', 'gols') : '', p.assists ? pl(p.assists, 'assistência', 'assistências') : '', !p.goals && !p.assists && p.saves ? pl(p.saves, 'defesa', 'defesas') : ''].filter(Boolean).join('  ·  ');
    const fala = craque && !euCraque ? () => tarja(`<small>Melhor em campo</small><b>${esc(craque.name)}</b><em>${dados(craque)}</em>`, 'craque') : () => {};
    const planos = [], prog = []; let dur, feito = 0, pos = null, papel = null, tq = 0; const em = (t, f) => prog.push([t, f]);
    if (s > 0) {
      pt(U, 0, 0, 0.3, 1); para(U, U.x + 3, U.z + 9); em(0.1, () => { gesto(U, 'fe_ceu', 20, { ph0: 0, rt: 1 }); gestoFace(U, 'grito'); });
      const ini = [[-5.4, -3.6], [5.6, -4.4], [-3.4, -7.6], [7.4, -7], [0.6, -9.6]], lug = [[0.56, 0], [-0.5, 1.15], [-0.6, -1.12], [0.95, 1.25], [1.0, -1.3]];
      M.forEach((a, i) => { pt(a, ini[i][0], ini[i][1], -ini[i][0], -ini[i][1]); a.raio = 0.45; a.embala(-ini[i][0] * 0.4, -ini[i][1] * 0.4); a.corre('eu', { slot: lug[i], vel: 5.2, ac: 5, espera: 0.12 * i }); gesto(a, ['fe_punho', 'fe_aviao', 'fe_ceu', 'fe_punho', 'clap'][i]); gestoFace(a, 'grito'); if (!i) a.raio = 0.1; });
      pt(R[0], -7.5, 6, 0.5, -1); gesto(R[0], 'senta_chao', 40, { ph0: 0 }); para(R[0], cx, cz); pt(R[1], -5.6, 7.4, 0.3, -1); gesto(R[1], 'maos_joelho', 40); para(R[1], cx, cz); R.slice(2).forEach((a, i) => { pt(a, 9 + i * 2, 5 + i * 2.4, 1, 0); a.view.calm = true; a.corre([a.x + 12, a.z + 2], { vel: 1.05 }); gesto(a, i % 2 ? 'maos_cintura' : 'sad', 40.01); });
      em(1.55, () => { U.raio = 0.1; gesto(U, 'fe_pulinho', 40, { ph0: 0 }); dir.marca(); }); em(0.4, () => { chega = true; });
      planos.push({ p: 'frente', dur: 2.0, alvo: 'eu', dist: 4.6 }, { p: 'orbita', dur: euCraque || titulo ? 1.6 : 2.0, alvo: ['eu', 'm0', 'm1'], dist: 5.4 });
      if (!euCraque && !titulo) { planos.push({ dur: 1.5, at: [cx - 6.2, 0.75, cz + 2.6], look: [cx - 6.9, 0.62, cz + 6.3], fov: 34, to: { at: [cx - 6.0, 0.8, cz + 2.9] }, mao: 0.8, run: fala }, { p: 'grua', dur: 9, alvo: ['eu', 'm0', 'm1'], run: () => agradece() }); dur = 8; } else dur = 3.6;
    } else if (s < 0) {
      const pose = ['maos_joelho', 'maos_cabeca', 'maos_cintura'][Math.floor(Math.random() * 3)]; pt(U, 0, 0, 0.2, 1); para(U, U.x + 2, U.z + 9); gesto(U, pose, 40, { ph0: 0 }); gestoFace(U, 'triste');
      pt(M[0], -2.6, -2.4, 0.6, 1); para(M[0], cx - 1, cz + 8); gesto(M[0], 'senta_chao', 40, { ph0: 0.3 }); pt(M[1], 3.2, -3.6, 0, 1); gesto(M[1], 'maos_cintura', 40); M[1].view.calm = true; M[1].corre([cx + 1, cz - 9], { vel: 0.9 }); M.slice(2).forEach((a, i) => { pt(a, -6 + i * 6, -7 - i, 0, 1); a.view.calm = true; a.corre([a.x + 5, a.z + 9], { vel: 1 }); gesto(a, 'sad', 40 + i / 97); });
      R.slice(1).forEach((a, i) => { const g = i * 1.57; pt(a, 6.4 + Math.cos(g) * 0.62, -8.6 + Math.sin(g) * 0.62, -Math.cos(g), -Math.sin(g)); a.raio = 0.1; para(a, cx + 6.4, cz - 8.6); gesto(a, 'fe_pulinho', 40); gestoFace(a, 'grito'); });
      pt(R[0], 3.4, 4.2, -0.6, -0.8); R[0].raio = U.raio = 0.1; R[0].view.calm = true; em(2.9, () => { R[0].walk(U.x + 0.2, U.z + 0.9, 1.7, 2.2).look('eu'); }); em(4.1, () => { U.view.act = null; U.look('a0'); para(U, U.x, 90); }); em(4.95, () => { para(R[0], U.x + 0.2, -90); U.view.act = R[0].view.act = null; });
      em(5.1, () => { U.act('bate_mao', 0.9); R[0].act('bate_mao', 0.9); }); em(6.0, () => { R[0].view.act = U.view.act = null; gesto(U, 'maos_cintura', 40); U.look(null); R[0].corre([cx - 5, cz - 6], { vel: 1.3 }); U.view.calm = true; U.corre([cx + 1.5, cz + 7], { vel: 1.1 }); });
      planos.push({ p: 'medio', dur: 2.0, alvo: 'eu', avanca: -0.2 }, { dur: 1.7, at: [cx - 1.2, 0.8, cz + 0.6], look: [cx - 2.4, 0.62, cz - 2.4], fov: 36, to: { at: [cx - 1.4, 0.75, cz + 0.3], look: [cx - 2.2, 0.8, cz - 2.6] }, mao: 0.8, run: fala }, { dur: 2.3, at: [cx + 3.2, 1.5, cz + 0.9], look: [cx, 1.3, cz + 0.4], fov: 33, to: { at: [cx + 2.8, 1.5, cz + 0.5] }, mao: 0.9 }, { p: 'grua', dur: 9, alvo: 'eu' }); dur = 7.6;
    } else {
      pt(U, 0, 0, 0.2, 1); para(U, U.x + 2, U.z + 9); gesto(U, 'maos_cintura', 40); gestoFace(U, 'folego'); pt(R[0], 1.2, 5.2, -0.2, -1); U.raio = R[0].raio = 0.1; R[0].view.calm = true; em(0.9, () => R[0].walk(U.x + 0.2, U.z + 0.84, 1.8, 2.2).look('eu')); em(2.6, () => { U.view.act = null; U.look('a0'); para(U, U.x, 90); }); em(3.35, () => { para(R[0], U.x + 0.2, -90); }); em(3.5, () => { U.act('bate_mao', 0.9); R[0].act('bate_mao', 0.9); });
      em(4.5, () => { U.look(null); U.view.calm = true; U.corre([cx + 2, cz + 9], { vel: 1.25 }); gesto(U, 'palmas_alto', 20); R[0].corre([cx - 3, cz - 8], { vel: 1.3 }); });
      M.slice(0, 2).forEach((a, i) => { const b = R[i + 1], x = -4.4 + i * 9.5, z = -2.6 - i * 1.4; a.raio = b.raio = 0.1; pt(a, x, z, 0, 1); pt(b, x + 0.2, z + 2.6, 0, -1); para(a, a.x, 90); b.view.calm = true; b.walk(a.x + 0.2, a.z + 0.84, 1.3, 2.2); em(2.2 + i * 1.6, () => { para(b, a.x + 0.2, -90); a.act('bate_mao', 0.9); b.act('bate_mao', 0.9); }); em(3.2 + i * 1.6, () => { a.view.calm = true; a.corre([a.x + 2, a.z + 9], { vel: 1.1 }); b.corre([b.x - 3, b.z - 8], { vel: 1.1 }); }); });
      M.slice(2).concat(R.slice(3)).forEach((a, i) => { pt(a, -8 + i * 4, -8 - (i % 2) * 3, 0, 1); a.view.calm = true; a.corre([a.x + (i % 2 ? 5 : -4), a.z + 7], { vel: 1 }); gesto(a, i % 2 ? 'maos_cintura' : 'clap', 40); });
      planos.push({ p: 'medio', dur: 2.3, alvo: 'eu' }, { dur: 2.2, at: [cx + 3.2, 1.5, cz + 0.9], look: [cx, 1.3, cz + 0.4], fov: 33, to: { at: [cx + 2.8, 1.5, cz + 0.5] }, mao: 0.9, run: fala }, { p: 'grua', dur: 9, alvo: 'eu' }); dur = 6.6;
    }
    let chega = false; const juntos = new Set();
    /* fecho da vitória: abrem a roda e vão aplaudindo na direção da torcida */
    const agradece = () => { const v = Math.sign(cz) || 1; U.raio = 0.95; U.view.calm = false; U.encara(null).corre([[U.x, U.z], [U.x + 1, U.z + v * 5], [U.x + 2, U.z + v * 14]], { vel: 1.7, ac: 2 }); gesto(U, 'palmas_alto', 20); M.forEach((a, i) => { a.raio = 0.95; a.encara(null).corre('eu', { slot: [[0.1, 1.3], [-0.3, -1.4], [-1, 2.6], [-1.3, -2.7], [-2, 0.3]][i], vel: 2.6 }); gesto(a, ['clap', 'palmas_alto', 'fe_punho', 'clap', 'wave'][i], 20); }); juntos.clear(); chega = false; };
    const roteiro = (_, t) => {
      const dt = Math.max(0, t - tq); tq = t; while (feito < prog.length && t >= prog[feito][0]) prog[feito++][1](); if (papel) papel(dt);
      if (chega && s > 0) M.forEach((a, i) => { if (juntos.has(a) || Math.hypot(a.x - U.x, a.z - U.z) > (i ? 1.75 : 0.8)) return; juntos.add(a); if (a.mov) a.mov.vel = 1.6; a.encara('eu'); gesto(a, i ? 'fe_pulinho' : 'fe_abraco', 40, { rt: 0.88 + i * 0.07 }); });
    };
    prog.sort((a, b) => a[0] - b[0]);
    const lista = [{ dur, cut: planos, alvo: 'eu', tick: roteiro }];
    if (titulo) lista.push(() => levanta(titulo, U, M, f => { papel = f; }, () => papel)); else if (euCraque) lista.push(() => premio(craque, dados(craque), M));
    return dir.play(lista).then(() => new Promise(ok => { for (const v of borrowed) delete v.calm; if (papel) papel.fim(); limpa(); if (dead) ok(true); else end(() => ok(true)); }));
  }
  /* Prêmio de melhor em campo: painel na beira do gramado, entrega, troféu ao alto. */
  function premio(p, txt, M) {
    const [px, pz] = P0().painel, obT = obj.trofeu(), pa = obj.painel(), z = pz - 1.15; pa.visible = true; pa.position.set(px, 0, pz); pa.rotation.y = Math.PI;
    for (const k in dir.actors) if (dir.actors[k].z > 28 && k !== 'eu') dir.actors[k].place(dir.actors[k].x, 20, 0, -1);
    const U = dir.actors.eu && dir.actors.eu.view === vm.userPlayer ? dir.actors.eu : atleta('craque', vm.userPlayer), W = pessoa('premio'), id = U.id; U.livre = true; U.raio = W.raio = 0.1; let passo = 0; foco = U;
    const x0 = px - 0.52, x1 = px + 0.54; U.place(x0, z, 1, 0); W.place(x1, z, -1, 0); para(U, px + 90, z); para(W, px - 90, z); U.look('premio'); W.look(id); gestoFace(U, 'feliz'); gestoFace(W, 'feliz'); W.act('entrega', 1.5); U.act('recebe', 1.5);
    M.slice(0, 4).forEach((a, i) => { a.livre = true; a.place(px - 3.6 - i * 0.95, z - 1.2 - (i % 2) * 0.8, 1, 0.35); para(a, px, z); a.look(id); gesto(a, i % 2 ? 'clap' : 'palmas_alto', 40); });
    tarja(`<small>Melhor em campo</small><b>${esc(p.name)}</b><em>${txt}</em>`, 'craque'); let dono = W;
    return { dur: 6.4, alvo: id, cut: [{ dur: 2.0, at: [px + 0.5, 1.5, z - 4.4], look: [px, 1.32, z], fov: 30, to: { at: [px + 0.1, 1.48, z - 4.0] }, mao: 0.8 }, { dur: 2.0, at: [px - 1.35, 1.35, z - 3.1], look: [px - 0.42, 1.62, z], fov: 26, to: { at: [px - 1.1, 1.3, z - 2.9], look: [px - 0.42, 1.7, z] }, mao: 0.8 }, { dur: 9, at: [px - 3.6, 1.1, z - 5.6], look: [px - 0.2, 1.35, z], fov: 34, to: { at: [px - 2.4, 1.3, z - 6.4] }, mao: 0.6 }],
      tick(_, t) {
        if (passo === 0 && t > 0.75) { passo = 1; dono = U; }
        if (passo === 1 && t > 1.45) { passo = 2; gesto(U, 'trofeu', 40, { ph0: 0 }); U.look([px - 0.6, 1.5, z - 9]); U.encara([px - 0.8, z - 9]); W.look(id); W.encara([px - 1.4, z - 2.2]); gesto(W, 'clap', 40); }
        if (passo === 2 && t > 2.35) { passo = 3; gesto(U, 'trofeu_alto', 40, { ph0: 0, rt: 1 }); gestoFace(U, 'grito'); }
      },
      pos() { if (passo < 3) { prende(obT, dono, 'duas', -0.02); } else { const k = clamp((U.view.act ? U.view.act.t : 1) / 0.3, 0, 1); prende(obT, U, k < 0.5 ? 'duas' : 'direita', -0.03); } } };
  }
  /* Título: todos em volta, a taça sobe com papel picado. */
  function levanta(nomeT, U, M, poe, papel) {
    const x = 0, z = 6, tc = obj.taca(), K = m.teams[userTeam].kit || {}; const f = obj.papel([K.shirt || '#ffffff', K.shirt2 || '#ffd21f', '#ffd21f', '#ffffff'], x, z, 7, ctx.quality === 'baixa' ? 140 : 260); poe(f);
    Object.values(dir.actors).forEach((a, i) => { if (a === U || M.includes(a)) return; a.place(x + (i % 2 ? 1 : -1) * (14 + i), -12 - i, 0, -1); a.corre([a.x, -30], { vel: 1.1 }); });
    U.encara(null); U.place(x, z, 0, 1); para(U, x, 90); U.look([x, 7, 40]); gesto(U, 'trofeu', 40, { ph0: 0 }); M.forEach((a, i) => { const s = [[-0.95, -0.25], [0.98, -0.3], [-1.75, 0.15], [1.8, 0.1], [0.25, -1.05]][i]; a.livre = true; a.place(x + s[0], z + s[1], -s[0] * 0.35, 1); para(a, x - s[0] * 0.2, z + 8); a.look('eu'); gesto(a, ['clap', 'fe_punho', 'clap', 'fe_ceu', 'fe_punho'][i]); gestoFace(a, 'grito'); });
    tarja(`<small>${esc(nomeT)}</small><b>Campeão!</b><em>${esc(m.teams[userTeam].name)}</em>`, 'craque'); let subiu = false, tq = 0;
    return { dur: 7.4, alvo: 'eu', cut: [{ dur: 1.9, at: [x + 0.7, 1.25, z + 4], look: [x, 1.32, z], fov: 34, to: { at: [x + 0.3, 1.15, z + 3.7] }, mao: 0.9 }, { dur: 2.4, at: [x - 1.6, 0.55, z + 4.6], look: [x, 1.6, z], fov: 42, to: { at: [x - 0.6, 0.6, z + 4.4] }, mao: 0.9 }, { dur: 9, at: [x + 4.2, 2.6, z + 7.6], look: [x, 1.35, z], fov: 34, to: { at: [x + 2, 4.2, z + 9] }, mao: 0.4 }],
      tick(_, t) { f(Math.max(0, t - tq)); tq = t; if (!subiu && t > 1.6) { subiu = true; gesto(U, 'taca', 40, { ph0: 0, rt: 1 }); gestoFace(U, 'grito'); M.forEach((a, i) => gesto(a, ['fe_ceu', 'fe_pulinho', 'fe_pulinho', 'fe_ceu', 'fe_pulinho'][i])); } },
      pos() { prende(tc, U, 'duas', subiu ? -0.03 : -0.12); } };
  }

  /* ---------- Quase gol: quem chutou, a torcida e o técnico ---------- */
  function quase(q) {
    if (!pode('quase') || !q.p.onPitch) return false; begin(); const v = ensureView(q.p), sx = m.tm[q.p.team].dir, U = atleta('eu', v), T = pessoa('tecnico'), Pt = P0().tecnico; U.livre = false; foco = U;
    const x = clamp(U.x * sx, 20, 47) * sx, z = clamp(U.z, -24, 24); U.place(x, z, sx, -Math.sign(z || 1) * 0.2); U.view.calm = true; U.corre([[x, z], [x - sx * 0.6, z + 2.2], [x - sx * 5, z + 4]], { vel: 0.95, ac: 2 }).look([sx * 52, 1, 0]); gesto(U, 'maos_cabeca', 20, { ph0: 0 }); gestoFace(U, 'triste');
    vm.players.filter(eTitular).filter(p => p !== v).forEach((p, i) => { const a = atleta('o' + i, p), L = Math.hypot(p.x - x, p.z - z); a.livre = p.ref.pos === 'GK'; a.perto = L < 9; if (L < 2.4) a.place(x + sx * 4 + i * 0.4, z - 4 - i * 0.3, -sx, 0); p.calm = true; const meu = p.team === v.team; a.corre([a.x - sx * (meu ? 4 : 1), a.z * 0.9], { vel: 1 + (i % 4) * 0.12, espera: (i % 3) * 0.2 }); if (p.ref.pos === 'GK' ? !meu : i % 3 === 0) gesto(a, meu ? 'sad' : 'clap', 20.01); });
    T.place(Pt[0], Pt[1], sx * 0.7, -0.8); para(T, x * 0.5, 0); gesto(T, 'listen', 20); let r = false;
    cena('quase', [{ dur: 3.9, alvo: 'eu', cut: [{ p: 'medio', dur: 2.0 }, { dur: 9, at: [Pt[0] + sx * 2.1, 1.45, Pt[1] - 3.3], look: [Pt[0], 1.32, Pt[1]], fov: 30, to: { at: [Pt[0] + sx * 1.7, 1.45, Pt[1] - 3] }, mao: 0.9 }], tick(_, t) { if (!r && t > 1.75) { r = true; gesto(T, Math.random() < 0.5 ? 'maos_cabeca' : 'reclama', 20, { ph0: 0, rt: 1 }); } } }], U); return true;
  }

  let lance = null, forward0 = false; const extras = [];
  const K = { m, vm, ctx, dir, obj, modo, uso, MAXIMO, pode, conta, begin, end, cena, atleta, pessoa, para, gesto, gestoFace, prende, palma, naMao, tarja, limpa, pontos: P0, ensureView, rnd, clamp, distEm, tempoAte, ball, V, userTeam, saldo, GENTE, set foco(a) { foco = a; } };
  for (const f of REGISTRO) { try { const x = f(K); if (x) extras.push(x); } catch (e) { console.warn('cenas extras', e); } }
