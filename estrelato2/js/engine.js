/* Motor de partida 11x11 (sem DOM) — ver docs/CONTRATO.md.
 *
 * Unidades: metros e segundos. X = comprimento (gols em ±52.5), Z = largura (±34), Y = altura.
 * O time 0 ataca +X e o time 1 ataca -X, nos dois tempos.
 *
 * Ideias centrais
 *  - A bola é sempre um corpo físico. "Dono" (ball.owner) é só quem a está conduzindo: ela rola solta
 *    entre um toque e outro e pode ser roubada nesse intervalo.
 *  - Todo chute/passe tem preparação: a ação começa (p.act) e a bola só sai no instante de contato.
 *    Fração de p.act.dur em que ocorre o contato (use para casar a animação):
 *      pass 0.36s/40% · through = pass · shoot 0.56s/45% · lob 0.50s/45% · header 0.60s/45%
 *      throwin 0.70s/55% · tackle 0.50s/35% · slide 0.90s (pé estendido de 12% a 65%)
 *      dive_l/dive_r, save (bola no corpo) e punch (soco): contato em act.k.at SEGUNDOS, na altura act.k.y,
 *      com a mão a act.k.e metros do corpo · catch 0.60s (bola já na mão) · control 0.30s/0%
 *  - dive_l / dive_r são o lado ESQUERDO / DIREITO do corpo do goleiro. Direita = (-fz, fx).
 *  - "u" e "w" são coordenadas do time: u = dir*x (cresce para o gol adversário), w = dir*z (direita).
 *
 * Campos além do contrato (HUD/câmera/render):
 *  m.cut            contador; muda quando jogadores são reposicionados de uma vez (faça um corte/fade)
 *  m.clock          texto do relógio ("37'" / "45+2'"); m.added = minutos de acréscimo do tempo atual
 *  m.passHint       jogador que receberia o passe do usuário agora (ou null)
 *  m.restart.{taker, userTakes, ready}  cobrança de bola parada; userTakes && ready = esperando o usuário
 *  m.userOut        usuário saiu (substituído ou expulso); m.callT = pedido de bola ainda ativo
 *  setInput: tackle segurado = pressionar (bote automático); toque = bote imediato
 *  p.stam           fôlego curto do sprint (0..1); p.energy é o cansaço da partida (0..100)
 *  p.rating         nota ao vivo; p.st = contadores; p.touchT = instante do último toque na bola
 *  ball.{sx,sy,sz}  efeito (rad/s); ball.held = goleiro segurando; ball.inGoal = 1/-1 dentro da rede
 */
