/* Motor de partida 11x11 (sem DOM). Unidades em metros, tempo em segundos.
 * Eixo X = comprimento do campo (gols em X = ±52.5), eixo Z = largura (±34). */
const Engine = (() => {
'use strict';

const FX = 52.5, FZ = 34, GH = 3.66, GBAR = 2.44, R_BALL = 0.11, R_P = 0.4;
const DT = 1 / 60;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);

// Formações: [posição, f (0 = próprio gol, 1 = gol adversário), g (0..1, esquerda→direita)]
const FORMS = {
  '4-4-2': [['GK',.03,.5],['LB',.2,.14],['CB',.18,.37],['CB',.18,.63],['RB',.2,.86],
            ['LM',.45,.14],['CM',.42,.37],['CM',.42,.63],['RM',.45,.86],['ST',.7,.38],['ST',.7,.62]],
  '4-3-3': [['GK',.03,.5],['LB',.2,.14],['CB',.18,.37],['CB',.18,.63],['RB',.2,.86],
            ['CM',.38,.28],['CDM',.33,.5],['CM',.38,.72],['LW',.68,.16],['ST',.7,.5],['RW',.68,.84]],
  '3-5-2': [['GK',.03,.5],['CB',.18,.27],['CB',.16,.5],['CB',.18,.73],['LM',.4,.1],
            ['CM',.36,.32],['CDM',.3,.5],['CM',.36,.68],['RM',.4,.9],['ST',.7,.4],['ST',.7,.6]]
};
const LINE = { GK: 'G', CB: 'D', LB: 'D', RB: 'D', CDM: 'M', CM: 'M', CAM: 'M', LM: 'M', RM: 'M',
               LW: 'A', RW: 'A', ST: 'A', CF: 'A' };
const KFOLLOW = { G: 0, D: 0.35, M: 0.6, A: 0.8 };

// Pesos do overall por posição
const W_ROLE = {
  GK:  { pace: .05, shoot: 0,   pass: .1,  dribble: .05, defend: .6,  physical: .2 },
  CB:  { pace: .15, shoot: .03, pass: .12, dribble: .05, defend: .45, physical: .2 },
  LB:  { pace: .2,  shoot: .05, pass: .15, dribble: .1,  defend: .35, physical: .15 },
  RB:  { pace: .2,  shoot: .05, pass: .15, dribble: .1,  defend: .35, physical: .15 },
  CDM: { pace: .12, shoot: .05, pass: .2,  dribble: .1,  defend: .38, physical: .15 },
  CM:  { pace: .15, shoot: .12, pass: .25, dribble: .15, defend: .2,  physical: .13 },
  CAM: { pace: .15, shoot: .18, pass: .25, dribble: .22, defend: .05, physical: .15 },
  LM:  { pace: .22, shoot: .1,  pass: .2,  dribble: .2,  defend: .2,  physical: .08 },
  RM:  { pace: .22, shoot: .1,  pass: .2,  dribble: .2,  defend: .2,  physical: .08 },
  LW:  { pace: .25, shoot: .2,  pass: .12, dribble: .28, defend: .03, physical: .12 },
  RW:  { pace: .25, shoot: .2,  pass: .12, dribble: .28, defend: .03, physical: .12 },
  ST:  { pace: .2,  shoot: .3,  pass: .08, dribble: .2,  defend: .03, physical: .19 }
};
const ATTRS = ['pace', 'shoot', 'pass', 'dribble', 'defend', 'physical'];

function overallOf(pos, a) {
  const w = W_ROLE[pos];
  let s = 0;
  for (const k of ATTRS) s += (w[k] || 0) * a[k];
  return Math.round(s);
}

// Participante de um time (dados persistentes do jogador)
function vmaxOf(a) { return 5.4 + a.pace * 0.04; }   // 5.4 m/s (pace 0) a 9.4 m/s (pace 100)

/* ---------- Partida ---------- */
// spec de time: { name, kit: {main, shorts}, formation, lineup: [jogadores em ordem de slot],
//                 bench: [jogadores], userIndex (índice no lineup, ou -1) }
function createMatch(homeSpec, awaySpec, opts = {}) {
  const m = {
    t: 0, half: 1, halfDur: opts.halfDur || 240, phase: 'kickoff', phaseT: 0, live: !!opts.live,
    subPlan: null,
    score: [0, 0], players: [], log: [], userTeam: opts.userTeam ?? 0,
    userPlayer: null, finished: false, goalScorer: null, lastGoalAssist: null,
    stats: [newStats(), newStats()], teams: [homeSpec, awaySpec],
    ball: { x: 0, y: R_BALL, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: null,
            lastTouchTeam: -1, lastPasser: null, cool: 0, shot: null },
    restart: null, subsMade: [false, false], onEvent: opts.onEvent || null
  };
  for (let ti = 0; ti < 2; ti++) {
    const spec = m.teams[ti];
    const form = FORMS[spec.formation];
    const dir = ti === 0 ? 1 : -1;
    spec.dir = dir;
    spec.slots = [];
    spec.lineup.forEach((pl, slot) => {
      const [pos, f, g] = form[slot];
      const mp = {
        ref: pl, team: ti, slot, pos, line: LINE[pos], f, g, played: true,
        x: 0, z: 0, vx: 0, vz: 0, fx: dir, fz: 0, energy: 100, tgt: { x: 0, z: 0 },
        vmax: vmaxOf(pl.attrs), tackleCd: 0, kickCd: 0, kickAnim: 0, pressCd: 0,
        isUser: !!pl.isUser && ti === m.userTeam,
        ctrl: { mx: 0, mz: 0 }, rating: { goals: 0, assists: 0, shots: 0, sot: 0, passes: 0,
          passOk: 0, tackles: 0, tacklesWon: 0, lost: 0, saves: 0, conceded: 0 },
        onPitch: true, sub: false
      };
      if (mp.isUser) m.userPlayer = mp;
      m.players.push(mp);
      spec.slots.push(mp);
    });
    // Jogador do usuário no banco: entra depois (planSub)
    if (spec.userBench) {
      const pl = (spec.bench || []).find(q => q.isUser);
      if (pl) {
        const mp = { ref: pl, team: ti, slot: -1, pos: pl.pos, line: LINE[pl.pos], f: 0.5, g: 0.5, played: false,
          x: 0, z: 0, vx: 0, vz: 0, fx: dir, fz: 0, energy: 100, tgt: { x: 0, z: 0 },
          vmax: vmaxOf(pl.attrs), tackleCd: 0, kickCd: 0, kickAnim: 0, pressCd: 0, isUser: true,
          ctrl: { mx: 0, mz: 0 }, rating: { goals: 0, assists: 0, shots: 0, sot: 0, passes: 0,
            passOk: 0, tackles: 0, tacklesWon: 0, lost: 0, saves: 0, conceded: 0 }, onPitch: false, sub: true };
        m.players.push(mp);
        m.userPlayer = mp;
      }
    }
  }
  placeKickoff(m, 0);
  return m;
}

// Reserva do usuário entra aos 60% do tempo, no lugar de um meio/atacante cansado
function planSub(m, team) {
  m.subPlan = { at: 0.6 * 2 * m.halfDur, team };
}

function doSub(m) {
  const inP = m.userPlayer;
  const plan = m.subPlan;
  m.subPlan = null;
  if (!inP || inP.onPitch) return;
  let cands = m.players.filter(p => p.team === inP.team && p.onPitch && p.line === inP.line && p.line !== 'G' && !p.isUser);
  if (!cands.length) cands = m.players.filter(p => p.team === inP.team && p.onPitch && p.line !== 'G' && !p.isUser);
  if (!cands.length) return;
  const out = cands.sort((a, b) => a.energy - b.energy)[0];
  out.onPitch = false;
  inP.onPitch = true; inP.played = true;
  inP.x = out.x; inP.z = out.z; inP.vx = inP.vz = 0;
  inP.f = out.f; inP.g = out.g; inP.slot = out.slot; inP.tgt = { x: out.x, z: out.z };
  inP.energy = 100; inP.fx = out.fx; inP.fz = out.fz;
  ev(m, 'sub', { team: inP.team, by: inP.ref.name, out: out.ref.name });
}

function newStats() {
  return { shots: 0, sot: 0, passes: 0, passOk: 0, possessionT: 0, tackles: 0, goals: 0, corners: 0 };
}

function basePos(sp, dir, f, g) {
  return { x: dir * (f - 0.5) * 2 * FX, z: (g - 0.5) * 2 * FZ };
}

function placeKickoff(m, kickTeam) {
  for (const p of m.players) {
    const spec = m.teams[p.team];
    const b = basePos(spec, spec.dir, p.f, p.g);
    p.x = b.x; p.z = b.z; p.vx = p.vz = 0;
    p.fx = spec.dir * -1 * 0 + spec.dir * 1; p.fz = 0;
    if (p.team === 0) p.fx = 1; else p.fx = -1;
    p.kickCd = 0; p.tackleCd = 0;
  }
  // Atacante do time que inicia fica no centro (um de cada time próximo ao círculo)
  const kicker = m.players.find(p => p.team === kickTeam && p.pos !== 'GK' && p.slot !== 0 &&
                                    m.teams[p.team].slots.indexOf(p) >= 9) || m.players.find(p => p.team === kickTeam && p.line !== 'G');
  const ball = m.ball;
  ball.x = 0; ball.z = 0; ball.y = R_BALL; ball.vx = ball.vy = ball.vz = 0;
  ball.owner = null; ball.lastTouch = null; ball.lastTouchTeam = -1; ball.lastPasser = null;
  ball.shot = null; ball.cool = 0;
  if (kicker) { kicker.x = -0.8 * (kickTeam === 0 ? 1 : -1); kicker.z = 0; kicker.fx = kickTeam === 0 ? 1 : -1; }
  m.restart = null;
  m.phase = 'play'; m.phaseT = 0;
  m.kickoffTeam = kickTeam;
  m.pendingKickoff = null;
}

function ev(m, type, data) {
  const e = Object.assign({ type, t: m.t, half: m.half }, data || {});
  m.log.push(e);
  if (m.onEvent) m.onEvent(e);
}

/* ---------- Passo de simulação (dt em segundos) ---------- */
function step(m, dt, input) {
  if (m.finished) return;
  m.t += dt;
  if (m.phase !== 'play') {
    m.phaseT -= dt;
    if (m.phaseT <= 0) {
      if (m.phase === 'goal' || m.phase === 'halftime') placeKickoff(m, m.kickoffTeam ?? 0);
      if (m.phase === 'fulltime') m.finished = true;
    }
    return;
  }
  if (m.subPlan && m.t >= m.subPlan.at) doSub(m);
  if (m.restart) {
    m.restart.t -= dt;
    if (m.restart.t <= 0) {
      applyRestart(m);
    }
  }
  const ball = m.ball;
  if (ball.cool > 0) ball.cool -= dt;

  // Tempo / intervalo
  const halfEnd = m.halfDur;
  if (m.half === 1 && m.t >= halfEnd) {
    m.half = 2; m.phase = 'halftime'; m.phaseT = 2.5; m.kickoffTeam = 1;
    ev(m, 'halftime', {}); return;
  }
  if (m.half === 2 && m.t >= 2 * halfEnd) {
    m.phase = 'fulltime'; m.phaseT = 0.01; m.finished = true;
    ev(m, 'fulltime', {}); return;
  }
  // Substituição automática do usuário no banco: 65% do tempo
  if (m.half === 2 && !m.subsMade[m.userTeam] && m.t > 2 * halfEnd * 0.6 && m.userPlayer && m.userPlayer.sub) {
    // tratado em makeSub (chamado externamente quando necessário)
  }

  // Estatística de posse
  const ownerTeam = ball.owner ? ball.owner.team : -1;
  if (ownerTeam >= 0) m.stats[ownerTeam].possessionT += dt;

  updateAI(m, dt, input);
  integrate(m, dt);
  separate(m);
  ballPhysics(m, dt);
  ballPlayerInteraction(m, dt, input);
  checkBoundsAndGoal(m);
}

/* ---------- Decisões da IA ---------- */
function updateAI(m, dt, input) {
  const ball = m.ball;
  const owner = ball.owner;
  for (let ti = 0; ti < 2; ti++) {
    const spec = m.teams[ti], dir = spec.dir;
    const poss = owner ? (owner.team === ti ? 1 : -1) : 0;
    // Posição da bola no referencial do time
    const bf = clamp(0.5 + dir * ball.x / (2 * FX), 0, 1);
    const bg = clamp((ball.z + FZ) / (2 * FZ), 0, 1);
    const teammates = m.players.filter(p => p.team === ti && p.onPitch);
    // Presser: jogador de linha mais próximo da bola (sem ser o dono)
    let presser = null, pd = 1e9, cover = null, cd = 1e9;
    for (const p of teammates) {
      if (p.line === 'G' || p === owner) continue;
      const d = Math.hypot(p.x - ball.x, p.z - ball.z);
      if (d < pd) { cover = presser; cd = pd; presser = p; pd = d; }
      else if (d < cd) { cover = p; cd = d; }
    }
    for (const p of teammates) {
      if (p.isUser && m.live) continue;     // controle do jogador humano
      if (p.kickCd > 0) p.kickCd -= dt;
      if (p.tackleCd > 0) p.tackleCd -= dt;
      const k = KFOLLOW[p.line];
      let tx, tz;

      if (p.line === 'G') {
        // goleiro: fica na linha, acompanha bola; sai se bola solta perto
        const goalX = dir * -FX + dir * 1.2;
        if (owner === p) {
          // distribui para zagueiro livre
          if (p.kickCd <= 0) gkDistribute(m, p, ti);
          tx = goalX; tz = clamp(ball.z, -GH, GH);
        } else if (!owner && pd < 9 && presser === null) {
          tx = ball.x; tz = ball.z;
        } else {
          tx = goalX; tz = clamp(ball.z * 0.45, -GH, GH);
        }
      } else if (!owner && presser === p) {
        // pressiona bola solta
        tx = ball.x + ball.vx * 0.25; tz = ball.z + ball.vz * 0.25;
      } else if (owner && owner.team !== ti && presser === p && pd < 14) {
        // pressiona portador adversário
        tx = ball.x; tz = ball.z;
      } else if (owner && owner.team !== ti && cover === p && cd < 16) {
        // cobertura: fica entre bola e gol próprio
        tx = ball.x + dir * -4; tz = ball.z * 0.6;
      } else {
        // posição tática
        const shift = poss === 1 ? 0.06 : poss === -1 ? -0.05 : 0;
        const f = clamp(p.f + (bf - 0.5) * k * 0.6 + shift * (p.line === 'A' ? 1.2 : p.line === 'D' ? 0.5 : 1), 0.03, 0.95);
        const g = clamp(p.g + (bg - 0.5) * k * 0.5, 0.04, 0.96);
        const b = basePos(spec, dir, f, g);
        tx = b.x; tz = b.z;
        // com a bola, atacantes correm para o espaço à frente
        if (owner && owner.team === ti && owner !== p && p.line !== 'G') {
          tx += dir * 4; tz += (p.g - 0.5) * 6 * (1 - Math.min(1, Math.abs(p.z - owner.z) / 20));
        }
      }
      p.tgt.x = clamp(tx, -FX + 0.5, FX - 0.5);
      p.tgt.z = clamp(tz, -FZ + 0.5, FZ + -0.5);

      // Ações com a bola para o portador da IA
      if (owner === p && !(p.isUser && m.live)) aiCarrier(m, p, dt);
    }
  }
}

function gkDistribute(m, gk, ti) {
  // passe para o zagueiro/lateral sem pressão
  const mates = m.players.filter(p => p.team === ti && p.line === 'D' && p !== gk);
  let best = null, bs = -1e9;
  for (const p of mates) {
    const d = Math.hypot(p.x - gk.x, p.z - gk.z);
    const pressure = nearestOpp(m, p, ti);
    const s = pressure * 1.2 - d * 0.05;
    if (s > bs) { bs = s; best = p; }
  }
  if (best) passTo(m, gk, best, 0.7);
  else kickBall(m, gk, Math.sign(gk.x) * -1, 0, 16, 2, 0.12);
}

function nearestOpp(m, p, ti) {
  let d = 1e9;
  for (const q of m.players) if (q.team !== ti && q.onPitch) d = Math.min(d, Math.hypot(q.x - p.x, q.z - p.z));
  return d;
}

function aiCarrier(m, p, dt) {
  const spec = m.teams[p.team], dir = spec.dir;
  p.dec = (p.dec || 0) - dt;
  // Chute quando perto do gol
  const gx = dir * FX, dGoal = Math.hypot(gx - p.x, p.z);
  const pressure = nearestOpp(m, p, p.team);
  if (dGoal < 24 && Math.random() < 0.9 * dt * (1.2 + p.ref.attrs.shoot / 60)) {
    shoot(m, p, gx, clamp(-p.z * 0.1 + rnd(-GH, GH) * 0.6, -GH * 0.9, GH * 0.9), 0.5);
    return;
  }
  if (p.dec > 0) return;
  p.dec = 0.45;
  // Passe
  const cands = m.players.filter(q => q.team === p.team && q !== p && q.line !== 'G' && q.onPitch);
  let best = null, bs = -1e9;
  for (const q of cands) {
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < 4 || d > 42) continue;
    const forward = (q.x - p.x) * dir;
    const open = nearestOpp(m, q, p.team);
    const lane = laneBlocked(m, p, q);
    if (lane) continue;
    const s = forward * 0.12 + Math.min(open, 8) * 0.6 - d * 0.02 + (q.line === 'A' ? 1 : 0);
    if (s > bs) { bs = s; best = q; }
  }
  const pressed = pressure < 3;
  if (best && (pressed || bs > 2.5 || Math.random() < 0.1)) {
    if (!pressed && bs < 0.5 && Math.random() < 0.6) { /* segura a bola */ }
    else { passTo(m, p, best, 0); return; }
  }
  // Conduz em direção ao gol (com desvio) ou segura
  const dribbleSpeed = p.vmax * (0.55 + 0.4 * p.ref.attrs.dribble / 100) * (pressed ? 0.6 : 1);
  p.dribbleTgt = { x: p.x + dir * 6, z: clamp(p.z * 0.92 + rnd(-2, 2), -FZ + 2, FZ - 2) };
  p.tgt.x = p.dribbleTgt.x; p.tgt.z = p.dribbleTgt.z;
  p.vmaxOverride = dribbleSpeed;
}

