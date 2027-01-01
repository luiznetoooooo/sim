/* Melhores momentos: a partida corre acelerada numa tela de narração e o 3D só abre nos lances do usuário.
 * core(m): escolhe os lances e diz quando acabaram (sem DOM). mount(root, o): tela de narração com campinho. */
const Moments = (() => {
'use strict';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
const GAP = 3.5;                                            // folga mínima entre os lances, em minutos de jogo
// Lances por jogo entre times iguais, por dificuldade: a favor (para um atacante) e contra (para um zagueiro)
const FAVOR = [8.2, 7, 5.8, 4.8, 4], CONTRA = [3, 3.6, 4.2, 4.8, 5.4];
// Quanto cada posição participa do ataque e da defesa
const ROLE = { CB: [.35, 1], LB: [.6, .85], RB: [.6, .85], CDM: [.65, .85], CM: [.85, .55], CAM: [1, .15], LM: [.95, .4], RM: [.95, .4], LW: [1, .15], RW: [1, .15], ST: [1, 0], CF: [1, 0], GK: [0, 0] };

// Quanto jogo cada lado deve criar: força dos onze, fase dos times, mando e dificuldade, com um tempero do dia
function previsao(m, ctx) {
  const t = m.userTeam, T = ctx && [ctx.home, ctx.away], media = q => { const L = (q && q.lineup || []).map(p => p.ovr || (p.attrs && Engine.overallOf ? Engine.overallOf(p.pos, p.attrs) : 65)); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 65; };
  const dif = T ? clamp(media(T[t]) - media(T[1 - t]), -16, 16) : 0, F = ctx && ctx.fase || [0, 0], fase = clamp((F[t] || 0) - (F[1 - t] || 0), -2, 2), nv = m.difficulty, u = m.userPlayer, [A, D] = ROLE[u && u.pos] || [1, .3];
  const k = dif * .08 + fase * .1 + (t ? -.05 : .05), dia = () => .78 + m.rng() * .44;
  return { dif, fase, k, ataque: clamp(FAVOR[nv] * Math.exp(k) * (.4 + .6 * A) * dia(), 1.5, 10), defesa: clamp(CONTRA[nv] * Math.exp(-k) * D * dia(), 0, 8), aperto: clamp(nv * .2 - k * .45 + .05, 0, 1) };
}

function core(m, ctx) {
  m.calmo = 1.3;                                            // a parte corrida: menos gols fáceis e quem goleia tira o pé
  const S = { live: false, n: 0, na: 0, nd: 0, last: -2, cur: null, idle: 0, prev: null };
  const prev = () => S.prev || (S.prev = previsao(m, ctx));
  // Quantos lances ainda cabem de cada lado até aqui. Goleada esfria: quem está atrás se fecha e quem está na frente tira o pé
  function cabe(def) {
    const P = prev(), u = m.userPlayer, t = u ? u.team : 0, sg = m.score[t] - m.score[1 - t], q = def ? P.defesa : P.ataque, frio = def ? 1 : sg >= 3 ? Math.pow(.45, sg - 2) : 1, feitos = def ? S.nd : S.na;
    if (S.sg3 !== (frio < 1)) { S.sg3 = frio < 1; S.b0 = S.na; S.m0 = m.minute; }
    return frio < 1 ? q * frio * Math.max(0, 90 - S.m0) / 90 - (S.na - S.b0) : q - feitos;
  }
  const me = () => (m.userPlayer && m.userPlayer.onPitch && !m.userPlayer.gone ? m.userPlayer : null);
  const nick = p => (p ? p.ref.name : '');

  function look() {                                          // melhor situação do usuário neste instante, ou null
    const u = me(); if (!u || m.finished) return null;
    const b = m.ball, d = m.tm[u.team].dir, [A, D] = ROLE[u.pos] || [1, .3], bu = b.x * d, uu = u.x * d, name = nick(u);
    if (u.kick && !u.kick.done || u.stun > 0) return null;
    if (m.phase === 'deadball' && m.restart && m.restart.placed) {
      const r = m.restart, mine = r.team === u.team, tk = r.taker === u;
      if (mine && r.kind === 'penalty' && tk) return { q: 9, kind: 'penalti', side: 'ataque', text: `Pênalti! ${name} vai para a cobrança`, tip: 'Escolha o canto e solte o chute' };
      if (mine && r.kind === 'penalty' && Engine.setTaker(m, u)) return { q: 9, kind: 'penalti', side: 'ataque', text: `Pênalti! ${name} pega a bola`, tip: 'Escolha o canto e solte o chute' };
      if (mine && r.kind === 'penalty') return { q: 9, kind: 'penalti', side: 'ataque', text: `Pênalti para o time de ${name}!`, tip: 'Peça para bater' };
      if (mine && r.kind === 'freekick' && tk && bu > 18) return { q: 1.1, kind: 'falta', side: 'ataque', text: `Falta perigosa. ${name} ajeita a bola`, tip: 'Mire no gol e segure o chute' };
      if (mine && r.kind === 'corner' && !tk && uu > 34 && A * (u.ref.height || 178) > 60) return { q: .62, kind: 'escanteio', side: 'ataque', text: `Escanteio. ${name} se posiciona na área`, tip: 'Ataque a bola e segure o chute para cabecear' };
      return null;
    }
    if (m.phase !== 'play' || b.held) return null;
    const o = b.owner, k = b.kick;
    if (o === u && bu > 10) {
      const c = 1 - Math.abs(b.z) / 34, q = .38 + clamp((bu - 10) / 30, 0, 1) * .55 + c * .12;
      return { q: q * (.55 + .45 * A), kind: 'posse', side: 'ataque', text: bu > 34 ? `${name} domina na área!` : bu > 24 ? `${name} recebe perto da área` : `${name} parte com a bola no ataque`, tip: bu > 28 ? 'Finalize ou sirva um companheiro' : 'Avance, passe ou arrisque' };
    }
    if (!o && b.target === u && k && k.team !== 1 - u.team && uu > 14 && !(b.off && b.off.list.indexOf(u) >= 0)) {
      const dist = hyp(b.x - u.x, b.z - u.z);
      const bola = dist > 6 ? Engine.passeEm(m) : null;       // só abre o lance se dá para fazer dela uma bola boa, na corrida
      if (bola && bola.safe > .78) return { q: (.5 + clamp((uu - 14) / 26, 0, 1) * .6) * (.55 + .45 * A), kind: 'passe', side: 'ataque', text: uu > 32 ? `A bola viaja para ${name} na área!` : `Lançaram ${name} no ataque`, tip: 'Domine e decida a jogada' };
    }
    if (o && o.team === u.team && o !== u && bu > 28 && uu > 30 && Math.abs(u.z) < 16 && A > .8 && hyp(o.x - u.x, o.z - u.z) < 26)
      return { q: .55 + (Math.abs(b.z) > 14 ? .12 : 0), kind: 'apoio', side: 'ataque', text: `${nick(o)} leva perigo e ${name} pede na área`, tip: 'Peça a bola e ache espaço' };
    if (o && o.team !== u.team && D > 0 && bu < -14) {
      const dist = hyp(o.x - u.x, o.z - u.z), goalSide = uu < bu + 1;
      if (dist < 11 && goalSide) {
        const near = clamp((-bu - 14) / 26, 0, 1), c = 1 - Math.abs(b.z) / 34;
        return { q: D * (.42 + near * .45 + c * .15), kind: 'defesa', side: 'defesa', foe: nick(o), text: bu < -34 ? `${nick(o)} entra na área! Só ${name} no caminho` : `${nick(o)} parte para cima de ${name}`, tip: 'Feche o caminho do gol e desarme' };
      }
    }
    return null;
  }
  function check() {                                         // chamado a cada passo acelerado
    if (S.live) return null;
    const s = look(); if (!s) return plan();
    if (s.q > 5) return s;
    const P = prev(), r = cabe(s.side === 'defesa'), falta = Math.max(4, 90 - m.minute); if (r < .5) return null;
    const gap = m.minute - S.last, passo = clamp(falta / (Math.max(0, cabe(false)) + Math.max(0, cabe(true)) + .3), GAP, 30); if (gap < Math.max(GAP, passo * .5)) return null;
    return s.q > 1.02 - (gap - passo * .5) * .06 ? s : null;       // quanto mais tempo sem lance, menos exigente
  }
  // Muito tempo sem lance: prepara um, aproveitando a posição real dos times naquele instante
  function plan() {
    const u = me(), gap = m.minute - S.last, half = m.half === 1 ? 45 : 90;
    if (!u || m.phase !== 'play' || m.ball.held || m.ball.shot || half - m.minute < 1.5) return null;
    const a = Math.max(0, cabe(false)), d = Math.max(0, cabe(true)); if (a < .5 && d < .5) return null;
    if (!S.wait || S.def && d < .5 || !S.def && a < .5) { S.wait = Math.max(5, (90 - m.minute) / (a + d + .3) * (.75 + m.rng() * .5)); S.def = a < .5 || d >= .5 && m.rng() < d / (a + d); }
    if (gap < S.wait) return null;
    const o = m.ball.owner;                                  // espera o time certo ter a bola, para o corte fazer sentido
    return o && (o.team !== u.team) === S.def || gap > S.wait + 4 ? build(S.def) : null;
  }
  function build(def) {
    const u = me(), d = m.tm[u.team].dir, rn = (a, b) => a + (b - a) * m.rng(), nm = nick(u); S.wait = 0;
    let AP; const ap = prev().aperto, longe = ap * 7;                // jogo difícil: a jogada nasce mais longe e com marcação em cima
    const field = t => m.players.filter(p => p.onPitch && p.team === t && p.line !== 'G' && p !== u);
    if (def) {
      const foe = field(1 - u.team).sort((a, b) => a.x * d - b.x * d + (Math.abs(a.z - u.z) - Math.abs(b.z - u.z)) * .5)[0]; if (!foe) return null;
      const bu = rn(-28, -18), z = clamp(foe.z, -20, 20), l = hyp(bu + 52.5, z) || 1, gx = (-52.5 - bu) / l, gz = -z / l;     // rumo ao gol defendido
      Engine.stage(m, foe, u.team, bu - foe.x * d, [[foe, bu * d, z, gx * d, gz], [u, (bu + gx * 7) * d, z + gz * 7 + rn(-1.5, 1.5), -gx * d, -gz]]);
      return { q: 2, kind: 'defesa', side: 'defesa', foe: nick(foe), text: `${nick(foe)} parte para cima de ${nm}`, tip: 'Feche o caminho do gol e desarme' };
    }
    const mates = field(u.team), side = u.z >= 0 ? 1 : -1;
    /* Ninguém começa o lance sozinho: três companheiros já nascem perto, um na frente, um aberto e um por trás, e um
     * adversário acompanha cada dois deles para o lance não ficar fácil demais. */
    const apoia = (bu, z, fora) => {
      const sg = z > 3 ? -1 : z < -3 ? 1 : side, L = mates.filter(p => !fora.includes(p) && p.pos !== 'CB').sort((a, b) => hyp(a.x - u.x, a.z - u.z) + (a.line === 'D' ? 12 : 0) - hyp(b.x - u.x, b.z - u.z) - (b.line === 'D' ? 12 : 0)).slice(0, 3);
      const P = [[bu + rn(5, 8), z + sg * rn(9, 12)], [bu + rn(-2, 2), clamp(z - sg * rn(11, 14), -30, 30)], [bu - rn(8, 10), z + sg * rn(3, 6)]], out = [];
      P.forEach(q => { if (!L.length) return; L.sort((a, b) => hyp(a.x * d - q[0], a.z - q[1]) - hyp(b.x * d - q[0], b.z - q[1])); out.push([L.shift(), Math.min(q[0], 44) * d, q[1], d, -q[1] * .03]); }); return out;
    };
    const legal = put => { const off = Math.max(Engine.offsideU(m, u.team), m.ball.x * d); for (const q of put) if (q[0].x * d > off - .6) { q[0].x = (off - .6) * d; q[0].tx = q[0].x; } };
    // um marcador fecha o caminho do gol e outro cobre, tanto mais perto quanto mais apertado o jogo
    const marca = (bu, z, n) => { const gx = 52.5 - bu, l = hyp(gx, z) || 1, ux = gx / l, uz = -z / l, L = field(1 - u.team).filter(p => p.line !== 'A').sort((a, b) => hyp(a.x * d - bu, a.z - z) - hyp(b.x * d - bu, b.z - z)); return L.slice(0, n).map((p, i) => { const e = Math.min(l - 7, i ? 8 - ap * 2 : 7.5 - ap * 4.2), sg = (i ? -1 : 1) * (m.rng() < .5 ? -1 : 1) * (i ? 3.2 : .9); return [p, (bu + ux * e) * d, z + uz * e + sg, -ux * d, -uz]; }); };
    if ((ROLE[u.pos] || [1])[0] >= .8 && mates.length && m.rng() < .35) {                                       // jogada pela ponta
      const w = mates.sort((a, b) => Math.abs(b.z) - Math.abs(a.z) + (b.x - a.x) * d * .4)[0], sg = w.z >= 0 ? 1 : -1, bu = rn(33, 39) - longe * .5, xu = rn(34, 38) - longe * .5, zu = -sg * rn(0, 6);
      Engine.stage(m, w, u.team, bu - w.x * d, [[w, bu * d, sg * rn(19, 25), d, -sg * .5], [u, xu * d, zu, d, sg], ...marca(xu, zu, ap > .35 ? 2 : 1), ...(AP = apoia(xu - 4, zu, [w]))]); legal(AP);
      return { q: 2, kind: 'apoio', side: 'ataque', text: `${nick(w)} chega à linha de fundo. ${nm} pede na área`, tip: 'Peça a bola e ache espaço' };
    }
    if ((ROLE[u.pos] || [1])[0] >= .55 && mates.length && m.rng() < .42) {                                      // infiltração: o companheiro carrega e serve na corrida
      const w = mates.sort((a, b) => hyp(a.x - u.x, a.z - u.z) - hyp(b.x - u.x, b.z - u.z))[Math.min(1, mates.length - 1)], bu = rn(19, 26) - longe * .6, z = clamp(w.z, -14, 14), sg = z > 4 ? -1 : z < -4 ? 1 : side;
      Engine.stage(m, w, u.team, bu - w.x * d, [[w, bu * d, z, d, sg * .3], [u, (bu + rn(3, 7)) * d, z + sg * rn(8, 12), d, -sg * .2], ...(AP = apoia(bu, z - sg * 2, [w]))]); legal(AP);
      const off = Math.max(Engine.offsideU(m, u.team), bu); if (u.x * d > off - .6) u.x = (off - .6) * d;
      return { q: 2, kind: 'apoio', tipo: 'infiltra', side: 'ataque', text: `${nick(w)} tem a bola e procura ${nm} na corrida`, tip: 'Ataque o espaço' };
    }
    const bu = rn(19, 30) - longe, z = clamp(Math.abs(u.z) * side, -22, 22);
    Engine.stage(m, u, u.team, bu - u.x * d, [[u, bu * d, z, d * (52.5 - bu), -z], ...marca(bu, z, ap > .2 ? 2 : 1), ...(AP = apoia(bu, z, []))]); legal(AP);
    return { q: 2, kind: 'posse', side: 'ataque', text: bu > 25 ? `${nm} recebe perto da área` : `${nm} parte com a bola no ataque`, tip: 'Avance, passe ou arrisque' };
  }
  // O que o cartão do lance mostra: tipo de chance, objetivo, papel, quem passa e os pontos marcados no gramado
  function guia(s, u) {
    const d = m.tm[u.team].dir, b = m.ball, o = b.owner, longe = q => `${nick(q)}, a ${Math.round(hyp(q.x - u.x, q.z - u.z))} metros`;
    const pt = (x, z) => ({ x: clamp(x, -51, 51), z: clamp(z, -32, 32) }), uu = u.x * d;
    s.min = Math.floor(m.minute); s.marcas = []; s.meta = 'Gol ou assistência';
    if (s.kind === 'apoio' && o) {
      const off = Math.max(Engine.offsideU(m, u.team), b.x * d) - .5, cruza = Math.abs(b.z) > 14, sg = Math.sign(b.z) || 1;
      s.zona = cruza ? pt(d * clamp(Math.min(uu + 7, off), uu - 3, 45), clamp(u.z, -4, 4) - sg) : pt(d * clamp(Math.min(uu + 6, off), uu, 44), u.z * .8);
      s.titulo = cruza ? 'Cruzamento na área' : 'Passe em profundidade'; s.papel = cruza ? 'Entre na área e finalize' : 'Corra até a marca'; s.passe = longe(o); s.meta = 'Marque o gol';
      s.marcas = [{ de: b, ate: s.zona }, { eu: 1, ate: s.zona }, { anel: s.zona, nome: 'Receba aqui' }]; Engine.promete(m, true, .7);
    } else if (s.kind === 'passe') {
      const q = Engine.encontro(m, u), k = b.kick && b.kick.p; s.zona = pt(q.x, q.z); s.titulo = uu > 32 ? 'Bola na área' : 'Lançamento'; s.papel = 'Domine na corrida'; s.passe = k ? `${nick(k)}, bola a caminho` : 'Bola a caminho'; s.meta = uu > 30 ? 'Marque o gol' : s.meta;
      s.marcas = [{ de: b, ate: s.zona }, { anel: s.zona, nome: 'Receba aqui' }];
    } else if (s.kind === 'posse') {
      const g = { x: d * 52.5, z: 0 }, dist = Math.round(hyp(g.x - u.x, u.z)), p = Engine.bestPass(m, u, .45), q = p && p.target; s.titulo = dist < 20 ? 'Chance de gol' : 'Ataque com a bola'; s.papel = dist < 22 ? `Chute: gol a ${dist} metros` : `Avance: gol a ${dist} metros`;
      s.passe = q ? longe(q) : ''; s.marcas = [{ de: b, ate: { x: u.x + (g.x - u.x) * .45, z: u.z * .55 }, seta: 1 }]; if (q) s.marcas.push({ anel: q, nome: nick(q) });
    } else if (s.kind === 'defesa' && o) {
      const gx = -d * 52.5 - o.x, l = hyp(gx, o.z) || 1, z = pt(o.x + gx / l * 4, o.z - o.z / l * 4); s.titulo = 'Defenda o seu gol'; s.meta = 'Não deixe finalizar'; s.papel = 'Fique entre a bola e o gol'; s.passe = ''; s.foe = nick(o);
      s.marcas = [{ de: o, ate: { x: o.x + gx / l * 11, z: o.z - o.z / l * 11 }, mau: 1 }, { anel: o, nome: s.foe, mau: 1 }, { anel: z, nome: 'Feche aqui' }];
    } else {
      const r = m.restart, tk = r && r.taker; s.titulo = { penalti: 'Pênalti', falta: 'Falta perigosa', escanteio: 'Escanteio' }[s.kind] || 'Lance'; s.meta = 'Marque o gol';
      s.papel = s.kind === 'escanteio' ? 'Ataque a bola na área' : s.kind === 'falta' ? 'Mire no gol e segure o chute' : tk === u ? 'Mire e segure o chute' : 'Peça para bater'; s.passe = s.kind === 'escanteio' && tk ? `${nick(tk)}, na cobrança` : '';
      if (s.kind === 'escanteio' && tk) { s.zona = pt(d * 45, clamp(u.z, -4, 4)); s.marcas = [{ de: r, ate: s.zona }, { anel: s.zona, nome: 'Ataque aqui' }]; }
    }
  }
  const primeiro = s => { if (m.primeiro && m.userPlayer && !m.userPlayer.st.goals && s.side === 'ataque') s.meta = 'O seu primeiro gol na carreira'; };
  function begin(s) {
    const u = me(); s.t = 0; s.g = m.score.slice(); s.lost = 0; s.won = 0; s.team = u.team; s.t0 = m.t; s.tk = u.st.tackles; s.sh = u.st.shots; s.as = u.st.assists; s.gl = u.st.goals; s.min = Math.floor(m.minute); s.touched = false; s.log = m.log.length; if (s.kind === 'passe') Engine.afina(m); guia(s, u); primeiro(s);      // ainda fora da tela: a bola passa a ir para o ponto futuro
    S.cur = s; S.live = true; S.n++; if (s.side === 'defesa') S.nd++; else S.na++; m.rigor = s.side === 'defesa' ? 0 : prev().aperto; return s;
  }
  function done(dt) {                                        // true quando a jogada terminou
    const s = S.cur, u = me(), b = m.ball; if (!s) return true;
    s.t += dt;
    if (!u || m.finished || m.phase === 'halftime') return true;
    if (m.phase === 'goal') return false;                    // comemoração e replay seguem o caminho normal da partida
    if (m.score[0] !== s.g[0] || m.score[1] !== s.g[1] || m.phase === 'kickoff') return true;
    const d = m.tm[u.team].dir, bu = b.x * d, o = b.owner;
    if (o === u || b.last === u) s.touched = true;
    if (m.phase === 'deadball') {
      const r = m.restart; if (r && r.team === u.team && r.kind === 'penalty' && r.taker !== u && !r.pedido) { r.pedido = 1; Engine.setTaker(m, u); }      // pênalti no lance: a bola é do usuário
      if (r && r.taker === u && !r.visto) { r.visto = 1; s.t = Math.min(s.t, 6); s.side = 'ataque'; s.lost = 0; }
      const keep = r && r.team === u.team && (r.kind === 'penalty' || r.taker === u && (bu > 16 || r.vitima === u) || r.kind === 'corner' && u.x * d > 20) || s.kind === 'defesa' && r && r.team !== u.team && r.kind === 'penalty';
      if (keep && (s.t < 45 || r.userTakes)) { s.dead = 0; return false; }
      s.dead = (s.dead || 0) + dt; return s.dead > 1;
    }
    s.dead = 0;
    if (b.shot || !o && hyp(b.vx, b.vz) > 9 && Math.abs(bu) > 25) return false;     // bola viva perto do gol
    const mine = o ? o.team === u.team : null;
    if (s.side === 'ataque') {
      s.lost = mine === false ? s.lost + dt : mine ? 0 : s.lost;
      if (b.held && mine === false) s.lost += dt;
      if (s.lost > 1.3) return true;
      if (s.t > 9 && bu < 0) return true;
      return s.t > 26 && !(mine && bu > 30) || s.t > 40;
    }
    s.won = mine ? s.won + dt : mine === false ? 0 : s.won;
    if (s.won > (o === u ? 1.8 : 1)) return true;
    if (s.t > 8 && bu > -8) return true;
    return s.t > 26 && !(bu < -30) || s.t > 40;
  }
  function end() {
    const s = S.cur, p = m.userPlayer; m.promessa = null; m.rigor = 0; S.live = false; S.cur = null; S.last = m.minute; if (!s) return null;
    const nm = nick(p), gol = m.score[s.team] > s.g[s.team], sofreu = m.score[1 - s.team] > s.g[1 - s.team], st = p.st;
    const shot = m.log.slice(s.log).reverse().find(e => e.type === 'shot' && e.id === p.ref.id);
    let r;
    if (gol) r = [st.goals > s.gl ? `Gol de ${nm}!` : st.assists > s.as ? `Gol! O passe foi de ${nm}` : 'Gol na jogada!', 'bom'];
    else if (sofreu) r = ['O adversário marcou', 'ruim'];
    else if (s.side === 'defesa') r = st.tackles > s.tk ? [`Desarme de ${nm}!`, 'bom'] : s.won > 0 ? ['A defesa recuperou a bola', 'bom'] : ['O perigo passou', ''];
    else if (st.shots > s.sh) r = shot && shot.onTarget ? [`${nm} obrigou o goleiro a trabalhar`, ''] : [`${nm} finalizou sem acertar o gol`, ''];
    else r = s.lost > 0 ? ['A defesa ficou com a bola', 'ruim'] : ['A jogada não deu em gol', ''];
    return { text: r[0], tone: r[1], minute: Math.floor(m.minute) };
  }
  return { S, look, check, begin, done, end, prev };
}

/* ---------- Tela de narração ---------- */
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f1 = v => v.toFixed(1).replace('.', ',');
const RATE = 17;                                             // segundos de jogo por segundo real, na velocidade normal
const SPEEDS = [1, 2, 4];
const LER = 1.7, PASSO = .6;                                 // tempo de leitura do cartão e de cada número da contagem

function mount(root, o) {                                    // o: {m, home, away, kit:[..], onPause, onFinish, speed}
  const m = o.m, C = core(m, o), teams = [o.home, o.away], host = root.querySelector('.hud') || root;
  const col = t => { const k = t.kit || {}; return [k.shirt || '#eee', k.shirt2 || k.shirt || '#888']; };
  const chip = t => `<i class="mo-chip" style="--a:${esc(col(t)[0])};--b:${esc(col(t)[1])}"></i>`;
  const box = document.createElement('section'); box.className = 'mo'; box.hidden = true; box.setAttribute('aria-label', 'Melhores momentos');
  box.innerHTML = `<header class="mo-top"><span class="mo-t">${chip(o.home)}<b>${esc(o.home.name)}</b></span><span class="mo-g"><b>0</b><em>0'</em><b>0</b></span><span class="mo-t r"><b>${esc(o.away.name)}</b>${chip(o.away)}</span></header>
    <div class="mo-bar"><i></i></div>
    <div class="mo-mid"><ol class="mo-feed" aria-live="polite"></ol><div class="mo-side"><canvas class="mo-pitch"></canvas><div class="mo-me"><b class="mo-n"></b><span class="mo-r"></span><p></p></div></div></div>
    <footer class="mo-bot"><button type="button" data-m="pause">Pausar</button><button type="button" data-m="speed">Velocidade 1x</button><button type="button" data-m="end">Ir até o apito final</button></footer>
    `;
  host.appendChild(box);
  // Preparação do lance: cartão, contagem e marcas no gramado, com o 3D parado por baixo
  const prep = document.createElement('div'); prep.className = 'mo-prep'; prep.hidden = true;
  prep.innerHTML = '<svg class="mo-guia" aria-hidden="true"></svg><section class="mo-card" role="status"><header><b class="mo-cm"></b><span></span></header><h2></h2><dl></dl></section><b class="mo-n3" aria-hidden="true"></b>';
  host.insertBefore(prep, host.firstChild); const svg = prep.firstChild, card = prep.children[1], num = prep.children[2];
  const $ = q => box.querySelector(q), goals = box.querySelectorAll('.mo-g b'), time = $('.mo-g em'), feedEl = $('.mo-feed'), cv = $('.mo-pitch'), g = cv.getContext('2d');
  let logI = m.log.length, wait = 0, speed = clamp(o.speed | 0, 0, 2), drawT = 0, shown = '', chatT = m.minute + 4, conta = null, guiaT = 0, ask = 0, first = true;
  const nm = t => teams[t] ? teams[t].name : '';

  function line(min, text, cls, team) {
    const li = document.createElement('li'); li.className = cls || '';
    li.innerHTML = `<em>${min != null ? min + "'" : ''}</em>${team === 0 || team === 1 ? chip(teams[team]) : '<i></i>'}<span>${esc(text)}</span>`;
    feedEl.prepend(li); while (feedEl.children.length > 9) feedEl.lastChild.remove();
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function read() {                                          // log do motor vira narração
    for (; logI < m.log.length; logI++) {
      const e = m.log[logI], me = m.userPlayer && e.id === m.userPlayer.ref.id;
      switch (e.type) {
        case 'goal': line(e.minute, e.own ? `Gol contra de ${e.name}. ${nm(e.team)} no placar` : `GOL! ${e.name}${e.assist ? `, com passe de ${e.assist}` : ''}`, 'gol', e.team); wait = Math.max(wait, 1.5 / SPEEDS[speed]); if (o.onGoal) o.onGoal(e); break;
        case 'save': line(e.minute, `${pick(['Defesaça de', 'Defende', 'Salva'])} ${e.name}! Chute de ${e.shooter}`, '', e.team); wait = Math.max(wait, .5 / SPEEDS[speed]); break;
        case 'post': line(e.minute, `Na trave! ${e.name} quase marca`, 'hot', e.team); wait = Math.max(wait, .7 / SPEEDS[speed]); break;
        case 'yellow': line(e.minute, `Cartão amarelo para ${e.name}`, 'yel', e.team); break;
        case 'red': line(e.minute, `${e.name} está expulso!`, 'red', e.team); wait = Math.max(wait, 1 / SPEEDS[speed]); break;
        case 'penalty': line(e.minute, `Pênalti para ${nm(e.team)}!`, 'hot', e.team); wait = Math.max(wait, .8 / SPEEDS[speed]); break;
        case 'sub': line(e.minute, `Entra ${e.name}, sai ${e.out}`, me || m.userPlayer && e.outId === m.userPlayer.ref.id ? 'me' : '', e.team); if (me) { wait = Math.max(wait, 1.2); C.S.last = m.minute - 2; } break;
        case 'shot': if (!e.onTarget && e.xg > .07) line(e.minute, `${e.name} ${pick(['chuta para fora', 'arrisca e erra o gol', 'finaliza longe do gol'])}`, '', e.team); break;
        case 'halftime': line(45, 'Fim do primeiro tempo', 'mark'); break;
        default: break;
      }
      chatT = m.minute + 5;
    }
    if (m.minute > chatT && m.phase === 'play') {            // jogo morno: um comentário curto
      const p = m.stats[0].possT / (m.stats[0].possT + m.stats[1].possT || 1), t = p > .56 ? 0 : p < .44 ? 1 : -1;
      line(Math.floor(m.minute), t >= 0 ? pick([`${nm(t)} fica mais com a bola`, `${nm(t)} controla o meio-campo`]) : pick(['Jogo equilibrado no meio-campo', 'Muita disputa e pouca chance', 'Os times se estudam']), 'dim', t); chatT = m.minute + 7;
    }
  }
  function info() {
    goals[0].textContent = m.score[0]; goals[1].textContent = m.score[1]; time.textContent = m.clock || Math.floor(m.minute) + "'";
    $('.mo-bar i').style.transform = `scaleX(${clamp(m.minute / 90, 0, 1)})`;
    const u = m.userPlayer, on = u && u.onPitch, played = u && u.st.minIn != null;
    const st = !u ? '' : on ? `${C.S.n} ${C.S.n === 1 ? 'lance jogado' : 'lances jogados'}, energia ${Math.round(u.energy)}%` : played ? 'Sua partida acabou' : m.userSubIn != null ? `No banco. Entrada prevista aos ${m.userSubIn}'` : 'No banco';
    const key = [u && u.ref.name, played ? f1(u.rating) : '', st, u && u.st.goals, u && u.st.assists].join('|'); if (key === shown || !u) return; shown = key;
    $('.mo-n').textContent = u.ref.name; $('.mo-r').textContent = played ? f1(u.rating) : ''; $('.mo-r').hidden = !played;
    $('.mo-me p').textContent = st + (u.st.goals ? `, ${u.st.goals} ${u.st.goals > 1 ? 'gols' : 'gol'}` : '') + (u.st.assists ? `, ${u.st.assists} ${u.st.assists > 1 ? 'assistências' : 'assistência'}` : '');
  }
  function pitch() {
    const r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const k = Math.min(w / 113, h / 76), X = x => w / 2 + x * k, Z = z => h / 2 + z * k;
    g.clearRect(0, 0, w, h); g.fillStyle = '#0f7a3e'; g.fillRect(X(-54.5), Z(-36), 109 * k, 72 * k); g.fillStyle = '#0c6a35'; for (let i = 0; i < 5; i++) g.fillRect(X(-52.5 + i * 21), Z(-36), 10.5 * k, 72 * k);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1, k * .22); g.strokeRect(X(-52.5), Z(-34), 105 * k, 68 * k); g.beginPath(); g.moveTo(X(0), Z(-34)); g.lineTo(X(0), Z(34)); g.moveTo(X(9.15), Z(0)); g.arc(X(0), Z(0), 9.15 * k, 0, 7); g.stroke();
    for (const s of [-1, 1]) { g.strokeRect(s < 0 ? X(-52.5) : X(36), Z(-20.16), 16.5 * k, 40.32 * k); g.strokeRect(s < 0 ? X(-52.5) : X(47), Z(-9.16), 5.5 * k, 18.32 * k); }
    const dot = (x, z, q, f, e) => { g.beginPath(); g.arc(X(x), Z(z), q * k, 0, 7); g.fillStyle = f; g.fill(); g.strokeStyle = e; g.lineWidth = Math.max(1, k * .3); g.stroke(); };
    for (const p of m.players) if (p.onPitch && !p.isUser) dot(p.x, p.z, 1.5, p.line === 'G' ? '#26332c' : col(teams[p.team])[0], 'rgba(5,30,18,.85)');
    const u = m.userPlayer; if (u && u.onPitch) dot(u.x, u.z, 2.1, '#ffd21f', '#06281a');
    dot(clamp(m.ball.x, -54, 54), clamp(m.ball.z, -35, 35), 1, '#fff', '#111');
  }
  function onClick(e) {
    const b = e.target.closest('[data-m]'); if (!b) return; const a = b.dataset.m;
    if (a === 'pause') o.onPause();
    else if (a === 'speed') { speed = (speed + 1) % 3; label(); if (o.onSpeed) o.onSpeed(speed); }
    else if (a === 'end') { if (!ask) { ask = 3; b.textContent = 'Simular o resto? Toque de novo'; b.classList.add('hot'); } else { ask = 0; label(); o.onFinish(); } }
  }
  const label = () => { $('[data-m=speed]').textContent = `Velocidade ${SPEEDS[speed]}x`; const b = $('[data-m=end]'); b.textContent = 'Ir até o apito final'; b.classList.remove('hot'); };
  box.addEventListener('click', onClick); label();

  const api = {
    core: C, box, get live() { return C.S.live; }, get prep() { return !!conta; },
    show() {
      box.hidden = false; limpa(); logI = Math.max(logI, 0); wait = .5; if (first) { first = false; line(0, `Bola rolando para ${o.home.name} e ${o.away.name}`, 'mark'); const P = C.prev(), t = m.userTeam, a = teams[t].name, b = teams[1 - t].name; line(0, P.aperto > .75 ? `Jogo duro: ${b} marca forte e as chances serão poucas` : P.k > .3 ? `${a} chega melhor e deve criar mais` : P.k < -.25 ? `${b} é favorito. Cada chance vai valer muito` : 'Duelo equilibrado: aproveite cada chance', 'dim'); }
      info(); pitch();
    },
    hide() { box.hidden = true; limpa(); },
    /* Avança a partida acelerada. Devolve a situação quando surge um lance do usuário. */
    advance(real, step) {
      if (ask) { ask -= real; if (ask <= 0) { ask = 0; label(); } }
      if (wait > 0) wait -= real;
      else {
        const t0 = performance.now(), n = Math.min(260, Math.ceil(real * 60 * RATE * SPEEDS[speed] * (m.phase === 'play' ? 1 : 1.6)));
        for (let i = 0; i < n; i++) {
          const ph = m.phase; step();
          if (m.finished || m.phase === 'halftime' && ph !== 'halftime') break;
          const s = C.check(); if (s) { read(); info(); pitch(); return s; }
          if (m.log.length > logI) { read(); if (wait > 0) break; }
          if (performance.now() - t0 > 13) break;            // aparelho lento: demora um pouco mais, sem travar a tela
        }
      }
      read(); info(); drawT -= real; if (drawT <= 0) { drawT = .05; pitch(); }
      return null;
    },
    /* Lance do usuário: monta o cartão. go() troca para o 3D; a partida fica parada até conta(real) devolver false. */
    call(s, go) {
      C.begin(s); Engine.setLive(m, true); line(s.min, s.text, 'me', s.team); go();
      const ab = t => (window.HUD && HUD.abbr ? HUD.abbr(t) : esc(t.name.slice(0, 3).toUpperCase())), row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '');
      card.querySelector('.mo-cm').textContent = m.clock || s.min + "'"; card.querySelector('span').innerHTML = `${chip(o.home)}${ab(o.home)} <b>${m.score[0]} x ${m.score[1]}</b> ${ab(o.away)}${chip(o.away)}`;
      card.querySelector('h2').textContent = s.titulo; card.querySelector('dl').innerHTML = row('Objetivo', s.meta) + row('Você', s.papel) + row(s.side === 'defesa' ? 'Marque' : 'Passe', s.side === 'defesa' ? s.foe : s.passe);
      prep.className = 'mo-prep ' + s.side; prep.hidden = false; card.hidden = false; card.classList.remove('canto'); num.textContent = ''; conta = { t: LER + 3 * PASSO, n: 9, s }; guiaT = 0; host.classList.add('preparo');
    },
    conta(real) {
      if (!conta) return false; conta.t -= real;
      const n = Math.ceil(conta.t / PASSO); marca(conta.s, 1);
      if (n !== conta.n) { conta.n = n; if (n === 3) card.classList.add('canto'); if (n > 0 && n <= 3) { num.textContent = n; num.classList.remove('pulsa'); void num.offsetWidth; num.classList.add('pulsa'); } }
      if (conta.t > 0) return true;
      conta = null; host.classList.remove('preparo'); card.hidden = true; num.textContent = ''; guiaT = 3.2; return false;
    },
    // Depois do "1" as marcas ainda ficam um instante, sumindo; somem de vez quando a bola chega
    guia(real) {
      if (guiaT <= 0 || prep.hidden) return; guiaT -= real; const s = C.S.cur;
      if (guiaT <= 0 || !s || m.phase !== 'play' && s.kind !== 'escanteio' || s.kind !== 'defesa' && s.kind !== 'posse' && m.ball.owner === m.userPlayer) { limpa(); return; }
      marca(s, clamp(guiaT / 1.2, 0, 1));
    },
    /* Durante o lance ao vivo: o relógio anda mais devagar para a jogada não comer minutos. */
    tick(dt) { if (m.phase === 'play' && m.clk > dt) m.clk -= dt * .55; return C.done(dt); },
    leave() {
      if (!C.S.live) return; read0(); const r = C.end(); Engine.setLive(m, false);
      if (r) line(r.minute, r.text, r.tone === 'bom' ? 'good' : r.tone === 'ruim' ? 'bad' : ''); wait = .9;
    },
    destroy() { box.remove(); prep.remove(); }
  };
  function limpa() { conta = null; host.classList.remove('preparo'); guiaT = 0; prep.hidden = true; svg.innerHTML = ''; if (o.chao) o.chao(null); }
  /* Marcas no gramado: triângulos em metros [x, z, ...] por cor, desenhados no 3D (os jogadores passam por cima); só o texto é da tela */
  function marca(s, op) {
    if (!o.project || !o.chao) return; const T = [], OURO = 0, EU = 1, MAU = 2; let h = '';
    const tri = (c, al, ...v) => { for (let i = 0; i < 6; i += 2) T.push(v[i], v[i + 1], c, al * op); }, quad = (c, al, a, b, e, f) => { tri(c, al, ...a, ...b, ...e); tri(c, al, ...a, ...e, ...f); };
    for (const k of s.marcas || []) {
      const c = k.mau ? MAU : k.eu || k.seta ? EU : OURO;
      if (k.anel) {
        const { x, z } = k.anel, r = 1.3, n = 36, at = (i, q) => [x + Math.cos(i / n * 6.2832) * q, z + Math.sin(i / n * 6.2832) * q];
        for (let i = 0; i < n; i++) { quad(c, .92, at(i, r - .2), at(i + 1, r - .2), at(i + 1, r), at(i, r)); tri(c, .2, x, z, ...at(i, r - .2), ...at(i + 1, r - .2)); }
        const a = [0, 9, 18, 27].map(i => { const q = at(i, r); return o.project(q[0], .03, q[1]); }), q = o.project(x, .03, z);
        if (k.nome && !q.behind && !a.some(v => v.behind)) h += `<text x="${q.x.toFixed(1)}" y="${Math.max(...a.map(v => v.y)).toFixed(1)}" dy="1.15em">${esc(k.nome)}</text>`;
        continue;
      }
      const a = k.eu ? m.userPlayer : k.de, dx = k.ate.x - a.x, dz = k.ate.z - a.z, l = hyp(dx, dz), ux = dx / (l || 1), uz = dz / (l || 1), fim = l - (k.seta || k.mau ? 0 : 1.45); if (l < 2.6) continue;
      const w = k.eu ? .1 : .15, p = (t, q) => [a.x + ux * t - uz * q, a.z + uz * t + ux * q];
      for (let t = .9; t < fim - .9; t += k.eu ? 1 : 1.8) { const e = Math.min(fim - .9, t + (k.eu ? .5 : 1.2)); quad(c, .92, p(t, w), p(e, w), p(e, -w), p(t, -w)); }
      tri(c, .92, ...p(fim - .9, .42), ...p(fim, 0), ...p(fim - .9, -.42));
    }
    o.chao(T); svg.innerHTML = h; svg.style.opacity = op;
  }
  function read0() { for (; logI < m.log.length; logI++) { const e = m.log[logI]; if (e.type === 'yellow' || e.type === 'red' || e.type === 'sub') line(e.minute, e.text, '', e.team); } }
  return api;
}
return { core, mount };
})();
if (typeof window !== 'undefined') window.Moments = Moments;
if (typeof module !== 'undefined' && module.exports) module.exports = Moments;