const Engine = (() => {
const RT = typeof Rating !== 'undefined' ? Rating : require('./rating.js');   // tabela de nota por posição
'use strict';

const FX = 52.5, FZ = 34, GH = 3.66, GBAR = 2.44, R = 0.11, POST = 0.06, NET = 2.0;
const DT = 1 / 60;
const G = 9.81;
const K_DRAG = 0.0125;    // arrasto quadrático: a = K v² (Cd ≈ 0.25)
const K_MAG = 0.0058;     // Magnus: a = K (ω × v)
const ROLL = 2.1;         // desaceleração constante rolando no gramado (m/s²)
const SLIDE = 6.5;        // logo após um toque a bola desliza antes de rolar
const HEAD = 2.45;        // altura máxima alcançada de cabeça

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = (x, z) => Math.sqrt(x * x + z * z);
const sig = x => 1 / (1 + Math.exp(-x));

/* ---------- Formações, posições, atributos ---------- */
// [posição, f (0 = próprio gol, 1 = gol adversário), g (0..1, esquerda→direita)]
const FORMS = {
  '4-4-2': [['GK', .03, .5], ['LB', .2, .12], ['CB', .18, .37], ['CB', .18, .63], ['RB', .2, .88],
    ['LM', .47, .12], ['CM', .42, .38], ['CM', .42, .62], ['RM', .47, .88], ['ST', .7, .4], ['ST', .72, .6]],
  '4-3-3': [['GK', .03, .5], ['LB', .2, .12], ['CB', .18, .37], ['CB', .18, .63], ['RB', .2, .88],
    ['CM', .44, .3], ['CDM', .34, .5], ['CM', .44, .7], ['LW', .67, .14], ['ST', .73, .5], ['RW', .67, .86]],
  '4-2-3-1': [['GK', .03, .5], ['LB', .2, .12], ['CB', .18, .37], ['CB', .18, .63], ['RB', .2, .88],
    ['CDM', .36, .37], ['CDM', .36, .63], ['LM', .56, .14], ['CAM', .56, .5], ['RM', .56, .86], ['ST', .73, .5]],
  '3-5-2': [['GK', .03, .5], ['CB', .18, .27], ['CB', .16, .5], ['CB', .18, .73], ['LM', .42, .08],
    ['CM', .44, .33], ['CDM', .33, .5], ['CM', .44, .67], ['RM', .42, .92], ['ST', .7, .4], ['ST', .72, .6]],
  '4-1-4-1': [['GK', .03, .5], ['LB', .2, .12], ['CB', .18, .37], ['CB', .18, .63], ['RB', .2, .88],
    ['CDM', .33, .5], ['LM', .52, .12], ['CM', .47, .37], ['CM', .47, .63], ['RM', .52, .88], ['ST', .73, .5]],
  '3-4-3': [['GK', .03, .5], ['CB', .18, .27], ['CB', .16, .5], ['CB', .18, .73], ['LM', .42, .1],
    ['CM', .4, .38], ['CM', .4, .62], ['RM', .42, .9], ['LW', .67, .2], ['ST', .73, .5], ['RW', .67, .8]],
  '5-3-2': [['GK', .03, .5], ['LB', .23, .08], ['CB', .18, .3], ['CB', .16, .5], ['CB', .18, .7], ['RB', .23, .92],
    ['CM', .43, .28], ['CDM', .36, .5], ['CM', .43, .72], ['ST', .7, .4], ['ST', .72, .6]]
};
const LINE = { GK: 'G', CB: 'D', LB: 'D', RB: 'D', CDM: 'M', CM: 'M', CAM: 'M', LM: 'M', RM: 'M',
  LW: 'A', RW: 'A', ST: 'A', CF: 'A' };
const ATTRS = ['pace', 'shoot', 'pass', 'dribble', 'defend', 'physical'];
const W_ROLE = {
  GK:  { pace: .05, shoot: 0,   pass: .1,  dribble: .05, defend: .6,  physical: .2 },
  CB:  { pace: .15, shoot: .03, pass: .12, dribble: .05, defend: .45, physical: .2 },
  LB:  { pace: .2,  shoot: .05, pass: .15, dribble: .1,  defend: .35, physical: .15 },
  CDM: { pace: .12, shoot: .05, pass: .2,  dribble: .1,  defend: .38, physical: .15 },
  CM:  { pace: .15, shoot: .12, pass: .25, dribble: .15, defend: .2,  physical: .13 },
  CAM: { pace: .15, shoot: .18, pass: .25, dribble: .22, defend: .05, physical: .15 },
  LM:  { pace: .22, shoot: .1,  pass: .2,  dribble: .2,  defend: .2,  physical: .08 },
  LW:  { pace: .25, shoot: .2,  pass: .12, dribble: .28, defend: .03, physical: .12 },
  ST:  { pace: .2,  shoot: .3,  pass: .08, dribble: .2,  defend: .03, physical: .19 }
};
W_ROLE.RB = W_ROLE.LB; W_ROLE.RM = W_ROLE.LM; W_ROLE.RW = W_ROLE.LW; W_ROLE.CF = W_ROLE.ST;

function overallOf(pos, a) {
  const w = W_ROLE[pos] || W_ROLE.CM;
  let s = 0;
  for (const k of ATTRS) s += w[k] * a[k];
  return Math.round(s);
}
// Velocidade máxima (m/s): pace 40 → 8.1, 70 → 9.1, 95 → 9.95
const vmaxOf = a => 6.78 + a.pace * 0.0334;

// Nível de jogo por dificuldade. react: reação (s), err: erro de execução, press: agressividade, gk: goleiro,
// pace: velocidade do rival, prot: proteção do usuário no desarme, mates: quanto o seu time joga melhor que o normal.
const LEVELS = [
  { react: .66, err: 2.20, press: .34, gk: .66, think: .43, assist: 1,   pace: .87, prot: .62, mates: 1 },
  { react: .50, err: 1.65, press: .56, gk: .87, think: .31, assist: .85, pace: .92, prot: .42, mates: .8 },
  { react: .40, err: 1.35, press: .72, gk: .97, think: .24, assist: .68, pace: .96, prot: .32, mates: .65 },
  { react: .32, err: 1.12, press: .88, gk: 1.03, think: .19, assist: .48, pace: .98, prot: .2, mates: .45 },
  { react: .25, err: .92,  press: 1.08, gk: 1.07, think: .15, assist: .28, pace: 1.0, prot: .08, mates: .2 }
];
// Referência usada em partidas simuladas e pelos companheiros do usuário
const BASE = { react: .29, err: 1.00, press: 1.0, gk: 1.05, think: .16, pace: 1, prot: 0 };

/* ---------- Aleatório com semente ---------- */
function makeRng(seed) {
  if (seed == null) return Math.random;
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = m => {
  const u = Math.max(1e-9, m.rng());
  return clamp(Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * m.rng()), -2.6, 2.6);
};

/* =====================================================================================
 * FÍSICA DA BOLA
 * ===================================================================================== */
// Avança a bola h segundos (h ≤ 1/120). goals=false ignora traves e redes (previsão).
function ballStep(b, h, goals) {
  const sp2 = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz;
  if (b.y <= R + 0.004 && Math.abs(b.vy) < 0.5) {
    b.y = R; b.vy = 0;
    const v = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (v > 0) {
      if (b.slideTo > 0 && v <= b.slideTo) b.slideTo = 0;
      const dec = (b.slideTo > 0 ? SLIDE : ROLL) + K_DRAG * v * v;
      const k = Math.max(0, v - dec * h) / v;
      b.vx *= k; b.vz *= k;
      if (b.sy) { // efeito lateral ainda puxa um pouco no chão
        const a = K_MAG * 0.35 * b.sy * h, vx = b.vx;
        b.vx += a * b.vz; b.vz -= a * vx;
        b.sy *= 1 - 1.2 * h;
      }
    }
  } else {
    const v = Math.sqrt(sp2), d = K_DRAG * v;
    const ax = -d * b.vx + K_MAG * (b.sy * b.vz - b.sz * b.vy);
    const ay = -d * b.vy + K_MAG * (b.sz * b.vx - b.sx * b.vz) - G;
    const az = -d * b.vz + K_MAG * (b.sx * b.vy - b.sy * b.vx);
    b.vx += ax * h; b.vy += ay * h; b.vz += az * h;
    const s = 1 - 0.12 * h;
    b.sx *= s; b.sy *= s; b.sz *= s;
  }
  b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
  if (b.y < R) {
    b.y = R;
    if (b.vy < 0) {
      const e = clamp(0.66 - 0.014 * -b.vy, 0.38, 0.66);
      b.vy = -b.vy * e;
      if (b.vy < 0.7) b.vy = 0;
      b.vx *= 0.8; b.vz *= 0.8;           // atrito do quique
      b.sx *= .5; b.sy *= .6; b.sz *= .5;
      b.slideTo = 0;
    }
  }
  if (goals && (b.x > FX - 1 || b.x < -FX + 1)) goalCollide(b, h);
}

function bounceOff(b, nx, ny, nz, e) {
  const vn = b.vx * nx + b.vy * ny + b.vz * nz;
  if (vn >= 0) return 0;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.vz -= (1 + e) * vn * nz;
  return -vn;
}

// Traves (cilindros), travessão e caixa da rede
const RINC = .9, VEL = { x: 'vx', y: 'vy', z: 'vz' };   // RINC: o fundo da rede é inclinado, mais perto da trave no alto
/* Rede por dentro. A folga da malha quase não segura no começo; quanto mais o bolso abre, mais as cordas puxam. Perto da trave
 * e do chão a rede está presa e cede menos. Enquanto toca o pano, a bola escorrega por ele: cai com o próprio peso. */
function rede(b, e, s, lim, max, h) {
  const v = VEL[e], p = b[e] * s - lim; if (p <= 0) return;
  const borda = e === 'x' ? Math.min(GH - Math.abs(b.z), b.y + .35) : e === 'z' ? Math.min(b.y + .35, GBAR - b.y + .2) : GH - Math.abs(b.z), m = max * (.45 + .55 * clamp(borda / 1.1, 0, 1)), q = p / m;
  const fora = b[v] * s > 0, k = Math.exp(-(fora ? 3 + 13 * q : 20) * h), a = Math.exp(-(1.2 + 3 * q) * h);
  b[v] = b[v] * k - s * (14 * q + 300 * q * q * q) * h;
  for (const o in VEL) if (o !== e) b[VEL[o]] *= o === 'y' && b.vy < 0 ? Math.exp(-.8 * h) : a;
  if (p > m) { b[e] = s * (lim + m); if (fora) b[v] *= Math.exp(-60 * h); }
}
function goalCollide(b, h) {
  const s = b.x > 0 ? 1 : -1, ax = b.x * s;
  const rr = R + POST;
  if (!b.inGoal) {
    for (let k = -1; k <= 1; k += 2) {
      const dx = b.x - s * FX, dz = b.z - k * (GH + POST), d = hyp(dx, dz);
      if (d < rr && b.y < GBAR + POST && d > 1e-6) {
        const hit = bounceOff(b, dx / d, 0, dz / d, 0.62);
        b.x = s * FX + dx / d * rr; b.z = k * (GH + POST) + dz / d * rr;
        if (hit > 1.5) b.hitPost = hit;
      }
    }
    const dx = b.x - s * FX, dy = b.y - (GBAR + POST), d = hyp(dx, dy);
    if (d < rr && Math.abs(b.z) < GH + POST && d > 1e-6) {
      const hit = bounceOff(b, dx / d, dy / d, 0, 0.62);
      b.x = s * FX + dx / d * rr; b.y = GBAR + POST + dy / d * rr;
      if (hit > 1.5) b.hitPost = hit;
    }
  }
  const px = b.px * s;
  if (!b.inGoal && ax > FX && px <= FX + 0.02 && Math.abs(b.z) < GH && b.y < GBAR) b.inGoal = s;
  if (b.inGoal) {
    // dentro da rede: a malha estica, freia a bola e devolve devagar; depois ela escorre pelo pano até o gramado
    rede(b, 'x', s, FX + NET - RINC * clamp(b.y / GBAR, 0, 1) - R, 1.15, h);
    rede(b, 'z', Math.sign(b.z) || 1, GH - R, .7, h);
    rede(b, 'y', 1, GBAR - R, .5, h);
    if (ax < FX + R && b.vx * s < 0) { b.x = s * (FX + R); b.vx *= -0.1; }
  } else if (ax > FX + R && ax < FX + NET && Math.abs(b.z) < GH + R && b.y < GBAR + R) {
    // rede por fora
    const oz = GH + R - Math.abs(b.z), oy = GBAR + R - b.y, ox = FX + NET - ax;
    if (oy < oz && oy < ox) { b.y = GBAR + R; if (b.vy < 0) b.vy *= -0.2; b.vx *= .9; b.vz *= .9; }
    else if (oz < ox) { const k = Math.sign(b.z); b.z = k * (GH + R); if (b.vz * k < 0) b.vz *= -0.15; b.vx *= .9; }
    else { b.x = s * (FX + NET); if (b.vx * s < 0) b.vx *= -0.15; }
  }
}

/* ---------- Previsão da trajetória (compartilhada por toda a IA) ---------- */
const PN = 120, PH = 1 / 30;         // 4 s de previsão
const tmpB = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, sz: 0, slideTo: 0, px: 0 };
function predict(m) {
  const b = m.ball, q = tmpB, P = m.pred;
  q.x = b.x; q.y = b.y; q.z = b.z; q.vx = b.vx; q.vy = b.vy; q.vz = b.vz;
  q.sx = b.sx; q.sy = b.sy; q.sz = b.sz; q.slideTo = b.slideTo;
  for (let i = 0; i < PN; i++) {
    P.x[i] = q.x; P.y[i] = q.y; P.z[i] = q.z;
    ballStep(q, PH / 2, false); ballStep(q, PH / 2, false);
  }
  P.t = m.t; P.dirty = false;
}
const predIdx = (m, dt) => clamp(Math.round((m.t - m.pred.t + dt) / PH), 0, PN - 1);

// Primeiro ponto da trajetória que p alcança a tempo
const icpt = { t: 0, x: 0, y: 0, z: 0, ok: false };
function intercept(m, p, react, maxY) {
  const P = m.pred, i0 = predIdx(m, 0), v = p.vtop * 0.92;
  const px = p.x + p.vx * 0.22, pz = p.z + p.vz * 0.22;
  let i = i0;
  icpt.ok = false;
  for (; i < PN; i += 2) {
    if (P.y[i] > maxY) continue;
    if (Math.abs(P.x[i]) > FX + 0.5 || Math.abs(P.z[i]) > FZ + 0.5) break;
    const t = (i - i0) * PH, d = hyp(P.x[i] - px, P.z[i] - pz);
    if (react + Math.max(0, d - 0.55) / v <= t + 0.02) { icpt.ok = true; break; }
  }
  if (!icpt.ok) {
    i = Math.min(i, PN - 1);
    while (i > i0 && (Math.abs(P.x[i]) > FX || Math.abs(P.z[i]) > FZ)) i--;
  }
  icpt.x = P.x[i]; icpt.y = P.y[i]; icpt.z = P.z[i];
  icpt.t = icpt.ok ? (i - i0) * PH : react + Math.max(0, hyp(P.x[i] - px, P.z[i] - pz) - .55) / v + .3;
  return icpt;
}

// Quem espera o passe prefere o ponto em que chega com folga; senão, o primeiro possível
const meet = (m, p, react, maxY) => { const it = intercept(m, p, react + .16, maxY); return it.ok ? it : intercept(m, p, react, maxY); };

/* ---------- Ponto futuro ----------
 * Quem passa e quem recebe combinam o mesmo encontro: wish() diz para onde o companheiro quer ir, runTo() quanto ele anda
 * até lá (já acelerando), passSpot() escolhe entre o pé e a corrida e runMeet() acha onde encontrar a bola sem parar. */
const wsh = [0, 0];
function wish(m, q) {
  const s = hyp(q.vx, q.vz);
  let x = 0, z = 0;
  if (q === userOn(m)) {
    const i = m.input, l = i ? hyp(i.mx, i.mz) : 0;
    if (l > .25) { const v = q.vtop * (i.sprint && q.stam > .02 ? 1 : JOG); x = i.mx * v; z = i.mz * v; } else { x = q.vx * .35; z = q.vz * .35; }
  } else if (s > .8 || q.run) { // parado e sem corrida marcada: passe no pé
    const dx = q.tx - q.x, dz = q.tz - q.z, l = hyp(dx, dz);
    if (l > 1.2) { const v = Math.min(q.ts, q.vtop, l * 1.1), k = .72; x = lerp(q.vx, dx / l * v, k); z = lerp(q.vz, dz / l * v, k); } else { x = q.vx * .3; z = q.vz * .3; }
  }
  wsh[0] = x; wsh[1] = z;
  return wsh;
}
const runTo = (v0, v, t) => v * t - (v - v0) * .42 * (1 - Math.exp(-t / .42));       // distância em t, saindo de v0 até v
// Percorre o passe rasteiro com o mesmo cálculo que os adversários usam para cortar: 0..1, chance de q chegar antes deles
const SW = 1.1;
function sweep(m, team, q, ux, uz, D, v) {
  const b = m.ball, O = m.tm[1 - team], re = Math.max(.16, O.lv.react), n = Math.min(44, Math.ceil((D + 5) / SW));
  let to = 9, tq = 9, tD = 0;
  for (let i = 1; i <= n; i++) {
    const s = i * SW, x = b.x + ux * s, z = b.z + uz * s, t = groundTime(s, v);
    if (s <= D + SW) tD = t;
    if (Math.abs(x) > FX || Math.abs(z) > FZ) break;
    if (tq > 8 && Math.max(0, hyp(x - q.x - q.vx * .22, z - q.z - q.vz * .22) - .5) / (q.vtop * .95) <= t) tq = t;
    if (to > 8) for (const o of O.on) if (t < re + .1 && hyp(x - o.x - o.vx * t, z - o.z - o.vz * t) < .5 || re + Math.max(0, hyp(x - o.x - o.vx * .22, z - o.z - o.vz * .22) - .55) / (o.vtop * .92) <= t) { to = t; break; }
    if (to < 8 && tq < 8) break;
  }
  if (tq > 8) return .02;
  return .5 * sig((to - tq - .22) * 9) + .5 * sig((to - Math.max(tD, tq) - .02) * 9);
}
// Melhor passe rasteiro para q: {x, z, v, t, safe, val, wx, wz}; safe escolhe o ponto, val é a chance real usada na decisão.
//  arr multiplica a chegada; w = intenção já conhecida
function passSpot(m, team, q, arr, w, cw) {
  const b = m.ball, [wx, wz] = w || wish(m, q), wl = hyp(wx, wz), n = wl > 1 ? 4 : 1;
  let best = null;
  if (!cw) cw = q === userOn(m) && wl > 4 ? .3 : .16;           // o usuário já correndo: de preferência na frente dele
  for (let i = 0; i < n; i++) {
    const c = i / 3;                                            // 0 = no pé, 1 = corrida inteira
    let x = q.x, z = q.z, D = 2, v = 8, t = .2;
    for (let j = 0; j < 4; j++) {
      D = Math.max(2, hyp(x - b.x, z - b.z)); v = Math.min(PASS_MAX, groundSpeed(D, passArr(D) * arr)); t = groundTime(D, v);
      x = q.x + runTo(q.vx, wx * c, t); z = q.z + runTo(q.vz, wz * c, t);
      if (wl > 1) { x += wx / wl * .45 * c; z += wz / wl * .45 * c; }          // um pouco à frente do pé
    }
    let o = null, od = 2.6;                                     // marcador colado: a bola vai para o lado de fora
    for (const e of m.tm[1 - team].on) { const d = hyp(e.x + e.vx * t * .7 - x, e.z + e.vz * t * .7 - z); if (d < od) { od = d; o = e; } }
    if (o) { const k = (2.6 - od) * .3 / (od || 1); x += (x - o.x - o.vx * t * .7) * k; z += (z - o.z - o.vz * t * .7) * k; }
    if (Math.abs(x) > FX - 1.2 || Math.abs(z) > FZ - 1.2) { if (i) continue; x = clamp(x, -FX + 1.2, FX - 1.2); z = clamp(z, -FZ + 1.2, FZ - 1.2); }
    const lane = laneSafety(m, team, b.x, b.z, x, z, v), sw = sweep(m, team, q, (x - b.x) / D, (z - b.z) / D, D, v), safe = lane * (.4 + .6 * sw), s = safe + c * cw;
    if (!best || s > best.s) best = { x, z, v, t, safe, val: lane * (.72 + .28 * sw), s, D, wx: wx * c, wz: wz * c };
  }
  return best;
}
// Encontro com a bola que menos muda a corrida desejada (wx,wz), antes de o adversário chegar nela
const mt = { x: 0, z: 0, t: 0, c: 9, ok: false };
function runMeet(m, p, wx, wz, maxY) {
  const P = m.pred, i0 = predIdx(m, 0), O = m.tm[1 - p.team], tf = O.chase ? O.cutT - (m.t - (O.chaseAt || m.t)) : 9;
  mt.ok = false; mt.c = 99;
  for (let i = i0 + 1; i < PN; i += 2) {
    if (P.y[i] > maxY) continue;
    if (Math.abs(P.x[i]) > FX - .2 || Math.abs(P.z[i]) > FZ - .2) break;
    const t = (i - i0) * PH, dx = P.x[i] - p.x, dz = P.z[i] - p.z, d = hyp(P.x[i] - p.x - p.vx * .2, P.z[i] - p.z - p.vz * .2);
    if (Math.max(0, d - .5) / (p.vtop * .95) > t) continue;
    const e = hyp(dx / t - wx, dz / t - wz) / p.vtop, c = e + t * .05 + (t > tf - .15 ? .5 + (t - tf + .15) * 2 : 0);
    if (c < mt.c) { mt.c = c; mt.x = P.x[i]; mt.z = P.z[i]; mt.t = t; mt.e = e; mt.ok = true; }
  }
  return mt;
}

/* ---------- Solução balística ---------- */
// Voo livre (sem chão): devolve y e desvio lateral ao cobrir a distância D
const fl = { y: 0, lat: 0, t: 0 };
function flight(v, el, sy, sb, D) { // sy = efeito lateral, sb = backspin(+)/topspin(-)
  const h = 1 / 60;
  let x = 0, y = 0, z = 0, vx = v * Math.cos(el), vy = v * Math.sin(el), vz = 0, t = 0;
  while (x < D && t < 5) {
    const s = Math.sqrt(vx * vx + vy * vy + vz * vz), d = K_DRAG * s;
    const ax = -d * vx + K_MAG * (sy * vz - sb * vy), ay = -d * vy + K_MAG * sb * vx - G, az = -d * vz - K_MAG * sy * vx;
    vx += ax * h; vy += ay * h; vz += az * h;
    x += vx * h; y += vy * h; z += vz * h; t += h;
    if (vx < 1) break;
  }
  const over = vx > .1 ? (x - D) / vx : 0;
  fl.y = y - vy * over; fl.lat = z - vz * over; fl.t = t; fl.short = x < D;
  return fl;
}
// Mira: velocidade escalar fixa, acha elevação e azimute para passar em (tx,ty,tz)
function aimAt(b, tx, ty, tz, v, curl, back) {
  const dx = tx - b.x, dz = tz - b.z, D = Math.max(1, hyp(dx, dz));
  let el = Math.atan2(ty - b.y, D), az = Math.atan2(dz, dx);
  const az0 = az;
  for (let i = 0; i < 6; i++) {
    flight(v, el, curl, back, D);
    el = clamp(el + Math.atan2(ty - b.y - fl.y, D), -0.3, 0.9);
    az = az0 - Math.atan2(fl.lat, D);
  }
  return { az, el, t: fl.t };
}
// Lançamento: elevação fixa, acha a velocidade para cair em D a altura ty
function lobSpeed(D, el, ty, curl, back) {
  let v = Math.sqrt(G * D / Math.max(.2, Math.sin(2 * el))) * 1.08;
  for (let i = 0; i < 7; i++) {
    flight(v, el, curl, back, D);
    const err = fl.short ? -D * .3 : fl.y - ty;
    v = clamp(v * (1 - clamp(err / (D * Math.tan(el) * 2 + 1), -.3, .3)), 6, 36);
    if (Math.abs(err) < .12) break;
  }
  return v;
}
// Passe rasteiro: velocidade inicial para chegar em D com vArr, e o tempo para rolar s (solução exata de a = ROLL + K v²)
const V2R = ROLL / K_DRAG, VR = Math.sqrt(V2R), TR = 1 / Math.sqrt(ROLL * K_DRAG);
const groundSpeed = (D, vArr) => Math.sqrt((vArr * vArr + V2R) * Math.exp(2 * K_DRAG * D) - V2R);
const groundTime = (s, v0) => { const v = Math.sqrt(Math.max(.5, (v0 * v0 + V2R) * Math.exp(-2 * K_DRAG * s) - V2R)); return (Math.atan(v0 / VR) - Math.atan(v / VR)) * TR; };
// Ritmo do passe (m/s): chegada no pé, chegada no espaço vazio, teto na saída; ângulos e velocidade média do lançamento
const passArr = D => Math.min(10.8, 6.6 + D * .24), THRU_ARR = 7.4, MEU = 1.12, PASS_MAX = 30, LOB_EL = .46, CHIP_EL = .64, CROSS_EL = .36;
const lobTime = D => .35 + D / 21;
const passArrK = w => (w == null ? 1 : .97 + w * .36);         // segurar só soma: nunca sai mais fraco que o toque rápido
const passRun = w => (w == null ? 0 : lerp(.05, .45, w));       // fraco prefere o pé, forte prefere a corrida
const PASS_D = w => 6 + w * 32, LOB_D = w => 12 + w * 46;       // distância pedida pela força do botão (0..1)

/* =====================================================================================
 * CRIAÇÃO DA PARTIDA
 * ===================================================================================== */
const newStats = () => ({ shots: 0, sot: 0, passes: 0, passOk: 0, possT: 0, tackles: 0, corners: 0, fouls: 0, offsides: 0, yellow: 0, red: 0 });
const newPS = () => ({ goals: 0, assists: 0, shots: 0, sot: 0, passes: 0, passOk: 0, tackles: 0, intercepts: 0, cuts: 0, key: 0, dribbles: 0, saves: 0, yellow: 0, red: 0, fouls: 0, lost: 0, minIn: 0, minOut: null });

function makePlayer(m, ref, ti, slotDef, slot) {
  const pos = slotDef ? slotDef[0] : ref.pos;
  const a = ref.attrs;
  return {
    ref, team: ti, slot, pos, line: LINE[pos] || 'M', f: slotDef ? slotDef[1] : .5, g: slotDef ? slotDef[2] : .5,
    x: 0, z: 0, vx: 0, vz: 0, fx: ti ? -1 : 1, fz: 0, onPitch: true, isUser: false,
    energy: clamp(ref.energy == null ? 100 : ref.energy, 40, 100), stam: 1, act: null, hasBall: false, card: null,
    a: { pace: a.pace / 100, shoot: a.shoot / 100, pass: a.pass / 100, dribble: a.dribble / 100, defend: a.defend / 100, physical: a.physical / 100 },
    height: ref.height || 180, gph: 0, psi: null, tA: 0, bd: null, lt: 0, lx: 0, lz: 0, vbase: vmaxOf(a), vtop: vmaxOf(a),
    tx: 0, tz: 0, ts: 4, face: null,           // destino da IA, velocidade desejada, ponto para olhar
    kick: null, tk: null, dive: null, run: null, sup: null, stun: 0, kickCd: 0, touchCd: 0, tackleCd: 0,
    thinkT: 0, posT: m.rng() * .4, holdT: 0, wx: 0, wz: 0, wsp: false, mark: null, rating: 6, why: {}, st: newPS(), touchT: -9
  };
}

function createMatch(home, away, opts = {}) {
  const m = {
    t: 0, minute: 0, clock: "0'", half: 1, halfDur: opts.halfDur || 300, clk: 0, added: 0, addSec: 0, lostT: 0,
    phase: 'kickoff', pt: 1.6, restart: null, live: !!opts.live, userTeam: opts.userTeam == null ? 0 : opts.userTeam,
    difficulty: clamp(opts.difficulty == null ? 2 : opts.difficulty | 0, 0, 4), rng: makeRng(opts.seed),
    score: [0, 0], stats: [newStats(), newStats()], teams: [home, away], players: [], log: [], finished: false,
    ball: { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, sz: 0, px: 0, owner: null, held: false,
      last: null, lastTouchTeam: 0, prevLast: null, kick: null, target: null, shot: null, slideTo: 0, inGoal: 0, hitPost: 0, off: null },
    pred: { x: new Float32Array(PN), y: new Float32Array(PN), z: new Float32Array(PN), t: 0, dirty: true },
    tm: [], poss: 0, pass: null, cut: 0, callT: 0, passHint: null, subsOn: opts.subs !== false,
    userSubIn: opts.userSubIn == null ? null : opts.userSubIn, userOut: false,
    userPlayer: null, userRating: 6, userFeedback: [], input: null, uq: null, kickoffTeam: 0, goalInfo: null, stuckT: 0
  };
  m.tempo = clamp(Math.sqrt(300 / m.halfDur), .7, 1.5);         // partidas curtas são um pouco mais diretas
  m.rateK = clamp(Math.sqrt(300 / m.halfDur), .6, 1.7);         // peso das ações na nota
  for (let ti = 0; ti < 2; ti++) {
    const spec = m.teams[ti], form = FORMS[spec.formation] || FORMS['4-3-3'];
    m.tm.push({ dir: ti ? -1 : 1, press: null, cover: null, chase: null, offU: 0, lineU: -30, subs: 0, usedBench: new Set(), nextSub: 55 + m.rng() * 8, lv: null, on: [] });
    spec.lineup.slice(0, 11).forEach((ref, i) => {
      if (!i) { let q = 7; for (const c of String(spec.name || '')) q = (q * 31 + c.charCodeAt(0)) >>> 0; const f = k => ((q >>> k) & 255) / 255; m.tm[ti].sty = { corre: .8 + f(0) * .5, linha: f(5) * 5 - 2.5, risco: f(11) * .1 - .05 }; }      // cada clube tem um jeito: corridas, altura da linha e passe direto ou seguro
      const p = makePlayer(m, ref, ti, form[i], i);
      if (ref.isUser && ti === m.userTeam) { p.isUser = true; m.userPlayer = p; }
      m.players.push(p);
    });
  }
  if (!m.userPlayer) {
    const ref = (m.teams[m.userTeam].bench || []).find(r => r.isUser);
    if (ref) {
      const p = makePlayer(m, ref, m.userTeam, null, -1);
      p.isUser = true; p.onPitch = false; p.x = 0; p.z = -FZ - 3; p.st.minIn = null;
      m.userPlayer = p; m.players.push(p);
    }
  }
  refreshLevels(m);
  setKickoff(m, 0);
  return m;
}

function refreshLevels(m) {
  const L = LEVELS[m.difficulty], k = m.live ? L.mates : 0;
  const ours = { react: BASE.react, err: BASE.err * (1 - k * .3), press: BASE.press * (1 + k * .15), gk: BASE.gk * (1 + k * .15), think: BASE.think, pace: 1 + k * .02, prot: 0 };
  for (let ti = 0; ti < 2; ti++) m.tm[ti].lv = !m.live ? BASE : ti !== m.userTeam ? L : ours;
  m.assist = LEVELS[m.difficulty].assist;
  for (const T of m.tm) T.on = m.players.filter(p => p.onPitch && m.tm[p.team] === T);
}

const userOn = m => (m.live && m.userPlayer && m.userPlayer.onPitch ? m.userPlayer : null);
const keeperOf = (m, ti) => { const l = m.tm[ti].on; for (const p of l) if (p.line === 'G') return p; return l[0]; };

function ev(m, type, p, extra) {
  const e = { type, minute: Math.floor(m.minute), team: p ? p.team : -1, name: p ? p.ref.name : '', id: p ? p.ref.id : null, t: m.t, x: m.ball.x, z: m.ball.z };
  if (extra) Object.assign(e, extra);
  m.log.push(e);
  return e;
}

/* ---------- Notas ---------- */
function rate(m, p, delta, text, key) {
  if (!p) return;
  const big = Math.abs(delta) >= .35;
  key = key || RT.keyOf(text);                                 // peso do lance para a posição: js/rating.js
  const d = RT.soft(p.rating, delta * (big ? 1 : m.rateK) * RT.weight(p.pos, key) * RT.cal('live', p.pos).gain);
  RT.note(p.why, key, d);
  p.rating = clamp(p.rating + d, 3, 10);
  if (p === m.userPlayer) {
    m.userRating = p.rating;
    if (text) { m.userFeedback.push({ text, delta: Math.round(d * 100) / 100, t: m.t }); if (m.userFeedback.length > 6) m.userFeedback.shift(); }
  }
}

/* =====================================================================================
 * TOQUES NA BOLA
 * ===================================================================================== */
function touched(m, p, kick) {
  const b = m.ball;
  if (b.last !== p) { b.prevLast = b.last; b.last = p; }
  b.lastTouchTeam = p.team; p.touchT = m.t; m.pred.dirty = true;
  b.hitPost = 0;
  if (!kick) {
    if (b.kick && b.kick.p !== p) b.kick.p.kickCd = Math.min(b.kick.p.kickCd, .1);      // a bola voltou de outro corpo: quem chutou já pode disputar o rebote
    b.kick = null; m.aiT = 0;                                                            // todos releem o lance no próximo passo
  }
}

// Um passe em andamento terminou nos pés (ou cabeça) de p
function resolvePass(m, p) {
  const ps = m.pass;
  if (!ps || p === ps.from) return;
  m.pass = null;
  const f = ps.from;
  if (p.team === ps.team) {
    f.st.passOk++; m.stats[ps.team].passOk++;
    const d = m.tm[p.team].dir, gain = d * (p.x - ps.x);
    const key = xG(d * p.x, d * p.z) > .1 && gain > 4;
    if (key) f.st.key++;
    rate(m, f, key ? .2 : gain > 12 ? .08 : .035, key ? 'Passe decisivo' : gain > 12 ? 'Bom passe para a frente' : 'Passe certo');
    p.gotFrom = f; p.gotT = m.t;
    if (p.isUser && nearestOpp(m, p) > 4) rate(m, p, .03, 'Boa movimentação');
  } else {
    rate(m, f, -.07, 'Passe errado');
    const cut = m.tm[p.team].dir * p.x < -FX + 20; if (cut) p.st.cuts++; else p.st.intercepts++;
    p.icT = m.t; rate(m, p, cut ? .1 : .08, cut ? 'Corte' : 'Interceptação');
  }
}
function losePass(m) { if (m.pass) { rate(m, m.pass.from, -.07, 'Passe errado'); m.pass = null; } }

function setOwner(m, p) {
  const b = m.ball, o = b.owner;
  if (o === p) return;
  if (o) { o.hasBall = false; if (o.kick && !o.kick.done) o.kick.done = true; }
  b.owner = p;
  if (p) {
    p.hasBall = true; p.holdT = 0; p.thinkT = m.tm[p.team].lv.think * (.6 + m.rng() * .6) + (.14 + m.rng() * .72) * (1 - pressure(m, p) * .8);
    p.gotAt = m.t; p.run = null; p.tq = p.tu = null; p.busca = false; b.target = null; b.shot = null; m.poss = p.team; p.touchCd = .1;
  }
}

// Impedimento: se quem toca estava adiantado no momento do passe
function offsideTouch(m, p) {
  const b = m.ball;
  if (b.off && b.off.team === p.team && b.off.list.indexOf(p) >= 0) {
    m.stats[p.team].offsides++;
    ev(m, 'offside', p, { text: `Impedimento de ${p.ref.name}` });
    if (p.isUser) rate(m, p, -.1, 'Impedido');
    m.pass = null;
    startRestart(m, 'freekick', 1 - p.team, p.x, p.z, { offside: true });
    return true;
  }
  if (b.off && b.last !== p) b.off = null;
  return false;
}

// Ajuda no alto: bola aérea que um companheiro mandou para o usuário tem um piso, para o cruzamento não virar loteria nos níveis altos
const ajuda = (m, p) => { const k = m.ball.kick; return k && k.team === p.team && k.p !== p && (k.kind === 'cross' || k.kind === 'lob') ? Math.max(m.assist, .7) : m.assist; };
// Domínio (primeiro toque). A dificuldade depende da velocidade relativa, da altura e do atributo.
function firstTouch(m, p, wantX, wantZ) {
  const b = m.ball;
  if (offsideTouch(m, p)) return;
  const wasOwner = b.owner, opp = b.lastTouchTeam !== p.team;
  const vr = Math.sqrt((b.vx - p.vx) ** 2 + (b.vz - p.vz) ** 2 + (b.vy * .7) ** 2);
  const sk = p.a.dribble * .6 + p.a.pass * .4;
  let hard = vr / (14 + sk * 16) + Math.max(0, vr - 22) * .035 + (b.y > .45 ? .22 : 0) + (opp ? .15 : 0) + pressure(m, p) * .12;
  // corpo: de costas ou girando para o lado contrário é difícil; meio de lado (aberto) é o ideal
  const bv = hyp(b.vx, b.vz), wl = hyp(wantX, wantZ), cf = bv > 2 ? -(b.vx * p.fx + b.vz * p.fz) / bv : 1, gira = wl > .3 ? clamp(-(p.fx * wantX + p.fz * wantZ) / wl, 0, 1) : 0;
  p.corpo = cf; hard += clamp(.15 - cf, 0, 1) * .26 * (1.25 - sk) + gira * .16 * (1.25 - sk) - (cf > .15 && cf < .85 ? .05 : 0);
  if (userOn(m) === p) hard -= .06 + ajuda(m, p) * .22;
  const D = p.dom && p.dom.go ? p.dom : null;                  // domínio preparado: peito, coxa ou pé alto
  if (D) hard -= .16 + sk * .06;
  const loose = Math.max(0, hard - .42) * (.55 + m.rng() * .9) * m.tm[p.team].lv.err;
  resolvePass(m, p);
  if (wasOwner && wasOwner.team !== p.team) {
    wasOwner.kickCd = .45; p.touchCd = .1;                    // quem perdeu precisa se recompor antes de disputar de novo
    wasOwner.st.lost++; rate(m, wasOwner, -.08, 'Perdeu a bola'); rate(m, p, .06, 'Roubada de bola'); }
  touched(m, p);
  b.shot = null;
  let dx = wantX, dz = wantZ;
  if (!dx && !dz) { dx = p.fx * .4; dz = p.fz * .4; }
  const sp = Math.min(hyp(p.vx, p.vz), 6);
  const el0 = hyp(dx, dz), bate = clamp(vr / 22, 0, 1) * (1 - .6 * clamp(-cf, 0, 1)), ang = Math.atan2(dz / (el0 || 1) + p.fz * (.5 + bate), dx / (el0 || 1) + p.fx * (.5 + bate)) + gauss(m) * .5, esc = loose * (3 + vr * .34);      // o domínio errado escapa à frente do pé, não para um lado qualquer
  b.vx = p.vx * .55 + dx * (1.2 + sp * .45) + Math.cos(ang) * esc;
  b.vz = p.vz * .55 + dz * (1.2 + sp * .45) + Math.sin(ang) * esc;
  b.vy = b.y > .5 ? Math.min(0, b.vy * .15) : 0;
  b.sx = b.sy = b.sz = 0; b.slideTo = Math.max(.3, sp * .8);
  if (D) { // a bola morre no corpo e desce à frente dele, já saindo para onde ele quer
    const o = D.name === 'peito' ? 1.35 : D.name === 'coxa' ? .85 : .1, bad = esc > 3.2;
    const ex = D.bx + p.x - D.x - b.x, ey = D.y - b.y, ez = D.bz + p.z - D.z - b.z, q = Math.min(1, (vr * DT * 1.2 + .01) / (Math.sqrt(ex * ex + ey * ey + ez * ez) || 1));
    b.x += ex * q; b.y += ey * q; b.z += ez * q;                    // encosta no ponto exato, sem andar mais do que ela andaria num passo
    b.vx = p.vx * .85 + D.cx * o + dx * (.7 + sp * .3) + Math.cos(ang) * esc * .8; b.vz = p.vz * .85 + D.cz * o + dz * (.7 + sp * .3) + Math.sin(ang) * esc * .8;
    b.vy = bad ? 1.4 : D.name === 'peito' ? -.35 : D.name === 'coxa' ? .55 : -.5;
    b.slideTo = 0; p.dom = null;
  } else { if (!p.act || DOM[p.act.name]) { if (!p.act || p.act.t > p.act.dur * .6) footAct(m, p); p.act.t = Math.max(p.act.t, DOM[p.act.name].at); }
    // bola um pouco fora do pé: o corpo entra nela, em vez de ela vir grudar no pé
    const ex = b.x - p.x, ez = b.z - p.z, e = hyp(ex, ez), g = e - .46;
    if (g > .05 && p.line !== 'G') { const q = Math.min(3.6, g / .12) / e; p.lx = ex * q; p.lz = ez * q; p.lt = .12; }
  }
  if (esc > 3.2) { setOwner(m, null); p.kickCd = .22; m.poss = p.team; if (p.isUser) rate(m, p, -.04, 'Domínio ruim'); }
  else { setOwner(m, p); if (D) p.thinkT = Math.max(p.thinkT, .42); }     // deixa a bola descer antes de decidir
}

/* Prepara o corpo para receber: abre de lado entre a bola e a saída; com marcador colado, fica de costas para ele e protege.
 * (ex, ez) = para onde quer sair. Só gira o tronco: quem corre rápido mantém a linha da corrida. */
function abreCorpo(m, p, ex, ez, h) {
  const b = m.ball, dx = b.x - p.x, dz = b.z - p.z, l = hyp(dx, dz) || 1, el = hyp(ex, ez) || 1, v = hyp(p.vx, p.vz);
  let mk = null, md = 1.9; for (const q of m.tm[1 - p.team].on) { const d = hyp(q.x - p.x, q.z - p.z); if (d < md && q.line !== 'G') { md = d; mk = q; } }
  let fx = dx / l, fz = dz / l;
  if (mk) { fx += (p.x - mk.x) / (md || 1) * .7; fz += (p.z - mk.z) / (md || 1) * .7; }      // corpo entre o marcador e a bola
  else { const k = .35 + (p.a.dribble * .5 + p.a.pass * .5) * .75; fx += ex / el * k; fz += ez / el * k; }
  if (v > 3) { fx += p.vx / v * (v - 3) * .45; fz += p.vz / v * (v - 3) * .45; }
  turnBody(p, fx, fz, 11, h);
}
// Desvio involuntário no corpo
function deflect(m, p, e) {
  const b = m.ball;
  let nx = b.x - p.x, nz = b.z - p.z;
  const d = hyp(nx, nz) || 1; nx /= d; nz /= d;
  const v0 = hyp(b.vx, b.vz);
  // normal: mistura do contato com a direção contrária à bola
  nx = nx * .6 - b.vx / (v0 || 1) * .4; nz = nz * .6 - b.vz / (v0 || 1) * .4;
  const l = hyp(nx, nz) || 1;
  bounceOff(b, nx / l, 0, nz / l, e);
  const am = b.shot ? .72 : .6; b.vx = b.vx * am + p.vx * .25; b.vz = b.vz * am + p.vz * .25;
  b.vy = Math.min(4.2, b.vy * .4 + (b.y < .5 ? .25 + m.rng() * .75 : m.rng()) * v0 * .085);      // na perna ela sobe um pouco; no corpo ela cai perto
  b.sx = b.sy = b.sz = 0; b.slideTo = 0;
  if (b.owner && b.owner !== p) setOwner(m, null);
  losePass(m);
  const wasShot = b.shot;
  b.shot = null; b.devT = m.t; touched(m, p); p.kickCd = .3; b.target = null; b.off = null;
  return wasShot;
}

/* =====================================================================================
 * AVALIAÇÕES (chance de gol, pressão, risco de passe)
 * ===================================================================================== */
function xG(u, w) {
  const x = Math.max(.6, FX - u), q = x * x + w * w;
  const ang = Math.atan2(7.32 * x, Math.max(.1, q - GH * GH));
  return sig(-3.25 + 4.2 * Math.max(0, ang < 0 ? ang + Math.PI : ang) - .032 * Math.sqrt(q));
}
// Valor de ter a bola em (u,w): território + ameaça
const valueAt = (u, w) => .01 + .075 * Math.pow(clamp((u + FX) / 105, 0, 1), 1.6) + (u > 8 ? .55 * xG(u, w) : 0);

function nearestOpp(m, p) {
  let best = 99;
  for (const q of m.tm[1 - p.team].on) { const d = hyp(q.x - p.x, q.z - p.z); if (d < best) best = d; }
  return best;
}
const pressure = (m, p) => clamp((4.2 - nearestOpp(m, p)) / 3.2, 0, 1);

function spaceAt(m, team, x, z) { // distância do adversário mais próximo de um ponto
  let best = 99;
  for (const q of m.tm[1 - team].on) { const d = hyp(q.x + q.vx * .3 - x, q.z + q.vz * .3 - z); if (d < best) best = d; }
  return best;
}

// Chance (0..1) de um passe rasteiro de A a B não ser cortado
function laneSafety(m, team, ax, az, bx, bz, v0) {
  const dx = bx - ax, dz = bz - az, D = hyp(dx, dz) || 1, ux = dx / D, uz = dz / D;
  let s = 1;
  for (const q of m.tm[1 - team].on) {
    const rx = q.x - ax, rz = q.z - az;
    const along = rx * ux + rz * uz;
    if (along < .3 || along > D + 2) continue;
    const perp = Math.abs(rx * uz - rz * ux);
    if (perp > 11) continue;
    const t = groundTime(Math.min(along, D), v0);
    const cover = .65 + Math.max(0, t - .34) * (q.line === 'G' ? 3.5 : 5.5);
    s *= 1 - sig((cover - perp) * 2.1) * .93;
  }
  return s;
}
function lobSafety(m, team, x, z, t, from) {
  let s = 1;
  for (const q of m.tm[1 - team].on) {
    const d = hyp(q.x + q.vx * .3 - x, q.z + q.vz * .3 - z) - Math.max(0, t - .45) * 4.8;
    s *= 1 - sig((1.6 - d) * 1.3) * (q.line === 'G' ? .8 : .5);
  }
  return s;
}

/* =====================================================================================
 * AÇÕES COM A BOLA
 * ===================================================================================== */
const ACT = { pass: [.36, .4], through: [.36, .4], shoot: [.56, .45], lob: [.5, .45], header: [.6, .45], bicicleta: [2.15, .1861], peixinho: [2, .15], throwin: [.7, .55], gkmao: [.85, .6] };
const contactTime = k => ACT[k][0] * ACT[k][1];
// Com que pé bater: o lado em que a bola está manda. Só com ela no meio do corpo contam o rumo do chute, o marcador colado (bate com
// o pé de longe dele) e a preferência pelo pé bom. Ninguém dá a volta na bola para usar o outro pé. 1 direito, -1 esquerdo
function peDaBola(m, p, k) {
  const b = m.ball, bom = footOf(p), t = b.owner === p ? .06 : k.tc, x = b.x + (b.vx - p.vx) * t - p.x, z = b.z + (b.vz - p.vz) * t - p.z, lado = clamp(-x * p.fz + z * p.fx, -.6, .6);
  const d = kickDir(m, p, k), g = d ? clamp(Math.atan2(p.fx * d[1] - p.fz * d[0], p.fx * d[0] + p.fz * d[1]), -1.5, 1.5) : 0; let mk = 0, md = 1.5;
  for (const q of m.tm[1 - p.team].on) { const ex = q.x - p.x, ez = q.z - p.z, e = hyp(ex, ez); if (e < md) { md = e; mk = (-ex * p.fz + ez * p.fx) / (e || 1); } }
  return bom * (lado - .09 * Math.sin(g) - .04 * mk) + .05 >= 0 ? bom : -bom;
}
const ruim = k => k.pe && k.ruim;

// Inicia passe/chute/etc. A bola sai no instante de contato (executeKick).
// opt: {target, x, z, power, air, user}
function startKick(m, p, kind, opt) {
  const anim = opt && opt.mao ? 'gkmao' : kind === 'through' ? 'pass' : (opt && opt.acro || (opt && opt.head ? 'header' : kind));
  const a = ACT[anim];
  p.act = { name: anim, t: 0, dur: a[0] };
  p.kick = Object.assign({ kind, tc: a[0] * a[1], done: false }, opt || {});
  if (opt && opt.acro) { p.act.k = { at: p.kick.tc, y: opt.by, l: footOf(p) < 0 ? 1 : 0 }; p.dom = null; const s = Math.max(.1, p.kick.tc), f = opt.acro === 'peixinho' ? .85 : 0, d = hyp(opt.bx - p.x, opt.bz - p.z) || 1, v = clamp((d - f) / s, 0, 7.5); p.vx = (opt.bx - p.x) / d * v; p.vz = (opt.bz - p.z) / d * v; if (f) { p.fx = (opt.bx - p.x) / d; p.fz = (opt.bz - p.z) / d; } }
  if (!p.kick.head && !p.kick.acro && !p.kick.mao && !m.restart && kind !== 'throwin') { p.act.pe = p.kick.pe = peDaBola(m, p, p.kick); p.kick.ruim = p.kick.pe !== footOf(p); }
  if (p.kick.head) for (const q of m.players) // bola disputada pelo alto: o marcador sobe junto
    if (q.onPitch && q.team !== p.team && q.line !== 'G' && !q.act && !(q.kick && !q.kick.done) && q.stun <= 0 && hyp(q.x - p.x, q.z - p.z) < 1.4) { q.act = { name: 'header', t: 0, dur: a[0], sobe: 1 }; break; }
}
// Bicicleta (de costas para o gol, bola alta) e peixinho (bola a meia altura, longe do pé). Devolve as opções do chute ou null.
function acrobacia(m, p, alc) {
  const b = m.ball, d = m.tm[p.team].dir; if (m.restart || b.owner || b.held || b.y < .25 && b.vy < 1 || p.line === 'G' || p.act || p.stun > 0) return null;
  const gd = hyp(d * FX - p.x, p.z), cos = (p.fx * (d * FX - p.x) - p.fz * p.z) / (gd || 1), ds = t => { const i = predIdx(m, t); return { x: m.pred.x[i], y: m.pred.y[i], z: m.pred.z[i], d: hyp(m.pred.x[i] - p.x, m.pred.z[i] - p.z) }; };
  if (gd > 15) return null;
  if (cos < -.35) { const q = ds(ACT.bicicleta[0] * ACT.bicicleta[1]); if (q.y > 1.3 && q.y < 2.15 && q.d < .85 * alc && Math.abs(q.x) < FX - 1) return { acro: 'bicicleta', by: q.y, bx: q.x, bz: q.z }; }
  if (gd < 12.5 && cos > .2) { const q = ds(ACT.peixinho[0] * ACT.peixinho[1]), a = ((q.x - p.x) * p.fx + (q.z - p.z) * p.fz) / (q.d || 1); if (q.y > .5 && q.y < 1.32 && q.d > 1.15 && q.d < 2.5 * alc && a > .45 && Math.abs(q.x) < FX - .5) return { acro: 'peixinho', head: true, by: q.y, bx: q.x, bz: q.z }; }
  return null;
}
// Perdeu o equilíbrio no choque: cambaleia sem cair
function tropeca(p) { if (!p.act && !(p.kick && !p.kick.done) && hyp(p.vx, p.vz) > 1.5) p.act = { name: 'tropeco', t: 0, dur: .55 }; }

/* ---------- Mira da finalização ----------
 * Assistida: o analógico escolhe a REGIÃO, como se vê na tela, e o jogador ajusta o resto. Lado = canto daquele lado;
 * para baixo = rasteiro reto; diagonal para baixo = rasteiro no canto; para cima ou solto = reto, com ajuda para o lado livre.
 * Muito longe do gol, fora do rumo dele, vira chutão na direção pedida.
 * aimed = false: sem analógico vale o corpo, com leve ajuda para o lado livre do goleiro. */
function shotTarget(m, p, ax, az, aimed, tipo) {
  const b = m.ball, T = m.tm[p.team], gx = T.dir * FX, D = hyp(gx - b.x, b.z) || 1;
  const gxn = (gx - b.x) / D, gzn = -b.z / D;
  // "para cima" é o fundo da tela quando a câmera olha para o gol; senão, o próprio gol
  const c = m.input && m.input.cam, cl = c ? hyp(c.x, c.z) || 1 : 1, cg = c ? (c.x * gxn + c.z * gzn) / cl : 0, ux = cg > .5 ? c.x / cl : gxn, uz = cg > .5 ? c.z / cl : gzn;
  const dg = Math.atan2(gxn * az - gzn * ax, ax * gxn + az * gzn), dv = aimed ? Math.atan2(ux * az - uz * ax, ax * ux + az * uz) : Math.abs(dg) > 1.05 ? 0 : dg, av = Math.abs(dv);
  const win = lerp(3.2, .75, clamp((D - 32) / 12, 0, 1));
  if (aimed && Math.abs(dg) > win) return { free: true, x: b.x + ax * 34, z: b.z + az * 34 };
  const low = aimed && av > 1.9;
  let side = Math.sign(dv) * (aimed ? clamp((av - .2) / .25, 0, 1) * clamp((2.87 - av) / .2, 0, 1) : Math.pow(Math.min(1, av / .49), .85)) * T.dir;
  if (!low && Math.abs(side) < .5) side = clamp(side + (keeperOf(m, 1 - p.team).z > b.z * .3 ? -1 : 1) * lerp(.1, .5, m.assist), -1, 1);
  if (tipo === 'colocado' && Math.abs(side) > .12) side = Math.sign(side) * lerp(Math.abs(side), 1, .3);      // de chapa: procura o canto
  return { free: false, x: gx, z: side * lerp(3.28, 3.12, m.assist), side, low };
}
// Até ~80% de força a bola sai baixa (forte e rasteira no canto); dali em diante sobe depressa. Falta e pênalti usam a curva antiga.
function shotHeight(m, pw, D, tipo, low) {
  if (low) return tipo === 'colocado' ? .22 : .13;
  if (tipo === 'rasteiro') return .13;
  if (tipo === 'colocado' && !m.restart) return .35 + pw * .75;
  const y = m.restart ? .22 + 2.55 * pw * pw * (.9 + D * .006) : .2 + (.95 * pw * pw + 30 * Math.max(0, pw - .8) ** 2) * (.9 + D * .006); return lerp(y, Math.min(y, 2.15), m.assist * .5);
}
// Mira do usuário: analógico agora; se ele acabou de largar, vale a última direção; senão o corpo
function userAim(m, p) {
  const i = m.input, l = i ? hyp(i.mx, i.mz) : 0, s = m.aimS;
  if (l > .25) return { ax: i.mx / l, az: i.mz / l, aimed: true };
  if (s && m.t - s.t < .3) return { ax: s.ax, az: s.az, aimed: true };
  return { ax: p.fx, az: p.fz, aimed: false };
}
// Prévia do passe com o botão segurado: até onde a bola vai com esta força e quem recebe
function passPreview(m, kind, pw) {
  const p = userOn(m), b = m.ball;
  if (!p || b.owner !== p && !(m.restart && m.restart.userTakes && m.restart.ready) || m.restart && m.restart.kind === 'throwin') return null;
  const [ax, az] = aimOf(p, m.input), cz = kind === 'cross' ? crossMate(m, p, az) : null; if (kind === 'cross') kind = 'lob';
  const q = cz || bestMate(m, p, kind, ax, az, m.passHint, pw);
  let s = null;
  if (q) s = kind === 'lob' ? lobSpot(m, q, pw) : kind === 'through' && throughSpot(m, p, q, ...runDir(m, p, q), pw) || passSpot(m, p.team, q, passArrK(pw), null, passRun(pw));
  else { const L = kind === 'lob' ? LOB_D(pw) : PASS_D(pw); s = { x: b.x + ax * L, z: b.z + az * L }; }
  return { bx: b.x, bz: b.z, x: s.x, z: s.z, y: .03, target: q, chao: true };
}
// Prévia para a tela: ponto mirado enquanto o usuário carrega o chute
function shotPreview(m, power, tipo) {
  const p = userOn(m), b = m.ball;
  if (!p || m.restart && !(m.restart.userTakes && m.restart.kind !== 'throwin')) return null;
  const a = userAim(m, p), s = shotTarget(m, p, a.ax, a.az, a.aimed, tipo), pw = clamp(power, .05, 1);
  return { free: s.free, bx: b.x, bz: b.z, x: s.x, z: s.z, y: s.free ? .3 : shotHeight(m, pw, hyp(s.x - b.x, b.z), tipo, s.low), aimed: a.aimed };
}
// Direção em que a bola vai sair: é para lá que o corpo gira antes do contato
function kickDir(m, p, k) {
  const b = m.ball;
  if (k.head || k.acro) return null;
  if (k.kind === 'shoot') {
    if (k.fk) return [m.tm[p.team].dir * FX - b.x, k.fk.z - b.z];
    if (k.ax != null) { const s = shotTarget(m, p, k.ax, k.az, k.aimed, k.tipo); return [s.x - b.x, s.z - b.z]; }
    return [m.tm[p.team].dir * FX - b.x, -b.z];
  }
  if (k.target) return [k.target.x - p.x, k.target.z - p.z];
  return k.x != null ? [k.x - p.x, k.z - p.z] : null;
}

function kickBall(m, p, az, el, v, curl, back, kind) {
  const b = m.ball, c = Math.cos(el);
  // tirou da área uma bola que era do adversário
  if (!m.restart && b.last !== p && b.lastTouchTeam !== p.team && p.icT !== m.t && kind !== 'shot' && m.tm[p.team].dir * b.x < -FX + 20) { p.st.cuts++; rate(m, p, .1, 'Corte'); }
  touched(m, p, true);
  setOwner(m, null); b.held = false;
  b.vx = Math.cos(az) * c * v; b.vz = Math.sin(az) * c * v; b.vy = Math.sin(el) * v;
  b.sy = curl; b.sx = -Math.sin(az) * back; b.sz = Math.cos(az) * back;   // backspin sustenta a bola
  b.slideTo = 0; b.shot = null; b.target = null;
  if (kind === 'shot' || kind === 'throwin') for (const q of m.players) q.mw = null;
  b.kick = { p, team: p.team, kind, t: m.t };
  p.kickCd = .38; p.touchT = m.t; m.poss = p.team;
  snapOffside(m, p);
}

function snapOffside(m, p) {
  const b = m.ball, T = m.tm[p.team];
  b.off = null;
  if (m.restart && m.restart.kind !== 'freekick') return;
  const line = offsideU(m, p.team), bu = T.dir * b.x, list = [];
  for (const q of T.on) if (q !== p && T.dir * q.x > Math.max(line, bu, 0) + .25) list.push(q);
  if (list.length) b.off = { team: p.team, list };
}
function offsideU(m, team) { // linha do penúltimo defensor em "u" do time que ataca
  const d = m.tm[team].dir;
  let a = -99, c = -99;
  for (const q of m.tm[1 - team].on) { const u = d * q.x; if (u > a) { c = a; a = u; } else if (u > c) c = u; }
  return c;
}

function kickError(m, p, base, attr) {
  const b = m.ball;
  // corpo torto, pressão e velocidade pioram a execução
  const off = Math.max(0, -(p.fx * (b.vx || p.fx) + p.fz * (b.vz || p.fz))) > 2 ? .15 : 0;
  let k = (p.kick && ruim(p.kick) ? 1.3 - p.a.dribble * .18 : 1) * (m.calmo && !m.live ? m.calmo * (1 + .35 * Math.max(0, (m.score[p.team] - m.score[1 - p.team]) - 1)) : 1) * base * (1.55 - attr * 1.25) * (1 + pressure(m, p) * .7 + hyp(p.vx, p.vz) * .035 + off) * m.tm[p.team].lv.err;
  k *= 1 + (1 - p.energy / 100) * .35;
  if (userOn(m) === p) k *= .82 - m.assist * .42; else if (m.promessa && m.promessa.para.team === p.team && p.kick && p.kick.target === m.promessa.para) k *= .6;      // passe do lance: capricha
  return k;
}

function executeKick(m, p) {
  const k = p.kick, b = m.ball;
  k.done = true;
  const d = hyp(b.x - p.x, b.z - p.z);
  const high = k.acro === 'bicicleta' ? 2.5 : k.head ? HEAD + .35 : 1.5;
  if (!m.restart && (d > 1.35 || b.y > high || (b.owner && b.owner !== p) || b.held && b.owner !== p)) { // furou
    if (p.isUser) m.uq = null;
    return;
  }
  if (k.head && !winHeader(m, p)) return;
  if (!m.restart && b.owner !== p) {
    if (offsideTouch(m, p)) return;
    resolvePass(m, p);
    if (b.shot && b.shot.p !== p) b.shot = null;
  }
  const u = userOn(m) === p;
  const inp = u && m.input && hyp(m.input.mx, m.input.mz) > .25 ? m.input : null;
  const firstTime = b.owner !== p && !m.restart;
  k.extra = firstTime ? 1.25 + Math.min(1, hyp(b.vx, b.vz) / 30) * .5 : 1;
  if (u && k.kind !== 'shoot') pickUserTarget(m, p, k, inp);
  if (k.kind === 'shoot') doShot(m, p, k, inp);
  else if (k.kind === 'through') doThrough(m, p, k);
  else if (k.kind === 'lob') doLob(m, p, k);
  else if (k.kind === 'throwin') doThrow(m, p, k);
  else doPass(m, p, k);
  // tabela: quem passa tende a atacar o espaço
  if (k.kind !== 'shoot' && p.line !== 'G' && p.line !== 'D' && m.rng() < .5 && !u) startRun(m, p);
}

// Disputa aérea: vence quem tem impulsão, altura e força (com algum acaso)
function winHeader(m, p) {
  const pow = q => Math.exp((q.height - 180) * .045 + q.a.physical * 2.4 + (q.line === 'D' ? .25 : 0));
  let sum = 0;
  for (const q of m.players) {
    if (q === p || !q.onPitch || q.team === p.team || hyp(q.x - m.ball.x, q.z - m.ball.z) > 1.3) continue;
    if (q.act && q.act.name === 'header' && !q.act.sobe) sum += pow(q);
    else sum += pow(q) * .3;
  }
  const mine = pow(p) * (userOn(m) === p ? 1 + m.assist * .6 : 1);
  return m.rng() < mine / (mine + sum);
}

function registerPass(m, p, target) {
  losePass(m);
  m.pass = { from: p, team: p.team, target, x: p.x, z: p.z, t: m.t };
  p.st.passes++; m.stats[p.team].passes++;
  m.ball.target = target; p.lastTo = target;
}

// Passe do usuário: o companheiro parado arranca com a bola e a recebe andando para a frente, se houver campo ali
function embala(m, p, q) {
  const w = wish(m, q), T = m.tm[p.team], d = T.dir, b = m.ball, r = .25 * Math.sign(q.z) * (Math.abs(q.z) > 12 ? -1 : 0);
  if (q.line === 'G' || d * w[0] > 3 || d * (q.x - b.x) < -6 || spaceAt(m, p.team, q.x + d * 5, q.z) < 3 || d * q.x > FX - 9) return w;
  return [d * 4.6, w[1] * .5 + r * 4.6];
}
function doPass(m, p, k) {
  const b = m.ball, eu = p === userOn(m);
  let tx, tz, D, v;
  const pw = k.power, arr = passArrK(pw) * (eu ? MEU : k.target && k.target === userOn(m) ? 1.1 : 1);
  if (k.target) {
    let s = passSpot(m, p.team, k.target, arr, null, passRun(pw));
    if (eu) { const f = passSpot(m, p.team, k.target, arr, embala(m, p, k.target), .2 + passRun(pw) * .4); if (f.safe > Math.min(.8, s.safe - .04)) s = f; }   // no ponto futuro sempre que o caminho estiver livre
    tx = s.x; tz = s.z; v = s.v; k.target.mw = [s.wx, s.wz];
  } else { tx = k.x; tz = k.z; D = Math.max(3, hyp(tx - b.x, tz - b.z)); v = groundSpeed(D, passArr(D) * (pw == null ? 1.05 : 1.05 + pw * .35)); }
  tx = clamp(tx, -FX + 1.5, FX - 1.5); tz = clamp(tz, -FZ + 1.6, FZ - 1.6);
  const e = kickError(m, p, .05, p.a.pass) * k.extra;
  const az = Math.atan2(tz - b.z, tx - b.x) + gauss(m) * e;
  v = clamp(v * (1 + gauss(m) * e * 1.3), 5, PASS_MAX);
  if (k.head) { v = Math.min(v, 14); }
  kickBall(m, p, az, k.head ? -.12 : .015, v, gauss(m) * 6, 0, 'pass');
  registerPass(m, p, k.target || null);
}

// Passe em profundidade: escolhe o ponto do espaço onde o companheiro chega antes
function throughSpot(m, p, q, hx, hz, pw) { // pw: o usuário escolheu a profundidade segurando o botão
  const b = m.ball, T = m.tm[p.team];
  let best = null, bs = -9;
  const us = userOn(m), meu = p === us || q === us, quer = pw == null ? 11 : 9 + pw * 18;              // metros à frente do companheiro
  for (let L = 6; L <= 27; L += 3) for (const arr of meu ? [1, 1.3, 1.6] : [.76]) { // a força sai para a bola chegar junto com ele, sem morrer no caminho
   for (const g of meu ? [0, .38, -.38] : [0]) {
    const x = clamp(q.x + (hx - hz * g) * L, -FX + 3, FX - 3), z = clamp(q.z + (hz + hx * g) * L, -FZ + 2, FZ - 2);
    const D = hyp(x - b.x, z - b.z);
    if (D < 6 || D > 46) continue;
    const v = Math.min(PASS_MAX, groundSpeed(D, THRU_ARR * arr)), tb = groundTime(D, v);
    const tq = hyp(x - q.x - q.vx * .3, z - q.z - q.vz * .3) / (q.vtop * .93) + .15;
    let to = 9;
    for (const o of m.tm[1 - p.team].on) { const t = hyp(x - o.x - o.vx * .3, z - o.z - o.vz * .3) / (o.vtop * .93) + (o.line === 'G' ? .7 : .55); if (t < to) to = t; }
    const arrive = Math.max(tb, tq), safe = laneSafety(m, p.team, b.x, b.z, x, z, v);
    const s = valueAt(T.dir * x, T.dir * z) * 4 + clamp(to - arrive, -1.2, .9) * (meu ? 1.15 : .8) - (g ? .06 : 0) - Math.max(0, tb - tq) * (meu ? .75 : .28) - Math.max(0, tq - tb) * .3 + safe * .35 - (meu ? Math.abs(L - quer) * (pw == null ? .02 : .07) : 0);
    if (s > bs) { bs = s; best = { x, z, D, v, tb, margin: to - arrive, safe }; }
   }
  }
  return best;
}
function runDir(m, p, q) { // direção da corrida: o embalo e a intenção do companheiro misturados com o gol
  const T = m.tm[p.team], w = wish(m, q);
  let hx = T.dir * 7 + (q.vx + w[0]) * .5, hz = (q.vz + w[1]) * .4 - Math.sign(q.z) * (Math.abs(q.z) < 18 ? 1 : 0);
  if (q === userOn(m) && hyp(w[0], w[1]) > 3) { hx = w[0] + T.dir * 1.5; hz = w[1]; }         // o usuário já mostrou para onde corre
  const l = hyp(hx, hz) || 1;
  return [hx / l, hz / l];
}
function doThrough(m, p, k) {
  const b = m.ball, T = m.tm[p.team], q = k.target;
  if (!q) { doPass(m, p, k); return; }
  const [hx, hz] = runDir(m, p, q);
  const s = throughSpot(m, p, q, hx, hz, k.power);
  if (!s) { doPass(m, p, k); return; }
  q.mw = [hx * q.vtop * .92, hz * q.vtop * .92];
  const e = kickError(m, p, .045, p.a.pass) * k.extra;
  if (s.safe < .35 && s.D > 12) { // linha fechada: cavadinha por cima
    const el = LOB_EL, v = lobSpeed(s.D * .82, el, R, 0, 12);
    kickBall(m, p, Math.atan2(s.z - b.z, s.x - b.x) + gauss(m) * e, el, v * (1 + gauss(m) * e * .7), 0, 12, 'through');
  } else {
    const v = s.v * (1 + gauss(m) * e);
    kickBall(m, p, Math.atan2(s.z - b.z, s.x - b.x) + gauss(m) * e, .015, v, 0, 0, 'through');
  }
  registerPass(m, p, q);
  if (userOn(m) !== q) q.run = { x: s.x, z: s.z, t: s.tb + .8, go: true };
}

function lobSpot(m, q, pw) {
  const b = m.ball, w = wish(m, q), wx = w[0] * .8, wz = w[1] * .8;
  let x = q.x, z = q.z;
  for (let i = 0; i < 3; i++) { const t = lobTime(hyp(x - b.x, z - b.z)); x = q.x + runTo(q.vx, wx, t); z = q.z + runTo(q.vz, wz, t); }
  if (pw != null) { // força: cai mais curto ou mais longo na mesma linha
    const D0 = hyp(x - b.x, z - b.z) || 1, D1 = clamp(LOB_D(pw), D0 - 7, D0 + 9); x = b.x + (x - b.x) / D0 * D1; z = b.z + (z - b.z) / D0 * D1;
  }
  if (b.owner && b.owner === userOn(m)) { // lançamento do usuário: procura, perto do alvo, onde o companheiro chega com mais folga sobre a marcação
    const T = m.tm[q.team], cz = Math.abs(b.z) > 14 && T.dir * b.x > 24, R = pw == null ? (cz ? 10 : 9) : 5, x0 = x, z0 = z; let bs = -1e9;
    for (let i = 0; i < 25; i++) {
      const a = i * .785, r = i ? R * (i < 9 ? .33 : i < 17 ? .66 : 1) : 0, X = x0 + Math.cos(a) * r, Z = z0 + Math.sin(a) * r;
      if (Math.abs(X) > FX - 3 || Math.abs(Z) > FZ - 2.5) continue;
      const t = lobTime(hyp(X - b.x, Z - b.z)), eu = hyp(q.x + q.vx * .35 - X, q.z + q.vz * .35 - Z) / 6.4 + .3; let rv = 9;
      for (const o of m.tm[1 - q.team].on) { const w = Math.max(0, hyp(o.x + o.vx * .45 - X, o.z + o.vz * .45 - Z) - .7) / (o.line === 'G' ? 5 : 6.4) + .5; if (w < rv) rv = w; }
      const v = clamp(Math.max(rv, t - .3) - Math.max(eu, t - .3), -1.2, .8) - Math.max(0, eu - t) * 1.5 + clamp(rv - eu, -1, 1) * .5 + T.dir * (X - x0) * .02 - r * .015;
      if (v > bs) { bs = v; x = X; z = Z; }
    }
    const t = lobTime(hyp(x - b.x, z - b.z)), vx = (x - q.x) / t, vz = (z - q.z) / t, n = Math.max(1, hyp(vx, vz) / 7);
    return { x, z, wx: vx / n, wz: vz / n };
  }
  return { x, z, wx, wz };
}
function doLob(m, p, k) {
  const b = m.ball, T = m.tm[p.team];
  let tx, tz, ty = k.target ? 1.5 : .3;
  const wide = Math.abs(b.z) > 14 && T.dir * b.x > 24;
  let el = wide ? CROSS_EL : LOB_EL;
  if (k.target) {
    const q = k.target; tx = q.x; tz = q.z;
    if (k.x != null) { tx = k.x; tz = k.z; } else {
      const s = lobSpot(m, q, k.power); tx = s.x; tz = s.z; q.mw = [s.wx, s.wz];
    }
  } else { tx = k.x; tz = k.z; }
  tx = clamp(tx, -FX + 2, FX - 2); tz = clamp(tz, -FZ + 1.5, FZ - 1.5);
  const D = Math.max(6, hyp(tx - b.x, tz - b.z));
  if (!wide) el = lerp(CHIP_EL, LOB_EL, clamp((D - 13) / 10, 0, 1));         // curta: cavadinha
  if (k.head) { el = .45; }
  const e = kickError(m, p, .05, p.a.pass) * k.extra * (k.target && k.target === userOn(m) ? .6 : p === userOn(m) ? (wide ? .5 : .62) : 1);      // no pé do usuário e do pé dele, mais precisão
  const curl = wide ? -Math.sign(b.z) * T.dir * 22 * (p.ref.foot === 'L' ? .8 : 1) : 0;
  if (wide && !k.head) { // cruzamento: a altura certa para passar por cima de quem está na frente, sem subir mais do que precisa
    const ux = (tx - b.x) / D, uz = (tz - b.z) / D;
    for (const E of [.32, .4, .5, .62]) {
      el = E; const v0 = lobSpeed(D, E, ty - b.y, curl, 5); let corta = false;
      for (const o of m.tm[1 - p.team].on) { const sx = o.x + o.vx * .3 - b.x, sz = o.z + o.vz * .3 - b.z, s = sx * ux + sz * uz, la = Math.abs(sx * uz - sz * ux); if (s < 1.2 || s > D - 1.6 || la > (o.line === 'G' ? 1.9 : 1.2)) continue; flight(v0, E, curl, 5, s); if (b.y + fl.y < (o.line === 'G' ? 2.75 : 2.35)) { corta = true; break; } }
      if (!corta) break;
    }
  }
  let v = lobSpeed(D, el, ty - b.y, curl, wide ? 5 : 22);
  flight(v, el, curl, wide ? 5 : 22, D);
  const az = Math.atan2(tz - b.z, tx - b.x) - Math.atan2(fl.lat, D);
  v *= 1 + gauss(m) * e * .8;
  if (k.head) v = Math.min(v, 15);
  kickBall(m, p, az + gauss(m) * e, el + gauss(m) * e * .4, v, curl, wide ? 5 : 22, wide ? 'cross' : 'lob');
  registerPass(m, p, k.target || null);
}

function doThrow(m, p, k) {
  const b = m.ball, q = k.target;
  let tx = k.x, tz = k.z;
  if (q) { tx = q.x + q.vx * .5; tz = q.z + q.vz * .5; }
  const D = clamp(hyp(tx - b.x, tz - b.z), 3, 24), el = D > 14 ? .5 : .2;
  let v = 6;
  for (let i = 0; i < 8; i++) { flight(v, el, 0, 0, D); v = clamp(v * (1 + clamp((.6 - b.y - fl.y) / (D * .7), -.25, .25) + (fl.short ? .2 : 0)), 4, 17); }
  kickBall(m, p, Math.atan2(tz - b.z, tx - b.x) + gauss(m) * .03, el, v, 0, 0, 'throwin');
  b.off = null;
  registerPass(m, p, q || null);
}

const COLO = { v: .86, curva: 1.4, erro: .78 }, RAST = { v: 1.1, erro: 1 };      // colocado: menos força, mais precisão e curva; rasteiro: baixo e rápido
// Finalização. power 0..1: baixa e colocada → média → acima de ~0.9 tende a subir demais.
/* ---------- Cobrança de falta do usuário ----------
 * A mira é um ponto livre no gol {z, y}; c é o efeito (-1 esquerda, 1 direita, visto por quem bate) e a força decide a altura do arco.
 * Pouca força passa por cima da barreira com calma; muita força chega antes, mas acima de FK_IDEAL a bola escapa. */
const FK_IDEAL = [.42, .8];
function faltaAtiva(m) {
  const u = userOn(m), b = m.ball, r = m.restart; if (!u || !m.live) return null;
  const d = m.tm[u.team].dir, D = hyp(d * FX - b.x, b.z);
  if (r) { if (r.kind !== 'freekick' || !r.userTakes || !r.ready || !r.danger || D > 34) return null; }
  else return null;
  return { x: b.x, z: b.z, d, D, pe: footOf(u), bate: !!(r && r.run) || !!(u.kick && !u.kick.done), ajuda: m.assist };
}
function faltaTiro(m, p, pw, a) {
  const b = m.ball, d = m.tm[p.team].dir, v = 17 + pw * 11.5 + p.a.shoot * 3.5, curl = -(a.c || 0) * (50 + p.a.shoot * 34), back = 5;
  return Object.assign(aimAt(b, d * FX, a.y, a.z, v, curl, back), { v, curl, back });
}
// Caminho da bola para desenhar na tela: [x, y, z] de 1 em 1 metro, até a linha do gol
function faltaPath(m, pw, a) {
  const p = userOn(m), b = m.ball; if (!p) return null;
  const s = faltaTiro(m, p, clamp(pw, .05, 1), a), h = 1 / 60, c = Math.cos(s.az), n = Math.sin(s.az), L = [[b.x, b.y, b.z]], X = Math.abs(FX - Math.abs(b.x));
  let x = 0, y = b.y, z = 0, vx = s.v * Math.cos(s.el), vy = s.v * Math.sin(s.el), vz = 0, q = 0;
  for (let i = 0; i < 240; i++) {
    const w = Math.sqrt(vx * vx + vy * vy + vz * vz), k = K_DRAG * w, ax = -k * vx + K_MAG * (s.curl * vz - s.back * vy), ay = -k * vy + K_MAG * s.back * vx - G, az = -k * vz - K_MAG * s.curl * vx;
    vx += ax * h; vy += ay * h; vz += az * h; x += vx * h; y = Math.max(R, y + vy * h); z += vz * h;
    if (x - q < 1) continue; q = x; const wx = b.x + x * c - z * n, wz = b.z + x * n + z * c;
    L.push([wx, y, wz]); if (Math.abs(wx - b.x) >= X) break;
  }
  return L;
}
function doShot(m, p, k, inp) {
  const b = m.ball, T = m.tm[p.team], gx = T.dir * FX, u = userOn(m) === p;
  const gk = keeperOf(m, 1 - p.team);
  const D = hyp(gx - b.x, b.z);
  let tz, ty, pw = clamp(k.power == null ? .6 : k.power, .05, 1);
  const F = u && k.fk ? faltaTiro(m, p, pw, k.fk) : null;
  if (F) { tz = k.fk.z; ty = k.fk.y; }
  else if (u) {
    // a mira foi guardada quando o botão foi solto
    if (k.ax == null) Object.assign(k, userAim(m, p));
    const s = shotTarget(m, p, k.ax, k.az, k.aimed, k.tipo);
    if (s.free) { // longe do gol: chutão na direção pedida, não conta como finalização
      const v = 15 + pw * 10 + p.a.shoot * 4, q = aimAt(b, s.x, .3 + pw * 2.5, s.z, v, 0, 4);
      kickBall(m, p, q.az + gauss(m) * kickError(m, p, .05, p.a.shoot) * k.extra, Math.max(-.12, q.el), v, 0, 4, 'lob');
      losePass(m); return;
    }
    tz = s.z; ty = shotHeight(m, pw, D, k.tipo, s.low); if (s.low && !k.tipo) k.tipo = 'rasteiro';
  } else {
    // IA: canto mais longe do goleiro, com variação
    const far = gk.z > 0 ? -1 : 1, s = m.rng() < .74 ? far : -far;
    tz = s * (1.9 + m.rng() * 1.35); ty = m.rng() < .6 ? .2 + m.rng() * .5 : .9 + m.rng() * 1.1;
    if (m.restart && m.restart.kind === 'freekick') ty = 1.5 + m.rng() * .75;       // por cima da barreira
    pw = k.power == null ? clamp(.45 + D * .012 + m.rng() * .2, .4, .92) : k.power;
  }
  let v = (u ? 9.5 + pw * 17.5 : 15 + pw * 10.5) + p.a.shoot * 6 + p.a.physical * 1.5;
  if (ruim(k)) v *= .92;                                                     // perna ruim: um pouco menos de força
  const colo = !k.head && k.tipo === 'colocado', rast = !k.head && k.tipo === 'rasteiro';      // variações do usuário; sem tipo = normal
  let curl = 0, back = 0;
  if (colo) v *= COLO.v * lerp(.8, 1, clamp((D - 7) / 8, 0, 1)); else if (rast) v *= RAST.v;
  if (k.head) {
    v = 9.5 + p.a.physical * 5 + pw * 2.5;
    if (!u) ty = .3 + m.rng() * 1.2;
  } else {
    if (k.acro) v *= .92; else if (b.y > .4) v *= 1.04;                 // bicicleta; voleio
    const placed = colo || pw < .74 && !rast;                  // colocado: bate de chapa com efeito para o canto
    curl = Math.sign(tz || 1) * T.dir * (placed ? 26 + p.a.shoot * 22 : 7);
    curl *= (D < 10 ? .5 : Math.min(1, 24 * 24 / (D * D))) * (u ? Math.min(1, Math.abs(tz) / 3) : 1);     // de longe ou no meio, sai reta
    if (colo) curl *= COLO.curva;
    back = rast ? 0 : placed ? 6 : 2;
  }
  const s = aimAt(b, gx, ty, tz, v, curl, back);
  const toGoal = Math.atan2(-b.z, gx - b.x);
  const bodyOff = 1 - (p.fx * Math.cos(toGoal) + p.fz * Math.sin(toGoal));   // 0 de frente, 2 de costas
  let e = kickError(m, p, .06, p.a.shoot) * k.extra * (1 + bodyOff * .7) * (k.head ? 1.35 : 1) * (u && !m.restart ? .5 + pw * pw * .62 : .75 + pw * .5);
  if (u && m.rigor && !m.restart) e *= 1 + m.rigor * .9;       // melhores momentos: no jogo difícil a finalização exige mais
  if (colo) e *= COLO.erro; else if (rast) e *= RAST.erro;
  if (m.restart && m.restart.kind === 'penalty') e *= .5;
  else if (m.restart) e *= .75;
  // rasteiro corre no chão: sem isto a mira resolvia um arco que passava de 1 m no meio do caminho
  let az = s.az + gauss(m) * e, el = (rast ? Math.min(s.el, .012) : s.el) + gauss(m) * e * (rast ? .12 : .62) + (pw > .9 && !rast && !colo ? (pw - .9) * .6 * (1.2 - p.a.shoot) : 0);
  if (F) { // falta com mira livre: o erro vem da técnica e do exagero na força
    const alem = Math.max(0, pw - FK_IDEAL[1]) / (1 - FK_IDEAL[1]), f = (.009 + (1 - p.a.shoot) * .02) * lerp(1.35, .75, m.assist) * (1 + alem * 2.2);
    v = F.v; curl = F.curl; back = F.back; az = F.az + gauss(m) * f; el = F.el + gauss(m) * f * .7 + alem * alem * .055;
  }
  const du = T.dir * b.x, dw = T.dir * b.z, chance = m.restart && m.restart.kind === 'penalty' ? .76 : xG(du, dw) * shotBlock(m, p);
  kickBall(m, p, az, Math.max(-.12, el), v, curl, back, 'shot');
  losePass(m);
  const assist = p.gotFrom && p.gotFrom !== p && m.t - (p.gotT || -99) < 9 ? p.gotFrom : null;
  b.shot = { p, t: m.t, xg: chance, id: (m.shotId = (m.shotId || 0) + 1), assist, on: false, pen: !!(m.restart && m.restart.kind === 'penalty') };
  // no alvo?
  predict(m);
  for (let i = 0; i < PN; i++) if (T.dir * m.pred.x[i] > FX) { b.shot.on = Math.abs(m.pred.z[i]) < GH && m.pred.y[i] < GBAR; break; }
  p.st.shots++; m.stats[p.team].shots++;
  ev(m, 'shot', p, { xg: chance, onTarget: b.shot.on, text: `Finalização de ${p.ref.name}` });
  if (chance > .28) ev(m, 'chance', p, { text: 'Grande chance!' });
  rate(m, p, b.shot.on ? .1 : -.05, b.shot.on ? 'Finalização no alvo' : 'Finalização para fora');
}

function shotBlock(m, p) { // corpos no triângulo bola → traves
  const b = m.ball, d = m.tm[p.team].dir, gx = d * FX, D = hyp(gx - b.x, b.z);
  const ux = (gx - b.x) / D, uz = -b.z / D;
  let k = 1;
  for (const q of m.tm[1 - p.team].on) {
    if (q.line === 'G') continue;
    const rx = q.x - b.x, rz = q.z - b.z, al = rx * ux + rz * uz;
    if (al < .3 || al > D) continue;
    const per = Math.abs(rx * uz - rz * ux), w = .5 + 3.2 * (al / D);
    if (per < w) k *= lerp(.6, .9, clamp(al / 10, 0, 1));
  }
  return k;
}

/* ---------- Escolha do companheiro pelo analógico (usuário) ----------
 * O passe procura quem está mais perto da MIRA (menor ângulo). Distância, linha fechada e impedimento
 * só desempatam entre companheiros em ângulos parecidos. */
function aimOf(p, inp) {
  const l = inp ? hyp(inp.mx, inp.mz) : 0;
  return l > .25 ? [inp.mx / l, inp.mz / l] : [p.fx, p.fz];
}
// Cruzamento (gesto): procura quem está na área; o analógico só escolhe entre 1ª e 2ª trave
function crossMate(m, p, az) {
  const T = m.tm[p.team], b = m.ball; let best = null, bs = 1e9;
  for (const q of T.on) {
    if (q === p || q.line === 'G' || T.dir * (q.x + q.vx * .7) < FX - 19 || Math.abs(q.z) > 18 || hyp(q.x - p.x, q.z - p.z) < 6) continue;
    const c = -clamp(spaceAt(m, p.team, q.x, q.z), 0, 6) * .25 + Math.abs(FX - 9 - T.dir * q.x) * .08 + Math.abs(q.z) * .05 - (Math.abs(az) > .5 ? Math.sign(az) * q.z * .06 : 0);
    if (c < bs) { bs = c; best = q; }
  }
  return best;
}
function pickUserTarget(m, p, k, inp) {
  if (k.cruza && k.cruza.onPitch) { k.target = k.cruza; return; }
  const [ax, az] = aimOf(p, inp);
  // travado no toque do botão; só muda se o analógico girar bastante antes do contato
  if (!k.target || !k.target.onPitch || k.ax == null || k.ax * ax + k.az * az < .72) k.target = bestMate(m, p, k.kind, ax, az, k.target, k.power);
  const b = m.ball;
  if (!k.target) { const w = k.power, L = k.kind === 'lob' ? (w == null ? 28 : LOB_D(w)) : k.kind === 'throwin' ? 10 : w == null ? 14 : PASS_D(w); k.x = b.x + ax * L; k.z = b.z + az * L; }
}
function bestMate(m, p, kind, ax, az, keep, pw) { // pw: força do botão; escolhe também pela distância pedida
  const T = m.tm[p.team], far = kind === 'lob' ? 60 : kind === 'throwin' ? 24 : 40;
  let best = null, bs = 1e9;
  for (const q of T.on) {
    if (q === p) continue;
    const dx = q.x + q.vx * .3 - p.x, dz = q.z + q.vz * .3 - p.z, D = hyp(dx, dz);
    if (D < 1.8 || D > far) continue;
    const ang = Math.acos(clamp((dx * ax + dz * az) / D, -1, 1));
    if (ang > 1.6) continue;
    let c = ang + ang * ang * .5;                                  // 20° ≈ 0,41; 45° ≈ 1,1
    if (pw != null && kind !== 'throwin') c += Math.min(.75, Math.abs(D - (kind === 'lob' ? LOB_D(pw) : PASS_D(pw))) * (kind === 'through' ? .012 : .03));
    else c += kind === 'lob' ? Math.abs(D - 28) * .006 : Math.max(0, D - 15) * .011 + Math.max(0, 5 - D) * .03;
    if (kind === 'pass' || kind === 'throwin') c += (1 - laneSafety(m, p.team, p.x, p.z, q.x, q.z, groundSpeed(D, passArr(D)))) * .16;
    else c -= clamp(spaceAt(m, p.team, q.x + T.dir * 4, q.z), 0, 8) * .012 + (kind === 'through' && T.dir * (q.x - p.x) > 0 ? .1 : 0);
    if (kind !== 'throwin' && T.dir * q.x > Math.max(T.offU, T.dir * m.ball.x) + .3) c += .5 * m.assist;
    if (q.line === 'G') c += .3;
    if (q === keep) c -= .1;                                      // evita o alvo piscar entre dois
    if (c < bs) { bs = c; best = q; }
  }
  return best;
}

/* =====================================================================================
 * DESARME, CARRINHO, FALTAS
 * ===================================================================================== */
function startTackle(m, p) {
  if (p.tackleCd > 0) return;
  const b = m.ball;
  p.act = { name: 'tackle', t: 0, dur: .5 }; p.tk = { kind: 'tackle', tc: .175, done: false };
  p.tackleCd = .75;
  const dx = b.x + b.vx * .15 - p.x, dz = b.z + b.vz * .15 - p.z, d = hyp(dx, dz) || 1;
  if (d < 3) { // bote: um passo rápido até a bola
    p.fx = dx / d; p.fz = dz / d;
    const v = clamp(d * 3.6, 2, 6.5);
    p.vx = lerp(p.vx, dx / d * v, .6); p.vz = lerp(p.vz, dz / d * v, .6);
  }
}
function startSlide(m, p) {
  if (p.tackleCd > 0) return;
  const b = m.ball, dx = b.x + b.vx * .25 - p.x, dz = b.z + b.vz * .25 - p.z, d = hyp(dx, dz) || 1;
  if (d < 5) { p.fx = dx / d; p.fz = dz / d; }
  const v = clamp(hyp(p.vx, p.vz) + 2, 6, 8.8);
  p.vx = p.fx * v; p.vz = p.fz * v;
  p.act = { name: 'slide', t: 0, dur: .9 }; p.tk = { kind: 'slide', done: false, body: null }; p.tackleCd = 1.5;
  p.kick = null;
}

function wonBall(m, p, o, clean) {
  const b = m.ball;
  p.st.tackles++; m.stats[p.team].tackles++;
  rate(m, p, .16, 'Desarme');
  if (o) { o.st.lost++; o.stun = Math.max(o.stun, .35); tropeca(o); rate(m, o, -.09, 'Perdeu a bola'); }
  setOwner(m, null); touched(m, p); b.shot = null; b.off = null; losePass(m);
  if (clean) { b.vx = p.vx * .6 + p.fx * 1.5; b.vz = p.vz * .6 + p.fz * 1.5; b.slideTo = 1; setOwner(m, p); }
  else {
    const a = Math.atan2(p.fz, p.fx) + gauss(m) * .38, v = 3.4 + m.rng() * 3;
    b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = m.rng() * 1.2; p.kickCd = .15; m.poss = p.team;
  }
}

const leve = (m, p) => userOn(m) === p ? 1 - m.assist * .55 : 1;      // o usuário novato comete menos faltas
function tackleContact(m, p) {
  const b = m.ball, o = b.owner && b.owner.team !== p.team ? b.owner : null;
  p.tk.done = true;
  if (b.held) return;
  const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz), reach = 1.0 + p.a.defend * .3;
  if (d > reach || b.y > .9) {
    if (o && hyp(o.x - p.x, o.z - p.z) < .8 && m.rng() < .42 * leve(m, p)) { foul(m, p, o, .3); return; }
    p.stun = .28; return;
  }
  if (!o) { if (b.owner !== p && p.kickCd <= 0) { firstTouch(m, p, p.fx * .4, p.fz * .4); } return; }
  // corpo no caminho até a bola?
  const ox = o.x - p.x, oz = o.z - p.z, od = hyp(ox, oz), al = (ox * dx + oz * dz) / (d || 1);
  const per = Math.abs(ox * dz - oz * dx) / (d || 1);
  if (al > 0 && al < d && per < .3) {
    if (m.rng() < .62 * (1.35 - p.a.defend) * leve(m, p)) foul(m, p, o, .35); else p.stun = .35;
    return;
  }
  const sep = exposed(o, b);
  let w = .42 + (p.a.defend - o.a.dribble) * .7 + (sep - .66) * .5 + (p.a.physical - o.a.physical) * .15;
  if (m.promessa && m.promessa.para !== o && m.promessa.para.team === o.team) w -= .25;      // o lance prometeu este passe: o dono protege a bola
  if (o.skBad > m.t) w += .25; else if (o.sk && o.sk.ok) w -= .3;
  if (userOn(m) === p) w += m.assist * .22;
  if (userOn(m) === o) w -= m.tm[p.team].lv.prot * .6;
  if (m.rng() < clamp(w, .12, .94)) wonBall(m, p, o, m.rng() < .35 + p.a.defend * .4);
  else if (m.rng() < .32 * leve(m, p)) foul(m, p, o, .3);
  else p.stun = .5;     // driblado
}