function laneBlocked(m, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
  for (const o of m.players) {
    if (o.team === a.team || !o.onPitch) continue;
    let t = ((o.x - a.x) * dx + (o.z - a.z) * dz) / L2;
    t = clamp(t, 0, 1);
    const px = a.x + dx * t - o.x, pz = a.z + dz * t - o.z;
    if (px * px + pz * pz < 1.9 * 1.9) return true;
  }
  return false;
}

/* ---------- Chute, passe e tiro ---------- */
function kickBall(m, p, dirx, dirz, speed, lift, noise) {
  const ball = m.ball;
  const n = Math.hypot(dirx, dirz) || 1;
  const ang = Math.atan2(dirz / n, dirx / n) + rnd(-noise, noise);
  const sp = speed;
  ball.owner = null;
  ball.x = p.x + Math.cos(ang) * (R_P + 0.2);
  ball.z = p.z + Math.sin(ang) * (R_P + 0.2);
  ball.y = R_BALL + 0.05;
  ball.vx = Math.cos(ang) * sp + p.vx * 0.3;
  ball.vz = Math.sin(ang) * sp + p.vz * 0.3;
  ball.vy = lift;
  ball.cool = 0.35;
  ball.lastPasser = p;
  ball.lastTouch = p;
  ball.lastTouchTeam = p.team;
  p.kickCd = 0.35;
  p.kickAnim = 0.3;
  p.fx = Math.cos(ang); p.fz = Math.sin(ang);
}