function slideTick(m, p) {
  const f = p.act.t / p.act.dur, b = m.ball;
  if (p.tk.done || f < .12 || f > .65 || b.held) return;
  const fx = p.x + p.fx * .75, fz = p.z + p.fz * .75;       // pé estendido
  const bd = hyp(b.x - fx, b.z - fz);
  const o = b.owner && b.owner.team !== p.team ? b.owner : null;
  if (bd < .72 && b.y < .7) {
    p.tk.done = true;
    if (b.owner !== p) {
      const nice = m.rng() < .6 + p.a.defend * .3 + (1 - leve(m, p)) * .3;
      if (b.shot) { deflect(m, p, .3); return; }
      wonBall(m, p, o, false);
      if (o && hyp(o.x - p.x, o.z - p.z) < 1.0) { if (nice) { o.act = { name: 'fall', t: 0, dur: 1.0, v: 3, k: { mir: o.z > 0 } }; o.stun = .8; } else foul(m, p, o, .5); }
    }
    return;
  }
  for (const q of m.tm[1 - p.team].on) if (hyp(q.x - p.x - p.fx * .4, q.z - p.z - p.fz * .4) < .6 && hyp(q.x - b.x, q.z - b.z) < 3) {
    p.tk.done = true;
    const behind = q.fx * p.fx + q.fz * p.fz > .5;
    foul(m, p, q, behind ? .95 : .7);
    return;
  }
}

const inBox = (d, x, z) => d * x > FX - 16.5 && Math.abs(z) < 20.16; // d = direção de quem ataca

const QUEDA_T = { 4: 2.3, 5: 1.9, 6: 1.6, 7: 2.2 }; // quedas gravadas: cair e levantar no tempo de verdade
function foul(m, p, q, sev) {
  if (m.phase !== 'play') return;
  m.stats[p.team].fouls++; p.st.fouls++;
  const jeito = Math.floor(m.t * 13 + Math.abs(q.x * 7)); const cai = hyp(q.vx, q.vz) > 4 ? [6, 5, 7, 6, 1] : [4, 7, 3, 5], vq = sev > .85 ? [2, 4][jeito % 2] : cai[jeito % cai.length]; q.act = { name: 'fall', t: 0, dur: QUEDA_T[vq] || 1.4, v: vq, k: { mir: jeito % 2 > 0 } }; q.stun = Math.max(1.2, q.act.dur - .35); q.kick = null;
  rate(m, p, -.12, 'Falta cometida'); rate(m, q, .06, 'Sofreu falta');
  // entrada dura pode machucar: o jogador sai na próxima parada e alguém do banco entra
  if (m.subsOn && !m.lesao && q.line !== 'G' && m.tm[q.team].subs < 5 && m.rng() < sev * .035 + (q.energy < 35 ? .025 : 0)) { m.lesao = q; q.stun += .8; if (q.isUser) m.lesaoU = Math.min(3, Math.floor(m.rng() * 2 + sev * 1.9)); ev(m, 'lesao', q, { text: `${q.ref.name} sente a pancada e pede para sair` }); }
  const d = m.tm[q.team].dir, pen = inBox(d, q.x, q.z);
  const promising = d * q.x > offsideU(m, q.team) - 3 && d * q.x > 10;
  const x = m.rng(), yel = sev * .3 + (promising ? .2 : 0) + (pen ? .1 : 0) + (m.minute > 80 ? .05 : 0);
  const cor = x < (sev > .9 ? .07 : sev > .6 && promising ? .05 : 0) ? 2 : x < yel ? 1 : 0;
  if (m.adv) fimVantagem(m);
  const F = { team: q.team, p, q, sev, x: q.x, z: q.z, t: m.t, cor };
  if (!pen && cor < 2 && temVantagem(m, p, q)) { if (m.ball.owner === q) setOwner(m, null); m.adv = F; ev(m, 'vantagem', q, { text: 'Vantagem: segue o jogo' }); return; }
  apita(m, F, pen);
}
function apita(m, F, pen) {
  const { p, q } = F, d = m.tm[F.team].dir; m.adv = null;
  ev(m, 'foul', p, { on: q.ref.name, oid: q.ref.id, sev: F.sev, text: `Falta de ${p.ref.name} em ${q.ref.name}` });
  if (F.cor) card(m, p, F.cor === 2);
  m.pass = null;
  if (pen) startRestart(m, 'penalty', F.team, d * (FX - 11), 0, { vitima: q });
  else startRestart(m, 'freekick', F.team, clamp(F.x, -FX + 2, FX - 2), clamp(F.z, -FZ + 1, FZ - 1), { vitima: q });
}
// Lei da vantagem: um companheiro chega antes na bola e a jogada é para a frente. Se o time perder a bola em até 2,6 s, o juiz volta atrás.
function temVantagem(m, p, q) {
  const b = m.ball, d = m.tm[q.team].dir; let a = 99, c = 99; if (b.held || d * b.x < -8) return false;
  for (const o of m.players) { if (!o.onPitch || o === p || o === q || o.stun > .3) continue; const t = hyp(o.x + o.vx * .3 - b.x, o.z + o.vz * .3 - b.z); if (o.team === q.team) a = Math.min(a, t); else c = Math.min(c, t); }
  return a < 8.5 && a + .5 < c;
}
function fimVantagem(m) { const F = m.adv; m.adv = null; if (F && F.cor && F.p.onPitch && !F.p.gone) card(m, F.p, F.cor === 2); }
function vantagemTick(m) {
  const F = m.adv, b = m.ball; if (!F) return;
  if (m.phase !== 'play' || b.shot && b.shot.p.team === F.team || m.t - F.t > 2.6) { fimVantagem(m); return; }
  if (b.owner && b.owner.team !== F.team) apita(m, F, false);
}
function card(m, p, red) {
  if (!red) {
    p.st.yellow++; m.stats[p.team].yellow++; ev(m, 'yellow', p, { text: `Amarelo para ${p.ref.name}` });
    rate(m, p, -.4, 'Cartão amarelo');
    if (p.st.yellow >= 2) red = true; else p.card = 'yellow';
  }
  if (red) {
    p.st.red++; m.stats[p.team].red++; p.card = 'red'; ev(m, 'red', p, { text: `${p.ref.name} expulso!` });
    rate(m, p, -1.6, 'Expulso'); p.gone = true;       // sai quando o jogo parar
  }
}
/* Cartão fora do lance (confusão na cena): segundo amarelo tira do jogo e troca o cobrador. */
function advertir(m, p) {
  if (!p.onPitch) return; card(m, p, false); if (!p.gone) return;
  takeOff(m, p); const r = m.restart; if (r) { if (r.taker === p) r.taker = null; r.userTakes = r.userTakes && r.taker != null; if (!r.taker) { r.taker = chooseTaker(m); r.userTakes = !!r.taker && userOn(m) === r.taker; } }
}
function takeOff(m, p) {
  p.onPitch = false; p.act = null; p.kick = null; p.hasBall = false; p.st.minOut = m.minute;
  if (m.ball.owner === p) setOwner(m, null);
  if (p === m.userPlayer) { m.userOut = true; m.uq = null; }
  refreshLevels(m);
}

/* =====================================================================================
 * REINÍCIOS (bola parada)
 * ===================================================================================== */
function startRestart(m, kind, team, x, z, extra) {
  if (m.phase !== 'play') return;
  const b = m.ball;
  setOwner(m, null); b.held = false; b.shot = null; b.target = null; b.off = null; b.kick = null; m.uq = null;
  losePass(m);
  m.phase = 'deadball';
  const danger = kind === 'corner' || kind === 'penalty' || (kind === 'freekick' && m.tm[team].dir * x > 14);
  m.restart = { kind, team, x, z, t: 0, taker: null, userTakes: false, ready: false, placed: false, danger, wait: 0 };
  if (extra) Object.assign(m.restart, extra);
  m.lostT += kind === 'freekick' || kind === 'penalty' ? 2.5 : .8;
  for (const T of m.tm) { T.press = T.cover = T.chase = null; }
  for (const p of m.players) { p.run = null; if (p.kick) p.kick.done = true; }
  if (kind !== 'freekick') {
    const by = nearestTo(m, team, x, z);
    ev(m, kind, by, { team, text: { corner: 'Escanteio', throwin: 'Lateral', goalkick: 'Tiro de meta', penalty: 'Pênalti!' }[kind] });
  } else ev(m, 'freekick', nearestTo(m, team, x, z), { text: 'Falta a cobrar' });
  for (const p of m.players) if (p.gone && p.onPitch) takeOff(m, p);
  considerSubs(m);
  m.restart.taker = chooseTaker(m);
  const u = userOn(m);
  m.restart.userTakes = !!u && u === m.restart.taker;
  placeSetPiece(m);
}
function nearestTo(m, team, x, z, noGk) {
  let best = null, bd = 1e9;
  for (const p of m.tm[team].on) { if (noGk && p.line === 'G') continue; const d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
  return best;
}
// Troca o cobrador da bola parada (cutscene do pênalti); o antigo vai para o lugar do novo
function setTaker(m, p) {
  const r = m.restart; if (!r || !p || !p.onPitch || p.team !== r.team) return false;
  const o = r.taker; if (p === o) return true;
  const x = p.set ? p.tx : p.x, z = p.set ? p.tz : p.z;
  if (o) { Object.assign(o, { x, z, tx: x, tz: z, ts: 5.4, set: true, vx: 0, vz: 0, act: null, kick: null }); faceTo(o, r.x, r.z); }
  r.taker = p; r.userTakes = userOn(m) === p; r.ready = false; r.wait = 0; p.set = true; p.kick = null; m.uq = null;
  if (r.placed) { espera(m, r, p); m.cut++; }      // já no lugar: nunca fica fora da tela esperando o jogo andar
  return true;
}
// Coloca o cobrador atrás da bola, do lado que abre o pé bom
function espera(m, r, p) {
  const d = m.tm[r.team].dir, corre = r.danger && (r.kind === 'penalty' || r.kind === 'freekick'); let ax, az;
  if (r.kind === 'throwin') { ax = 0; az = -Math.sign(r.z); } else if (r.kind === 'corner') { ax = d * -.25; az = -Math.sign(r.z); } else if (r.kind === 'goalkick' || !r.danger) { ax = d; az = 0; } else { ax = d * FX - r.x; az = -r.z; }
  const l = hyp(ax, az) || 1, pe = footOf(p), off = r.kind === 'throwin' ? .15 : r.danger ? .75 : .55, a = corre ? (r.kind === 'freekick' ? 3.1 : 3) : off, b = corre ? (r.kind === 'freekick' ? 2.3 : 1.15) : 0; ax /= l; az /= l;
  Object.assign(p, { x: r.x - ax * a + az * pe * b, z: r.z - az * a - ax * pe * b, vx: 0, vz: 0, stun: 0, act: null }); if (corre) faceTo(p, r.x, r.z); else { p.fx = ax; p.fz = az; } p.tx = p.x; p.tz = p.z;
}
function chooseTaker(m) {
  const r = m.restart, on = m.tm[r.team].on, u = userOn(m), d = m.tm[r.team].dir;
  if (r.kind === 'goalkick') return keeperOf(m, r.team);
  if (r.kind === 'throwin') {
    const n = nearestTo(m, r.team, r.x, r.z, true);
    if (u && u.team === r.team && u !== n && /[LR][BM]|LW|RW/.test(u.pos) && hyp(u.x - r.x, u.z - r.z) < 12) return u;
    return n;
  }
  if (r.kind === 'freekick' && !r.danger && !(u && r.vitima === u && d * r.x > 0)) {
    const n = nearestTo(m, r.team, r.x, r.z, d * r.x > -30);
    return n;
  }
  if (u && r.vitima === u && (r.kind === 'penalty' || r.kind === 'freekick')) return u;      // quem sofreu a falta é o usuário: ele cobra
  const skill = r.kind === 'penalty' ? (p => p.a.shoot) : r.kind === 'corner' ? (p => p.a.pass) : (p => p.a.shoot * .5 + p.a.pass * .5);
  let best = null, bs = -1;
  for (const p of on) {
    if (p.line === 'G' || p.stun > .9 && r.kind !== 'penalty') continue;
    const s = skill(p) + (p === u ? .05 : 0) - (r.kind === 'corner' && p.pos === 'ST' ? .1 : 0) - (p.line === 'D' && p.pos === 'CB' ? .15 : 0);
    if (s > bs) { bs = s; best = p; }
  }
  return best || nearestTo(m, r.team, r.x, r.z, true);
}

// Destinos de todos na bola parada
function placeSetPiece(m) {
  const r = m.restart, d = m.tm[r.team].dir, A = m.tm[r.team].on, D = m.tm[1 - r.team].on;
  const go = (p, u, w) => { p.tx = clamp(d * u, -FX + .3, FX - .3); p.tz = clamp(d * w, -FZ + .5, FZ - .5); p.ts = 6.8; p.set = true; };
  const ru = d * r.x, rw = d * r.z, sd = Math.sign(rw) || 1;
  for (const p of m.players) p.set = false;
  const gkD = keeperOf(m, 1 - r.team), gkA = keeperOf(m, r.team);
  const out = A.filter(p => p !== r.taker && p !== gkA), def = D.filter(p => p !== gkD);
  if (r.kind === 'penalty') {
    const abre = w => w + (w < 0 ? -2.6 : 2.6);            // ninguém bem atrás do batedor, onde fica a câmera
    go(gkD, FX - .15, 0);
    out.forEach((p, i) => p.line === 'D' ? go(p, 4 + i, (i - 2) * 9) : go(p, FX - 17.6 - (i % 2) * 1.4, abre((i - out.length / 2) * 3)));
    def.forEach((p, i) => p.line === 'A' ? go(p, 14, (i - 5) * 6) : go(p, FX - 18.2 - (i % 2) * 1.4, abre((i - def.length / 2) * 2.8 + 1.2)));
    return;
  }
  if (r.kind === 'corner' || (r.kind === 'freekick' && r.danger)) {
    const corner = r.kind === 'corner', gd = hyp(FX - ru, rw);
    // atacantes na área: os mais fortes no alto; dois ficam na rebatida e dois atrás
    const tall = out.slice().sort((a, b) => (b.a.physical + b.height / 90 + (b.line === 'A' ? .3 : 0)) - (a.a.physical + a.height / 90 + (a.line === 'A' ? .3 : 0)));
    const spots = [[44, sd * 3.2], [43, -sd * 1.5], [41.5, sd * 1], [45, -sd * 5.5], [40, -sd * 4]];
    const back = [[33, sd * 5], [32, -sd * 8], [corner ? 44 : 28, sd * (corner ? 20 : 16)], [2, 9], [0, -9]];
    const depth = corner ? 0 : clamp(FX - ru - 14, 0, 9);        // falta: linha mais afastada do gol
    tall.forEach((p, i) => { const s = i < 5 ? spots[i] : back[i - 5]; if (s) go(p, s[0] - (i < 5 ? depth : 0), s[1]); });
    let wall = 0;
    const md = def.slice().sort((a, b) => (a.line === 'A') - (b.line === 'A') || b.a.defend - a.a.defend);
    if (!corner && gd < 34) {
      wall = Math.abs(rw) < 13 ? 5 : Math.abs(rw) < 20 ? 3 : 2;
      const ux = (FX - ru) / gd, uw = -rw / gd;
      const ws = md.splice(3, wall);
      ws.forEach((p, i) => { const s = (i - (wall - 1) / 2) * .62 - sd * .8; go(p, ru + ux * 9.3 - uw * s, rw + uw * 9.3 + ux * s); p.inWall = true; });
    }
    md.forEach((p, i) => {
      if (i < 5 && tall[i]) { const s = spots[i]; go(p, s[0] - depth + 1, s[1] * .85 + (i % 2 ? .5 : -.5)); }
      else if (i === 5) go(p, corner ? 50.5 : 42, sd * 3);
      else if (i < 8) go(p, 37, (i - 6.5) * 9);
      else go(p, 16, (i - 8.5) * 14);
    });
    go(gkD, FX - 1.0, corner ? -sd * .6 : -sd * .5);
    if (!corner && gd < 34 && r.taker && back[3] && tall[8]) { const ux = (FX - ru) / gd, uw = -rw / gd, s = d * footOf(r.taker) * 2.6; go(tall[8], ru - ux * 1.2 + uw * -s, rw - uw * 1.2 + ux * s); }      // um companheiro do outro lado da bola, para enganar a barreira
    if (!corner && gd < 34) { let k = 0; const ux = (FX - ru) / gd, uw = -rw / gd; for (const p of m.players) { if (!p.set || p.inWall || p === gkD || p === r.taker || p === tall[8]) continue; const eu = d * p.tx - ru, ew = d * p.tz - rw, al = eu * ux + ew * uw, s = ew * ux - eu * uw; if (al > -13 && al < 12 && Math.abs(s) < 4.6) { const S = (s < 0 ? -1 : 1) * (4.7 + (k++ % 3) * .9), L = al < 3 ? 11 + k % 2 : Math.max(al, 9.4); go(p, ru + ux * L - uw * S, rw + uw * L + ux * S); } } }      // ninguém tapa a bola, a barreira nem a câmera
    return;
  }
  if (r.kind === 'goalkick') {
    for (const p of out) { const s = slotTarget(m, p, true, -36, 0); go(p, s.u, s.w * 1.0); }
    for (const p of def) { const s = slotTarget(m, p, false, 36, 0); const u = -s.u; go(p, Math.max(u, -34), -s.w); }
    return;
  }
  // lateral e falta longe: jogo segue nas posições normais (teamThink cuida), só afasta o adversário
}

function restartTick(m, h) {
  const r = m.restart, b = m.ball, p = r.taker;
  r.t += h;
  if (!p || !p.onPitch) { r.taker = chooseTaker(m); r.userTakes = userOn(m) === r.taker; return; }
  if (!r.placed) {
    simBall(m, h);
    // lances na área: corte rápido (m.cut) para não esperar todo mundo caminhar
    if (r.danger && r.t > (r.kind === 'penalty' ? 1.5 : .85)) {
      for (const q of m.players) if (q.onPitch && q.set) { q.x = q.tx; q.z = q.tz; q.vx = q.vz = 0; q.stun = 0; q.act = null; faceTo(q, r.x, r.z); }
      p.x = 1e3; m.cut++;
    }
    if (!r.danger && r.t > .45 || r.danger && r.t > .85 && p.x > 900) {
      r.placed = true;
      b.x = r.x; b.z = r.z; b.y = R; b.vx = b.vy = b.vz = b.sx = b.sy = b.sz = 0; b.inGoal = 0; b.slideTo = 0; m.pred.dirty = true;
    } else return;
  }
  // posição do cobrador: atrás da bola em relação ao alvo
  const d = m.tm[r.team].dir;
  let ax, az;
  if (r.kind === 'throwin') { ax = 0; az = -Math.sign(r.z); }
  else if (r.kind === 'corner') { ax = d * -.25; az = -Math.sign(r.z); const l = hyp(ax, az); ax /= l; az /= l; }
  else if (r.kind === 'goalkick' || !r.danger) { ax = d; az = 0; }
  else { const l = hyp(d * FX - r.x, r.z) || 1; ax = (d * FX - r.x) / l; az = -r.z / l; }
  const off = r.kind === 'throwin' ? .15 : r.kind === 'penalty' || r.danger ? .75 : .55;
  const corre = r.danger && (r.kind === 'penalty' || r.kind === 'freekick'), pe = footOf(p), kx = r.x - ax * off, kz = r.z - az * off, vaiC = corre && !r.hit;
  const lg = r.kind === 'freekick' ? [3.1, 2.3] : [3, 1.15], px = vaiC ? r.x - ax * lg[0] + az * pe * lg[1] : kx, pz = vaiC ? r.z - az * lg[0] - ax * pe * lg[1] : kz;      // espera atrás da bola, do lado que abre o pé bom
  if (vaiC) { const l = hyp(r.x - px, r.z - pz); ax = (r.x - px) / l; az = (r.z - pz) / l; }
  if (r.run) { // passos até a bola; bate ao chegar
    const c = r.run, dx = kx - p.x, dz = kz - p.z, l = hyp(dx, dz), v = Math.min(4.9, 1.4 + (c.t += h) * 9);
    if (l > v * h + .02) { p.vx = dx / l * v; p.vz = dz / l * v; p.x += p.vx * h; p.z += p.vz * h; turnBody(p, r.x - p.x, r.z - p.z, 10, h); return; }
    r.run = null; r.hit = true; p.x = kx; p.z = kz; startKick(m, p, c.kind, c.opt); return;
  }
  const cobra = (kind, opt) => { if (corre && !r.hit) r.run = { kind, opt, t: 0 }; else startKick(m, p, kind, opt); };
  if (p.x > 900) { p.x = px; p.z = pz; p.vx = p.vz = 0; p.fx = ax; p.fz = az; p.stun = 0; p.act = null; }
  if (!r.ready) {
    p.tx = px; p.tz = pz; p.ts = p.vtop; p.set = true;
    const dd = hyp(p.x - px, p.z - pz);
    if (dd < .35 || r.t > 6) {
      if (dd > 1.5) m.cut++;
      p.x = px; p.z = pz; p.vx = p.vz = 0; p.fx = ax; p.fz = az; p.stun = 0; p.act = null;
      r.ready = true; r.wait = 0; m.uq = null;      // toque dado antes do apito não vale como cobrança
     
    }
    return;
  }
  p.vx = p.vz = 0; p.x = px; p.z = pz;
  if (r.kind === 'throwin') { b.x = p.x + p.fx * .1; b.z = p.z + p.fz * .1; b.y = 2.05; }
  r.wait += h;
  if (p.kick && !p.kick.done) { if (r.kind !== 'throwin') turnBody(p, p.fx, p.fz, 9, h); return; }   // corrida para a bola em andamento
  if (r.userTakes) {
    const i = m.input;
    if (i && r.kind !== 'penalty' && !m.fkv && hyp(i.mx, i.mz) > .25) { const l = hyp(i.mx, i.mz), costas = r.kind === 'freekick' && r.danger && i.mx * d < 0; if (!costas && (r.kind !== 'throwin' || i.mz * Math.sign(r.z) < .1)) { p.fx = i.mx / l; p.fz = i.mz / l; } }
    if (m.uq) {
      const q = m.uq; m.uq = null;
      if (r.kind === 'throwin') startKick(m, p, 'throwin', {});
      else if (r.kind === 'penalty') cobra('shoot', Object.assign({ power: q.power == null ? .5 : q.power }, q.kind === 'shoot' && q.aim || userAim(m, p)));
      else cobra(q.kind, Object.assign({ power: q.power }, q.kind === 'shoot' ? q.aim : null));
      return;
    }
    if (r.danger || r.wait < 15) return;                                // pênalti, falta perigosa e escanteio esperam o usuário; nos outros, a IA cobra depois de 15 s
  }
  const minWait = r.kind === 'penalty' ? 1.4 : r.danger ? 1.1 : r.kind === 'goalkick' ? .7 : r.kind === 'throwin' ? .5 : .45;
  if (r.wait > minWait) aiRestart(m, p, r, cobra);
}

function aiRestart(m, p, r, cobra) {
  const T = m.tm[r.team], d = T.dir, b = m.ball, ru = d * r.x, gd = hyp(FX - ru, r.z);
  if (r.kind === 'penalty') { cobra('shoot', { power: .55 + m.rng() * .3 }); return; }
  if (r.kind === 'throwin') {
    let best = null, bs = -9;
    for (const q of T.on) {
      const D = hyp(q.x - p.x, q.z - p.z);
      if (q === p || D < 3 || D > 22 || q.line === 'G' && D > 15) continue;
      const s = clamp(spaceAt(m, p.team, q.x + q.vx * .5, q.z + q.vz * .5) - D * .12, 0, 6) * .25 + d * (q.x - p.x) * .02 - D * .02 + (q.isUser && m.callT > 0 ? 1.5 : 0) + m.rng() * .3;
      if (s > bs) { bs = s; best = q; }
    }
    startKick(m, p, 'throwin', best ? { target: best } : { x: p.x + d * 8, z: p.z - Math.sign(p.z) * 6 });
    return;
  }
  if (r.kind === 'freekick' && r.danger && !foraDaTela(m, p) && gd < 29 && Math.abs(r.z) < 17) { cobra('shoot', { power: .5 + m.rng() * .16 }); return; }
  if (r.kind === 'corner' || r.danger) {
    // bola na área: escolhe um dos cabeceadores
    const c = T.on.filter(q => q !== p && d * q.x > 32 && Math.abs(q.z) < 12);
    const q = c.length ? c[Math.floor(m.rng() * c.length)] : null;
    if (q) cobra('lob', { target: q, x: q.x + d * 1.6, z: q.z * .85 });
    else cobra('lob', { x: d * 43, z: 0 });
    return;
  }
  const o = bestPass(m, p, r.kind === 'goalkick' ? .35 : .5);
  if (o && o.v > -.02) startKick(m, p, o.kind, o);
  else longBall(m, p);
}

function longBall(m, p) { // chutão para o atacante mais bem colocado
  const T = m.tm[p.team];
  let best = null, bs = -9;
  for (const q of T.on) {
    const D = hyp(q.x - p.x, q.z - p.z);
    if (q === p || q.line === 'D' || q.line === 'G' || D < 18 || D > 62) continue;
    const s = T.dir * q.x * .02 + spaceAt(m, p.team, q.x, q.z) * .06 + q.a.physical + m.rng() * .4 + (q.isUser && m.callT > 0 ? 1 : 0);
    if (s > bs) { bs = s; best = q; }
  }
  startKick(m, p, 'lob', best ? { target: best } : { x: clamp(p.x + T.dir * 38, -FX + 6, FX - 6), z: clamp(p.z * .8 + Math.sign(p.z || 1) * 6, -30, 30) });
}

/* ---------- Saída de bola, gol, tempos ---------- */
function setKickoff(m, team) {
  const b = m.ball;
  for (const p of m.players) if (p.gone && p.onPitch) takeOff(m, p);
  m.phase = 'kickoff'; m.pt = 1; m.restart = null; m.kickoffTeam = team; m.cut++; m.uq = null; m.pass = null;
  Object.assign(b, { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, sz: 0, px: 0, owner: null, held: false, last: null, prevLast: null,
    kick: null, target: null, shot: null, slideTo: 0, inGoal: 0, hitPost: 0, off: null });
  m.pred.dirty = true; m.poss = team;
  for (const p of m.players) {
    if (!p.onPitch) continue;
    const d = m.tm[p.team].dir;
    let u = p.line === 'G' ? -FX + 3 : lerp(-34, -1.5, clamp((p.f - .16) / .56, 0, 1)), w = (p.g - .5) * 60;
    if (p.team !== team && u > -10 && Math.abs(w) < 10.5) u = -10;
    Object.assign(p, { x: d * u, z: d * w, vx: 0, vz: 0, fx: d, fz: 0, act: null, kick: null, tk: null, dive: null, run: null, sup: null, stun: 0,
      hasBall: false, kickCd: 0, touchCd: 0, tackleCd: 0, set: false, mark: null, gotFrom: null });
    p.tx = p.x; p.tz = p.z;
  }
  const k = m.tm[team].on.filter(p => p.line !== 'G').sort((a, c) => c.f - a.f || Math.abs(a.g - .5) - Math.abs(c.g - .5));
  if (k[0]) { const d = m.tm[team].dir; k[0].x = k[0].tx = -d * .55; k[0].z = k[0].tz = 0; }
  if (k[1]) { const d = m.tm[team].dir; k[1].x = k[1].tx = -d * 3; k[1].z = k[1].tz = 9; }
  m.koTaker = k[0];
}
function kickoffTick(m, h) {
  m.pt -= h;
  const p = m.koTaker, T = m.tm[m.kickoffTeam];
  if (m.pt > 0 || !p) return;
  if (!p.kick || p.kick.done) {
    if (p.kick && p.kick.done) { p.kick = null; }
    let best = null, bs = 1e9;
    for (const q of T.on) { if (q === p || q.line === 'G') continue; const dd = Math.abs(hyp(q.x - p.x, q.z - p.z) - 14) + (T.dir * q.x > -4 ? 6 : 0); if (dd < bs) { bs = dd; best = q; } }
    startKick(m, p, 'pass', { target: best });
  }
}

const foraDaTela = (m, p) => p.isUser && m.semGolEu && !m.live;      // parte narrada: o usuário não chuta sozinho
function goalScored(m, side) {
  const b = m.ball, team = side > 0 ? 0 : 1, sh = b.shot;
  let sc = sh && sh.p.team === team ? sh.p : b.last && b.last.team === team ? b.last : null, own = false;
  if (!sc) { const l = m.lastShot; if (l && l.p.team === team && m.t - l.t < 3) sc = l.p; }
  if (!sc) { own = true; sc = b.last || keeperOf(m, 1 - team); }
  if (!own && foraDaTela(m, sc)) { const q = m.tm[team].on.filter(p => p !== sc && p.line !== 'G').sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z))[0]; if (q) { sc = q; if (sh) sh.p = q; if (m.lastShot) m.lastShot.p = q; } }      // sobrou nele e entrou: quem divide o lance fica com o gol
  m.score[team]++;
  losePassQuiet(m);
  const shot = sh || (m.lastShot && m.t - m.lastShot.t < 3 ? m.lastShot : null);
  const as = !own && shot && shot.p === sc ? shot.assist : null;
  if (!own) {
    sc.st.goals++; rate(m, sc, 1.15, 'GOL!');
    if (shot && shot.p === sc && !shot.sot) { sc.st.sot++; m.stats[team].sot++; }
    else if (!shot || shot.p !== sc) { sc.st.shots++; sc.st.sot++; m.stats[team].shots++; m.stats[team].sot++; }
    if (as) { as.st.assists++; rate(m, as, .75, 'Assistência'); }
  } else rate(m, sc, -.8, 'Gol contra');
  for (const p of m.players) if (p.onPitch) {
    if (p.team === team) rate(m, p, .1, null, 'teamGoal'); else rate(m, p, -.2, null, 'conceded');
    if (p.team !== team && !p.dive && m.rng() < .6) p.act = { name: 'sad', t: 0, dur: 2.6 };
  }
  if (!own) { m.fest = (m.fest == null ? Math.floor(m.rng() * 5) : m.fest + 1 + Math.floor(m.rng() * 3)) % 5; const fe = m.semFesta && sc === m.userPlayer ? { name: 're_calma', t: 0, dur: 9 } : { name: m.fest % 2 ? 'fe_aviao' : 'fe_ceu', t: 0, dur: 9 }; if (sc.act && (sc.act.name === 'bicicleta' || sc.act.name === 'peixinho')) sc.act.fest = fe; else sc.act = fe; sc.kick = null; b.acro = sc.act.fest ? sc.act.name : null; }
  ev(m, 'goal', sc, { team, own, assist: as ? as.ref.name : null, assistId: as ? as.ref.id : null, score: m.score.slice(), acro: !own && b.acro || null, text: own ? `Gol contra de ${sc.ref.name}` : b.acro ? `GOL de ${sc.ref.name}, de ${b.acro}!` : `GOL de ${sc.ref.name}!` }); b.acro = null;
  m.goalInfo = { p: sc, team, own };
  setOwner(m, null); b.shot = null; b.target = null; m.lastShot = null;
  m.t0g = m.t; m.phase = 'goal'; m.pt = 4.2; m.lostT += 3; m.kickoffTeam = 1 - team; m.uq = null;
}
const losePassQuiet = m => { m.pass = null; };

/* ---------- Substituições (decisão do técnico) ---------- */
function considerSubs(m) {
  if (!m.subsOn) return;
  const min = m.minute, u = m.userPlayer, L = m.lesao;
  if (L && L.onPitch && !L.saiu) { const T = m.tm[L.team], B = (m.teams[L.team].bench || []).filter(r => !T.usedBench.has(r.id) && !r.isUser && LINE[r.pos] !== 'G').sort((a, b) => (LINE[b.pos] === L.line) * 20 + (b.pos === L.pos) * 6 + b.ovr - ((LINE[a.pos] === L.line) * 20 + (a.pos === L.pos) * 6 + a.ovr)); L.saiu = true; if (B[0]) doSub(m, L, B[0]); else if (L.isUser) m.lesaoU = null; }
  if (u && !u.onPitch && !m.userOut && m.userSubIn != null && min >= m.userSubIn) userComesOn(m);
  for (let ti = 0; ti < 2; ti++) {
    const T = m.tm[ti], bench = (m.teams[ti].bench || []).filter(r => !T.usedBench.has(r.id) && !r.isUser);
    if (T.subs >= 5 || min < T.nextSub || min > 88) continue;
    const c = T.on.filter(p => p.line !== 'G' && !p.gone && p.st.minIn === 0 && (!p.isUser || m.live && min > 62 && (p.energy < 38 || p.rating < 5.3)));
    let out = null, bs = -9;
    for (const p of c) {
      const s = (70 - p.energy) * .035 + (6.2 - p.rating) + (p.isUser ? .4 : 0) + m.rng() * .5 + (p.card === 'yellow' && p.line === 'D' ? .4 : 0);
      if (s > bs) { bs = s; out = p; }
    }
    if (!out) continue;
    const opt = bench.filter(r => LINE[r.pos] === out.line).sort((a, b) => (b.pos === out.pos) * 6 + b.ovr - ((a.pos === out.pos) * 6 + a.ovr));
    T.nextSub = min + 5 + m.rng() * 9;
    if (!opt.length) continue;
    if (out.isUser && !(bs > .9)) continue;
    doSub(m, out, opt[0]);
  }
}
function doSub(m, out, ref, p) {
  const T = m.tm[out.team];
  p = p || makePlayer(m, ref, out.team, [out.pos, out.f, out.g], out.slot);
  Object.assign(p, { pos: out.pos, line: out.line, f: out.f, g: out.g, slot: out.slot, onPitch: true, x: out.x, z: out.z, vx: 0, vz: 0, fx: out.fx, fz: out.fz, tx: out.x, tz: out.z });
  p.st.minIn = m.minute; T.subs++; T.usedBench.add(p.ref.id);
  if (m.players.indexOf(p) < 0) m.players.push(p);
  takeOff(m, out); refreshLevels(m);
  m.lostT += 1.5;
  if (m.restart && m.restart.taker === out) m.restart.taker = p;
  ev(m, 'sub', p, { inId: p.ref.id, outId: out.ref.id, out: out.ref.name, text: `Entra ${p.ref.name}, sai ${out.ref.name}` });
}
function userComesOn(m) {
  const u = m.userPlayer, ln = LINE[u.ref.pos];
  const c = m.tm[u.team].on.filter(p => p.line !== 'G' || ln === 'G');
  const fit = p => (p.pos === u.ref.pos ? 40 : 0) + (p.line === ln ? 25 : 0) - p.energy * .2 - p.rating * 2;
  const out = c.sort((a, b) => fit(b) - fit(a))[0];
  if (out) doSub(m, out, u.ref, u);
}

/* =====================================================================================
 * IA COLETIVA
 * ===================================================================================== */
// Posição do bloco para o jogador, em (u,w)
const slotOut = { u: 0, w: 0 };
function slotTarget(m, p, att, bu, bw) {
  const n = clamp((p.f - .16) / .57, 0, 1);
  let u, w = (p.g - .5) * 68;
  if (att) {
    const line = clamp(bu - 21, -35, 7), len = clamp(44 - Math.max(0, bu) * .12, 34, 44);
    u = line + n * len;
    if ((p.pos === 'LB' || p.pos === 'RB') && w * bw > 0 && bu > -8) u += 11;   // lateral apoia do lado da bola
    w = w * .95 + bw * .14;
    if (p.line === 'A' && bu > 22 && Math.abs(p.g - .5) > .2 && w * bw < 0) w *= .55; // ponta oposto fecha na área
  } else {
    const line = clamp(bu - 15 - Math.max(0, bu) * .25, -41, -5), len = clamp(27 + Math.max(0, bu) * .25, 24, 34);
    u = line + n * len;
    if (p.line === 'A') u = Math.max(u + 5, Math.min(bu + 12, 2));             // atacantes ficam prontos para o contra-ataque
    w = w * .6 + clamp(bw, -26, 26) * .46;
  }
  slotOut.u = u; slotOut.w = clamp(w, -32.5, 32.5);
  return slotOut;
}

/* Desmarques. Fundo: ataca o corredor mais vazio entre os defensores (sai em diagonal). Ultrapassagem: o lateral passa
 * por fora de quem está com a bola. Apoio (p.apo): o atacante vem buscar no pé e abre espaço para outro correr nas costas. */
function startRun(m, p) {
  const T = m.tm[p.team], d = T.dir, u = d * p.x, w = d * p.z, b = m.ball;
  if (u > 40 || u < -25) return;
  let n = 0; for (const q of T.on) if (q.run && q !== p) n++;
  if (n >= 3) return;
  let w1 = w, ok = false;
  if ((p.pos === 'LB' || p.pos === 'RB') && w * d * b.z > 0) { w1 = Math.sign(w) * 30; ok = true; }
  else {
    const L = m.tm[1 - p.team].on.filter(q => q.line !== 'G' && d * q.x > T.offU - 9).map(q => d * q.z).concat(-33, 33).sort((a, c) => a - c); let bs = -99;
    for (let i = 1; i < L.length; i++) {
      const g = L[i] - L[i - 1], c = clamp((L[i] + L[i - 1]) / 2, -28, 28); let v = Math.min(g, 16) - Math.abs(c - w) * .5 - Math.abs(c) * .1 + m.rng() * 3;
      for (const q of T.on) if (q.run && q !== p && Math.abs(q.run.w - c) < 6) v -= 12;
      if (v > bs) { bs = v; w1 = c; }
    }
    ok = bs > -4;
  }
  if (!ok) return;
  p.apo = null; p.run = { u: Math.min(Math.max(T.offU + 12, u + 12), 47), w: w1, t: 2 + m.rng(), hold: gauss(m) * .95 - .1 };
}
function vemBuscar(m, p) {
  const T = m.tm[p.team]; if (T.on.some(q => q.apo)) return;
  p.run = null; p.apo = { t: 1.5 + m.rng() * .5 };
  let best = null, bd = 26; for (const q of T.on) if (q !== p && !q.run && q !== m.ball.owner && q !== userOn(m) && (q.line === 'A' || q.line === 'M') && T.dir * q.x > T.dir * m.ball.x - 4) { const e = hyp(q.x - p.x, q.z - p.z); if (e < bd) { bd = e; best = q; } }
  if (best) startRun(m, best);
}

/* ---------- Bola solta ----------
 * m.poss é estatística (último toque). Para decidir quem ataca valem m.side (time que chega primeiro na sobra),
 * m.loose (ninguém é dono nem destino da bola) e m.free (o usuário tem chance nela; a tela usa para os botões). */
function isLoose(m) {
  const b = m.ball, k = b.kick;
  if (m.phase !== 'play' || b.owner || b.held) return false;
  return !k || b.shot && !!b.shot.dead || !b.shot && (!b.target || m.t - k.t > 2.8);
}
// O usuário está indo na bola? (comando na fila ou correndo para ela)
function goesFor(m, u) {
  const b = m.ball, dx = b.x - u.x, dz = b.z - u.z, l = hyp(dx, dz) || 1, i = m.input, ml = i ? hyp(i.mx, i.mz) : 0;
  return !!m.uq || l < 1.5 || ml > .25 && (i.mx * dx + i.mz * dz) / (l * ml) > .5;
}
const naPequena = (d, b) => d * b.x < -FX + 7 && Math.abs(b.z) < 10;      // d: direção de ataque de quem defende esse gol
function chaseThink(m, ti) {
  const T = m.tm[ti], b = m.ball, d = T.dir, u = userOn(m), lv = T.lv, since = b.kick ? m.t - b.kick.t : 9;
  let best = null, bt = 99, second = null, st = 99, ct = 9;          // ct: quando alguém deste time corta mesmo a bola
  for (const p of T.on) {
    const inOff = b.off && b.off.team === ti && b.off.list.indexOf(p) >= 0;
    if (inOff || p.stun > .5 || p.kickCd > .3) continue;
    if (p.line === 'G' && (!inBox(-d, b.x, b.z) || Math.abs(m.pred.x[predIdx(m, .6)]) > FX && Math.abs(m.pred.z[predIdx(m, .6)]) > GH + .4 && b.lastTouchTeam !== ti)) continue;
    const react = b.kick && b.kick.team !== ti ? Math.max(0, lv.react + (b.kick.kind === 'lob' || b.kick.kind === 'cross' ? b.kick.p === userOn(m) || b.target && b.target === userOn(m) ? .15 + m.assist * .3 : 0 : 0) - since) : 0;      // leitura da bola longa do usuário
    const it = (b.target === p ? meet : intercept)(m, p, react, p.line === 'G' ? 2.6 : b.target === p && nearestOpp(m, p) > 3.2 ? 1.5 : 2.25);
    if (it.ok && it.t < ct) ct = it.t;
    let t = it.t; p.itT = t; p.ix = it.x; p.iz = it.z; p.iy = it.y; p.itOk = it.ok;
    if (p.line === 'G' && naPequena(d, b) && t < 1.2) t -= .4;      // pequena área é do goleiro
    if (b.target === p) {
      t -= .55;
      if (p.mw && p.line !== 'G') { const q = runMeet(m, p, p.mw[0], p.mw[1], 1.5); if (q.ok) { p.ix = q.x; p.iz = q.z; p.itT = q.t; p.itAt = m.t; } else p.itAt = null; } else p.itAt = null;
    }
    if (p === u && m.loose && goesFor(m, p)) t -= .3;           // a sobra é de quem o usuário controla, se ele quer
    if (t < bt) { second = best; st = bt; bt = t; best = p; } else if (t < st) { st = t; second = p; }
  }
  T.chase = best; T.chaseT = bt; T.second = second; T.secT = st; T.chaseAt = m.t; T.cutT = ct;
}
function sideThink(m) {
  const b = m.ball, u = userOn(m), A = m.tm[0], B = m.tm[1], was = m.free;
  m.loose = isLoose(m); m.free = false;
  if (b.owner || m.phase !== 'play') { m.side = b.owner ? b.owner.team : m.restart ? m.restart.team : m.poss; return; }
  chaseThink(m, 0); chaseThink(m, 1);
  if (!m.loose) m.side = m.poss;
  else { // perto do gol, na dúvida, um lado ataca o rebote e o outro marca
    const bu = A.dir * b.x;
    m.side = B.chaseT - A.chaseT + (bu > 18 ? .35 : bu < -18 ? -.35 : 0) + (m.side === 0 ? .12 : -.12) > 0 ? 0 : 1;
  }
  if (!u || u.line === 'G' || u.stun > .5 || b.off && b.off.list.indexOf(u) >= 0) return;
  if (b.target === u) { m.free = true; return; }
  const T = m.tm[u.team], t = intercept(m, u, Math.max(0, u.kickCd - .1), 2.25).t, dist = hyp(b.x - u.x, b.z - u.z), k = was ? .3 : 0;
  const foe = m.tm[1 - u.team].chaseT, mate = T.chase === u ? T.secT : T.chaseT;
  if (m.loose) m.free = dist < 5 + k * 5 && t < 1.7 + k || t < 2.4 + k && t < foe + .45 + k && t < mate + .3 + k;
  else if (b.shot && !b.shot.dead && b.shot.p.team === u.team && b.shot.p !== u) m.free = !b.shot.on && dist < 9 && t < 1.3 + k;      // o companheiro chutou para fora: dá para completar
  else m.free = m.poss !== u.team && !b.shot && t < 1.4 + k && t < Math.min(foe, mate) - .3 + k;        // passe rival que dá para cortar
}

function teamThink(m, ti) {
  const T = m.tm[ti], O = m.tm[1 - ti], b = m.ball, d = T.dir, bu = d * b.x, bw = d * b.z;
  const dead = m.phase === 'deadball';
  const att = (dead ? m.restart.team : m.side) === ti;
  const owner = b.owner, u = userOn(m), lv = T.lv;
  T.att = att; T.offU = Math.max(offsideU(m, ti), bu, 0);
  T.press = T.cover = null; if (owner || dead) T.chase = null;

  // --- bola solta: quem chega primeiro? ---
  if (!owner && !dead) {
    const best = T.chase, bt = T.chaseT, second = T.second, st = T.secT;
    // o usuário controla a si mesmo: se ele não é o destino do passe nem está indo na sobra, um companheiro também vai
    if (best && best === u && b.target !== u) T.cover = m.loose && goesFor(m, u) ? null : second;
    else if (best === u && b.target === u && second && st < bt - .3) T.cover = second;
    if (!best || att) T.cover = T.cover || null; else T.cover = T.cover || second;
  } else if (owner && owner.team !== ti) {
    // --- defesa: um pressiona, outro cobre ---
    let bt = 1e9, best = null;
    const ou = d * owner.x;
    for (const p of T.on) {
      if (p.line === 'G' || p === u || p.stun > .3) continue;
      const behind = d * p.x < ou + 1 ? 0 : 3.5;                 // prefere quem está entre a bola e o gol
      const dd = hyp(p.x - owner.x - owner.vx * .4, p.z - owner.z - owner.vz * .4) + behind + (p === T.lastPress ? -1.8 : 0) + (p.pos === 'CB' && Math.abs(bw) > 20 ? 4 : 0);
      if (dd < bt) { bt = dd; best = p; }
    }
    T.press = T.lastPress = best;
    let cb = 1e9;
    for (const p of T.on) {
      if (p.line === 'G' || p === best || p === u || p.stun > .3) continue;
      const cu = ou - 7, cw = bw * .85, dd = hyp(d * p.x - cu, d * p.z - cw);
      if (dd < cb) { cb = dd; T.cover = p; }
    }
    // pouca pressão no campo de ataque quando o nível é baixo
    if (best && ou > 26 * lv.press && bt > 9) T.press = null;
  }

  // --- marcação ---
  if (!att) {
    for (const p of T.on) { p.mark = null; p.run = null; }
    const opp = O.on.filter(q => q.line !== 'G' && q !== owner).sort((a, c) => d * a.x - d * c.x);
    for (const q of opp) {
      const qu = d * q.x, qw = d * q.z;
      if (qu > bu + 16 && qu > 0) continue;
      let best = null, bd = 13;
      for (const p of T.on) {
        if (p.mark || p.line === 'G' || p === T.press || p === T.cover || p === T.chase || p === u || (p.line === 'A' && qu < -12)) continue;
        const s = slotTarget(m, p, false, bu, bw), dd = hyp(s.u - qu, s.w - qw) * .7 + hyp(d * p.x - qu, d * p.z - qw) * .4;
        if (dd < bd) { bd = dd; best = p; }
      }
      if (best) best.mark = q;
    }
  }

  if (att && owner && !dead && owner.line !== 'G') supportThink(m, T, owner); else if (!att || dead) for (const p of T.on) p.sup = null;

  for (const p of T.on) {
    if (p === u && !dead) continue;
    if (dead && p.set) continue;
    if (p.line === 'G') continue;
    if (att) attackPos(m, p, T, bu, bw); else defendPos(m, p, T, bu, bw);
  }
}

function defendPos(m, p, T, bu, bw) {
  const d = T.dir, b = m.ball;
  const s = slotTarget(m, p, false, bu, bw);
  let u = s.u, w = s.w, sp = .68;
  if (p.mark) {
    const q = p.mark, qu = d * (q.x + q.vx * .35), qw = d * (q.z + q.vz * .35);
    const danger = clamp((-qu - 6) / 30, .1, 1);           // quanto mais perto do nosso gol, mais colado
    const gu = -FX - qu, gw = -qw, gl = hyp(gu, gw) || 1, off = lerp(4.2, 1.45, danger);
    const mu = qu + gu / gl * off, mw = qw + gw / gl * off + Math.sign(bw - qw) * .5;
    u = lerp(u, mu, .25 + danger * .6); w = lerp(w, mw, .25 + danger * .6);
    if (hyp(q.vx, q.vz) > 5) sp = .95;
  }
  const o = b.owner && b.owner.team !== p.team ? b.owner : null;
  if (p.line === 'D' && bu > -34) { // a última linha sobe e desce junta: sobe com o rival pressionado ou de costas, recua com ele solto de frente
    const solto = o && T.press && hyp(T.press.x - o.x, T.press.z - o.z) > 4 && -d * o.fx > .3, L = clamp(bu - 15 - Math.max(0, bu) * .25 + T.sty.linha + (solto ? -3 : o && -d * o.fx < -.2 || !o && d * b.vx > 5 ? 3 : 0), -41, -3);
    if (u > L + 1.5) u = lerp(u, L, .55); else if (u < L - 2 && !(p.mark && (p.mark.run || hyp(p.mark.vx, p.mark.vz) > 5))) u = lerp(u, L, .5);
  } else if (p.line === 'M' && !p.mark && o) { // meio-campo sem marcação: fecha a linha de passe mais perigosa
    let q0 = null, bv = 0; for (const q of m.tm[1 - p.team].on) { if (q === o || q.line === 'G') continue; const e = hyp(d * q.x - u, d * q.z - w); if (e < 14 && -d * q.x > -bu - 2) { const v = 1 / (4 + e) + (q.line === 'A' ? .05 : 0); if (v > bv) { bv = v; q0 = q; } } }
    if (q0) { u = lerp(u, d * lerp(o.x, q0.x, .62), .5); w = lerp(w, d * lerp(o.z, q0.z, .62), .5); }
  }
  if (p.line === 'D') u = Math.max(u, -FX + 5);
  p.tx = d * u; p.tz = d * w;
  const dist = hyp(p.tx - p.x, p.tz - p.z);
  if (d * p.x > u + 6) sp = 1;                            // recomposição
  else if (dist > 7) sp = Math.max(sp, .88); else if (dist < 2 && sp < .9) sp = .45;
  p.ts = p.vtop * sp; p.face = b;
}

/* Apoio: quem tem a bola sempre ganha linhas de passe. Os companheiros mais próximos recebem cada um uma função
 * (na frente, aberto, de costas para trás) e vão ao ponto livre de marcação e com o caminho da bola limpo.
 * Com o usuário são quatro; com a IA, dois. O ponto só muda quando surge outro claramente melhor. */