function passTo(m, from, to, _unused) {
  const d = Math.hypot(to.x - from.x, to.z - from.z);
  const a = from.ref.attrs;
  const speed = clamp(9 + a.pass * 0.11 + d * 0.35, 9, 24);
  const lift = d > 26 ? 2.5 : 0;
  const aimX = to.x + to.vx * 0.4, aimZ = to.z + to.vz * 0.4;
  const noise = (1 - a.pass / 100) * 0.09;
  from.rating.passes++; m.stats[from.team].passes++;
  kickBall(m, from, aimX - from.x, aimZ - from.z, speed, lift, noise);
  m.ball.pendingReceiver = to;
  m.ball.passFrom = from;
  m.ball.passTime = m.t;
}

function shoot(m, p, tx, tz, quality) {
  const a = p.ref.attrs;
  const dx = tx - p.x, dz = tz - p.z;
  const noise = (1 - a.shoot / 100) * 0.14 + 0.02;
  const power = clamp(19 + a.shoot * 0.1 + rnd(-1, 1.5), 18, 31);
  const ballLift = Math.random() < 0.15 ? 2.0 : 0.4;
  m.stats[p.team].shots++;
  p.rating.shots++;
  kickBall(m, p, dx, dz, power, ballLift, noise);
  m.ball.shot = { team: p.team, by: p, quality: quality || 0.4, t: m.t, wasOn: false };
  m.ball.lastPasser = m.ball.lastPasser; // mantém para assistência
  ev(m, 'shot', { team: p.team, by: p.ref.name });
}