const APOIOS = [[.75, 12], [-.75, 12], [1.5, 13], [-1.5, 13], [.3, 17], [-.3, 17], [2.3, 9], [-2.3, 9], [1.15, 18], [-1.15, 18], [1.1, 9], [-1.1, 9], [1.65, 20], [-1.65, 20], [3.1, 10]];
const abertura = (O, ax, az, bx, bz) => { // folga, em metros, entre a linha do passe e o rival mais perto dela
  const dx = bx - ax, dz = bz - az, D = hyp(dx, dz) || 1; let f = 4;
  for (const q of O) { const rx = q.x + q.vx * .2 - ax, rz = q.z + q.vz * .2 - az, t = (rx * dx + rz * dz) / D; if (t > .3 && t < D + 1) f = Math.min(f, Math.abs(rx * dz - rz * dx) / D - t * .05); } return f;
};
const DERIVA = [[0, 4], [0, -4], [3, 3], [3, -3], [-4, 3], [-4, -3], [0, 7], [0, -7]];
function supportThink(m, T, o) {
  const u = userOn(m), p0 = o.team, meu = o === u, d = T.dir, O = m.tm[1 - p0].on.filter(q => q.line !== 'G'), n = meu ? 5 : 2, ou = d * o.x, ow = d * o.z, pego = [];
  const L = T.on.filter(q => q !== o && q !== u && q.line !== 'G' && !(q.pos === 'CB') && q.stun <= .3 && !q.apo && !(q.run && q.run.go)).map(q => [hyp(q.x - o.x, q.z - o.z) + (q.line === 'D' ? 7 : 0) - (q.sup ? 4 : 0), q]).sort((a, b) => a[0] - b[0]);
  for (const q of T.on) if (q.sup && q.sup.o !== o) q.sup = null;
  let k = 0, frente = 0;
  for (const [D, p] of L) {
    if (k >= n || D > (meu ? 42 : 30)) { p.sup = null; continue; }
    if (p.run) { if (meu && frente >= 1) p.run = null; else { k++; frente++; pego.push([p.x, p.z]); continue; } }      // quem já atacou o espaço conta como opção
    let bs = -99, B = null; const nota = (x, z, velho) => {
      const uu = d * x, D2 = hyp(x - o.x, z - o.z); if (Math.abs(z) > 31.5 || uu > 47 || uu > T.offU - .8 && uu > ou) return -99;
      let s = laneSafety(m, p.team, o.x, o.z, x, z, 16) * .6 + clamp(abertura(O, o.x + o.vx * .4, o.z + o.vz * .4, x, z), 0, 2.4) * .55 - (D2 < 6.5 ? (6.5 - D2) * .3 : 0) + Math.min(spaceAt(m, p.team, x, z), 8) * .13 - hyp(x - p.x, z - p.z) * .05 - Math.abs(D2 - 13) * .02 + clamp((uu - ou) / 14, -1, 1) * (frente < 2 ? .3 : 0) + (velho ? .2 : 0);
      for (const g of pego) { const e = hyp(g[0] - x, g[1] - z); if (e < 10) s -= (10 - e) * .14; } return s;
    };
    if (p.sup) { p.sup.x = clamp(p.sup.x + o.vx * .2, -49, 49); const s = nota(p.sup.x, p.sup.z, 1); if (s > bs) { bs = s; B = [p.sup.x, p.sup.z]; } }
    for (const a of APOIOS) { const x = d * (ou + d * o.vx * .5 + Math.cos(a[0]) * a[1]), z = d * (ow + d * o.vz * .5 + Math.sin(a[0]) * a[1]), s = nota(x, z); if (s > bs) { bs = s; B = [x, z]; } }
    for (const a of DERIVA) { const x = p.x + a[0] * d + p.vx * .4, z = p.z + a[1] + p.vz * .4, s = nota(x, z); if (s > bs) { bs = s; B = [x, z]; } }
    if (!B || bs < -.6) { p.sup = null; continue; }
    p.sup = { o, x: B[0], z: B[1] }; pego.push(B); k++; if (d * B[0] > ou + 2) frente++;
  }
}
function attackPos(m, p, T, bu, bw) {
  const d = T.dir, b = m.ball, o = b.owner && b.owner.team === p.team ? b.owner : null;
  if (p.run) { // desmarque em profundidade, segurando a linha do impedimento
    p.run.t -= .1;
    if (p.run.t <= 0 || !o && !p.run.go && m.poss !== p.team) p.run = null;
    else if (p.run.go) { p.tx = p.run.x; p.tz = p.run.z; p.ts = p.vtop; p.face = null; return; }
    else {
      const hold = T.offU + p.run.hold;
      p.tx = d * Math.min(p.run.u, hold + (d * p.x < hold - 2.5 ? 3 : 0)); p.tz = d * p.run.w;
      p.ts = p.vtop * (d * p.x > hold - 1.2 ? .55 : .97); p.face = null;
      return;
    }
  }
  if (p.apo) { // vem no pé, de frente para quem tem a bola
    p.apo.t -= .1;
    if (p.apo.t <= 0 || !o || o === p) p.apo = null;
    else { const dx = p.x - o.x, dz = p.z - o.z, l = hyp(dx, dz) || 1, k = clamp(l, 6.5, 10); p.tx = o.x + dx / l * k; p.tz = o.z + dz / l * k; p.ts = p.vtop * .85; p.face = m.ball; return; }
  }
  // opção de passe marcada para este jogador: chega rápido, freia no ponto e olha para a bola
  if (p.sup && o && o !== p && p.sup.o === o && !(bu > 30 && Math.abs(bw) > 15)) {
    p.tx = p.sup.x; p.tz = p.sup.z; const e = hyp(p.tx - p.x, p.tz - p.z); p.ts = p.vtop * (e > 7 ? 1 : e > 3.5 ? .85 : e > 1.5 ? .6 : .34); p.face = e < 6 ? b : null; return;
  }
  const s = slotTarget(m, p, true, bu, bw);
  let u = s.u, w = s.w;
  // área cheia quando a bola está na linha de fundo
  if (bu > 28 && Math.abs(bw) > 13) {
    const sd = Math.sign(bw);
    if (p.pos === 'ST' || p.pos === 'CF') { u = 45.5; w = p.g > .5 ? sd * 2 : -sd * 2.5; }
    else if (p.line === 'A' && w * bw < 0) { u = 44; w = -sd * 6.5; }
    else if (p.pos === 'CAM' || (p.pos === 'LM' || p.pos === 'RM') && w * bw < 0) { u = 41; w = -sd * 2; }
    else if (p.pos === 'CM' && u > 14) { u = 33; w *= .6; }
  } else if (o && p !== o) {
    const near = hyp(p.x - o.x, p.z - o.z);
    if (near < 24 && p.line !== 'D') { // apoio: aproxima formando triângulo
      const cu = d * o.x, cw = d * o.z, vx = u - cu, vz = w - cw, l = hyp(vx, vz) || 1, L = clamp(l, 9, 17);
      u = lerp(u, cu + vx / l * L, .45); w = lerp(w, cw + vz / l * L, .45);
    }
    // gatilhos de infiltração
    const want = p.line === 'A' ? .16 : p.line === 'M' ? .05 : (p.pos !== 'CB' && w * bw > 0 ? .05 : 0);
    if ((p.line === 'A' || p.pos === 'CAM') && near > 13 && near < 32 && d * p.x > bu + 6 && m.rng() < (.02 + pressure(m, o) * .07) * m.tempo) { vemBuscar(m, p); if (p.apo) return; }
    if (want && bu > -28 && m.rng() < want * T.sty.corre * m.tempo && pressure(m, o) < .8 && T.offU - d * p.x < 16 && d * p.x < T.offU) { startRun(m, p); if (p.run) return; }
  }
  // procura espaço em volta da posição (não toda hora, para não ficar tremendo)
  if (p.spT == null || m.t > p.spT || Math.abs(p.su - u) > 9) {
    p.spT = m.t + .45 + m.rng() * .4; p.su = u;
    let bs = -99, bx = 0, bz = 0;
    for (let i = 0; i < 9; i++) {
      const a = i * .785 + .3, r = i === 8 ? 0 : 3 + (i & 1) * 3.5;
      const cu = clamp(u + Math.cos(a) * r, -48, Math.min(48, Math.max(T.offU - .7, u < T.offU ? -48 : -48))), cw = clamp(w + Math.sin(a) * r, -32.5, 32.5);
      const x = d * cu, z = d * cw;
      let sc = Math.min(spaceAt(m, p.team, x, z), 9) * .09 - r * .035;
      if (o) sc += laneSafety(m, p.team, o.x, o.z, x, z, 16) * .4;
      for (const q of T.on) if (q !== p) { const dd = hyp(q.x - x, q.z - z); if (dd < 9) sc -= (9 - dd) * .055; }
      if (sc > bs) { bs = sc; bx = cu - u; bz = cw - w; }
    }
    p.ou = bx; p.ow = bz;
  }
  u += p.ou || 0; w += p.ow || 0;
  if (u > T.offU - .6) u = Math.max(T.offU - .6, Math.min(u, bu));
  p.tx = d * clamp(u, -50, 49); p.tz = d * clamp(w, -33, 33);
  const dist = hyp(p.tx - p.x, p.tz - p.z);
  p.ts = p.vtop * (dist > 10 ? .97 : dist > 5 ? .84 : dist > 2 ? .62 : .36);
  if (d * p.x > T.offU + .2) p.ts = p.vtop * .95;             // volta para posição legal
  p.face = dist < 4 ? b : null;
}

/* =====================================================================================
 * IA DO PORTADOR DA BOLA
 * ===================================================================================== */
// Melhor opção de passe. minSafe filtra passes suicidas. Devolve {kind,target,v,...}
function bestPass(m, p, minSafe) {
  const T = m.tm[p.team], d = T.dir, b = m.ball, bu = d * b.x, bw = d * b.z;
  const err = T.lv.err, u = userOn(m);
  let best = null, cheio = 0; for (const o of m.tm[1 - p.team].on) if (hyp(o.x - b.x, o.z - b.z) < 15) cheio++;
  const vira = cheio >= 4 && Math.abs(bw) > 6 && bu < 26, ww0 = z => d * z * bw < 0 && Math.abs(z) > 14;      // lado congestionado: inverter o jogo vale mais
  const mates = T.on;
  for (const q of mates) {
    if (q === p) continue;
    const qu = d * q.x;
    if (qu > Math.max(T.offU, bu) + .1 + Math.max(0, gauss(m)) * 1.5) continue;   // impedido (com erro de percepção)
    const D0 = hyp(q.x - b.x, q.z - b.z);
    if (D0 < 4 || D0 > 60) continue;
    let bonus = 0;
    if (q === u) bonus = m.callT > 0 ? .15 : .016;               // usuário pediu a bola: a IA ouve
    else if (u && m.callT > 0 && u.team === p.team) bonus = -.01;
    if (q === p.gotFrom && m.t - p.gotT < 1.6) bonus -= q.run || hyp(q.vx, q.vz) > 5.5 ? -.012 : .012;
    if (q.line === 'G') bonus -= .02;
    const cand = (kind, x, z, safe, val, ex) => {
      const uu = d * x, ww = d * z;
      const v = safe * val - (1 - safe) * (.55 * valueAt(-uu, -ww) + .022) + (q === u ? bonus * safe * (kind === 'lob' ? .35 : 1) : bonus) + gauss(m) * .004 * err;
      if (safe < minSafe * (kind === 'through' ? .6 : q === u && m.callT > 0 ? .85 : 1)) return;
      if (!best || v > best.v) best = Object.assign({ kind, target: q, v, safe }, ex);
    };
    if (D0 < 38) {
      const s = passSpot(m, p.team, q, 1), x = s.x, z = s.z;
      if (Math.abs(q.x) < FX - .5 && Math.abs(q.z) < FZ - .3) {
        const sp = clamp(spaceAt(m, p.team, x, z) / 6, 0, 1);
        const safe = s.val * (1 - Math.max(0, D0 - 22) * .012);
        cand('pass', x, z, safe, valueAt(d * x, d * z) * (.6 + sp * .5) + sp * .005);
      }
    }
    if (qu > -5 && (q.line !== 'D' || q.run) && qu > bu - 6 && (T.offU - qu < 12)) {
      let hx = d * 7 + q.vx, hz = q.vz * .8; const l = hyp(hx, hz) || 1;
      const s = throughSpot(m, p, q, hx / l, hz / l);
      if (s && d * s.x > T.offU - 4) {
        const over = s.safe < .35 ? .62 : s.safe * (.7 + .3 * sweep(m, p.team, q, (s.x - b.x) / s.D, (s.z - b.z) / s.D, s.D, s.v));
        const safe = clamp(over * clamp(.5 + s.margin * .6, 0, 1), 0, .92);
        cand('through', s.x, s.z, safe * .9, valueAt(d * s.x, d * s.z) * 1.05 + (d * s.x > T.offU + 2 ? .075 : .01));   // nas costas da defesa vale muito
      }
    }
    if (D0 > 17) {
      const wide = Math.abs(bw) > 13 && bu > 24, t = lobTime(D0);
      const x = q.x + q.vx * t * .7, z = q.z + q.vz * t * .7;
      const cross = wide && d * x > 36 && Math.abs(z) < 12;
      const safe = lobSafety(m, p.team, x, z, t) * (.8 - D0 * .004) * (.75 + p.a.pass * .3);
      if (Math.abs(x) < FX - 1 && Math.abs(z) < FZ - 1)
        cand('lob', x, z, clamp(cross ? safe + .15 : safe * .84, 0, .9), valueAt(d * x, d * z) * (cross ? 1.15 : .72) + (vira && ww0(z) ? .02 : 0));
    }
  }
  return best;
}

/* Passe prometido (melhores momentos): o lance disse que o companheiro vai servir o usuário, então ele serve.
 * Espera a linha abrir, aceita cada vez menos folga e só volta a decidir livre depois do prazo. */
function promete(m, d, dar) { m.promessa = d && m.userPlayer ? { para: m.userPlayer, t0: m.t, min: m.t + (dar || .5), ate: m.t + 7 } : null; }
function devePasse(m, p) {
  const P = m.promessa; if (!P) return null;
  if (m.t > P.ate || userOn(m) !== P.para || m.ball.owner === P.para) { m.promessa = null; return null; }
  return p !== P.para && p.team === P.para.team ? P : null;
}
function cumpre(m, p, P, pr) {
  const q = P.para, T = m.tm[p.team], d = T.dir, b = m.ball, D = hyp(q.x - b.x, q.z - b.z);
  if (m.t < P.min && !(m.callT > 0) || D < 3 || D > 45 || d * q.x > Math.max(T.offU, d * b.x) + .1) return false;
  const lim = lerp(.76, .16, clamp((m.t - P.min) / 3.4, 0, 1)) - pr * .3 - (m.callT > 0 ? .12 : 0), gx = d * FX - q.x, l = hyp(gx, q.z) || 1;
  let best = null; const cand = (kind, safe) => { if (!best || safe > best.safe) best = { kind, target: q, safe }; };
  if (D < 34) cand('pass', passSpot(m, p.team, q, 1).val + .08);
  if (D < 34 && d * q.x > d * b.x - 4) { const s = throughSpot(m, p, q, gx / l, -q.z / l * .6); if (s && Math.abs(s.x) < FX - 5) cand('through', clamp(s.safe * clamp(.5 + s.margin * .6, 0, 1), 0, .92) + (d * s.x > T.offU ? .06 : -.05)); }
  if (D > 13) { const t = lobTime(D), x = q.x + q.vx * t * .7, z = q.z + q.vz * t * .7; if (Math.abs(x) < FX - 2 && Math.abs(z) < FZ - 2) cand('lob', lobSafety(m, p.team, x, z, t) * .82); }
  if (!best || best.safe < lim) return false;
  startKick(m, p, best.kind, best); return true;
}

function decide(m, p) {
  const P = devePasse(m, p);
  const T = m.tm[p.team], d = T.dir, b = m.ball, lv = T.lv;
  const pu = d * p.x, pw = d * p.z, pr = pressure(m, p);
  p.thinkT = P ? .12 : lv.think * (.7 + m.rng() * .6);
  if (P && cumpre(m, p, P, pr)) return;
  const gd = hyp(FX - pu, pw);
  // conduzir: amostra direções
  let dv = -9, ddx = d, ddz = 0, dfree = 0;
  for (let i = 0; i < 10; i++) {
    const a = (i - 4.5) * .55, cx = Math.cos(a), cz = Math.sin(a);  // em (u,w)
    const L = 7, nu = pu + cx * L, nw = pw + cz * L;
    if (nu > FX - 1 || nu < -FX + 2 || Math.abs(nw) > FZ - 1) continue;
    let free = 12;
    for (const q of m.tm[1 - p.team].on) {
      const rx = d * (q.x + q.vx * .25) - pu, rz = d * (q.z + q.vz * .25) - pw, al = rx * cx + rz * cz;
      if (al < -.5 || al > 13) continue;
      const per = Math.abs(rx * cz - rz * cx);
      const e = al + Math.max(0, per - 1.1) * 2.6;
      if (e < free) free = e;
    }
    const risk = clamp((7.5 - free) / 7.5, 0, 1) * (1.12 - p.a.dribble * .55);
    const turn = 1 - (cx * d * p.fx + cz * d * p.fz);
    let v = (1 - risk) * valueAt(nu, nw) * (nu > 30 ? .8 : 1.02) - risk * (.5 * valueAt(-pu, -pw) + .028) - turn * .004;
    v += clamp((free - 5) / 7, 0, 1) * (cx > .2 ? .012 : .003);        // campo livre convida a conduzir
    if (p.line === 'D' && pu < -15) v -= .008;
    if (v > dv) { dv = v; ddx = d * cx; ddz = d * cz; dfree = free; }
  }
  dv -= Math.max(0, p.holdT - 1.8) * .007;                         // não segurar a bola demais
  if (P) { // enquanto a linha não abre: conduz devagar, sem chutar nem ir para a linha de fundo
    if (pr < .8 || m.t - P.t0 < 1.5) { const seg = dfree < 3.5 || pu > 44 ? -1 : 1; p.wx = seg < 0 && pu > 44 ? -d * .5 : ddx; p.wz = seg < 0 && pu > 44 ? -Math.sign(p.z) : ddz; p.wsp = false; return; }
  }
  // finalizar
  let sv = -9;
  if (gd < 33 && !P) {
    const face = clamp(.6 + .5 * (p.fx * (d * FX - p.x) - p.fz * p.z) / (gd || 1), .3, 1);
    sv = xG(pu, pw) * shotBlock(m, p) * face * (.72 + p.a.shoot * .5) * 2.9 * m.tempo - (gd > 22 ? (gd - 22) * .005 : 0);
    if (p.line === 'D') sv *= .8;
  }
  const dif = m.score[p.team] - m.score[1 - p.team], fim = clamp((m.minute - 68) / 20, 0, 1), calma = fim * clamp(dif, -1, 1);      // ganhando no fim, segura; perdendo, arrisca
  const pass = bestPass(m, p, .3 - pr * .12 + T.sty.risco + calma * .09);
  const pv = pass ? pass.v + pr * .02 : -9;
  if (foraDaTela(m, p)) sv = -9;
  if (sv > dv * .95 && sv > pv * .95 && sv > .04) { startKick(m, p, 'shoot', {}); return; }
  // zona perigosa sob pressão: afasta
  if (pu < -30 && pr > .55 && Math.max(dv, pv) < .004) { longBall(m, p); return; }
  if (pass && pv > dv * 1.05 + (1 - pr) * Math.max(0, .017 - p.holdT * .007)) { startKick(m, p, pass.kind, pass); return; }
  p.wx = ddx; p.wz = ddz; p.wsp = dfree > 7 && p.stam > .15 && (pu > -20 || dfree > 10) && calma < .7;
  if (pu > -8 && pu < 32 && pr < .45 && !p.wsp) { let fr = 0; for (const q of T.on) if (d * q.x > pu + 2) fr++; if (fr < 3 || calma > .6) { p.wx *= .4; p.wz *= .4; } }      // sem apoio: segura a bola até o time subir
}

/* Condução com física: a bola rola LIVRE no gramado, com atrito, e só muda de velocidade quando um pé bate nela.
 * O toque é marcado uns instantes antes (p.tq: quando, que pé, para onde), para o pé chegar lá na tela, e ao acontecer
 * dá à bola a velocidade com que ela estará à frente do corpo no toque seguinte. Um toque por passada; mudar de rumo,
 * arrancar ou parar pede um toque extra na hora. p.tu guarda o último toque. players3d.js/keeper3d.js desenham o pé. */
// GAIT_V/GAIT_S têm de ser iguais às marchas de players3d.js (GAITS): é a mesma passada, senão o pé patina
const GAIT_V = [0, 1.35, 3.4, 4.8, 8.6], GAIT_S = [1, 1.56, 2.52, 3.03, 4.6], GAIT_D = [.34, .42, .48, .52, .6], GAIT_D0 = [.36, .47, .54, .6, .83], LOOSE = .72;
const LADO = .2;      // a bola corre na linha de fora do pé bom, à vista de quem olha por trás, e não escondida entre as pernas
const passo = v => gait(GAIT_S, v) * (1 + Math.max(0, v - 8.6) * .09);
// quem conduz dá passos curtos e rápidos; sem a bola, a passada abre um pouco mais. pb: 0 sem bola, 1 com ela
const passoDe = (p, v) => passo(v * (.9 - .16 * (p.pb || 0)));
// quanto a bola está exposta ao bote, na escala de folga em que as disputas foram calibradas
const exposed = (o, b) => { const s = hyp(b.x - o.x, b.z - o.z), v = hyp(o.vx, o.vz); const r = (s - gait(GAIT_D, v)) / LOOSE; return gait(GAIT_D0, v) + (r > 0 ? r * r / (r + .5) : r); };      // o avanço normal de cada toque não conta como bola exposta
function gait(tab, v) {
  let i = 0; while (i < 3 && v > GAIT_V[i + 1]) i++;
  return lerp(tab[i], tab[i + 1], clamp((v - GAIT_V[i]) / (GAIT_V[i + 1] - GAIT_V[i]), 0, 1));
}
const angDiff = (a, c) => { const d = a - c; return Math.atan2(Math.sin(d), Math.cos(d)); };
const footOf = p => (p.ref.foot === 'L' ? -1 : 1);
// segundos até o próximo pé chegar à frente, a pelo menos `min` de agora: é quando a bola será tocada de novo
function proxPasso(p, sp, min) {
  const cyc = passoDe(p, sp) * p.height / 180 / Math.max(sp, 1.6); let t = (footOf(p) > 0 ? (1.5 - p.gph) % 1 : 1 - p.gph) * cyc; while (t < min) t += cyc; return Math.min(t, .8);
}
function dribble(m, p, dx, dz, sprint, h) {
  const b = m.ball, dr = p.a.dribble, dl = hyp(dx, dz);
  const sx = b.x - p.x, sz = b.z - p.z, dist = hyp(sx, sz), sp = hyp(p.vx, p.vz);
  const busy = p.kick && !p.kick.done, still = dl < .15;
  const top = p.vtop * (sprint ? .84 + dr * .08 : .62 + dr * .07) * (busy ? .75 : 1) * (p.sk ? p.sk.v : 1);
  if (dist > 3.4) { setOwner(m, null); return; }
  if (!still) { dx /= dl; dz /= dl; }
  p.busca = !busy && (dist > 1.2 || p.busca && dist > .75 && hyp(b.vx, b.vz) < 1.2);      // bola parada longe do pé: chega até ela antes de voltar a conduzir
  if (p.busca || dist > (busy ? 1.55 : 1.2)) { p.tq = null; b.slideTo = Math.max(b.slideTo, .3); chaseBall(p, b, Math.max(top, p.vtop * .8), h); return; }     // domínio longo: ainda vai buscar
  const want = still ? 0 : top * Math.min(1, .35 + dl * .65);
  // meia-volta: freia junto com a bola à frente, puxa com o pé e só então sai para o outro lado
  const mvx = sp > .1 ? p.vx / sp : dx, mvz = sp > .1 ? p.vz / sp : dz, volta = !still && !busy && !p.sk && sp > 2.4 && mvx * dx + mvz * dz < -.35;
  p.volta = volta;
  { // o corpo também vai atrás da bola: corrige o lado e não passa por cima dela
    let vx = dx * want, vz = dz * want; if (!still && !busy) { const sd = clamp((sx * -dz + sz * dx - footOf(p) * LADO) * 2.4, -1.4, 1.4), ah = sx * dx + sz * dz; const cut = sp > 2.5 ? (p.vx * dx + p.vz * dz) / sp : 1, k = (ah < .22 && p.vx * dx + p.vz * dz > 1 ? .86 : 1) * (cut < .8 && !p.sk ? .72 : 1); vx = vx * k - dz * sd; vz = vz * k + dx * sd; }
    if (volta) { vx = -mvx * .5; vz = -mvz * .5; }
    accel(p, vx, vz, h, p.sk ? p.sk.k : userOn(m) === p ? 1.25 : 1.1);
  }
  b.sx = b.sy = b.sz = 0; b.slideTo = still || volta ? .3 : 0; m.pred.dirty = true;      // conduzindo, o pé já faz a bola rolar
  if (b.y > R + .02) b.vy = Math.min(b.vy, 0);
  if (busy) { // armando chute ou passe: ajeita para o ponto da batida
    p.tq = null;
    const D = p.kick.kind === 'shoot' || p.kick.kind === 'lob' ? .56 : .48, L = (p.kick.pe || footOf(p)) * .16, w = 13, ex = p.x + p.fx * D - p.fz * L - b.x, ez = p.z + p.fz * D + p.fx * L - b.z;
    let ax = (p.vx - b.vx) * 2 * w + ex * w * w, az = (p.vz - b.vz) * 2 * w + ez * w * w; const al = hyp(ax, az); if (al > 80) { ax *= 80 / al; az *= 80 / al; }
    b.vx += ax * h / (1 + w * h); b.vz += az * h / (1 + w * h); return;
  }
  const bs = hyp(b.vx, b.vz), wx = dx * want, wz = dz * want, foot = footOf(p), lat = -sx * p.fz + sz * p.fx, since = m.t - (p.tu ? p.tu.t : -9);
  if (volta) {
    const ah = sx * mvx + sz * mvz, tp = Math.max(.1, sp / 24); p.tq = p.tq && p.tq.vt ? p.tq : null;
    if (!p.tq && (!p.tu || since > .2) && ah < 1.15 && !(p.tu && p.tu.vt && since < .6 && ah > -.05)) p.tq = { t0: m.t, tc: m.t + .035, T: tp, f: foot, nx: -mvx, nz: -mvz, vt: 1, ja: 1 };
    if (p.tq && m.t >= p.tq.tc) { const q = p.tq; p.tq = null; if (dist < 1.2 && b.y < .5) { const px = p.x + p.vx * tp * .5 + mvx * .42 - b.x, pz = p.z + p.vz * tp * .5 + mvz * .42 - b.z, l = hyp(px, pz) || 1e-4, v = l / tp + .5 * SLIDE * tp; b.vx = px / l * v; b.vz = pz / l * v; b.kick = null; touched(m, p); p.tu = { t: m.t, f: q.f, x: b.x, z: b.z, nx: -mvx, nz: -mvz, vt: 1 }; } }
    return;
  }
  if (p.tq && m.t >= p.tq.tc) { // o pé chegou: bate na bola, se ela estiver ao alcance da perna
    const q = p.tq; p.tq = null;
    if (dist < 1.05 && b.y < .5) {
      const loose = still ? 0 : ((sprint ? .2 - dr * .13 : .02) + Math.abs(gauss(m)) * (sprint ? .11 : .03) * (1.1 - dr)) * clamp(sp / 6.5, .3, 1.15) * (userOn(m) === p ? 1 - m.assist * .4 : 1);
      const T = still || p.sk ? q.T : proxPasso(p, sp, .13), D = still ? .36 : gait(GAIT_D, want * .86) - .03 + loose, L = footOf(p) * LADO, ux = still ? p.fx : dx, uz = still ? p.fz : dz;
      let ax = wx - p.vx, az = wz - p.vz; const al = hyp(ax, az), AK = ax * p.vx + az * p.vz > 0 && sp > 1 ? 8 : 13, tr = Math.min(T, al / AK), k = al ? Math.min(1, AK * T / al) : 0; ax *= k; az *= k;      // onde o corpo estará no próximo toque
      const nx = p.x + p.vx * T + ax * (T - tr * .5) + ux * D - uz * L - b.x, nz = p.z + p.vz * T + az * (T - tr * .5) + uz * D + ux * L - b.z, n = hyp(nx, nz) || 1e-4;
      const v = still ? Math.sqrt(2 * SLIDE * n) : n / T + .5 * (ROLL + K_DRAG * n * n / (T * T)) * T, ix = nx / n * v - b.vx, iz = nz / n * v - b.vz, il = hyp(ix, iz) || 1;
      b.vx = nx / n * v; b.vz = nz / n * v; b.kick = null; touched(m, p);
      p.tu = { t: m.t, f: q.f, x: b.x, z: b.z, nx: ix / il, nz: iz / il };
    }
  }
  if (p.tq && !still && !p.tq.ja && p.tq.nx * dx + p.tq.nz * dz < .93 && p.tq.tc - m.t > .06) p.tq = null;      // mudou de rumo: troca o toque da passada pelo do corte
  if (!p.tq) {
    const cyc = passoDe(p, sp) * p.height / 180 / Math.max(sp, 1), left = (foot > 0 ? (1.5 - p.gph) % 1 : 1 - p.gph) * cyc, pe = foot;      // um toque por passada completa, sempre com o pé bom; o corpo é que se ajeita para a bola ficar na linha dele
    const mark = (tc, T, f) => { const l = hyp(sx, sz) || 1; p.tq = { t0: m.t, tc: m.t + tc, T, f, nx: still ? -sx / l : dx, nz: still ? -sz / l : dz }; };
    if (still) { if (since > .24 && (bs > .35 && bs > sp * .5 || hyp(sx - p.fx * .36, sz - p.fz * .36) > .2)) mark(.09, .25, pe); }
    else {
      const ahead = sx * dx + sz * dz, side = Math.abs(sx * -dz + sz * dx), cs = bs > .8 ? (b.vx * dx + b.vz * dz) / bs : 1, ag = p.sk ? .6 : 1;
      if (since > .13 * ag && (cs < .93 || side > .3 && since > .22 || bs < want * .45 || ahead < .16)) mark(.055 * ag, p.sk ? .2 : .27, pe);
      else if (left < .17 && since > .24) mark(Math.max(.05, left), clamp(cyc, .3, .8), foot);
    }
  }
}
function chaseBall(p, b, sp, h) {
  const tx = b.x + b.vx * .18 - p.x, tz = b.z + b.vz * .18 - p.z, l = hyp(tx, tz) || 1;
  accel(p, tx / l * sp, tz / l * sp, h, 1.12);
}

/* =====================================================================================
 * MOVIMENTO
 * ===================================================================================== */
// Leva a velocidade em direção a (vx,vz) com limites de aceleração, freada e curva (m/s²).
// O raio de giro mínimo resulta de v²/lateral: ~1.5 m trotando, ~5 m em velocidade máxima.
const AC = { go: 13, fwd: 8.6, fade: .7, brk: 16, side: 13 }, AC_GK = { go: 8.5, fwd: 5.2, fade: .72, brk: 11.5, side: 9.5 };
function accel(p, vx, vz, h, k) {
  const s = hyp(p.vx, p.vz), dvx = vx - p.vx, dvz = vz - p.vz, A = p.line === 'G' ? AC_GK : AC;
  if (s < 1.2) {
    const l = hyp(dvx, dvz), mx = (A.go + p.a.pace * 3) * k * h;
    const q = l > mx ? mx / l : 1; p.vx += dvx * q; p.vz += dvz * q; return;
  }
  const ux = p.vx / s, uz = p.vz / s;
  let al = dvx * ux + dvz * uz, la = -dvx * uz + dvz * ux;
  const fwd = (A.fwd + p.a.pace * 4.6) * (1 - A.fade * clamp(s / p.vtop, 0, 1)) * k * h, brk = A.brk * k * h, side = (A.side + p.a.dribble * 3 + p.a.pace * 1.5) * k * h;
  al = clamp(al, -brk, fwd); la = clamp(la, -side, side);
  p.vx += al * ux - la * uz; p.vz += al * uz + la * ux;
}
function moveTo(p, x, z, sp, h) {
  const dx = x - p.x, dz = z - p.z, l = hyp(dx, dz);
  if (l < .15) { accel(p, 0, 0, h, 1); return; }
  const v = p.line === 'G' ? Math.min(sp, Math.sqrt(12 * l), l * 4) : Math.min(sp, Math.sqrt(20 * l), l * 5);
  accel(p, dx / l * v, dz / l * v, h, 1);
}
function faceTo(p, x, z) { const dx = x - p.x, dz = z - p.z, l = hyp(dx, dz); if (l > .05) { p.fx = dx / l; p.fz = dz / l; } }
function turnBody(p, dx, dz, rate, h) {
  if (p.kick && !p.kick.done && p.kick.dx != null) { dx = p.kick.dx; dz = p.kick.dz; rate = Math.max(rate, 14); }   // vai bater: o corpo segue a bola
  if (p.volta && p.hasBall && !(p.tu && p.tu.vt)) rate = Math.min(rate, 6);      // antes de puxar a bola o corpo já começa a virar; depois vira de vez
  const l = hyp(dx, dz); if (l < 1e-4) return;
  let a = Math.atan2(p.fx * dz - p.fz * dx, p.fx * dx + p.fz * dz); if (p.kick && !p.kick.done && p.kick.pe) a = Math.sign(a) * Math.max(0, Math.abs(a) - .35);      // bate com o corpo um pouco aberto, sem girar até o fim
  const s = clamp(a, -rate * h, rate * h), c = Math.cos(s), n = Math.sin(s);
  const fx = p.fx * c - p.fz * n, fz = p.fx * n + p.fz * c, q = hyp(fx, fz);
  p.fx = fx / q; p.fz = fz / q;
}

const FEST = ['fe_punho', 'fe_chama', 'fe_escudo', 'fe_aviao', 'fe_dedo'];   // gestos por cima da corrida
const LOCK = { bicicleta: 1, peixinho: 1, fall: 1, slide: 1, dive_l: 1, dive_r: 1, gkpe: 1, gkes: 1, celebrate: 1, sad: 1, throwin: 1 };

const EFF_K = .95;                                // custo do esforço: ritmo mais alto com o mesmo cansaço no fim
function movePlayer(m, p, h) {
  // energia: o cansaço acompanha o relógio (90 min a ritmo normal ≈ -40), não o tempo real
  const sp = hyp(p.vx, p.vz), eff = sp / p.vbase;
  if (m.phase === 'play') {
    p.energy = Math.max(12, p.energy - h / m.halfDur * 60 * (.1 + eff * eff * EFF_K) * (1.3 - p.a.physical * .5));
  }
  p.stam = clamp(p.stam + (eff > .82 ? -(eff - .55) * .24 : (1 - eff) * .13) * h * 1.0, 0, 1);
  p.vtop = p.vbase * m.tm[p.team].lv.pace * (.84 + .16 * p.energy / 100) * (p.stam < .12 ? .84 : 1);
  if (p.stun > 0) p.stun -= h;
  if (p.kickCd > 0) p.kickCd -= h;
  if (p.touchCd > 0) p.touchCd -= h;
  if (p.tackleCd > 0) p.tackleCd -= h;
  if (p.act) {
    p.act.t += h;
    const a = p.act;
    if (p.kick && !p.kick.done) { const kd = kickDir(m, p, p.kick); if (kd) { p.kick.dx = kd[0]; p.kick.dz = kd[1]; } }
    let cedo = false;
    if (p.kick && !p.kick.done && m.phase === 'play' && !m.restart && !p.kick.acro && !m.ball.held) { // última passada: o corpo entra na bola; se ela ainda está chegando, espera encostar no pé (ou na testa)
      const b = m.ball, r = Math.max(p.kick.tc - a.t, 0), dx = b.x - p.x, dz = b.z - p.z, rx = b.vx - p.vx, rz = b.vz - p.vz, d = hyp(dx, dz), ex = dx + rx * r, ez = dz + rz * r, e = hyp(ex, ez), L = p.kick.head ? .45 : .8, g = e - L;
      if (r < .18 && g > 0 && g < .8) { const v = Math.min(3.4, g / Math.max(r, h)) * h / e; p.x += ex * v; p.z += ez * v; }
      cedo = d > L + .1 && d < 2.2 && -(dx * rx + dz * rz) / d > 2 && a.t < p.kick.tc + .1;
    }
    if (p.kick && !p.kick.done && a.t >= p.kick.tc && !cedo) executeKickSafe(m, p);
    if (p.tk && !p.tk.done && m.phase === 'play') {
      if (p.tk.kind === 'tackle' && a.t >= p.tk.tc) tackleContact(m, p);
      else if (p.tk.kind === 'slide') slideTick(m, p);
    }
    if (p.act && p.act.t >= p.act.dur) { if (p.act.name === 'slide') p.stun = .25; p.act = p.act.fest || null; p.kick = p.kick && p.kick.done ? null : p.kick; p.tk = null; p.dive = null; }
  }
  p.gph = (p.gph + (p.vx * p.fx + p.vz * p.fz < -.2 * sp ? -1 : 1) * sp * h / (passoDe(p, sp) * p.height / 180) + 1) % 1; p.pb = clamp((p.pb || 0) + (p.hasBall ? 5 : -5) * h, 0, 1);       // fase da passada
  p.x += p.vx * h; p.z += p.vz * h;
  if (p.lt > 0) { p.lt -= h; p.x += p.lx * h; p.z += p.lz * h; }                  // passada extra para alcançar a bola no domínio
  p.x = clamp(p.x, -FX - 3, FX + 3); p.z = clamp(p.z, -FZ - 3, FZ + 3);
}
function executeKickSafe(m, p) {
  const r = m.restart, ko = m.phase === 'kickoff';
  if (r && r.taker !== p) { p.kick.done = true; return; }
  if (m.phase === 'goal' || m.phase === 'halftime') { p.kick.done = true; return; }
  executeKick(m, p);
  if (r || ko) { m.restart = null; if (m.phase === 'deadball' || ko) m.phase = 'play'; for (const q of m.players) { q.set = false; q.inWall = false; } }
}

function separate(m) { // corpos não se atravessam
  const l = m.players, n = l.length;
  for (let i = 0; i < n; i++) {
    const a = l[i]; if (!a.onPitch) continue;
    for (let j = i + 1; j < n; j++) {
      const c = l[j]; if (!c.onPitch) continue;
      const dx = c.x - a.x; if (dx > .7 || dx < -.7) continue;
      const dz = c.z - a.z; if (dz > .7 || dz < -.7) continue;
      const d2 = dx * dx + dz * dz; if (d2 > .46 || d2 < 1e-8) continue;
      if (a.act && a.act.name === 'slide' || c.act && c.act.name === 'slide') continue;
      const d = Math.sqrt(d2), ov = (.68 - d) * .5, nx = dx / d, nz = dz / d;
      const wa = (1 - a.a.physical * .5), wc = (1 - c.a.physical * .5), s = wa + wc;   // o mais forte cede menos
      a.x -= nx * ov * 2 * wa / s * .5; a.z -= nz * ov * 2 * wa / s * .5; c.x += nx * ov * 2 * wc / s * .5; c.z += nz * ov * 2 * wc / s * .5;
      const rv = (c.vx - a.vx) * nx + (c.vz - a.vz) * nz;
      if (rv < 0) { a.vx += rv * nx * .5 * wa / s; a.vz += rv * nz * .5 * wa / s; c.vx -= rv * nx * .5 * wc / s; c.vz -= rv * nz * .5 * wc / s; }
    }
  }
}

/* =====================================================================================
 * COMPORTAMENTO INDIVIDUAL
 * ===================================================================================== */
const foraDoPe = (p, b) => hyp(b.x - p.x, b.z - p.z) > 1.12 || hyp(b.x - p.x + (b.vx - p.vx) * .12, b.z - p.z + (b.vz - p.vz) * .12) > 1.12;      // a bola corre para longe do pé: alcança antes de armar a batida
function playerThink(m, p, h) {
  const b = m.ball, T = m.tm[p.team], u = userOn(m);
  if (p.dive && p.act && !b.held && m.phase === 'play') { if (b.shot) secondSave(m, p); else scramble(m, p, h); }
  if (p.act && LOCK[p.act.name]) {
    if (p.kick && p.kick.acro && !p.kick.done) return;                                       // no ar: segue até a bola
    if (p.dive && p.act.t < p.dive.at) { p.vz = p.dive.v; p.vx *= 1 - 3 * h; return; }       // no ar não freia
    const fr = p.act.name === 'slide' ? 5.5 : p.dive ? 9 : p.act.name.charCodeAt(0) === 100 ? 2.2 : 7;    // atrito no gramado
    const s = hyp(p.vx, p.vz); if (s > 0) { const k = Math.max(0, s - fr * h) / s; p.vx *= k; p.vz *= k; }
    return;
  }
  if (p.stun > 0 && b.owner !== p) { accel(p, 0, 0, h, .5); return; }
  if (p === u && m.phase === 'play') { userControl(m, p, h); return; }
  if (p.line === 'G' && b.owner !== p) { keeper(m, p, h); return; }

  if (b.owner === p) {
    if (b.held) return;
    if (p.sk) { if (m.t > p.sk.fim || p.kick && !p.kick.done) p.sk = null; else { conduzFinta(m, p, h); return; } }
    if (p.a.dribble > .68 && p.stun <= 0 && !p.act && !(p.kick && !p.kick.done) && m.t > (p.skIA || 0) && T.dir * p.x > -5) { // os habilidosos do computador também driblam
      p.skIA = m.t + .3; let q = null, bd = 2.3; for (const o of m.tm[1 - p.team].on) { const e = hyp(o.x - p.x, o.z - p.z); if (o.line !== 'G' && e < bd) { bd = e; q = o; } }
      if (q && q !== u && m.rng() < (p.a.dribble - .6) * .45) { p.skIA = m.t + 4; const s = (q.x - p.x) * p.fz - (q.z - p.z) * p.fx > 0 ? -1 : 1, c = T.dir * .75, z = p.fz * .3 + s * p.fx * .9; startSkill(m, p, { mx: 0, mz: 0, sdir: { x: c, z: Math.abs(p.z + z * 3) > FZ - 2 ? -z : z } }); return; }
    }
    p.holdT += h; p.thinkT -= h; if (p.thinkT <= 0 && foraDoPe(p, b)) p.thinkT = .01;
    if (!(p.kick && !p.kick.done) && p.thinkT <= 0) decide(m, p);
    { const sv = hyp(p.vx, p.vz), fr = 1.3 + sv * .42, lx = T.dir * p.x, wx = p.wx || T.dir; p.wx = wx;
      if (lx > FX - fr && wx * T.dir > -.3) { p.wx = -T.dir * .45; p.wz = -(Math.sign(p.z) || 1); p.wsp = false; }      // linha de fundo: corta para dentro
      if (Math.abs(p.z) > FZ - fr * .8 && (p.wz || 0) * p.z > 0) p.wz = -Math.sign(p.z) * .25; }
    dribble(m, p, p.wx || T.dir, p.wz || 0, p.wsp, h);
    turnBody(p, p.kick && !p.kick.done && p.kick.target ? p.kick.target.x - p.x : p.vx, p.kick && !p.kick.done && p.kick.target ? p.kick.target.z - p.z : p.vz, 12, h);
    return;
  }
  const busy = p.kick && !p.kick.done;
  const chasing = !b.owner && m.phase === 'play' && (T.chase === p || T.cover === p && T.chase === u || b.target === p);
  if (chasing) {
    if (!busy) aiFirstTime(m, p);
    const D = b.target === p || nearestOpp(m, p) > 1.5 ? prepDom(m, p, 30) : (dropDom(p), null);
    if (D) { D.seen = m.t; if (D.go || D.t - m.t < Math.max(1.6, (p.itT || 0) + .25)) { moveDom(m, p, D, h); return; } }
    let tx = p.ix, tz = p.iz;
    if (p.itT == null || tx == null) { tx = b.x; tz = b.z; }
    else if (p.itOk === false && b.target !== p && b.y < 1.5) { // a bola está saindo: corre nela até o fim, sem parar na linha
      tx = clamp(b.x + b.vx * .22, -FX - .9, FX + .9); tz = clamp(b.z + b.vz * .22, -FZ - .9, FZ + .9); const q = hyp(tx - p.x, tz - p.z) || 1; accel(p, (tx - p.x) / q * p.vtop, (tz - p.z) / q * p.vtop, h, 1.15); turnBody(p, p.vx, p.vz, 12, h); return;
    }
    const l = hyp(tx - p.x, tz - p.z);
    if (b.target === p && p.itAt != null) { // chega junto com a bola: regula o ritmo em vez de esperar parado
      const v = Math.min(p.vtop, l / Math.max(.08, p.itT - (m.t - p.itAt)) * 1.04), q = 1 / (l || 1);
      accel(p, (tx - p.x) * q * v, (tz - p.z) * q * v, h, 1.1);
    } else if (l < .8 && p.itT > .35) moveTo(p, tx, tz, p.vtop * .5, h);
    else { const q = 1 / (l || 1); accel(p, (tx - p.x) * q * Math.min(p.vtop, l * 5 + 1), (tz - p.z) * q * Math.min(p.vtop, l * 5 + 1), h, 1); }
    if (b.target === p && p.itAt != null && p.itT - (m.t - p.itAt) < .8) abreCorpo(m, p, T.dir, -Math.sign(p.z) * .25, h); else turnBody(p, l > 2 ? p.vx : b.x - p.x, l > 2 ? p.vz : b.z - p.z, 11, h);
    return;
  }
  if (T.press === p && b.owner && b.owner.team !== p.team) { pressBall(m, p, h); return; }
  if (T.cover === p && b.owner && b.owner.team !== p.team) {
    const o = b.owner, gx = -T.dir * FX - o.x, gz = -o.z, l = hyp(gx, gz) || 1;
    moveTo(p, o.x + o.vx * .4 + gx / l * 6, o.z + o.vz * .4 + gz / l * 6, p.vtop * .97, h);
    turnBody(p, b.x - p.x, b.z - p.z, 9, h);
    return;
  }
  // quem conduz precisa de espaço: companheiro perto demais abre para o lado em que já está
  const dono = b.owner;
  if (dono && dono !== p && dono.team === p.team && m.phase === 'play' && !b.held) {
    const rx = p.x - dono.x, rz = p.z - dono.z, r = hyp(rx, rz);
    if (r < 4.6) {
      const cx = dono.vx, cz = dono.vz, cv = hyp(cx, cz), lado = cv > .5 ? Math.sign(cx * rz - cz * rx) || 1 : 0, nx = lado ? -cz / cv * lado : rx / (r || 1), nz = lado ? cx / cv * lado : rz / (r || 1);
      const v = Math.min(p.vtop * .9, 2.2 + (4.6 - r) * 1.5 + cv * .25), q = r < 1.6 ? .45 : .8;
      accel(p, nx * v + cx * q * .5, nz * v + cz * q * .5, h, 1.15); turnBody(p, p.vx, p.vz, 11, h); return;
    }
  }
  moveTo(p, p.tx, p.tz, p.ts, h);
  const mv = hyp(p.vx, p.vz);
  if (p.face && mv < 4.5) turnBody(p, p.face.x - p.x, p.face.z - p.z, 6, h); else if (mv > .6) turnBody(p, p.vx, p.vz, 11, h); else turnBody(p, b.x - p.x, b.z - p.z, 6, h);
}

function pressBall(m, p, h) {
  const b = m.ball, o = b.owner, T = m.tm[p.team], lv = T.lv;
  if (b.held) { moveTo(p, p.tx, p.tz, p.ts, h); return; }
  const gx = -T.dir * FX - o.x, gz = -o.z, gl = hyp(gx, gz) || 1;
  const dist = hyp(o.x - p.x, o.z - p.z), db = hyp(b.x - p.x, b.z - p.z);
  const goalSide = ((p.x - o.x) * gx + (p.z - o.z) * gz) / gl;
  // aproxima pelo lado do gol; perto, contém e escolhe a hora do bote
  const lead = clamp(dist * .11, 0, .9), off = dist > 3 ? 1.1 : lerp(1.35, .7, clamp(lv.press - .4, 0, 1));
  const tx = o.x + o.vx * lead + gx / gl * off, tz = o.z + o.vz * lead + gz / gl * off;
  const l = hyp(tx - p.x, tz - p.z), v = Math.min(p.vtop * (dist > 2.5 ? 1 : .88), hyp(o.vx, o.vz) + l * 3.2);
  if (l > .05) accel(p, (tx - p.x) / l * v, (tz - p.z) / l * v, h, 1);
  turnBody(p, b.x - p.x, b.z - p.z, 9, h);
  if (p.tackleCd > 0 || p.act && p.act.name === 'tackle') return;
  o.parT = hyp(o.vx, o.vz) < 1.6 ? (o.parM === m.t ? o.parT : (o.parT || 0) + h) : 0; o.parM = m.t;      // parado com a bola: o marcador não fica olhando
  const sep = exposed(o, b), rng = m.rng();
  // bola descolada do pé = hora do bote; senão, arrisca de tempos em tempos
  const rate0 = (sep > .98 ? 4.2 : sep > .74 ? 1.7 : .55) * lv.press * (goalSide > -.3 ? 1 : .5) * (userOn(m) === o ? 1 - lv.prot * .75 : 1) * (o.skBad > m.t ? 3 : 1) * (1 + clamp((o.parT - .5) * 2.4, 0, Math.abs(o.x) > FX - 9 ? 8 : 4)) * (m.promessa && m.promessa.para !== o && m.promessa.para.team === o.team ? .15 : 1);
  if (dist < 1.05 && goalSide < .1 && hyp(o.vx, o.vz) > 4.2 && !inBox(-T.dir, o.x, o.z) && m.rng() < .9 * h * (1.3 - p.a.defend)) { foul(m, p, o, .45); return; }      // batido na corrida: puxa a camisa
  if (db < 1.45 && rng < rate0 * h) startTackle(m, p);
  else if (db < 2.4 && db > 1.2 && sep > 1.0 && goalSide < .2 && !inBox(-T.dir, p.x, p.z) && rng < .25 * h * lv.press) startSlide(m, p);
}

// Bola chegando: a IA pode bater de primeira, cabecear ou afastar
function aiFirstTime(m, p) {
  const b = m.ball, T = m.tm[p.team], d = T.dir;
  if (p.act && !DOM[p.act.name] || p.dom && p.dom.go || p.kickCd > 0 || b.held) return;
  if (b.kick && b.kick.team !== p.team && m.t - b.kick.t < T.lv.react) return;
  if (!(p.acT > m.t) && !foraDaTela(m, p)) { const q = acrobacia(m, p, .95); if (q) { p.acT = m.t + 1.2; if (m.rng() < (q.acro === 'bicicleta' ? .12 + p.a.shoot * .3 : .55)) { startKick(m, p, 'shoot', q); return; } } }
  const i = predIdx(m, .3), y = m.pred.y[i], x = m.pred.x[i], z = m.pred.z[i];
  if (y > 1.35 && y < HEAD + (p.height - 180) * .01) {
    const dd = hyp(x - p.x - p.vx * .3, z - p.z - p.vz * .3);
    if (dd > .75 || Math.abs(x) > FX - .3) return;
    const pu = d * x, pw = d * z, gd = hyp(FX - pu, pw);
    if (gd < 17 && xG(pu, pw) > .07 && !foraDaTela(m, p)) startKick(m, p, 'shoot', { head: true });
    else if (pu < -28) { startKick(m, p, 'lob', { head: true, x: x + d * 16, z: z + Math.sign(z || 1) * 8 }); }
    else if (nearestOpp(m, p) > 1.9) return;                    // com espaço: domina (prepDom)
    else {
      const o = bestPass(m, p, .45);
      if (o && hyp(o.target.x - x, o.target.z - z) < 20) startKick(m, p, 'pass', { head: true, target: o.target });
      else startKick(m, p, 'lob', { head: true, x: x + d * 13, z });
    }
    return;
  }
  if (y > 1.2) return;
  const near = t => { const j = predIdx(m, t); return hyp(m.pred.x[j] - p.x - p.vx * t, m.pred.z[j] - p.z - p.vz * t) < .7; };
  const quick = !(p.fpT > m.t) && near(contactTime('pass'));
  if (quick) p.fpT = m.t + .35;
  const shot = !(p.ftT > m.t) && near(contactTime('shoot'));
  if (shot) p.ftT = m.t + .35;
  if (!quick && !shot) return;
  const pu = d * x, pw = d * z, gd = hyp(FX - pu, pw), pr = pressure(m, p);
  if (devePasse(m, p)) { if (quick && y < .6 && m.t > m.promessa.min) cumpre(m, p, m.promessa, .3); return; }
  if (shot && !foraDaTela(m, p) && gd < 18 && xG(pu, pw) * shotBlock(m, p) > .1 && m.rng() < .6 + pr * .3) { startKick(m, p, 'shoot', {}); return; }
  if (!quick) return;
  if (y < .5 && m.rng() < (.03 + pr * .2) * (.4 + p.a.pass)) {
    const o = bestPass(m, p, .62);
    if (o && o.kind !== 'lob' && o.v > valueAt(pu, pw) * .8) startKick(m, p, o.kind, o);
  } else if (pu < -34 && pr > .7 && m.rng() < .4) longBall(m, p);
}

/* ---------- Domínio preparado ----------
 * O jogador lê a trajetória (m.pred), escolhe o primeiro ponto em que dá para amortecer e chega nele já armando o corpo.
 * y = altura do centro da bola no toque (para 1,80 m), [lo, hi] = faixa aceita (acima de y ele salta um pouco),
 * d/l = bola à frente e para o lado do pé bom, dur = ação inteira, at = instante do toque dentro dela.
 * p.dom = plano atual; p.dom.go = já armando. A fase do clipe no toque fica em js/players3d.js (ACT.at). */
const DOM = {
  peito: { y: 1.33, lo: 1.2, hi: 1.66, d: .15, l: 0, dur: .7, at: .24, lim: 1.0 },
  coxa: { y: 1.12, lo: .96, hi: 1.24, d: .3, l: .18, dur: .66, at: .22, lim: 1.2 },
  dom_alto: { y: .7, lo: .55, hi: .84, d: .62, l: .27, dur: .62, at: .22, lim: 1.4 },
  control: { dur: .42, at: .14 }, sola: { dur: .46, at: .16 }, dom_lado: { dur: .46, at: .16 }      // rasteiras: só preparam o pé
};
const dropDom = p => { if (p.dom && p.dom.go && p.act && DOM[p.act.name] && p.act.t < p.dom.at) p.act = null; p.dom = null; };
function planDom(m, p, far) {
  const b = m.ball, P = m.pred, i0 = predIdx(m, 0), hs = p.height / 180, face = Math.atan2(p.fz, p.fx), foot = footOf(p);
  let best = null, bs = 9;
  for (let i = i0; i < Math.min(i0 + 54, PN - 1); i++) {
    const y0 = P.y[i], y1 = P.y[i + 1], x0 = P.x[i], z0 = P.z[i];
    if (Math.abs(x0) > FX || Math.abs(z0) > FZ) break;
    if (best && P.t + i * PH - m.t > bs) break;
    const ux = (P.x[i + 1] - x0) / PH, uz = (P.z[i + 1] - z0) / PH, uy = (y1 - y0) / PH, uh = hyp(ux, uz);
    for (const k of DOMS) {
      const c = DOM[k], yy = c.y * hs, f = (y0 - yy) * (y1 - yy) <= 0 && y0 !== y1 ? (y0 - yy) / (y0 - y1) : y0 > c.lo * hs && y0 < c.hi * hs ? 0 : -1;
      if (f < 0) continue;
      const t = P.t + (i + f) * PH - m.t; if (t < .05) continue;
      // de frente para a bola que chega (velocidade relativa), sem girar mais do que dá tempo
      const rx = ux - p.vx * .7, rz = uz - p.vz * .7, rl = hyp(rx, rz), a0 = rl > 1.5 ? Math.atan2(-rz, -rx) : face;
      const a = a0 + clamp(angDiff(face, a0), -c.lim, c.lim), turn = Math.abs(angDiff(a, face));
      if (turn > 9 * t) continue;
      const cx = Math.cos(a), cz = Math.sin(a), L = c.l * foot, bx = x0 + (P.x[i + 1] - x0) * f, bz = z0 + (P.z[i + 1] - z0) * f;
      const X = bx - cx * c.d + cz * L, Z = bz - cz * c.d - cx * L, ex = X - p.x, ez = Z - p.z, e = hyp(ex, ez);
      if (e > far || Math.max(0, hyp(ex - p.vx * .18, ez - p.vz * .18) - .12) > p.vtop * .9 * Math.max(0, t - .06)) continue;
      const v = e / t; if (v > 3.2 && (ex * cx + ez * cz) / e < -.3 && k !== 'dom_alto') continue;                // de costas e correndo não mata no peito
      const y = y0 + (y1 - y0) * f, s = t + Math.abs(y - yy) * .5 + v * .015 + (k === 'peito' ? Math.max(0, -uy / (uh + 1) - 1.1) * .3 : k === 'coxa' ? .03 : .07);
      if (s < bs) { bs = s; best = { name: k, t: m.t + t, x: X, z: Z, bx, bz, y, dy: y - yy, cx, cz, at: c.at, go: false }; }
    }
  }
  return best;
}
const DOMS = ['peito', 'coxa', 'dom_alto'];
// Pode preparar o domínio agora? Mantém p.dom em dia; devolve o plano enquanto ele vale
function prepDom(m, p, far) {
  const b = m.ball; let D = p.dom;
  if (b.owner || b.held || b.shot || p.kick && !p.kick.done || p.kickCd > .05 || p.stun > 0 || p.line === 'G' || b.off && b.off.list.indexOf(p) >= 0) { dropDom(p); return null; }
  if (b.kick && (b.kick.p === p || b.kick.team !== p.team && m.t - b.kick.t < m.tm[p.team].lv.react)) { dropDom(p); return null; }
  if (D && D.go) { // armado: só desiste se a bola mudou de rumo
    const q = (m.t < D.t ? D.t - m.pred.t : 0) / PH, i = clamp(Math.floor(q), 0, PN - 2), f = q - i, P = m.pred;
    if (m.t > D.t + .06 || m.t < D.t && hyp(lerp(P.x[i], P.x[i + 1], f) - D.bx, lerp(P.z[i], P.z[i + 1], f) - D.bz) + Math.abs(lerp(P.y[i], P.y[i + 1], f) - D.y) > .35) { dropDom(p); return null; }
    return D;
  }
  if (!D || m.t > (p.domT || 0) || m.pred.t > p.domP) { p.domT = m.t + .1; p.domP = m.pred.t; D = p.dom = planDom(m, p, far); }
  if (!D) { prepFoot(m, p); return null; }
  const rem = D.t - m.t;
  if (rem < .03) { p.dom = null; return null; }
  if (rem <= D.at && !(p.act && !DOM[p.act.name])) {
    const e = hyp(D.x - p.x, D.z - p.z); if (e > (hyp(p.vx, p.vz) + 2) * rem + .12) { p.dom = null; return null; }
    D.go = true; p.act = { name: D.name, t: D.at - rem, dur: DOM[D.name].dur, k: { dy: D.dy } };
  }
  return D;
}
// Bola baixa chegando: o pé já sai para recebê-la (sola parado, por dentro para o lado, ou simples)
function prepFoot(m, p) {
  if (p.act) return;
  const b = m.ball, P = m.pred, i0 = predIdx(m, 0);
  if (hyp(b.vx - p.vx, b.vz - p.vz) < 2.5) return;
  for (let i = i0 + 1; i < i0 + 6; i++) {
    const t = (i - i0) * PH; if (P.y[i] > .5 || hyp(P.x[i] - p.x - p.vx * t, P.z[i] - p.z - p.vz * t) > .52) continue;
    footAct(m, p); if (t < p.act.k.at) p.act.t = p.act.k.at - t; return;
  }
}
function footAct(m, p) {
  const i = m.input, u = p === userOn(m); let x, z;
  if (u) { x = i ? i.mx : 0; z = i ? i.mz : 0; } else { x = m.tm[p.team].dir; z = 0; }
  const l = hyp(x, z), a = l > .25 ? Math.atan2(p.fx * z - p.fz * x, p.fx * x + p.fz * z) : 0, s = hyp(p.vx, p.vz);
  const n = Math.abs(a) > .6 && Math.abs(a) < 2.7 ? 'dom_lado' : s < 1.8 ? 'sola' : 'control', c = DOM[n];
  p.act = { name: n, t: 0, dur: c.dur, k: { at: c.at } };
  if (n === 'dom_lado') p.act.k.mir = a > 0;                      // sai para a direita com a parte de dentro do pé esquerdo
}
// Leva o corpo ao ponto do toque: corre até lá, ajeita-se com passinhos e acerta os últimos centímetros. (wx,wz) = velocidade pedida pelo usuário
function moveDom(m, p, D, h, wx, wz) {
  const rem = Math.max(D.t - m.t, h), ex = D.x - p.x, ez = D.z - p.z, e = hyp(ex, ez) || 1e-6;
  if (D.go) {
    const vx = ex / rem, vz = ez / rem, v = hyp(vx, vz), q = v > p.vtop ? p.vtop / v : 1;
    accel(p, vx * q, vz * q, h, 1.7);
    const sx = (vx * q - p.vx) * h, sz = (vz * q - p.vz) * h, s = hyp(sx, sz), k = Math.min(.6, 1.3 * h / (s || 1)); p.x += sx * k; p.z += sz * k;
  } else {
    let tx = ex, tz = ez, v;
    if (e < 1.6 && rem > .3) { // chega um passo atrás, ajeita-se de lado e entra na bola: nunca vira estátua
      const w = Math.sin(m.t * 7 + p.slot) * .26 * clamp(rem * 1.5 - .4, 0, 1), k = Math.min(.55, (rem - .3) * .9);
      tx += -D.cz * w - D.cx * k; tz += D.cx * w - D.cz * k;
    }
    const l = hyp(tx, tz) || 1; v = Math.min(p.vtop, Math.max(l / rem, Math.min(l * 4.5, l / rem * 1.5 + 1)));
    let vx = tx / l * v, vz = tz / l * v;
    if (wx != null) { const k = clamp(1.25 - rem * .9, .35, .95); vx = lerp(wx, vx, k); vz = lerp(wz, vz, k); }
    accel(p, vx, vz, h, 1.2);
  }
  if (e > 1.6 && rem > .45) turnBody(p, p.vx, p.vz, 9, h); else turnBody(p, D.cx, D.cz, 10, h);
}

/* ---------- Goleiro ---------- */
const ESQ_P = .8;      // chance de o esquadro armado cobrir a bola que passa pelo corpo
const PERNA_T = .26;     // tempo para a perna chegar esticada (s)
const GK_STEP = 4.2, GK_EXT = .4;     // passo lateral (m/s) e tempo para esticar o corpo todo (s)
// Gente na frente da bola: demora mais a ver o chute sair
function gkBlind(m, p, s) {
  const b = m.ball, dx = p.x - b.x, dz = p.z - b.z, D = hyp(dx, dz) || 1; let n = 0;
  for (const t of m.tm) for (const q of t.on) { if (q === p || q === s) continue; const rx = q.x - b.x, rz = q.z - b.z, al = (rx * dx + rz * dz) / D; if (al > .8 && al < D - 1 && Math.abs(rx * dz - rz * dx) / D < .55) n++; }
  return Math.min(.14, n * .07);
}
// Bola com efeito parece ir para fora (ou para o meio) e volta: quanto mais ela curva, mais ele demora a acreditar
function gkFooled(m, p) {
  const b = m.ball, P = m.pred; if (!b.sy || Math.abs(b.vx) < 3) return 0;
  const gx = Math.sign(b.vx) * FX; let i = predIdx(m, 0); while (i < PN - 1 && (P.x[i] - gx) * b.vx < 0) i++;
  const dev = Math.abs(b.z + b.vz / b.vx * (P.x[i] - b.x) - P.z[i]);
  return Math.min(.2, dev * clamp(.075 - p.a.defend * .035 + gauss(m) * .025, 0, .1) / m.tm[p.team].lv.gk);
}
function keeper(m, p, h) {
  const b = m.ball, T = m.tm[p.team], d = T.dir, u = d * b.x, w = d * b.z, lv = T.lv;
  const pu = d * p.x;
  if (m.phase === 'deadball' && p.set) {
    moveTo(p, p.tx, p.tz, p.ts, h); turnBody(p, b.x - p.x, b.z - p.z, 8, h);
    return;
  }
  const usr = userOn(m) === p;
  // reação a chutes: só depois do tempo de reação
  const sh = b.shot && b.shot.p.team !== p.team ? b.shot : null;
  const heading = !b.owner && (sh || d * b.vx < -7) && u < 0;
  if (heading && m.phase === 'play') {
    const pen = sh && sh.pen;
    if (sh && !pen && p.antT !== sh.t) { p.antT = sh.t; p.blind = gkBlind(m, p, sh.p) + gkFooled(m, p); p.anti = hyp(sh.p.x - p.x, sh.p.z - p.z) < 9 && m.rng() < clamp(lv.gk * .7 - .3, .2, .6); }   // de perto, às vezes se antecipa e fecha o canto
    const rt = pen || p.anti && sh ? .02 : (.13 + Math.min(lv.react, .4) * .42 + (1 - p.a.defend) * .16) / (.5 + .5 * lv.gk) + (sh ? p.blind : 0);
    const t0 = sh ? sh.t : Math.max(b.kick ? b.kick.t : -9, b.devT || -9);      // desviou: tem de ler de novo
    const see = Math.min(rt, .1 + rt * .4);                // já se mexe antes de ler tudo: o que falta de leitura vira alcance menor
    if (m.t - t0 > see) {
      if (p.savT !== t0) { // lê a trajetória uma vez, com erro humano
        p.savT = t0;
        let er = (.73 - p.a.defend * .46) * (sh ? (p.anti ? .8 : 1) : .6) / lv.gk;
        if (sh && !pen) er *= clamp((hyp(b.vx, b.vz) - 10) / 14, .45, 1);                    // chute fraco quase não engana
        p.ez = gauss(m) * er; p.ey = gauss(m) * er * .7;
        p.guess = pen && m.rng() < .5;                 // pênalti: escolhe um canto antes de ler a batida
        if (pen) p.ez *= 1.7;
        p.eu = pen && m.gkEu && m.gkEu.team === p.team ? m.gkEu : null; if (p.eu) { p.guess = false; p.ez = p.ey = 0; p.euOk = m.rng() < .95; }      // disputa de pênaltis: quem joga escolhe o lado
      }
      // cruzamento da trajetória com o plano do goleiro
      const P = m.pred, i0 = predIdx(m, 0); let hit = -1;
      for (let i = i0; i < PN; i++) if (d * P.x[i] < Math.max(pu + .25, -FX + .2)) { hit = i; break; }
      let goalB = false;
      for (let i = i0; i < PN; i++) if (d * P.x[i] < -FX) { goalB = Math.abs(P.z[i]) < GH + .9 && P.y[i] < GBAR + .6; break; }
      if (hit >= 0 && goalB) {
        const tl = (hit - i0) * PH, cr = clamp(tl * 2.6, .5, 1), tz = (p.guess ? -1 : 1) * P.z[hit] + p.ez * cr * (pen ? 1 : clamp(.25 + Math.abs(P.z[hit] - p.z) * .55, .25, 1.35)), ty = clamp(P.y[hit] + p.ey * cr, .12, 2.6), certo = !p.eu || (p.eu.z ? p.eu.z * P.z[hit] > .45 : Math.abs(P.z[hit]) < 1.1), dz = (certo ? tz : p.eu.z * 2.2) - p.z, ad = Math.abs(dz);
        const vd = (2.9 + p.a.defend * 1.9 + p.a.physical * .5) * (.85 + lv.gk * .15);     // velocidade do mergulho
        const side = Math.sign(dz) || 1, read = m.t - t0 > rt, av = tl + m.t - t0 - rt;      // av: tempo útil depois de ler a bola
        // cada salto tem seu tempo de voo; até lá ele se ajeita com passos laterais
        const lead = clamp(.2 + (ad - .5) * .13 + Math.max(0, ty - 1.4) * .06, .2, .44);
        if (ad < .5) { // bola no corpo: prepara as mãos na altura dela
          if (read) moveTo(p, p.x, tz, 4.5, h); else accel(p, 0, 0, h, 1);
          if (tl < .3 && !p.act && sh && !pen && ty < .9 && ad > .2 && hyp(sh.p.x - p.x, sh.p.z - p.z) < ESQ_D) esquadro(p, side, Math.max(.1, tl));
          else if (tl < .3 && !p.act) p.act = { name: 'save', t: 0, dur: tl + .4, k: { at: Math.max(.1, tl), y: ty, e: 0 } };
        } else if (tl > lead) { if (read && ad > .8) accel(p, 0, side * GK_STEP, h, 1); else accel(p, 0, 0, h, 1); }
        else { // mergulho: a mão chega ao ponto junto com a bola (at)
          const at = Math.max(.12, tl); let ext = 1.25 * clamp(av / GK_EXT, .3, 1); let go = clamp(ad - ext * .92, 0, Math.min(vd, 5.5) * Math.max(.05, Math.min(av, at)));
          if (p.eu && certo) { ext = p.euOk ? 1.25 : .75; go = clamp(ad - (p.euOk ? 1.12 : 1.3), 0, 2.4); }      // acertou o canto: já saltou antes, chega na maioria
          const yr = P.y[hit], sd = sh ? hyp(sh.p.x - p.x, sh.p.z - p.z) : 99, chao = !pen && yr < .6;      // rasteira perto do meio é com a perna, de qualquer distância
          const es = !pen && (sd < ESQ_D && yr < 1.25 && ad < (yr < .95 ? 1.2 : .9) || chao && ad < .85), pe = chao && !es && ad < 1.6;
          if (es || pe) ext = Math.max(ext, 1.2 * clamp(av / PERNA_T, .3 + .22 * lv.gk, 1));
          if (pen) { const teto = (yr > 1.55 ? 1.85 : 2.5) + m.rng() * .95; go = Math.min(go, Math.max(0, teto - Math.min(ext, 1.2))); ext = Math.min(ext, teto - go); }
          const e = clamp(ad - go, .35, Math.max(.35, ext)), tarde = (es || pe) && ad - go > e + .28 ? .13 : 0, ev = Math.max(e, Math.min(1.1, ad - go - .5));       // ev: batido, ainda estica o braço (só no desenho)
          // de perto não dá tempo de voar: esquadro fecha o corpo; rasteira mais aberta, espacate; de longe, o salto
          p.act = pe || es ? { name: es ? 'gkes' : 'gkpe', t: 0, dur: at + tarde + (es ? .6 : .75), k: { at: at + tarde, y: yr, e: Math.min(ev, .95), l: side * p.fx > 0 ? -1 : 1 } }
            : { name: side * p.fx > 0 ? 'dive_r' : 'dive_l', t: 0, dur: at + (ev < .7 ? .6 : .95), k: { at, y: ty, e: ev, um: ev > .98 && m.rng() < .7 ? 1 : 0 } };      // direita do corpo em z ≈ fx; um: uma mão só
          p.dive = { s: side, y: ty, ext: e, at, v: side * go / at, pe: pe || es };
          p.vz = p.dive.v; p.vx *= .2; p.kick = null;
        }
        turnBody(p, b.x - p.x, b.z - p.z, 6, h);
        return;
      }
    }
  }
  if (usr && m.input && hyp(m.input.mx, m.input.mz) > .2) { accel(p, m.input.mx * p.vtop * .75, m.input.mz * p.vtop * .75, h, 1); turnBody(p, b.x - p.x, b.z - p.z, 8, h); return; }
  // cruzamento alto na pequena área: sai para cortar se chega antes de todo mundo
  if (m.phase === 'play' && !b.owner && b.kick && b.kick.team !== p.team && !b.shot && b.y > 1 && !usr) {
    if (p.saiT !== b.kick.t) { p.saiT = b.kick.t; p.sai = m.rng() < clamp(.45 + p.a.defend * .4 * lv.gk + p.a.physical * .1, .5, .93); p.saiE = (m.rng() - .5) * .5 / lv.gk; }
    if (p.sai && m.t - b.kick.t > .3) {
      const P = m.pred, i0 = predIdx(m, 0); let best = null;
      for (let i = i0; i < PN; i += 2) { const y = P.y[i], up = d * P.x[i] + FX; if (up < .4 || up > 9 || Math.abs(P.z[i]) > 9.5) continue; if (y > 2.65 || y < 1.2) continue;
        const t = (i - i0) * PH, l = Math.max(0, hyp(P.x[i] - p.x, P.z[i] - p.z) - .45); if (l / (p.vtop * .92) + .15 > t + p.saiE) continue;
        let q = 0; for (const o of m.tm[1 - p.team].on) if (hyp(o.x - P.x[i], o.z - P.z[i]) / 7 + .1 < t - .55) q++; best = { x: P.x[i], z: P.z[i], y, t, q }; break; }
      if (best && best.q < 3) {
        const l = hyp(best.x - p.x, best.z - p.z) || 1, v = Math.min(p.vtop, l / Math.max(.08, best.t - .05)); accel(p, (best.x - p.x) / l * v, (best.z - p.z) / l * v, h, 1); turnBody(p, b.x - p.x, b.z - p.z, 9, h);
        if (!p.act && best.t < .3 && best.y > 1.35) { m.nSai = (m.nSai || 0) + 1; p.act = { name: nearestOpp(m, p) < 1.8 ? 'punch' : 'save', t: 0, dur: best.t + .5, k: { at: Math.max(.1, best.t), y: best.y, e: 0 } }; }
        return;
      }
    }
  }
  // bola solta ao alcance: sai
  const loose = !b.owner && m.phase === 'play' && T.chase === p && inBox(-d, p.ix, p.iz);
  let otherT = 9;
  if (loose) { const q = m.tm[1 - p.team].chase; if (q) otherT = m.tm[1 - p.team].chaseT; }
  const back = b.kick && b.kick.team === p.team, peq = loose && naPequena(d, b);      // na pequena área ele ataca a bola mesmo na dividida
  if (loose && (p.itT < otherT + (peq ? .4 : -.12) || back || b.target === p)) {
    const l = hyp(p.ix - p.x, p.iz - p.z) || 1; accel(p, (p.ix - p.x) / l * p.vtop, (p.iz - p.z) / l * p.vtop, h, 1);
    turnBody(p, b.x - p.x, b.z - p.z, 9, h);
    // bola pelo alto: sobe para encaixar ou, com gente em cima, soca
    const ia = predIdx(m, .27), ya = m.pred.y[ia];
    if (!p.act && ya > 1.35 && ya < 2.6 && hyp(m.pred.x[ia] - p.x - p.vx * .27, m.pred.z[ia] - p.z - p.vz * .27) < .75) p.act = { name: ya > 1.65 && nearestOpp(m, p) < 2 ? 'punch' : 'save', t: 0, dur: .8, k: { at: .27, y: ya, e: 0 } };
    return;
  }
  // atacante cara a cara: fecha o ângulo e vai nos pés
  const o = b.owner && b.owner.team !== p.team ? b.owner : null;
  const gd = hyp(u + FX, w);
  let out = clamp(gd * .16, .6, 5.5);
  if (u > 10) out = clamp(4 + (u + 5) * .13, 4, 11);         // time no ataque: adianta-se
  if (o && gd < 21) {
    let cover = 0;
    for (const q of T.on) if (q !== p && hyp(-FX - d * q.x, q.z) < gd - .5 && Math.abs(q.z - o.z * .7) < 5) cover++;
    if (!cover) out = Math.min(gd * .55, 8.5);
    if ((!cover || gd < 7) && gd < 17 && u < -FX + 17 && u > -FX - .3 && b.y < 1.2) { faceOff(m, p, o, h); return; }
  }
  const gl = Math.max(.5, gd), tu = -FX + out * clamp((u + FX) / gl, .12, 1), tw = clamp(w * out / gl, -3.3, 3.3);
  const l = hyp(d * tu - p.x, d * tw - p.z);
  moveTo(p, d * tu, d * tw, l > 5 ? p.vtop * .8 : gd < 30 ? 4.6 : 3, h);
  turnBody(p, b.x - p.x, b.z - p.z, 8, h);
}