/* ---------- Integração de movimento ---------- */
function integrate(m, dt) {
  const ball = m.ball;
  for (const p of m.players) {
    if (!p.onPitch) continue;
    if (p.isUser && m.live) {
      // controle humano (já setado em input.ctrl)
      const mx = p.ctrl.mx, mz = p.ctrl.mz;
      const sp = Math.hypot(mx, mz);
      const vmax = p.vmax * staminaF(p);
      const tvx = sp > 0.01 ? (mx / sp) * vmax * Math.min(1, sp) : 0;
      const tvz = sp > 0.01 ? (mz / sp) * vmax * Math.min(1, sp) : 0;
      accelTo(p, tvx, tvz, dt, 9);
    } else {
      const dx = p.tgt.x - p.x, dz = p.tgt.z - p.z, d = Math.hypot(dx, dz);
      const vmax = (p.vmaxOverride || p.vmax) * staminaF(p);
      p.vmaxOverride = 0;
      const want = Math.min(vmax, d * 2.2);
      const tvx = d > 0.05 ? dx / d * want : 0, tvz = d > 0.05 ? dz / d * want : 0;
      accelTo(p, tvx, tvz, dt, 7 + p.ref.attrs.pace / 25);
    }
    p.x = clamp(p.x + p.vx * dt, -FX - 0.5, FX + 0.5);
    p.z = clamp(p.z + p.vz * dt, -FZ - 0.5, FZ + 0.5);
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > 0.6) { p.fx = p.vx / sp; p.fz = p.vz / sp; }
    // energia
    const ratio = sp / p.vmax;
    p.energy = clamp(p.energy + (ratio > 0.6 ? -0.12 : 0.02) * dt, 0, 100);
    if (p.kickAnim > 0) p.kickAnim -= dt;
    if (p.tackleAnim > 0) p.tackleAnim -= dt;
  }
}