/* Um contra um: o goleiro sai até fechar o ângulo, planta os pés (dá tempo de finalizar) e se joga quando a bola
 * chega perto. Em cada duelo ele ou lê o corte ou cai nele (duel.f): enganado, enxerga o rumo do atacante com atraso.
 * Correr reto ou abrir para o lado sem mudar de rumo não engana. Depois que se joga não corrige e demora a levantar. */
const gkFoot = (x, z) => { // pé da linha que o goleiro fecha: bissetriz das traves; colado no gol, puxa para o primeiro pau
  x = Math.max(.5, x); const a = hyp(x, z - GH), c = hyp(x, z + GH), f = clamp((11.5 - hyp(x, z)) / 3, 0, 1);
  return lerp(GH - 2 * GH * a / (a + c), clamp(z * .4, -2.3, 2.3), f);
};
const ESQ_D = 6.5;       // até esta distância do chute o goleiro bloqueia em esquadro em vez de voar
function esquadro(p, side, at) { p.act = { name: 'gkes', t: 0, dur: at + .65, k: { at, y: .5, e: .6, l: side * p.fx > 0 ? -1 : 1 } }; p.kick = null; }
function faceOff(m, p, o, h) {
  const b = m.ball, T = m.tm[p.team], d = T.dir, lv = T.lv, ab = lv.gk * (.8 + p.a.defend * .35);
  let r = p.duel; if (!r || r.o !== o || m.t - r.t > .5) r = p.duel = { o, x: b.vx, z: b.vz, f: m.rng() < .29 * Math.pow(.86 / ab, 2.4) };
  const kr = r.f ? 1 - Math.exp(-h * ab / .16) : 1; r.x += (b.vx - r.x) * kr; r.z += (b.vz - r.z) * kr; r.t = m.t;
  const gx = d * -FX, dbx = b.x - p.x, dbz = b.z - p.z, near = hyp(dbx, dbz) || .01;
  const ax = b.x + r.x * .24, az = b.z + r.z * .24, gz = gkFoot(d * (ax - gx), az), ix = d * Math.max(d * (ax - gx), .05), iz = az - gz, D = hyp(ix, iz) || .01;
  const beaten = d * (b.x - p.x) < .15, vr = Math.abs((r.x - p.vx) * dbz - (r.z - p.vz) * dbx) / near, sep = exposed(o, b);
  const winding = o.kick && !o.kick.done || userOn(m) === o && m.input && m.input.shootHeld;
  const fell = r.f && near < 3.8 && near > 1.5 && Math.abs((b.vx - r.x) * dbz - (b.vz - r.z) * dbx) / near > 3;     // caiu no corte
  if (!p.act && p.stun <= 0 && inBox(-d, b.x, b.z) && (near < 1.15 || fell || near < (r.f ? 2 : 1.5) && !winding && (sep > .8 || beaten || r.f || vr > 3))) {
    const er = (.12 + clamp(vr - 2, 0, 5) * .062) / ab, at = .27, tx = b.x + r.x * .2 + gauss(m) * er, tz = b.z + r.z * .2 + gauss(m) * er;
    const dz = tz - p.z, side = Math.sign(dz) || 1, e = clamp(Math.abs(dz), .35, 1.05), go = Math.max(0, Math.abs(dz) - e);
    p.fx = d; p.fz = 0;
    p.act = { name: side * p.fx > 0 ? 'dive_r' : 'dive_l', t: 0, dur: at + .7, k: { at, y: .2, e } };
    p.dive = { s: side, y: .2, ext: e, at, v: clamp(side * go / at, -5.5, 5.5), feet: 1 };
    p.vz = p.dive.v; p.vx = clamp((tx - d * .15 - p.x) / at, -6, 6); p.kick = null; return;
  }
  // o atacante armou o chute de perto: arma o esquadro antes da batida, com a perna no lado mais aberto
  if (o.kick && !o.kick.done && o.kick.kind === 'shoot' && !p.act && p.stun <= 0 && near < 4 && !beaten) { p.vx *= .3; p.vz *= .3; esquadro(p, Math.sign(dbz + b.vz * .1) || 1, .2); p.act.arm = 1; return; }
  const still = hyp(o.vx, o.vz) < 1.2 && near < 4.5;
  const q = still ? Math.max(D - .6, .55) : clamp(D - .9, .55, Math.min(D * .62, 4.4)), tx = gx + ix / D * q, tz = gz + iz / D * q, sp = Math.min(p.vtop * .95, near < 4.5 ? 5.4 + ab * 1.8 : 5 + ab * 1.1);
  let vx = (tx - p.x) * 6, vz = (tz - p.z) * 6; const l = hyp(vx, vz); if (l > sp) { vx *= sp / l; vz *= sp / l; }
  accel(p, vx, vz, h, 1.9); turnBody(p, dbx, dbz, 10, h);
}

// Rebote vivo: levanta mais rápido e se arrasta para a linha entre a bola e o gol. No duelo perdido (feet) não.
function scramble(m, p, h) {
  const b = m.ball, v = p.dive, d = m.tm[p.team].dir;
  if (v.feet || p.act.t < v.at + .24 || !inBox(-d, b.x, b.z) || b.owner && b.owner.team === p.team) return;
  p.act.t += h * .5;
  const u = clamp((d * p.x + FX) / Math.max(1, d * b.x + FX), 0, 1), dz = clamp(b.z * u, -3, 3) - p.z;
  p.z += clamp(dz * 4, -1.6, 1.6) * h;
}
// Segundo lance: caído depois de uma defesa, às vezes ainda se estica para o rebote (uma tentativa por chute).
function secondSave(m, p) {
  const b = m.ball, sh = b.shot, v = p.dive, d = m.tm[p.team].dir, lv = m.tm[p.team].lv;
  if (sh.p.team === p.team || !p.act || p.act.t < v.at + .1 || sh.pen || p.twoT === sh.t) return;
  p.twoT = sh.t;
  if (m.rng() > clamp(lv.gk * (.7 + p.a.defend * .4), .2, .85)) return;
  const P = m.pred, i0 = predIdx(m, 0); let i = i0;
  while (i < PN && d * P.x[i] > Math.max(d * p.x, -FX + .15)) i++;
  if (i >= PN) return;
  const tl = (i - i0) * PH, dz = P.z[i] + gauss(m) * .15 / lv.gk - p.z, ad = Math.abs(dz), side = Math.sign(dz) || v.s, at = Math.max(.1, tl);
  if (P.y[i] > 1.3 || ad > 2.3) return;                                    // do chão não alcança bola alta nem longe
  const go = clamp(ad - .9, 0, 3.6 * at), e = clamp(ad - go, .35, 1.05), y = clamp(P.y[i], .15, 1.1);
  p.act = { name: side * p.fx > 0 ? 'dive_r' : 'dive_l', t: 0, dur: at + .75, k: { at, y, e } };
  p.dive = { s: side, y, ext: e, at, v: side * go / at, two: 1 }; p.vz = p.dive.v; p.kickCd = 0;
}

// Contato do goleiro com a bola (mãos). Retorna true se tocou.
function keeperHands(m, p) {
  const b = m.ball, d = m.tm[p.team].dir;
  if (b.held || p.kickCd > 0 || !inBox(-d, b.x, b.z) && !p.dive || b.owner && b.owner.team === p.team) return false;
  if (b.kick && b.kick.team === p.team && b.kick.p !== p && b.kick.kind !== 'shot' && m.pass && b.last === b.kick.p) return false; // recuo: joga com os pés
  const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy + b.vz * b.vz);
  let dist, q = p.a.defend * m.tm[p.team].lv.gk, far = 0;
  // à queima-roupa ele já está de pernas e braços abertos: fecha uns 60 cm para cada lado (uma chance por chute)
  const s0 = b.shot; let wall = false;
  if (s0 && !s0.pen && s0.p.team !== p.team && !(p.dive && p.act && p.act.t > p.dive.at) && b.y < 1.25 && m.t - s0.t < .3) {
    if (p.wallT !== s0.t) { p.wallT = s0.t; const arm = p.act && p.act.arm; p.wall = hyp(s0.p.x - p.x, s0.p.z - p.z) < (arm ? 5.5 : 4) && m.rng() < (arm ? clamp(q * ESQ_P, .2, .9) : clamp(q * .34, .12, .5)); }
    const dz = Math.abs(b.z - p.z); wall = p.wall && Math.abs(b.x - p.x) < .3 && dz < (p.act && p.act.name === 'gkes' ? b.y < .45 ? .95 : .75 : .68);
    if (wall && !p.act) esquadro(p, Math.sign(b.z - p.z) || 1, .08);
  }
  if (p.dive) { // distância até o segmento tronco → mãos
    const f = clamp(p.act ? p.act.t / p.dive.at : 1, 0, 1) ** 1.5, ez = p.dive.s * p.dive.ext * f, hy = lerp(1.0, p.dive.y, f), by = Math.min(1.0, lerp(1, p.dive.y, f * .8));
    const vz = ez, vy = hy - by, t = clamp(((b.z - p.z) * vz + (b.y - by) * vy) / (vz * vz + vy * vy + 1e-6), 0, 1);
    far = t;
    dist = Math.sqrt((b.x - p.x) ** 2 * .6 + (b.z - p.z - vz * t) ** 2 + (b.y - by - vy * t) ** 2);
    if (dist > .3 + q * .1 + (p.dive.feet ? (p.act && p.act.t > p.dive.at + .15 ? -.08 : .22) : p.dive.two ? .2 : 0) && !wall) return false;      // já caído, só o corpo atrapalha
  } else {
    if (p.stun > 0 && sp > 6) return false;
    const dh = hyp(b.x - p.x, b.z - p.z), r = sp > 23 ? .5 : sp > 8 ? .64 : .95;
    const top = 2.35 + p.a.physical * .25;
    if (dh > r && !wall || b.y > top) return false;
    // chute de perto passa antes de os braços reagirem
    if (b.shot && sp > 12 && m.t - b.shot.t < .16 && dh > .32 && !wall) return false;
    dist = dh;
  }
  let duel = null;                                            // bola tirada do pé de um atacante
  if (b.owner && b.owner !== p) { duel = b.owner; if (!p.dive && hyp(duel.x - b.x, duel.z - b.z) < .4 && m.rng() < .5) return false; duel.st.lost++; duel.stun = Math.max(duel.stun, .4); duel.kickCd = Math.max(duel.kickCd, .55); duel.kick = null; }
  const sh = b.shot && b.shot.p.team !== p.team ? b.shot : null;
  if (b.off && b.off.team === p.team) b.off = null;
  if (sh) {
    if (sh.on) {
      p.st.saves++; if (!sh.sot) { sh.p.st.sot++; m.stats[sh.p.team].sot++; sh.sot = true; }
      rate(m, p, .22 + sh.xg * .6, 'Defesa'); ev(m, 'save', p, { shooter: sh.p.ref.name, text: `Defesa de ${p.ref.name}` });
      if (sh.xg > .3) rate(m, sh.p, -.12, 'Chance perdida');
    }
    m.lastShot = sh;
  }
  if (m.pass) { if (m.pass.team === p.team) resolvePass(m, p); else losePass(m); }
  const catchP = clamp(1.25 - sp * .042 + q * .35 - far * .35 - (p.dive ? .1 : 0) + (duel ? .1 : 0), .02, .99);
  setOwner(m, null); touched(m, p); b.shot = null; b.target = null;
  const fist = p.act && p.act.name === 'punch';
  const pe = p.dive && p.dive.pe && p.act && p.act.name === 'gkpe' || p.act && p.act.name === 'gkes', um = p.dive && far > .7 && p.act && p.act.k && p.act.k.um;
  if (!fist && !pe && m.rng() < catchP * (um ? .35 : 1)) { // agarra
    p.hb = [b.x - p.x, b.y, b.z - p.z]; setOwner(m, p); b.held = true; b.vx = b.vy = b.vz = b.sx = b.sy = b.sz = 0; p.gkT = 0; p.kickCd = 0;
    if (!p.dive) p.act = { name: 'catch', t: 0, dur: .6, k: { at: .05, y: p.hb[1], e: 0 } };
  } else { // espalma para o lado
    const s = p.dive ? p.dive.s : Math.sign(b.z - p.z) || 1, k = clamp(sp * .38, fist ? 7 : 3, 10);
    b.vx = d * k * (fist ? 1 : .15 + m.rng() * .55) * (far > .75 && m.rng() < .5 ? -1.0 : 1); b.vz = s * k * (.55 + m.rng() * .5);
    b.vy = b.y > 1.4 ? 2.5 + m.rng() * 2.5 : m.rng() * 2; b.sx = b.sy = b.sz = 0; p.kickCd = .45; m.poss = p.team;
    if (pe && sh) { b.vz = s * clamp(sp * .4, 6, 11); b.vx = d * (.5 + m.rng() * 2.5); }      // bloqueio de perna ou de corpo: manda para o lado, longe da frente do gol
    if (sh && far > .6 && p.dive && !pe && !p.dive.feet && m.rng() < .7) {      // ponta dos dedos: a bola segue, mas por cima do travessão ou por fora da trave
      const gx = Math.max(.25, Math.abs(-d * FX - b.x)), sz = Math.sign(b.z) || s, dz = GH + .55 - Math.abs(b.z), vx = clamp(sp * .5, 5, gx / .14), t = gx / vx;
      if (b.y > 1.55 && dz > .9) { b.vx = -d * vx; b.vy = (2.95 - b.y) / t + 4.9 * t; b.vz = sz * 1.2; } else if (dz / t < 13) { b.vx = -d * vx; b.vz = sz * Math.max(2, dz / t); b.vy = Math.max(b.vy, 1); }
    }
    if (duel) { b.vx = d * (2.5 + m.rng() * 2); b.vz = (Math.sign(b.z) || s) * (4.5 + m.rng() * 2.5); b.vy = m.rng(); }      // tira do pé para fora do caminho do gol
  }
  return true;
}
function keeperHold(m, p, h) { // bola nas mãos → repõe
  const b = m.ball, T = m.tm[p.team], d = T.dir;
  p.gkT += h;
  const lying = p.act && p.act.name.startsWith('dive');
  if (!lying) {
    const goX = clamp(p.x + d * 1, -FX + 4, FX - 4);
    if (p.gkT > .6 && !p.kick) { moveTo(p, d * (-FX + 11), p.z * .9, 3.2, h); void goX; } else if (!p.kick) accel(p, 0, 0, h, 1); else accel(p, 0, 0, h, 1);
    turnBody(p, d, 0, 6, h);
  }
  const drop = p.kick && !p.kick.done;
  // deitado abraça a bola no chão, de pé leva ao peito; a transição parte de onde a mão pegou
  const up = lying ? clamp((p.act.t - (p.dive ? p.dive.at : 0) - .42) / .5, 0, 1) : 1, hs = p.dive ? p.dive.s : 0, hv = p.hb || [p.fx * .42, 1.15, p.fz * .42];
  const hk = clamp(p.gkT / (lying ? .3 : .25), 0, 1), hq = hk * hk * (3 - 2 * hk), lie = (1 - up) * .5 * hs;
  b.x = p.x + lerp(hv[0], p.fx * .36, hq); b.z = p.z + lerp(hv[2], p.fz * .36 + lie, hq); b.y = lerp(hv[1], drop ? .5 : lerp(.24, 1.15, up), hq);
  const alem = -FX + .12 - d * b.x; if (alem > 0) { p.x += d * alem * Math.min(1, h * 14); b.x = d * (-FX + .12); }      // agarrada em cima da linha: a bola nunca passa para dentro do gol
  if (drop && p.kick.mao) { // reposição com a mão: leva a bola atrás e solta rasteira
    const f = clamp(p.act ? p.act.t / p.kick.tc : 1, 0, 1), A = f < .55 ? f / .55 : 1, B = f < .55 ? 0 : (f - .55) / .45, s1 = A * A * (3 - 2 * A), s2 = B * B;
    const fr = lerp(lerp(.36, -.42, s1), .62, s2), la = .34 * s1, y = lerp(lerp(1.15, .72, s1), .2, Math.sin(B * Math.PI / 2));
    b.x = p.x + p.fx * fr - p.fz * la; b.z = p.z + p.fz * fr + p.fx * la; b.y = y;
  }
  b.vx = b.vy = b.vz = 0; m.pred.dirty = true;
  if (p.kick || p.gkT < 1.2) return;
  if (userOn(m) === p && p.gkT < 6) {
    if (m.uq) { const q = m.uq; m.uq = null; startKick(m, p, q.kind === 'shoot' ? 'lob' : q.kind, { power: q.kind === 'shoot' ? null : q.power }); }
    return;
  }
  const o = bestPass(m, p, .72);
  if (o && o.kind === 'pass' && (o.v > -.01) && m.rng() < .75) startKick(m, p, 'pass', { target: o.target, mao: hyp(o.target.x - p.x, o.target.z - p.z) < 32 }); else longBall(m, p);
}

/* =====================================================================================
 * CONTROLE DO USUÁRIO
 * ===================================================================================== */
// Pode ser chamado várias vezes entre passos: apertos são guardados até serem consumidos.
function setInput(m, input) {
  if (!m.live) return;
  const o = m.input || {};
  const i = Object.assign({ mx: 0, mz: 0, sprint: false }, input);
  const l = hyp(i.mx, i.mz); if (l > 1) { i.mx /= l; i.mz /= l; }
  if (!isFinite(l)) i.mx = i.mz = 0;
  const q = (kind, power, adv) => { m.uq = { cross: kind === 'lob' && !!i.cross, kind, power, adv, tipo: kind === 'shoot' ? i.shootTipo || null : null, t: .75, t0: m.t }; if (!m.ball.owner) m.utk = null; };
  const pf = i.passPower == null || !isFinite(i.passPower) ? null : clamp(i.passPower, 0, 1), pre = clamp(i.passHold || 0, 0, .08);     // o tempo com o dedo no botão já conta como preparação
  if (i.pass && !o.pass) q('pass', pf, pre);
  if (i.through && !o.through) q('through', pf, pre);
  if (i.lob && !o.lob) q('lob', pf, pre);
  if (l > .25) m.aimS = { ax: i.mx / Math.min(1, l), az: i.mz / Math.min(1, l), t: m.t };
  if (i.shootPower != null && o.shootPower == null) { q('shoot', clamp(i.shootPower, 0, 1)); m.input = i; const u = userOn(m); if (u) { m.uq.aim = userAim(m, u); if (i.fk && m.fkv) m.uq.aim.fk = i.fk; m.uq.solta = !m.ball.owner && !!m.free; } }
  if (i.tackle && !o.tackle) m.utk = { kind: 'tackle', t: .3 };
  if (i.slide && !o.slide) m.utk = { kind: 'slide', t: .3 };
  if (i.skill && !o.skill) { m.usk = m.t + .3; m.uskD = i.skillDir || null; }
  if (i.call && !o.call) callBall(m);
  m.input = i;
}
function callBall(m) {
  const u = userOn(m);
  if (!u) return;
  m.callT = 2.6;
  const o = m.ball.owner;
  if (o && o.team === u.team && o !== u) o.thinkT = Math.min(o.thinkT, .08);   // o portador reavalia já
}

/* ---------- Drible do usuário ----------
 * Um toque: o analógico em relação ao corpo escolhe a finta. Vence quem está dando o bote ou chegando; colado demais, ou repetindo, dá errado.
 * v = fração da velocidade de condução, k = resposta do corpo, dur = duração, f = fôlego gasto, tonto = tempo que o marcador batido leva para voltar */
const SKILL = {
  arrancada: { v: 1.12, k: 2.1, dur: .55, f: .13, tonto: .5 }, corte: { v: .96, k: 2.6, dur: .52, f: .08, tonto: .5 },
  carretilha: { v: 1, k: 1.8, dur: .5, f: .1, tonto: 1.2 }, roleta: { v: .8, k: 2.2, dur: .6, f: .08, tonto: .9 },
  puxada: { v: .85, k: 2.4, dur: .62, f: .07, tonto: .8 }, pedalada: { v: 0, k: 1.4, dur: .5, f: .05, tonto: 1 }
};
function skillKind(p, i) {
  const D = i.sdir, mx = D ? D.x : i.mx, mz = D ? D.z : i.mz, l = hyp(mx, mz), sp = hyp(p.vx, p.vz); if (l < .25) return ['pedalada', 0, 0];
  const dx = mx / l, dz = mz / l, a = sp > 1.5 ? (p.vx * dx + p.vz * dz) / sp : p.fx * dx + p.fz * dz;
  return [a > .77 ? 'arrancada' : a > -.5 ? 'corte' : 'puxada', dx, dz];
}
function skillOdds(m, p, q, kind, soon) {
  const b = m.ball, dx = p.x - q.x, dz = p.z - q.z, d = hyp(dx, dz) || 1, bote = q.act && (q.act.name === 'tackle' || q.act.name === 'slide') && q.tk && !q.tk.done;
  const chega = ((q.vx - p.vx) * dx + (q.vz - p.vz) * dz) / d, front = (-dx * p.fx - dz * p.fz) / d;
  let w = .5 + (p.a.dribble - q.a.defend) * .7;
  if (bote) w += .34; else if (d < 1.05) w -= .22; else if (d < 2.3) w += .14; else w -= .12;
  w += clamp(chega, -1, 4) * .035;
  if (kind === 'arrancada' && front > .8 && !bote) w -= .25;        // de frente, só na velocidade, não passa
  if (kind === 'pedalada' && !bote) w += d > 1.2 ? .06 : -.1;
  return clamp(w - soon * .3 - (p.stam < .12 ? .2 : 0), .06, .94);
}
function startSkill(m, p, i) {
  let [kind, dx, dz] = skillKind(p, i);
  // dois puxões seguidos, um contra o outro: penteada para um lado e logo para o outro; puxada para trás e para a frente = carretilha
  const u0 = p.skU, volta = i.sdir && u0 && m.t - u0.t < .6 && dx * u0.dx + dz * u0.dz < -.6 && !p.kick;
  if (volta && u0.kind === 'puxada') kind = 'carretilha'; else if (m.t < (p.skCd || 0) && !(volta && u0.kind === 'corte')) return;
  if (kind === 'corte' && hyp(p.vx, p.vz) < 7.8) for (const o of m.tm[1 - p.team].on) { const ox = o.x - p.x, oz = o.z - p.z, d = hyp(ox, oz); if (d < 1.5 && (ox * p.fx + oz * p.fz) / (d || 1) > .4) kind = 'roleta'; }      // marcador colado na frente: gira por cima da bola
  const K = SKILL[kind], soon = !volta && m.t - (p.skT || -9) < 1.6 ? 1 : 0;
  p.skU = volta ? null : { kind, dx, dz, t: m.t };
  p.skT = m.t; p.skCd = m.t + K.dur + .25;
  p.stam = Math.max(0, p.stam - K.f); p.energy = Math.max(12, p.energy - .2);
  p.sk = { kind, dx, dz, v: K.v * (p.stam < .06 ? .8 : 1), k: K.k, ini: m.t, dur: K.dur, ax: p.fx, az: p.fz, sp: hyp(p.vx, p.vz), fim: m.t + K.dur };
  if (kind === 'roleta') { p.sk.a0 = Math.atan2(p.fx, p.fz); let e = Math.atan2(dx, dz) - p.sk.a0; e = Math.atan2(Math.sin(e), Math.cos(e)); p.sk.giro = e - Math.sign(e || 1) * 6.2832; }
  if (kind === 'carretilha' && m.ball.owner === p) { // a bola sobe por trás e passa por cima do marcador
    const b = m.ball, v = clamp(hyp(p.vx, p.vz) + 1.4, 4.4, 6.6); setOwner(m, null); b.x = p.x - dx * .25; b.z = p.z - dz * .25; b.y = .35; b.vx = dx * v; b.vz = dz * v; b.vy = 5.5; b.sx = b.sy = b.sz = 0; b.last = p; b.kick = null; b.target = p; p.kickCd = .55; m.pred.dirty = true; p.fx = dx; p.fz = dz;
  }
  if (kind !== 'arrancada') p.act = { name: kind, t: 0, dur: kind === 'pedalada' ? .3 : K.dur, k: { mir: dx * p.fz - dz * p.fx < 0, sg: dx * p.fz - dz * p.fx < 0 ? -1 : 1, l: footOf(p) } };
  let q = null, bd = 3;
  for (const o of m.tm[1 - p.team].on) { const d = hyp(o.x - p.x, o.z - p.z); if (o.line !== 'G' && d < bd) { bd = d; q = o; } }
  if (!q) return;
  if (m.rng() < skillOdds(m, p, q, kind, soon)) {                  // o marcador vai para o lado errado
    const bote = q.act && q.act.name === 'tackle';
    if (q.tk) q.tk.done = true;
    q.stun = Math.max(q.stun, K.tonto + (bote ? .2 : 0)); q.tackleCd = Math.max(q.tackleCd, .9);
    const s = dx || dz ? 1 : 0; q.vx = q.vx * .5 - dx * 1.6 * s; q.vz = q.vz * .5 - dz * 1.6 * s;
    p.sk.ok = true; p.st.dribbles++; rate(m, p, .06, 'Drible');
  } else if (bd < 2) { p.skBad = m.t + .6; p.sk.v *= .75; q.tackleCd = Math.min(q.tackleCd, .05); }        // leu a finta: a bola fica à mostra
}

function conduzFinta(m, p, h) {
  const k = p.sk;
  if (k.kind === 'pedalada' && !k.v2 && m.t > k.fim - .25) { k.v2 = 1; p.act = { name: 'pedalada', t: 0, dur: .3, k: { mir: !k.mir, sg: k.mir ? 1 : -1, l: footOf(p) } }; }      // passa um pé, depois o outro
  const u = (m.t - k.ini) / k.dur, puxa = { corte: .46, puxada: .5, roleta: .5 }[k.kind], b = m.ball;
  if (puxa && u < puxa && b.y < .4 && hyp(b.x - p.x, b.z - p.z) < 1.15) { // o pé está em cima da bola: ela vai para onde ele a leva e o corpo só sai depois
    const w = u / puxa, s = w * w * (3 - 2 * w), ax = k.kind === 'roleta' ? p.fx : k.ax, az = k.kind === 'roleta' ? p.fz : k.az, el = k.kind === 'elastico' ? (w < .5 ? -.62 * Math.sin(Math.PI * w) : -.62 + 1.12 * (w - .5) * 2) : s * .46;
    const fr = k.kind === 'puxada' ? .46 - .3 * s : .44 - (k.kind === 'corte' ? .1 : 0) * s, la = k.kind === 'puxada' ? .1 * s : k.kind === 'roleta' ? 0 : el;
    const vf = k.sp * (k.kind === 'puxada' ? .55 * (1 - s) : .62 - .22 * s), vl = k.kind === 'puxada' ? 0 : 1.6 * s; accel(p, ax * vf + k.dx * vl, az * vf + k.dz * vl, h, k.k);
    p.tq = null; b.sx = b.sy = b.sz = 0; b.slideTo = .3; m.pred.dirty = true; const W = 17, ex = p.x + ax * fr + k.dx * la - b.x, ez = p.z + az * fr + k.dz * la - b.z; let qx = (p.vx - b.vx) * 2 * W + ex * W * W, qz = (p.vz - b.vz) * 2 * W + ez * W * W; const ql = hyp(qx, qz); if (ql > 130) { qx *= 130 / ql; qz *= 130 / ql; }
    b.vx += qx * h / (1 + W * h); b.vz += qz * h / (1 + W * h); b.kick = null; touched(m, p); p.tu = { t: m.t, f: footOf(p), x: b.x, z: b.z, nx: k.dx || p.fx, nz: k.dz || p.fz };
    if (k.kind !== 'roleta') turnBody(p, k.kind === 'puxada' ? k.ax : k.ax + k.dx * s * .5, k.kind === 'puxada' ? k.az : k.az + k.dz * s * .5, 12, h);
  } else dribble(m, p, k.dx, k.dz, k.kind === 'arrancada', h);
  if (k.kind === 'roleta') { const f = clamp(1 - (k.fim - m.t) / SKILL.roleta.dur, 0, 1), a = k.a0 + k.giro * f * f * (3 - 2 * f); p.fx = Math.sin(a); p.fz = Math.cos(a); }
  else if ((k.dx || k.dz) && !(puxa && u < puxa)) turnBody(p, k.dx, k.dz, 18, h);
  p.holdT += h;
}
const JOG = .8;                                   // usuário sem Corrida: fração da velocidade máxima
function userControl(m, p, h) {
  const b = m.ball, T = m.tm[p.team], i = m.input || { mx: 0, mz: 0 };
  const ml = hyp(i.mx, i.mz), has = b.owner === p;
  if (has && b.held) return;
  if (p.line === 'G' && !has) { userAct(m, p); if (!(p.act && LOCK[p.act.name])) keeper(m, p, h); return; }
  userAct(m, p);
  if (p.act && LOCK[p.act.name]) return;
  const busy = p.kick && !p.kick.done, sprint = !!i.sprint && ml > .3 && p.stam > .02;
  if (has && !busy && m.uq && m.uq.kind === 'shoot' && m.uq.dir) { // de costas: gira com a bola antes de armar o chute
    const [dx, dz] = m.uq.dir, l = hyp(dx, dz) || 1;
    dribble(m, p, dx / l * .3, dz / l * .3, false, h); turnBody(p, dx, dz, 13, h); p.holdT += h; return;
  }
  if (has && !busy && m.usk > m.t && p.stun <= 0) { m.usk = 0; startSkill(m, p, m.uskD ? Object.assign({}, i, { sdir: m.uskD }) : i); m.uskD = null; if (b.owner !== p) return; }
  if (p.sk && (!has || busy || m.t > p.sk.fim)) p.sk = null;
  if (has && p.sk) { conduzFinta(m, p, h); return; }
  // parado com marcador em cima: protege a bola, de costas para ele
  let mk = null, md = 2.1; if (has && !busy && ml < .15 && !p.act && !i.shootHeld) for (const q of m.tm[1 - p.team].on) { const l = hyp(q.x - p.x, q.z - p.z); if (l < md && q.line !== 'G') { md = l; mk = q; } }
  p.prot = mk ? (p.prot || 0) + h : 0;
  if (p.prot > .3) { dribble(m, p, 0, 0, false, h); turnBody(p, p.x - mk.x, p.z - mk.z, 7, h); p.holdT += h; return; }
  if (has && !busy && i.shootHeld && ml > .15 && Math.abs(m.tm[p.team].dir * FX - b.x) < 34 && i.mx * p.fx + i.mz * p.fz < ml * .5) {      // segurando o chute, o analógico mira: a corrida segue
    const l = hyp(p.vx, p.vz), k = l > 1 ? 1 / l : 0; dribble(m, p, p.vx * k, p.vz * k, sprint, h); if (k) turnBody(p, p.vx, p.vz, 12, h); p.holdT += h; return;
  }
  if (has) {
    dribble(m, p, i.mx, i.mz, sprint, h);
    if (busy) turnBody(p, p.fx, p.fz, 12, h);           // turnBody usa a direção do chute ou passe
    else if (ml > .15) turnBody(p, i.mx * 2 + p.vx * .3, i.mz * 2 + p.vz * .3, 15, h);
    p.holdT += h;
    if (p.holdT > .05 && m.t > (m.hintT || 0)) { m.hintT = m.t + .12; const f = ml > .25 ? ml : 0; const kd = i.passLoad != null && i.passKind || 'pass'; m.passHint = f ? bestMate(m, p, kd, i.mx / ml, i.mz / ml, m.passHint, i.passLoad) : bestMate(m, p, kd, p.fx, p.fz, m.passHint, i.passLoad); }
    if (busy && p.kick.target) m.passHint = p.kick.target;
    return;
  }
  m.passHint = null;
  // recepção assistida: passe vindo para o usuário
  const coming = !b.owner && (b.target === p || m.free) && !(b.off && b.off.list.indexOf(p) >= 0), sobra = b.target !== p, vai = m.uq || busy;
  let vx = i.mx, vz = i.mz;
  const top = p.vtop * (sprint ? 1 : JOG);
  vx *= top; vz *= top;
  if (coming && !sobra && !vai) { // passe para ele: curva a corrida e regula o ritmo para encontrar a bola andando
    if (m.t > (p.uiT || 0) || m.pred.t > p.uiT - .1) {
      p.uiT = m.t + .1;
      const w = ml < .15 ? p.mw || [p.vx * .5, p.vz * .5] : [vx, vz], q = runMeet(m, p, w[0], w[1], 1.6);
      p.uiA = m.t; p.uiC = q.ok ? q.e : 9;
      if (q.ok) { p.ix = q.x; p.iz = q.z; p.itT = q.t; } else { const it = meet(m, p, 0, 1.6); p.ix = it.x; p.iz = it.z; p.itT = it.t; }
    }
    const dx = p.ix - p.x, dz = p.iz - p.z, l = hyp(dx, dz) || 1, rem = Math.max(.08, p.itT - (m.t - p.uiA));
    let v = p.uiC < 9 ? Math.min(p.vtop * .97, l / rem * 1.03) : Math.min(p.vtop * .95, l * 4.5), k = 1;
    if (ml > .15) k = clamp((1.62 - (p.uiC < 9 ? p.uiC : l < 1.5 ? .5 : 1.4)) / .4, 0, 1) * lerp(.88, .97, m.assist);
    if (ml > .15 && l < 1.8 && rem < .7 && (i.mx * dx + i.mz * dz) / (l * ml) > -.55) k = Math.max(k, lerp(.55, .85, m.assist));      // bola chegando: acerta o último passo
    p.abre = rem < .85 ? m.t : 0;      // frear ou curvar pode; comando claro para longe da bola manda mais que a ajuda
    vx = lerp(vx, dx / l * v, k); vz = lerp(vz, dz / l * v, k);
  } else if (coming) { // passe para ele ou bola solta por perto (rebote, sobra, dividida)
    if (m.t > (p.uiT || 0) || m.pred.t > p.uiT - .1) { p.uiT = m.t + .1; const it = (sobra ? intercept : meet)(m, p, 0, sobra && vai ? 2.25 : 1.6); p.ix = it.x; p.iz = it.z; p.itT = it.t; p.itOk = it.ok; }
    const dx = p.ix - p.x, dz = p.iz - p.z, l = hyp(dx, dz) || 1;
    p.uiA = null;
    if (ml < .15) { if (!sobra || vai || p.itT < 1.6) { const v = Math.min(p.vtop * .95, l * (sobra ? 7 : 4.5)); vx = dx / l * v; vz = dz / l * v; } }
    else if (sobra) { // com o analógico: só corrige a linha de quem já vai na direção da bola
      const al = (i.mx * dx + i.mz * dz) / (l * ml);
      // rebote perto: a bola puxa a corrida para ela (gira o rumo, sem frear); analógico firme para o lado contrário solta
      // depois de puxado ele continua indo, mesmo que a bola passe para trás; mudar o analógico (mais de ~50°) devolve o comando
      const I = p.ima, segue = I && m.t - I.t < .25 && (I.x * i.mx + I.z * i.mz) / ml > .64, ataca = l < 4 && m.tm[p.team].dir * p.x > FX - 24;
      const pega = (m.loose || b.shot) && l < 7 && p.itT < 2.1 && (segue || al > -.8 || ataca && !(I && m.t - I.t < 1.2));
      if (pega) { if (segue) I.t = m.t; else p.ima = { x: i.mx / ml, z: i.mz / ml, t: m.t }; }
      const ima = pega ? (segue || ataca ? 1 : clamp((al + .8) / .3, 0, 1)) * clamp(1.5 - l * .1, .8, 1) * lerp(.82, .97, m.assist) : 0;
      if (ima > .05) {
        const cx = i.mx / ml, cz = i.mz / ml, q = l < 1.6 || p.itOk === false ? 1 : 0, bx = q ? b.x + b.vx * .12 - p.x : dx, bz = q ? b.z + b.vz * .12 - p.z : dz, bl = hyp(bx, bz) || 1;
        let ux = lerp(cx, bx / bl, ima), uz = lerp(cz, bz / bl, ima); const ul = hyp(ux, uz) || 1; ux /= ul; uz /= ul;
        const frente = (p.vx * ux + p.vz * uz) / (hyp(p.vx, p.vz) || 1), v = Math.min(p.vtop * .97, Math.max(frente < .5 ? 2.6 : 4.2, bl * (frente < .5 ? 3.2 : 6.5)) + hyp(b.vx, b.vz) * .5);
        vx = ux * v; vz = uz * v;
      } else if (al > .45 || vai && l < 2.5 && al > -.2) {
        const k = lerp(.35, .7, m.assist) * (vai ? 1.3 : 1) * clamp((al + .2) * 1.2, .3, 1), v = Math.min(vai ? p.vtop * .95 : top, l * 7);
        vx = lerp(vx, dx / l * v, Math.min(k, .92)); vz = lerp(vz, dz / l * v, Math.min(k, .92));
      }
    }
    else if (l < 7) { // com o analógico: leve correção para a linha da bola
      const k = lerp(.12, .5, m.assist) * clamp(1.4 - p.itT, .1, 1), v = Math.min(top, l * 5);
      vx = lerp(vx, dx / l * v, k); vz = lerp(vz, dz / l * v, k);
    }
  }
  // segurar o botão de desarme = pressionar: fecha pelo lado do gol e dá o bote na hora certa
  const foe = b.owner && b.owner.team !== p.team && !b.held ? b.owner : null;
  if (i.tackle && foe) {
    const db = hyp(b.x - p.x, b.z - p.z), dir = T.dir;
    if (ml < .15 && db < 18) {
      const gx = -dir * FX - foe.x, gl = hyp(gx, foe.z) || 1, dx = foe.x + foe.vx * .25 + gx / gl * .8 - p.x, dz = foe.z + foe.vz * .25 - foe.z / gl * .8 - p.z;
      const l = hyp(dx, dz) || 1, v = Math.min(p.vtop * .95, hyp(foe.vx, foe.vz) + l * 3);
      vx = dx / l * v; vz = dz / l * v;
    }
    const sep = exposed(foe, b);
    if (db < 1.4 && p.tackleCd <= 0 && !p.act && m.rng() < (sep > .8 ? 5 : 1.4) * h) { startTackle(m, p); return; }
  }
  // bola alta (ou pingando) ao alcance: peito, coxa ou pé alto. Com comando na fila vale o voleio/cabeceio
  if (!foe) {
    const mine = b.target === p, D = !m.uq || p.dom && p.dom.go ? prepDom(m, p, mine ? 30 : m.free ? 6 : 1) : (dropDom(p), null);
    if (D) {
      const ex = D.x - p.x, ez = D.z - p.z, e = hyp(ex, ez), al = ml > .15 && e > .8 ? (i.mx * ex + i.mz * ez) / (e * ml) : 1;
      D.seen = m.t;
      if (D.go || al > (mine ? -.3 : .4) && D.t - m.t < Math.max(ml > .15 ? .9 : 1.6, (p.itT || 0) + .3)) { moveDom(m, p, D, h, ml > .15 ? vx : null, vz); return; }
    }
  } else dropDom(p);
  accel(p, vx, vz, h, 1.3);                        // resposta do usuário um pouco mais viva
  const mv = hyp(p.vx, p.vz);
  if (p.abre === m.t && coming && !vai) { abreCorpo(m, p, ml > .15 ? i.mx : T.dir, ml > .15 ? i.mz : 0, h); return; }
  if (mv > 2.2 && ml > .15) turnBody(p, p.vx, p.vz, 17, h); else turnBody(p, b.x - p.x, b.z - p.z, 9, h);
}

// Mira do chute na fila. Correndo para uma sobra, o analógico aponta para a BOLA: isso não é mira.
// Vale a direção do momento da batida; se ela ainda é a da corrida ou não serve para o gol, o chute vai para o gol.
function queueAim(m, p, q) {
  const a = q.aim || userAim(m, p);
  if (!q.solta) return a;
  const b = m.ball, n = userAim(m, p), dx = m.tm[p.team].dir * FX - b.x, D = hyp(dx, b.z);
  if (D > 34) return n;
  const same = n.ax * a.ax + n.az * a.az > .9, s = shotTarget(m, p, n.ax, n.az, true);
  return n.aimed && !same && !s.free ? n : { ax: dx / D, az: -b.z / D, aimed: false };
}
function userAct(m, p) {
  const b = m.ball, has = b.owner === p;
  if (m.utk) {
    const k = m.utk;
    if (!has && !(p.act && (LOCK[p.act.name] || p.act.name === 'tackle')) && p.tackleCd <= 0) {
      m.utk = null; m.uq = null;
      if (k.kind === 'slide') startSlide(m, p); else startTackle(m, p);
      return;
    }
    if (has) m.utk = null;
  }
  const q = m.uq;
  if (!q || p.kick && !p.kick.done || p.act && LOCK[p.act.name]) return;
  const opt = extra => {
    const o = Object.assign({ power: q.power, cross: q.cross }, extra);
    if (q.kind === 'shoot') Object.assign(o, queueAim(m, p, q), { tipo: q.tipo });
    else { const [ax, az] = aimOf(p, m.input); o.ax = ax; o.az = az; o.target = q.cross && crossMate(m, p, az) || bestMate(m, p, q.kind, ax, az, m.passHint, q.power); if (o.target && q.cross) o.cruza = o.target; }
    return o;
  };
  if (has) {
    if (!b.held && !m.restart && foraDoPe(p, b)) { q.t = Math.max(q.t, .1); return; }      // a bola correu à frente: alcança antes de bater
    if (b.y > .5 && !b.held) { // ainda descendo do peito ou da coxa: espera a altura do voleio
      const t = contactTime(q.kind); if (b.y + b.vy * t - G / 2 * t * t > (q.kind === 'shoot' ? .6 : .35)) { q.t = Math.max(q.t, .1); return; }
    }
    if (q.kind === 'shoot') {
      const d = kickDir(m, p, Object.assign({ kind: 'shoot' }, queueAim(m, p, q))), l = hyp(d[0], d[1]) || 1;
      if ((d[0] * p.fx + d[1] * p.fz) / l < .3) { q.dir = d; q.t = Math.max(q.t, .1); return; }
    }
    m.uq = null; startKick(m, p, q.kind, opt()); if (q.adv) p.act.t = q.adv; return;
  }
  if (m.free && m.t - (q.t0 || 0) < (b.target === p ? 1.5 : 1.25)) q.t = Math.max(q.t, .1);       // a bola está vindo: o comando espera por ela
  if (b.owner || b.held || b.off && b.off.list.indexOf(p) >= 0 || p.kickCd > 0) return;
  // comando antecipado: bate de primeira, de voleio ou de cabeça quando a bola estará ao alcance
  if (q.kind === 'shoot') { const k = acrobacia(m, p, 1 + .15 * ajuda(m, p)); if (k) { m.uq = null; startKick(m, p, 'shoot', opt(k)); return; } }
  const tH = contactTime('header'), iH = predIdx(m, tH), yH = m.pred.y[iH];
  const near = (i, t) => hyp(m.pred.x[i] - p.x - p.vx * t, m.pred.z[i] - p.z - p.vz * t);
  if (yH > 1.3 && yH < HEAD && near(iH, tH) < lerp(.75, 1.05, ajuda(m, p))) { m.uq = null; startKick(m, p, q.kind, opt({ head: true })); return; }
  const t = contactTime(q.kind), i = predIdx(m, t);
  if (m.pred.y[i] <= 1.3 && near(i, t) < (m.loose ? 1 : .85)) { m.uq = null; startKick(m, p, q.kind, opt()); }
}

/* =====================================================================================
 * CONTATO JOGADOR × BOLA
 * ===================================================================================== */
function contacts(m, bx0, bz0, h) {
  const b = m.ball;
  if (b.held) return;
  const u = userOn(m), sx = b.x - bx0, sz = b.z - bz0, sl2 = sx * sx + sz * sz;
  const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy + b.vz * b.vz);
  // a física manda: chute que perdeu força, ou que já não vai para o gol, é bola de quem chegar
  if (b.shot && !b.shot.dead && !b.shot.pen && m.t - b.shot.t > .25 && sp < (b.shot.on ? 7 : 13)) b.shot.dead = true;
  let pick = null, pd = 9;
  for (const p of m.players) {
    if (!p.onPitch) continue;
    const ex = p.x - bx0, ez = p.z - bz0;
    if (Math.abs(ex) > 3 || Math.abs(ez) > 3) continue;
    if (p.line === 'G' && keeperHands(m, p)) return;
    if (p === b.owner) continue;
    if (p.kickCd > 0 || p.stun > .15 || p.act && LOCK[p.act.name]) { // caído ou fora do lance não joga a bola, mas o corpo dele está ali
      if (p.kickCd > 0 || p.line === 'G' || b.owner || sp < 5 || p.act && !/^(fall|slide|sad)$/.test(p.act.name)) continue;
      const q = sl2 > 1e-9 ? clamp((ex * sx + ez * sz) / sl2, 0, 1) : 0; if (b.y < (p.act ? .55 : 1.8) && hyp(ex - sx * q, ez - sz * q) < .36) { deflect(m, p, .3); return; } continue;
    }
    const D = p.dom;
    if (D && D.go) {
      if (D.seen !== m.t) dropDom(p);
      else if (m.t < D.t - h * .5) continue;                                        // corpo armado: espera a bola chegar nele
      else if (hyp(b.x - D.bx, b.z - D.bz) < .4 && hyp(p.x - D.x, p.z - D.z) < .4 && Math.abs(b.y - D.y) < .3) { pick = p; break; }
      else dropDom(p);
    }
    // distância ao trecho percorrido no passo
    const t = sl2 > 1e-9 ? clamp((ex * sx + ez * sz) / sl2, 0, 1) : 0;
    const d = hyp(ex - sx * t, ez - sz * t);
    if (d > 1.0) continue;
    if (b.off && b.off.team === p.team && b.off.list.indexOf(p) >= 0 && b.target !== p) continue;  // impedido passivo
    const kickT = b.kick ? m.t - b.kick.t : 9, foe = b.kick && b.kick.team !== p.team;
    if (p.kick && !p.kick.done) { continue; }                                    // vai bater de primeira
    const lv = m.tm[p.team].lv, react = p === u ? .12 : lv.react * (.65 + (1 - p.a.defend) * .4);
    // chute de companheiro: o usuário pode completar, e quem está perto domina o que vai para fora
    const comp = b.shot && !b.shot.dead && !foe && b.y <= 1.1 && !b.shot.pen && (p === u ? sp < 21 : sp < 15 && !b.shot.on);
    if (b.shot && !b.shot.dead && !comp || foe && kickT < react && !(b.shot && b.shot.dead) || b.y > 1.1) {
      // sem tempo de reagir ou bola alta: só o corpo desvia
      const br = b.shot ? .36 : .3, topY = 1.85;      // o mesmo corpo para os dois times
      if (b.y < topY && d < br && sp > 5 && (b.kick ? b.kick.p !== p || (b.devT || -9) > b.kick.t : true)) {
        const s = deflect(m, p, .3);
        if (s) { if (s.p.team !== p.team) { rate(m, p, .12, 'Bloqueio'); m.lastShot = s; } }
        return;
      }
      if (b.y > 1.1 && b.y < 1.75 && d < .45 && sp < 14 && b.lastTouchTeam === p.team && !b.shot && p.line !== 'G') { if (d < pd) { pd = d; pick = p; } }  // matada no peito
      continue;
    }
    const o = b.owner;
    if (o) {
      if (o.team === p.team) continue;
      const od = exposed(o, b);
      if (d < .5 && d < od - .3 && od > .98) { if (d < pd) { pd = d; pick = p; } }   // bola adiantada demais
      continue;
    }
    const reach = comp ? (p === u && !b.shot.on ? .8 : .45) : b.target === p ? 1.08 : b.lastTouchTeam === p.team || p === u && m.loose ? .8 : .48 + p.a.defend * .24;
    // espera a bola chegar ao pé: só estica a perna se ela já está passando
    const aperto = b.target === p && nearestOpp(m, p) < 2.2;      // rival chegando: estica a perna já
    if (!aperto && d > .5 && b.y < .5 && hyp(b.x - p.x, b.z - p.z) > .5 && (p.x - b.x) * (b.vx - p.vx) + (p.z - b.z) * (b.vz - p.vz) > .3 * d) continue;
    if (b.target && p !== b.target && p !== u && b.target.team === p.team && b.lastTouchTeam === p.team && m.tm[p.team].chase === b.target && d > .3) continue;      // passe para outro: deixa a bola passar
    if (d < reach && d < pd) { pd = d; pick = p; }
  }
  if (pick) {
    const p = pick;
    let wx = 0, wz = 0;
    if (p === u && m.input) { wx = m.input.mx; wz = m.input.mz;
      if (hyp(wx, wz) < .15) for (const q of m.tm[1 - p.team].on) { const d = hyp(q.x - p.x, q.z - p.z); if (d < 2.4 && q.line !== 'G') { wx += (p.x - q.x) / (d + .2) * .45; wz += (p.z - q.z) / (d + .2) * .45; } } }
    else {
      const T = m.tm[p.team], n = nearestOpp(m, p);
      wx = T.dir * .5; wz = 0;
      if (n < 7 && p.line !== 'G') { // leva a bola para onde há espaço: compara sete saídas e pesa a frente do gol
        const sk = p.a.dribble * .5 + p.a.pass * .5; let bs = -1e9; for (let i = -3; i <= 3; i++) { const an = i * .62, cx = T.dir * Math.cos(an), cz = Math.sin(an), X = p.x + cx * 3.4, Z = p.z + cz * 3.4; if (Math.abs(Z) > FZ - 1 || Math.abs(X) > FX - 1) continue; let L = 6; for (const q of m.tm[1 - p.team].on) if (q.line !== 'G') L = Math.min(L, hyp(q.x + q.vx * .35 - X, q.z + q.vz * .35 - Z)); const s = L * (.55 + sk * .5) + Math.cos(an) * 2 - Math.max(0, -(cx * p.fx + cz * p.fz)) * (1.6 - sk); if (s > bs) { bs = s; wx = cx * .62; wz = cz * .62; } } }
      if (n < 3) for (const q of m.tm[1 - p.team].on) { const d = hyp(q.x - p.x, q.z - p.z); if (d < 3) { wx += (p.x - q.x) / (d + .2) * .7; wz += (p.z - q.z) / (d + .2) * .7; } }
      const l = hyp(wx, wz); if (l > 1) { wx /= l; wz /= l; }
      p.wx = wx || T.dir; p.wz = wz; p.wsp = false;
    }
    firstTouch(m, p, wx, wz);
  }
}

/* =====================================================================================
 * PASSO
 * ===================================================================================== */
function simBall(m, h) {
  const b = m.ball;
  if (b.held) return;
  b.px = b.x;
  const n = Math.max(1, Math.ceil(h * 240 - 1e-6)), q = h / n;
  for (let i = 0; i < n; i++) { b.px = b.x; ballStep(b, q, true); }
  if (b.x > 70 || b.x < -70) { b.x = clamp(b.x, -70, 70); b.vx = 0; }
  if (b.z > 50 || b.z < -50) { b.z = clamp(b.z, -50, 50); b.vz = 0; }
}

function checkOut(m) {
  const b = m.ball;
  if (b.hitPost) {
    const p = b.shot ? b.shot.p : b.last;
    ev(m, 'post', p, { text: 'Na trave!' }); if (b.shot) { rate(m, p, .1, 'Na trave!'); m.lastShot = b.shot; b.shot.on = false; b.shot.dead = true; b.shot.p.kickCd = Math.min(b.shot.p.kickCd, .1); }      // voltou da trave: é bola solta
    b.hitPost = 0; m.pred.dirty = true; m.aiT = 0;
  }
  if (b.inGoal && Math.abs(b.x) > FX + R) { goalScored(m, b.inGoal); return; }
  if (Math.abs(b.x) > FX + R) {
    const s = b.x > 0 ? 1 : -1, defTeam = s > 0 ? 1 : 0;
    if (b.shot && b.shot.xg > .3) rate(m, b.shot.p, -.2, 'Grande chance perdida');
    if (b.lastTouchTeam === defTeam) { m.stats[1 - defTeam].corners++; startRestart(m, 'corner', 1 - defTeam, s * (FX - .3), Math.sign(b.z || 1) * (FZ - .3)); }
    else startRestart(m, 'goalkick', defTeam, s * (FX - 5.5), Math.sign(b.z || 1) * 4);
  } else if (Math.abs(b.z) > FZ + R) startRestart(m, 'throwin', 1 - b.lastTouchTeam, clamp(b.x, -FX + 1, FX - 1), Math.sign(b.z) * FZ);
}

function clockTick(m, h) {
  m.clk += h;
  const base = (m.half - 1) * 45, x = m.clk / m.halfDur * 45;
  m.minute = base + x;
  if (x >= 45 && !m.addSec) { // acréscimos conforme as paradas
    m.addSec = clamp(m.lostT * .35, m.halfDur * .02, m.halfDur * .11);
    m.added = Math.max(1, Math.round(m.addSec / m.halfDur * 45));
  }
  m.clock = x < 45 ? `${Math.floor(m.minute)}'` : `${base + 45}+${Math.floor(x - 45) + 1}'`;
  if (m.addSec && m.clk > m.halfDur + m.addSec) {
    // o juiz espera o lance de perigo acabar
    const b = m.ball, hot = m.phase === 'play' && (b.shot || Math.abs(b.x) > 28 && m.tm[m.poss].dir * b.x > 0) || m.phase === 'deadball' && m.restart.danger;
    if (!hot || m.clk > m.halfDur * 1.13 + m.addSec) endHalf(m);
  }
}
function endHalf(m) {
  setOwner(m, null); m.uq = null; m.pass = null; m.restart = null; m.ball.shot = null;
  if (m.half === 1) {
    m.phase = 'halftime'; m.pt = 2.5; ev(m, 'halftime', null, { score: m.score.slice(), text: 'Intervalo' });
  } else {
    m.phase = 'fulltime'; m.finished = true; ev(m, 'fulltime', null, { score: m.score.slice(), text: 'Fim de jogo' });
    finalRatings(m);
  }
}
function finalRatings(m) {
  for (const p of m.players) if (p.st.minIn != null) {
    const g = m.score[p.team], c = m.score[1 - p.team], full = (p.onPitch ? m.minute : p.st.minOut) - p.st.minIn > 30;
    if (full && g !== c) rate(m, p, g > c ? .2 : -.15, null, g > c ? 'win' : 'loss');
    if (full && c === 0) rate(m, p, .45, null, 'clean');
  }
}

function tick(m, h) {
  m.t += h;
  if (m.phase === 'halftime') {
    m.pt -= h;
    if (m.pt <= 0) {
      m.half = 2; m.clk = 0; m.addSec = 0; m.added = 0; m.lostT = 0; m.minute = 45;
      for (const p of m.players) { p.energy = Math.min(100, p.energy + 6); p.stam = 1; }
      considerSubs(m); setKickoff(m, 1);
    }
    return;
  }
  if (m.phase === 'goal') {
    simBall(m, h); m.pt -= h;
    const g = m.goalInfo;
    for (const p of m.players) if (p.onPitch) {
      movePlayer(m, p, h);
      if (g && p.team === g.team && p.line !== 'G') { // comemoração junto à lateral
        const d = m.tm[g.team].dir, sz = g.p.z >= 0 ? 1 : -1;
        if (p === g.p && !g.own) {                                      // corre até perto da bandeirinha e segue em curva pela lateral, trocando de gesto sem parar
          if (p.z * sz > FZ - 9) p.festC = m.t0g;
          if (p.festC === m.t0g) moveTo(p, d * 18, sz * (FZ - 2.5), 4.6, h); else moveTo(p, d * (FX - 6), sz * (FZ - 4), 6.4, h);
          if (m.pt < 2.2 && p.fest !== m.t0g) { p.fest = m.t0g; p.act = { name: FEST[m.fest], t: 0, dur: 9 }; }
        } else {                                                        // companheiros alcançam e correm junto, cada um no seu lugar
          const c = Math.cos(p.slot * 1.9) * 1.7 - d * .4, s = Math.sin(p.slot * 1.9) * 1.7, l = hyp(p.x - g.p.x, p.z - g.p.z);
          if (4.2 - m.pt > (p.slot % 4) * .2) moveTo(p, g.p.x + g.p.vx * .35 + c, g.p.z + g.p.vz * .35 + s, 6.9, h);
          if (l < 6 + p.slot % 3 && !p.act) p.act = { name: FEST[(p.slot + (m.fest || 0)) % 5], t: 0, dur: 9 };
        }
      } else if (p.line !== 'G' && 4.2 - m.pt > .4 + (p.slot % 5) * .3) moveTo(p, -m.tm[1 - p.team].dir * 10, p.z * .6, 1 + (p.slot % 4) * .12, h);   // quem sofreu volta andando
      else accel(p, 0, 0, h, .6);
      if (hyp(p.vx, p.vz) > .5) turnBody(p, p.vx, p.vz, 8, h);
    }
    separate(m);
    if (m.pt <= 0) { if (m.clk > m.halfDur * .4) considerSubs(m); setKickoff(m, m.kickoffTeam); }
    return;
  }
  if (m.phase === 'kickoff') {
    if (m.pt > 0) { m.pt -= h; if (m.pt > 0) return; }
    kickoffTick(m, 0);
    if (m.koTaker) movePlayer(m, m.koTaker, h);
    return;
  }
  clockTick(m, h);
  // ajuste da posição, diluído nos 90 minutos
  if (m.minute - (m.rtMin || 0) >= 3) { const k = (m.minute - (m.rtMin || 0)) / 90; m.rtMin = m.minute; for (const p of m.players) if (p.onPitch) { const o = RT.cal('live', p.pos).off * k; p.rating = clamp(p.rating + o, 3, 10); RT.note(p.why, 'base', o, 0); if (p === m.userPlayer) m.userRating = p.rating; } }
  if (m.finished || m.phase === 'halftime') return;
  const b = m.ball;
  if (m.callT > 0) m.callT -= h;
  if (m.uq) { m.uq.t -= h; if (m.uq.t <= 0 && m.phase === 'play') m.uq = null; }
  if (m.utk) { m.utk.t -= h; if (m.utk.t <= 0) m.utk = null; }
  if (m.phase === 'play') m.stats[m.poss].possT += h;
  if (m.phase === 'play' && m.userSubIn != null && m.userPlayer && !m.userPlayer.onPitch && !m.userOut && m.minute > m.userSubIn + 4 && !b.shot) considerSubs(m);

  if (m.pred.dirty || m.t - m.pred.t > .25) predict(m);
  m.aiT = (m.aiT || 0) - h;
  if (m.aiT <= 0) { m.aiT = .1; sideThink(m); teamThink(m, 0); teamThink(m, 1); }

  if (m.adv) vantagemTick(m);
  if (m.phase === 'deadball') restartTick(m, h);
  const dead = m.phase === 'deadball';
  for (const p of m.players) {
    if (!p.onPitch) continue;
    if (dead) deadMove(m, p, h);
    else if (b.held && b.owner === p) keeperHold(m, p, h);
    else playerThink(m, p, h);
    movePlayer(m, p, h);
    if (m.phase === 'goal' || m.phase === 'halftime') return;
  }
  separate(m);
  if (m.phase !== 'play') return;
  const x0 = b.x, z0 = b.z;
  if (b.held) return;
  simBall(m, h);
  checkOut(m);
  if (m.phase !== 'play') return;
  contacts(m, x0, z0, h);
  if (b.off && b.target && b.kick && b.off.list.indexOf(b.target) >= 0) { // passe claro para quem está impedido
    const q = b.target;
    if (m.t - b.kick.t > 1 || m.t - b.kick.t > .3 && hyp(q.x - b.x, q.z - b.z) < 3) { offsideTouch(m, q); return; }
  }
  // vigia: bola parada sem ninguém resolver
  if (!b.owner && hyp(b.vx, b.vz) < .4) { m.stuckT += h; if (m.stuckT > 3) { const p = nearestTo(m, m.poss, b.x, b.z); if (p && !(b.off && b.off.list.indexOf(p) >= 0)) { p.kickCd = 0; p.stun = 0; } b.off = null; b.target = null; m.stuckT = 0; } }
  else m.stuckT = 0;
}

function deadMove(m, p, h) {
  const r = m.restart, b = m.ball;
  if (!r || p === r.taker && r.ready) return;
  if (p.act && LOCK[p.act.name]) { accel(p, 0, 0, h, .6); return; }
  if (p.stun > 0) { accel(p, 0, 0, h, .6); return; }
  const u = userOn(m);
  if (p === u && p !== r.taker) {
    const i = m.input || { mx: 0, mz: 0 }, v = p.vtop * (i.sprint ? 1 : JOG);
    if (!p.inWall) accel(p, i.mx * v, i.mz * v, h, 1.2);
    if (hyp(p.vx, p.vz) > 1) turnBody(p, p.vx, p.vz, 12, h); else turnBody(p, b.x - p.x, b.z - p.z, 8, h);
  } else if (p.line === 'G' && !p.set) { keeper(m, p, h); return; }
  else {
    moveTo(p, p.tx, p.tz, p.set ? Math.max(p.ts, 5) : Math.min(p.ts, p.vtop * .8), h);
    if (hyp(p.vx, p.vz) > 1.5) turnBody(p, p.vx, p.vz, 8, h); else turnBody(p, b.x - p.x, b.z - p.z, 6, h);
  }
  // distância regulamentar
  if (p.team !== r.team && r.placed) {
    const min = r.kind === 'throwin' ? 2.5 : 9.15, dx = p.x - r.x, dz = p.z - r.z, l = hyp(dx, dz);
    if (l < min && !(r.kind === 'penalty' && p.line === 'G')) { const q = Math.min(min - l, 5 * h); p.x += dx / (l || 1) * q; p.z += (l ? dz / l : 1) * q; }
  }
}

// Avança dt segundos. Fatias iguais de no máximo 1/60 s: com dt = Engine.DT o passo é fixo e,
// com semente, a partida é reproduzível; com dt variável o movimento segue liso sem interpolação.
function step(m, dt) {
  if (m.finished) return;
  dt = clamp(dt || 0, 0, .25);
  const n = Math.max(1, Math.ceil(dt / DT - .01)), h = dt / n;
  for (let i = 0; i < n && !m.finished; i++) tick(m, h);
  m.fkv = faltaAtiva(m);
}

// Conclui a partida rápido (o usuário, se ainda em campo, passa a ser IA)
function simulateToEnd(m) {
  m.live = false; m.input = null; m.uq = null; m.utk = null; refreshLevels(m);
  let g = 0;
  while (!m.finished && g++ < 400000) tick(m, 1 / 40);
  return m;
}

// Passe já a caminho do usuário no começo de um lance: qual seria a bola boa, no ponto futuro? null se não há como
function passeEm(m) {
  const b = m.ball, u = m.userPlayer, k = b.kick;
  if (!u || b.owner || b.held || b.target !== u || !k || k.team !== u.team) return null;
  if (b.y > .6 || b.vy > 1 || k.kind === 'cross' || k.kind === 'lob') { // pelo alto: vale se ele chega antes
    const T = m.tm[u.team], O = m.tm[1 - u.team];
    return { ar: true, safe: T.chase === u ? clamp(.55 + (O.chaseT - T.chaseT - .55) * .8, 0, 1) : .1 };
  }
  const d = m.tm[u.team].dir, gx = d * FX - u.x, gz = -u.z * .7, l = hyp(gx, gz) || 1, v = u.vtop * .78;
  let best = null;
  const wx = lerp(u.vx, gx / l * v, .75), wz = lerp(u.vz, gz / l * v, .75);
  for (const r of [0, .45, -.45]) for (const a of [.8, 1, 1.25, 1.45]) { // rumos perto do gol e quatro forças: fica o mais seguro
    const c = Math.cos(r), n = Math.sin(r), s = passSpot(m, u.team, u, a, [wx * c - wz * n, wz * c + wx * n], .3); s.s -= Math.abs(r) * .1; if (!best || s.s > best.s) best = s;
  }
  return best;
}
// Ajusta essa bola antes de o lance aparecer: mesma posição, novo rumo e ritmo, com o usuário já em movimento
function afina(m) {
  const s = passeEm(m), b = m.ball, u = m.userPlayer;
  if (!s) return false;
  u.uiT = 0; if (s.ar) return s.safe;
  const a = Math.atan2(s.z - b.z, s.x - b.x), w = hyp(s.wx, s.wz), sp = hyp(u.vx, u.vz);
  b.vx = Math.cos(a) * s.v; b.vz = Math.sin(a) * s.v; b.y = R; b.vy = 0; b.sx = b.sy = b.sz = 0; b.slideTo = 0; m.pred.dirty = true; m.aiT = 0; b.kick.t = m.t + .12;      // vale como passe recém-saído: a reação dos rivais recomeça
  u.mw = [s.wx, s.wz]; u.dom = null;
  if (w > 1) { const v = Math.min(w, Math.max(sp, 4)); u.vx = s.wx / w * v; u.vz = s.wz / w * v; u.fx = s.wx / w; u.fz = s.wz / w; }
  return s.safe;
}
// Liga ou desliga o controle do usuário no meio da partida (modo melhores momentos)
function setLive(m, on) { m.live = !!on; if (!on) m.promessa = null; m.usk = 0; m.input = null; m.uq = null; m.utk = null; m.passHint = null; const r = m.restart; if (r) { r.userTakes = !!on && !!r.taker && userOn(m) === r.taker; r.wait = 0; } refreshLevels(m); }      // a bola parada também troca de mãos

// Monta um lance em bola rolando: desloca o bloco inteiro, posiciona quem interessa e dá a bola a p (só entre cortes de cena)
function stage(m, p, team, shift, put) {
  const b = m.ball, d = m.tm[team].dir;
  for (const q of m.players) if (q.onPitch) {
    if (q.line === 'G') { const e = m.tm[q.team].dir; q.x = -e * (FX - (e === d ? 14 : 2.2)); q.z = 0; }
    else { q.x = clamp(q.x + d * shift, -FX + 5, FX - 5); q.z = clamp(q.z, -FZ + 2, FZ - 2); }
    Object.assign(q, { vx: 0, vz: 0, act: null, kick: null, tk: null, dive: null, run: null, sup: null, stun: 0, kickCd: 0, touchCd: 0, tackleCd: 0, set: false, inWall: false, mark: null, gotFrom: null });
  }
  for (const [q, x, z, fx, fz] of put) { q.x = x; q.z = z; const l = hyp(fx, fz) || 1; q.fx = fx / l; q.fz = fz / l; q.vx = q.fx * 3; q.vz = q.fz * 3; }
  for (const q of m.players) if (q.onPitch && q !== p && q.line !== 'G' && !put.some(r => r[0] === q)) {      // ninguém nasce em cima da bola
    const dx = q.x - p.x, dz = q.z - p.z, l = hyp(dx, dz) || 1, r = 4.5; if (l < r) { q.x = clamp(p.x + dx / l * r, -FX + 3, FX - 3); q.z = clamp(p.z + dz / l * r, -FZ + 1, FZ - 1); }
  }
  for (const q of m.players) { q.tx = q.x; q.tz = q.z; }
  setOwner(m, null);
  Object.assign(b, { x: p.x + p.fx * .6, y: R, z: p.z + p.fz * .6, vx: p.vx, vy: 0, vz: p.vz, sx: 0, sy: 0, sz: 0, px: 0, held: false, last: p, lastTouchTeam: p.team, kick: null, target: null, shot: null, slideTo: 0, inGoal: 0, hitPost: 0, off: null });
  m.phase = 'play'; m.restart = null; m.pass = null; m.poss = p.team; m.cut++; m.pred.dirty = true; m.stuckT = 0;
  setOwner(m, p);
}

function result(m) {
  const tot = m.stats[0].possT + m.stats[1].possT || 1;
  const row = p => {
    const s = p.st, end = s.minOut == null ? m.minute : s.minOut;
    return { id: p.ref.id, team: p.team, name: p.ref.name, rating: Math.round(p.rating * 10) / 10, goals: s.goals, assists: s.assists, shots: s.shots, sot: s.sot,
      passes: s.passes, passOk: s.passOk, tackles: s.tackles, intercepts: s.intercepts, cuts: s.cuts, key: s.key, dribbles: s.dribbles, lost: s.lost, why: RT.whyList(p.why), saves: s.saves, minutes: Math.round(clamp(end - s.minIn, 0, 90)), yellow: s.yellow, red: s.red };
  };
  const rows = m.players.filter(p => p.st.minIn != null);
  const keep = { goal: 1, yellow: 1, red: 1, sub: 1, penalty: 1, post: 1, halftime: 1, fulltime: 1, chance: 1 };
  const up = m.userPlayer;
  return {
    score: m.score.slice(),
    stats: m.stats.map(s => ({ shots: s.shots, sot: s.sot, passes: s.passes, passOk: s.passOk, poss: Math.round(s.possT / tot * 100), tackles: s.tackles,
      corners: s.corners, fouls: s.fouls, offsides: s.offsides, yellow: s.yellow, red: s.red })),
    events: m.log.filter(e => keep[e.type]),
    players: rows.map(row), user: up && up.st.minIn != null ? row(up) : null, lesao: m.userOut && m.lesaoU != null ? m.lesaoU : null
  };
}

return { FORMS, LINE, ATTRS, FX, FZ, DT, GH, GBAR, R_BALL: R, NET, W_ROLE, LEVELS, ACT, overallOf, vmaxOf,
  createMatch, falta: (m, team, x, z) => { m.phase = 'play'; startRestart(m, 'freekick', team, x, z, { vitima: userOn(m) }); return m.restart; }, penalti: (m, team, quem) => { m.phase = 'play'; startRestart(m, 'penalty', team, m.tm[team].dir * (FX - 11), 0); if (quem) setTaker(m, quem); return m.restart; }, setTaker, advertir, step, setInput, shotPreview, passPreview, faltaAtiva, faltaPath, FK_IDEAL, setLive, stage, passeEm, afina, promete, offsideU, bestPass, encontro: (m, p) => meet(m, p, 0, 1.6), result, simulateToEnd };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