function accelTo(p, tvx, tvz, dt, rate) {
  const dvx = tvx - p.vx, dvz = tvz - p.vz;
  const dv = Math.hypot(dvx, dvz);
  const max = rate * dt;
  if (dv <= max) { p.vx = tvx; p.vz = tvz; }
  else { p.vx += dvx / dv * max; p.vz += dvz / dv * max; }
}

function staminaF(p) { return 0.82 + 0.18 * (p.energy / 100); }

function separate(m) {
  const ps = m.players.filter(p => p.onPitch);
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const a = ps[i], b = ps[j];
    const dx = b.x - a.x, dz = b.z - a.z;
    const d = Math.hypot(dx, dz) || 0.01, min = 2 * R_P;
    if (d < min) {
      const k = (min - d) / 2 / d;
      a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k;
    }
  }
}

/* ---------- Física da bola ---------- */
function ballPhysics(m, dt) {
  const b = m.ball;
  if (b.owner) {
    // bola colada no pé do dono, com toque à frente
    const o = b.owner;
    const off = o.isUser ? 0.55 : 0.5;
    const fx = o.fx, fz = o.fz;
    b.x = o.x + fx * off; b.z = o.z + fz * off; b.y = R_BALL;
    b.vx = o.vx; b.vz = o.vz; b.vy = 0;
    return;
  }
  b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
  b.vy -= 9.8 * dt;
  const onGround = b.y <= R_BALL + 0.001;
  const k = onGround ? 0.85 : 0.08;
  const f = Math.exp(-k * dt);
  b.vx *= f; b.vz *= f;
  if (b.y < R_BALL) {
    b.y = R_BALL;
    if (b.vy < -1.2) { b.vy = -b.vy * 0.5; } else b.vy = 0;
  }
}

function ballPlayerInteraction(m, dt, input) {
  const b = m.ball;
  if (b.shot && !b.shot.wasOn && (Math.abs(b.x) >= FX)) { /* tratado em checkBoundsAndGoal */ }
  // Dono: checa desarme
  if (b.owner) {
    const o = b.owner;
    for (const p of m.players) {
      if (p.team === o.team || !p.onPitch || p.tackleCd > 0) continue;
      const d = Math.hypot(p.x - o.x, p.z - o.z);
      if (d < 1.7) {
        const a = p.ref.attrs, c = o.ref.attrs;
        const chance = (0.9 + a.defend / 120 - c.dribble / 220) * (p.isUser ? 1.4 : 1);
        const per = 0.9 * chance;
        p.tackleCd = 0.5;
        if (Math.random() < per * dt * 1.3 * (p.isUser && !input?.tackle ? 0.15 : 1) + (p.isUser && input?.tackle ? 0.25 : 0)) {
          // desarme bem-sucedido
          m.stats[p.team].tackles++; p.rating.tackles++; p.rating.tacklesWon++;
          o.rating.lost++;
          b.owner = null;
          b.vx = (p.x - o.x) * 1.6 + p.vx * 0.5; b.vz = (p.z - o.z) * 1.6 + p.vz * 0.5;
          b.vy = 1.2; b.lastTouch = p; b.lastTouchTeam = p.team; b.cool = 0.3;
          b.lastPasser = null;
          o.kickCd = 0.4;
          ev(m, 'tackle', { team: p.team, by: p.ref.name });
          break;
        }
      }
    }
    return;
  }
  // Bola solta: controle e contato
  if (b.cool > 0) return;
  let best = null, bd = 1e9;
  for (const p of m.players) {
    if (!p.onPitch) continue;
    const d = Math.hypot(p.x - b.x, p.z - b.z);
    if (d < bd) { bd = d; best = p; }
  }
  if (!best) return;
  const speed = Math.hypot(b.vx, b.vz);
  if (bd < 1.0 && b.y < 1.0) {
    const a = best.ref.attrs;
    // controle: bolas lentas são dominadas; bolas rápidas podem ser desviadas
    const ctrl = speed < 5 + a.dribble / 25 ? 1 : 0.35;
    if (Math.random() < ctrl) {
      if (b.pendingReceiver && best === b.pendingReceiver) {
        // recepção de passe bem-sucedida
        const from = b.passFrom;
        if (from && from.team === best.team) {
          from.rating.passOk++; m.stats[from.team].passOk++;
          b.lastPasserOk = from;
        }
      }
      if (b.shot && best.team !== b.shot.team) {
        // defesa de cabeça/chute bloqueado
      }
      b.owner = best; b.pendingReceiver = null;
      b.lastTouch = best; b.lastTouchTeam = best.team;
      if (b.lastPasserOk && b.lastPasserOk.team === best.team && b.lastPasserOk !== best) {
        b.lastAssistFrom = b.lastPasserOk;
      }
      b.lastPasserOk = null;
    } else {
      // desvio
      const nx = (b.x - best.x) / (bd || 1), nz = (b.z - best.z) / (bd || 1);
      b.vx = nx * speed * 0.6 + best.vx * 0.4; b.vz = nz * speed * 0.6 + best.vz * 0.4;
      b.cool = 0.2;
    }
  }
}

/* ---------- Limites, gols, reinícios ---------- */
// Cruzamento da linha de fundo dentro da boca: vira chute no alvo (com ou sem chute registrado)
function resolveOnTarget(m, sh, endOwner, sx) {
  const b = m.ball;
  const gk = m.players.find(p => p.team === endOwner && p.line === 'G' && p.onPitch);
  const gkDef = gk ? gk.ref.attrs.defend : 60;
  const savePr = clamp(0.35 + gkDef / 150 - sh.quality * 0.2, 0.3, 0.9);
  if (gk && Math.random() < savePr) {
    gk.rating.saves++;
    m.stats[endOwner].saves = (m.stats[endOwner].saves || 0) + 1;
    b.x = sx * (FX - 0.4);
    b.vx = -sx * (2 + Math.random() * 3); b.vz = (Math.random() - 0.5) * 5; b.vy = 0.3;
    b.shot = null;
    ev(m, 'save', { team: endOwner, by: gk.ref.name });
    if (Math.random() < 0.5) {
      b.vx = b.vz = 0; b.owner = gk; b.lastTouch = gk; b.lastTouchTeam = gk.team;
    } else {
      outOfPlay(m, sx * FX, b.z, sx, 0);
    }
    return;
  }
  // GOL
  const scorer = sh.by || b.lastTouch;
  const team = sh.team;
  m.score[team]++;
  m.stats[team].goals++; m.stats[team].sot++;
  if (scorer) {
    scorer.rating.goals++;
    if (scorer.ref) scorer.rating.sot++;
    const assist = b.lastAssistFrom;
    if (assist && assist.team === team && assist !== scorer) assist.rating.assists++;
  }
  if (gk) gk.rating.conceded++;
  m.goalScorer = scorer;
  ev(m, 'goal', { team, by: scorer ? scorer.ref.name : '?', score: m.score.slice() });
  m.phase = 'goal'; m.phaseT = 2.5; m.kickoffTeam = 1 - team;
  b.shot = null; b.vx = b.vz = 0; b.vy = 0; b.lastAssistFrom = null;
}

function checkBoundsAndGoal(m) {
  const b = m.ball;
  if (b.owner) return;
  if (Math.abs(b.x) >= FX) {
    const sx = Math.sign(b.x);
    const endOwner = sx < 0 ? 0 : 1;                // time que defende este fundo
    if (Math.abs(b.z) < GH && b.y < GBAR) {
      let sh = b.shot;
      if (sh && sh.team === endOwner) sh = null;     // contra (não chute registrado)
      if (!sh) {
        const t = b.lastTouchTeam;
        if (t < 0 || t === endOwner) { outOfPlay(m, sx * FX, b.z, sx, 0); return; }
        sh = { team: t, by: b.lastTouch, quality: 0.3 };
      }
      resolveOnTarget(m, sh, endOwner, sx);
      return;
    }
    outOfPlay(m, sx * FX, b.z, sx, 0);
    return;
  }
  if (Math.abs(b.z) >= FZ) {
    outOfPlay(m, b.x, Math.sign(b.z) * FZ, 0, Math.sign(b.z));
  }
}

function outOfPlay(m, x, z, sx, sz) {
  const b = m.ball;
  const lastTeam = b.lastTouchTeam;
  b.vx = b.vz = 0; b.shot = null; b.pendingReceiver = null;
  let restartTeam, kind, px, pz;
  if (sx !== 0) {
    const endOwner = sx < 0 ? 0 : 1;                     // dono do fundo
    if (lastTeam === endOwner || lastTeam < 0) {
      // escanteio para o time atacante
      restartTeam = 1 - endOwner; kind = 'corner';
      px = sx * (FX - 0.6); pz = (z >= 0 ? 1 : -1) * (FZ - 0.6);
      m.stats[restartTeam].corners++;
    } else {
      // tiro de meta
      restartTeam = endOwner; kind = 'goalkick';
      px = sx * (FX - 6); pz = 0;
    }
  } else {
    restartTeam = lastTeam >= 0 ? 1 - lastTeam : 0; kind = 'throw';
    px = clamp(x, -FX + 1, FX - 1); pz = sz * (FZ - 0.4);
  }
  b.x = px; b.z = pz; b.y = R_BALL;
  b.owner = null; b.cool = 0;
  // Equipe repõe: jogador mais próximo pega a bola após pausa
  m.restart = { team: restartTeam, kind, t: 0.8, x: px, z: pz };
  ev(m, kind, { team: restartTeam });
}

function applyRestart(m) {
  const r = m.restart;
  m.restart = null;
  const ball = m.ball;
  const cands = m.players.filter(p => p.team === r.team && p.onPitch && (r.kind !== 'goalkick' || p.line === 'G' || true));
  let pick = null, bd = 1e9;
  for (const p of cands) {
    if (r.kind === 'goalkick' && p.line !== 'G') continue;
    const d = Math.hypot(p.x - r.x, p.z - r.z);
    if (d < bd) { bd = d; pick = p; }
  }
  if (!pick) pick = cands[0];
  if (!pick) return;
  // A bola entra "dominada" pelo jogador que repõe
  ball.owner = pick;
  ball.lastTouch = pick; ball.lastTouchTeam = pick.team;
  pick.x = r.x - (r.x > 0 ? 1 : -1) * 0.6; pick.z = r.z;
  if (pick.line === 'G') { pick.x = r.x - 1.0 * (r.x > 0 ? 1 : -1); }
  ball.cool = 0.3;
}

/* ---------- Controle humano ---------- */
// input: { mx, mz (-1..1), shoot: {power 0..1} | null, pass: bool, tackle: bool }
function applyUserInput(m, input) {
  const p = m.userPlayer;
  if (!p) return;
  p.ctrl.mx = input.mx || 0; p.ctrl.mz = input.mz || 0;
  if (input.dirZ !== undefined) { /* usa direção do joystick como facing */ }
  if (input.mx || input.mz) { const n = Math.hypot(input.mx, input.mz); p.fx = input.mx / n; p.fz = input.mz / n; }
  const ball = m.ball;
  const near = ball.owner === p || (Math.hypot(ball.x - p.x, ball.z - p.z) < 1.4 && ball.cool <= 0);
  if (input.pass && ball.owner === p) {
    // passe: mira no companheiro mais alinhado com o facing
    let best = null, bs = -1e9;
    for (const q of m.players) {
      if (q.team !== p.team || q === p || !q.onPitch || q.line === 'G') continue;
      const vx = q.x - p.x, vz = q.z - p.z, d = Math.hypot(vx, vz);
      if (d < 3 || d > 50) continue;
      const align = (vx * p.fx + vz * p.fz) / d;
      const s = align * 2 - d * 0.02;
      if (align > 0.6 && s > bs) { bs = s; best = q; }
    }
    if (best) passTo(m, p, best, 0);
    else kickBall(m, p, p.fx, p.fz, 14 + p.ref.attrs.pass * 0.1, 0, 0.05);
    p.ctrl.mx = 0; p.ctrl.mz = 0;
  } else if (input.shootPower != null && ball.owner === p) {
    const goalX = p.team === 0 ? FX : -FX;
    const tz = clamp(p.z + p.fz * 0 + (p.fx * (goalX - p.x) > 0 ? (0) : 0), -GH, GH);
    const aimZ = clamp(tz + (input.mz || 0) * 1.2, -GH * 0.95, GH * 0.95);
    shoot(m, p, goalX, aimZ, 0.25 + input.shootPower * 0.45);
    input.shootPower = null;
  } else if (input.tackle && near && ball.owner !== p) {
    p.tackleAnim = 0.4; p.tackleCd = 0.5;
    const dx = ball.x - p.x, dz = ball.z - p.z, d = Math.hypot(dx, dz);
    if (d < 2.2) {
      // desarme: o ataque tenta o chute do tackle (corpo a corpo)
      p.fx = dx / (d || 1); p.fz = dz / (d || 1);
      if (ball.owner) { /* tratado pelo desarme em ballPlayerInteraction */ }
      else { ball.owner = p; ball.lastTouch = p; ball.lastTouchTeam = p.team; }
    }
  }
}

/* ---------- Simulação rápida ---------- */
function simulate(m) {
  let guard = 0;
  while (!m.finished && guard++ < 10000000) step(m, DT, null);
  return m;
}

function summary(m) {
  return { score: m.score.slice(), stats: m.stats, log: m.log, userTeam: m.userTeam };
}

return {
  FORMS, FX, FZ, GH, DT, W_ROLE, ATTRS, LINE,
  overallOf, vmaxOf, createMatch, step, applyUserInput, simulate, summary, newStats, planSub,
  kickBall, passTo, shoot
};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
