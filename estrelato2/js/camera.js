/* Câmeras da partida. Padrão: 3ª pessoa atrás do jogador, orientada para a bola.
 * Regra da câmera "jogador": parte da direção de ataque e só gira o MÍNIMO para a bola caber
 * num cone central. Bola atrás e perto: recua e sobe em vez de girar. Pesquisa: docs/PESQUISA-partida.md */
const CameraRig = (() => {
'use strict';

const MODES = [
  { id: 'bola', label: 'Fixa na bola' },
  { id: 'jogador', label: 'Atrás do jogador' },
  { id: 'perto', label: 'Jogador (perto)' },
  { id: 'vertical', label: 'Vertical' },
  { id: 'dinamica', label: 'Dinâmica ampla' },
  { id: 'transmissao', label: 'Transmissão' }
];
const FX = 52.5, FZ = 34;
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const LIMIT = { x: 57, z: 38.6 };          // até onde a câmera baixa pode recuar (antes das placas)

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

/* Mola criticamente amortecida, com velocidade máxima. */
class Spring {
  constructor(v) { this.v = v; this.d = 0; }
  set(v) { this.v = v; this.d = 0; }
  to(target, time, dt, max = Infinity) {
    const w = 2 / Math.max(1e-4, time), x = w * dt;
    const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const lim = max * time, c = clamp(this.v - target, -lim, lim), goal = this.v - c;
    const tmp = (this.d + w * c) * dt;
    this.d = (this.d - w * tmp) * e;
    this.v = goal + (c + tmp) * e;
    return this.v;
  }
}

function create(camera) {
  const pos = new THREE.Vector3(0, 20, 50), look = new THREE.Vector3();
  const from = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, t: 1, dur: 1 };
  const curLook = new THREE.Vector3();
  const s = {
    yaw: new Spring(0), x: new Spring(0), z: new Spring(0), dist: new Spring(9), h: new Spring(4),
    foot: new Spring(0.735), bias: new Spring(0), tilt: new Spring(0), fov: new Spring(40), sep: new Spring(0)
  };
  let yawGoal = 0, side = 1, basisYaw = 0, ready = false, last = null, shot = null, fov = 40;
  let stickMag = 0, stickAng = 0, chasing = false;

  const rig = {
    mode: 'bola', limit: { ...LIMIT },
    setMode(id) {
      if (!MODES.some(k => k.id === id) || id === rig.mode) return;
      rig.mode = id; ready = false; startBlend(0.8);
    },
    /* Corte seco: próxima atualização já nasce no lugar certo. */
    cut() { ready = false; from.t = from.dur; },
    /* Tomada de cinema: {kind:'gol|replay|abertura|ambiente', ...}; null volta ao jogo. */
    cinema(next, blend) {
      const was = shot;
      shot = next ? { ...next, t: 0 } : null;
      if (blend) startBlend(blend); else from.t = from.dur;
      if (!next && was) ready = false;
    },
    get inCinema() { return !!shot; },
    /* Analógico atual (tela), para segurar o mapeamento enquanto a câmera gira. */
    stick(mag, ang) { stickMag = mag; stickAng = ang; },
    basis() {
      const c = Math.cos(basisYaw), n = Math.sin(basisYaw);
      return { fwd: { x: c, z: n }, right: { x: -n, z: c } };
    },
    get yaw() { return s.yaw.v; },
    /* Câmera solta: o jogador gira, inclina e aproxima; presa, o arrasto é só uma espiada que volta. */
    free: false,
    setFree(v) {
      v = !!v; if (v === rig.free) return; rig.free = v;
      if (v) { look0(); } else { peek.back = true; startBlend(0.45); ready = false; }
    },
    orbit(dx, dy, zoom) {
      peek.back = false; peek.hold = true;
      if (rig.free) { fr.yaw += dx; fr.pitch = clamp(fr.pitch + dy, 5 * RAD, 72 * RAD); if (zoom) fr.dist = clamp(fr.dist / zoom, 4.5, 34); }
      else { peek.yaw = clamp(peek.yaw + dx, -2.6, 2.6); peek.pitch = clamp(peek.pitch + dy, -0.15, 0.6); }
    },
    orbitEnd() { peek.hold = false; peek.back = true; },
    update
  };

  const fr = { yaw: 0, pitch: 0.4, dist: 10 }, peek = { yaw: 0, pitch: 0, hold: false, back: true };
  /* Ao soltar, começa exatamente de onde a câmera estava. */
  function look0() {
    const dx = s.x.v - camera.position.x, dz = s.z.v - camera.position.z, g = Math.hypot(dx, dz);
    const near = g < 36 && rig.mode !== 'dinamica' && rig.mode !== 'transmissao';
    fr.yaw = Math.atan2(dz, dx); fr.dist = clamp(Math.hypot(g, camera.position.y - 1), 5, near ? 20 : 34); fr.pitch = clamp(Math.atan2(camera.position.y - 1, g), 8 * RAD, 60 * RAD);
    startBlend(0.35); ready = false;
  }

  function startBlend(dur) {
    from.pos.copy(camera.position); from.look.copy(curLook); from.fov = camera.fov; from.t = 0; from.dur = dur;
  }

  function update(dt, m) {
    dt = clamp(dt, 0, 0.1);
    if (shot) { shot.t += dt; cinema(shot, m, dt); }
    else {
      const u = m.userPlayer && m.userPlayer.onPitch !== false ? m.userPlayer : null;
      const mode = u ? rig.mode : (rig.mode === 'dinamica' ? 'dinamica' : 'transmissao');
      const f = u || m.ball;
      if (last && Math.hypot(f.x - last.x, f.z - last.z) > 7) ready = false;   // reposicionamento: corta
      last = { x: f.x, z: f.z };
      if (rig.free) freeLook(m, u, dt);
      else if (mode === 'bola') ballCam(m, u, dt);
      else if (mode === 'jogador' || mode === 'perto') follow(m, u, mode === 'perto', dt);
      else wide(m, u, mode, dt);
      const fk = !rig.free && m.fkv; if (!!fk !== naFalta) { naFalta = !!fk; startBlend(fk ? 0.55 : 0.8); } if (fk) falta(fk); penalti(m, dt);
      ready = true;
    }
    // Transição suave entre tomadas
    if (from.t < from.dur) {
      from.t += dt;
      const k = smooth(0, 1, from.t / from.dur);
      camera.position.lerpVectors(from.pos, pos, k);
      curLook.lerpVectors(from.look, look, k);
      setFov(lerp(from.fov, fov, k));
    } else { camera.position.copy(pos); curLook.copy(look); setFov(fov); }
    camera.lookAt(curLook);
    updateBasis(dt);
  }

  /* Cobrança de falta: baixa, atrás da bola e um pouco para o lado, com a barreira e o gol inteiros no quadro */
  let naFalta = false, pen = null;
  /* Pênalti do usuário: fixa atrás da bola, do lado contrário ao do batedor, para o goleiro e o gol aparecerem inteiros */
  function penalti(m, dt) {
    const r = m.restart, meu = !rig.free && r && r.kind === 'penalty' && r.userTakes && r.placed;
    if (meu) { if (!pen || pen.r !== r) { const t = r.taker, d = r.x > 0 ? 1 : -1; pen = { r, x: r.x, d, l: Math.sign((t ? t.z : 0) - r.z) || 1, t: 0 }; from.t = from.dur; } pen.t = 0; }
    else if (pen && ((pen.t += dt) > 1.5 || m.phase === 'goal' || rig.free)) { pen = null; startBlend(0.5); }
    if (!pen) return;
    pos.set(pen.x - pen.d * 9.6, 3.1, -pen.l * 1.2); look.set(pen.d * FX, 0.1, pen.l * 0.25); fov = 37;
  }
  function falta(f) {
    const gx = f.d * FX - f.x, l = Math.hypot(gx, f.z) || 1, ax = gx / l, az = -f.z / l, k = clamp((f.D - 17) / 17, 0, 1), rec = 12.6, lado = 0.1 * (f.pe || 1);      // bem atrás da bola: batedor, barreira e gol inteiros à vista
    pos.set(f.x - ax * rec - az * lado, 3.0 + k * 0.4, f.z - az * rec + ax * lado);
    look.set(f.d * FX, 0.05, f.z * 0.12); fov = lerp(34, 28, k);
  }

  function setFov(v) {
    if (Math.abs(camera.fov - v) > 0.01) { camera.fov = v; camera.updateProjectionMatrix(); }
  }

  /* Com o dedo no analógico, a base persegue a câmera devagar: quem corre reto continua reto
   * mesmo com a câmera girando. Ao soltar (ou mudar muito a direção), realinha. */
  let holdAng = 0;
  function updateBasis(dt) {
    const target = shot ? basisYaw : s.yaw.v, err = wrap(target - basisYaw);
    if (stickMag < 0.2) { basisYaw += err * (1 - Math.exp(-dt * 14)); holdAng = stickAng; return; }
    const moved = Math.abs(wrap(stickAng - holdAng));
    if (moved > 0.6) holdAng = stickAng;
    const rate = moved > 0.6 ? 12 : rig.free ? 9 : rig.mode === 'bola' ? 2.6 : 1.6;
    basisYaw += err * (1 - Math.exp(-dt * rate));
    const rest = wrap(target - basisYaw), max = 48 * RAD;      // nunca descola demais da imagem
    if (Math.abs(rest) > max) basisYaw = target - Math.sign(rest) * max;
  }

  /* ---------- Modo jogador ---------- */
  function follow(m, u, near, dt) {
    const b = m.ball, atk = u.team === 0 ? 1 : -1;
    const speed = Math.hypot(u.vx, u.vz), has = !!u.hasBall || (b.owner && b.owner.ref === u.ref);
    const dx = b.x - u.x, dz = b.z - u.z, r = Math.hypot(dx, dz);
    const rs = m.restart || null, dead = !!rs || m.phase === 'deadball';
    const taker = dead && rs && (rs.userTakes != null ? rs.userTakes : rs.team === u.team && r < 3);
    const isGK = u.pos === 'GK';

    // 1) Direção de repouso
    let ax, az;
    if (taker) {
      const k = rs.kind;
      if (k === 'throwin' || k === 'throw') { ax = atk * 8; az = -Math.sign(u.z || 1) * 14; }
      else { ax = atk * (k === 'corner' ? FX - 7 : FX) - u.x; az = -u.z; }
    } else {
      const g = atk * (FX - u.x * atk > 24 ? FX + 26 : lerp(FX + 3, FX + 26, smooth(6, 24, FX - u.x * atk)));
      ax = g - u.x; az = -u.z * 0.62;
    }
    let n = Math.hypot(ax, az) || 1; ax /= n; az /= n;
    if (has && !dead && speed > 1) {                         // conduzindo: acompanha um pouco a corrida
      const w = 0.55 * smooth(1, 6, speed) / speed;
      ax += u.vx * w; az += u.vz * w;
    }
    const rest = Math.atan2(az, ax);

    // 2) Giro mínimo para a bola caber no cone (medido a partir da câmera, não do jogador)
    let goal = rest;
    if (!has && r > 0.5) {
      const phi = wrap(Math.atan2(dz, dx) - rest), c = 24 * RAD, D = s.dist.v;
      if (Math.abs(phi) < 140 * RAD) side = Math.sign(phi) || 1;     // evita trocar de lado com a bola nas costas
      const abs = side * phi < 0 ? TAU - Math.abs(phi) : Math.abs(phi);
      const room = Math.min(c + Math.asin(clamp(D * Math.sin(c) / r, 0, 1)), 118 * RAD);
      goal = rest + side * Math.max(0, abs - room) * smooth(6, 11, r);
    }
    // Zona morta: só persegue quando o alvo se afasta de verdade
    const off = Math.abs(wrap(goal - yawGoal));
    if (off > 7 * RAD) chasing = true;
    if (chasing) { yawGoal = goal; if (Math.abs(wrap(goal - s.yaw.v)) < 1.5 * RAD) chasing = false; }

    // 3) Distância e altura
    const local = Math.cos(Math.atan2(dz, dx) - s.yaw.v) * r;           // <0: bola entre jogador e câmera
    const back = clamp(-local, 0, 8) * (1 - smooth(9, 14, r));
    const far = smooth(12, 38, r), run = smooth(6, 9, speed);
    let D = 8.6 + run * 1.3 + far * 3.2 + back * 1.1;
    // Alguém colado entre a câmera e o jogador: sobe para enxergar por cima
    let block = 0;
    for (const q of m.players) {
      if (q === u || q.onPitch === false) continue;
      const x = q.x - u.x, z = q.z - u.z, k = -(x * Math.cos(s.yaw.v) + z * Math.sin(s.yaw.v)), l = Math.abs(-x * Math.sin(s.yaw.v) + z * Math.cos(s.yaw.v));
      if (k > 0.3) block = Math.max(block, (1 - smooth(3.5, 6.5, k)) * (1 - smooth(0.5, 1.6, l)));
    }
    let H = 3.5 + run * 0.3 + far * 1.9 + back * 0.46 + block * 2.3;
    let f = 40 + run * 2.5, foot = 0.735 + far * 0.03 - back * 0.028;                // foot: altura dos pés na tela (0 topo, 1 base)
    if (near) { D = D * 0.66 + 0.2; H = H * 0.66; foot += 0.015; f += 4; }
    if (dead && !taker) { D += 3; H += 2.2; }
    if (taker && rs.kind === 'penalty') { D = 5.4; H = 2.4; foot = 0.8; }
    if (taker && rs.kind === 'corner') { D = 9; H = 4.6; }
    if (taker && rs.kind === 'freekick') { D = 8; H = 3.1; foot = 0.75; }
    if (isGK) { H += 0.8; }

    // 4) Molas
    const lead = has ? 0.26 : 0.2;
    const tx = u.x + u.vx * lead, tz = u.z + u.vz * lead;
    if (!ready) {
      yawGoal = goal; s.yaw.set(goal); basisYaw = stickMag > 0.2 ? basisYaw : goal; chasing = false;
      s.x.set(tx); s.z.set(tz); s.dist.set(D); s.h.set(H); s.foot.set(foot); s.bias.set(0); s.fov.set(f); s.tilt.set(0);
    }
    const err = wrap(yawGoal - s.yaw.v);
    const turn = (dead ? 120 : has ? 62 : 85) * RAD;
    s.yaw.to(s.yaw.v + err, has ? 0.75 : 0.6, dt, turn);
    s.x.to(tx, 0.16, dt); s.z.to(tz, 0.16, dt);
    s.dist.to(D, 0.55, dt, 12); s.h.to(H, 0.6, dt, 6);
    s.foot.to(foot, 0.6, dt); s.fov.to(f, 0.6, dt);

    // 5) Desvio do olhar para o lado da bola (jogador sai um pouco do centro)
    const ca = Math.cos(s.yaw.v), sa = Math.sin(s.yaw.v);
    const fwdB = dx * ca + dz * sa + s.dist.v, latB = -dx * sa + dz * ca;
    const ang = has ? 0 : Math.atan2(latB, Math.max(2, fwdB));
    s.bias.to(clamp(ang * 0.42, -13 * RAD, 13 * RAD), 0.5, dt, 0.7);
    s.tilt.to(clamp((b.y - 2) * 0.16, 0, 1.6) * (r < 45 ? 1 : 0.5), 0.35, dt);

    turnPeek(dt);
    const y0 = s.yaw.v; s.yaw.v += peek.yaw; place(s.dist.v, s.h.v + Math.max(-1.5, peek.pitch * 11)); s.yaw.v = y0;
  }

  /* ---------- Fixa na bola (padrão) ----------
   * A câmera fica atrás do jogador, na reta que passa por ele e pela bola: os dois ficam sempre no
   * centro da tela. Com a bola no pé, vira para o ataque e acompanha a corrida. */
  function ballCam(m, u, dt) {
    const b = m.ball, atk = u.team === 0 ? 1 : -1, sp = Math.hypot(u.vx, u.vz);
    const has = !!u.hasBall || (b.owner && b.owner.ref === u.ref), rs = m.restart || null, dead = !!rs || m.phase === 'deadball';
    const lx = b.x + (b.vx || 0) * 0.12 - u.x, lz = b.z + (b.vz || 0) * 0.12 - u.z, r = Math.hypot(lx, lz);
    const taker = dead && rs && (rs.userTakes != null ? rs.userTakes : rs.team === u.team && r < 3);
    // direção do ataque
    let ax = atk * lerp(FX + 4, FX + 26, smooth(6, 24, FX - u.x * atk)) - u.x, az = -u.z * 0.75;
    if (taker) {
      if (rs.kind === 'throwin' || rs.kind === 'throw') { ax = atk * 8; az = -Math.sign(u.z || 1) * 14; }
      else { ax = atk * (rs.kind === 'corner' ? FX - 7 : FX) - u.x; az = -u.z; }
    }
    let n = Math.hypot(ax, az) || 1; ax /= n; az /= n;
    if (has && !dead && sp > 1) { const w = 0.75 * smooth(1, 6, sp) / sp; ax += u.vx * w; az += u.vz * w; }
    const rest = Math.atan2(az, ax);
    let goal = rest;
    if (!has && !taker && r > 0.3) {
      // bola muito perto passa rápido em volta do jogador: aí o giro perde força, em vez de rodar a tela
      const k = smooth(1.5, 6, r), a = Math.atan2(lz, lx);
      goal = yawGoal + wrap(a - yawGoal) * k;
    }
    yawGoal = goal;
    const far = smooth(10, 45, r), run = smooth(6, 9, sp);
    let D = 8.8 + run * 1 + far * 2.4, H = 3.9 + run * 0.25 + far * 2.2, f = 42 + run * 2, block = 0;
    const cy = Math.cos(s.yaw.v), sy = Math.sin(s.yaw.v);
    for (const q of m.players) {
      if (q === u || q.onPitch === false) continue;
      const x = q.x - u.x, z = q.z - u.z, k = -(x * cy + z * sy), l = Math.abs(-x * sy + z * cy);
      if (k > 0.3) block = Math.max(block, (1 - smooth(3.5, 6.5, k)) * (1 - smooth(0.5, 1.6, l)));
    }
    H += block * 2; if (taker && rs.kind === 'penalty') { D = 5.4; H = 2.5; }
    const tx = u.x + u.vx * 0.2, tz = u.z + u.vz * 0.2;
    if (!ready) { s.yaw.set(goal); basisYaw = stickMag > 0.2 ? basisYaw : goal; s.x.set(tx); s.z.set(tz); s.dist.set(D); s.h.set(H); s.foot.set(0.74); s.bias.set(0); s.fov.set(f); s.tilt.set(0); }
    s.yaw.to(s.yaw.v + wrap(goal - s.yaw.v), has ? 0.5 : 0.32, dt, (has ? 130 : 230) * RAD);
    s.x.to(tx, 0.14, dt); s.z.to(tz, 0.14, dt); s.dist.to(D, 0.5, dt, 12); s.h.to(H, 0.5, dt, 7); s.foot.to(0.74 + far * 0.03, 0.5, dt); s.fov.to(f, 0.5, dt);
    // o que o giro ainda não alcançou, o olhar corrige: a bola não sai do quadro
    const dx = b.x - (s.x.v - Math.cos(s.yaw.v) * s.dist.v), dz = b.z - (s.z.v - Math.sin(s.yaw.v) * s.dist.v);
    const off = has ? 0 : wrap(Math.atan2(dz, dx) - s.yaw.v);
    s.bias.to(clamp(off * 0.8, -26 * RAD, 26 * RAD), 0.2, dt, 3);
    s.tilt.to(clamp((b.y - 1.5) * 0.3, 0, 3.2), 0.25, dt);
    turnPeek(dt);
    const y0 = s.yaw.v, h0 = s.h.v; s.yaw.v += peek.yaw; place(s.dist.v, h0 + Math.max(-1.5, peek.pitch * 11)); s.yaw.v = y0;
  }
  function turnPeek(dt) { if (peek.back && !peek.hold) { const k = Math.exp(-dt * 4); peek.yaw *= k; peek.pitch *= k; } }

  /* ---------- Câmera solta ---------- */
  function freeLook(m, u, dt) {
    const p = u || m.ball, tx = p.x + (p.vx || 0) * 0.15, tz = p.z + (p.vz || 0) * 0.15;
    if (!ready) { s.x.set(tx); s.z.set(tz); }
    s.x.to(tx, 0.16, dt); s.z.to(tz, 0.16, dt); s.yaw.set(fr.yaw); yawGoal = fr.yaw;
    const g = Math.cos(fr.pitch) * fr.dist;
    pos.set(clamp(s.x.v - Math.cos(fr.yaw) * g, -62, 62), 1 + Math.sin(fr.pitch) * fr.dist, clamp(s.z.v - Math.sin(fr.yaw) * g, -44, 44));
    if (Math.abs(pos.z) > rig.limit.z || Math.abs(pos.x) > rig.limit.x) pos.y = Math.max(pos.y, 5.5);          // por cima das placas
    look.set(s.x.v, 1.5, s.z.v); fov = 42;
  }

  function place(D, H) {
    const ca = Math.cos(s.yaw.v), sa = Math.sin(s.yaw.v), L = rig.limit;
    let x = s.x.v - ca * D, z = s.z.v - sa * D;
    const cx = clamp(x, -L.x, L.x), cz = clamp(z, -L.z, L.z);
    const lost = Math.hypot(x - cx, z - cz);                       // recuo que a arquibancada não deixou fazer
    x = cx; z = cz;
    // Perto da meta: passa por cima do travessão e da rede
    const net = smooth(47.5, 51.5, Math.abs(x)) * (1 - smooth(5, 9, Math.abs(z)));
    const y = lerp(H + lost * 0.15, 5.3, net);
    pos.set(x, y, z);
    const a = s.yaw.v + s.bias.v;
    fov = s.fov.v + net * 15;
    const gone = Math.hypot(s.x.v - x, s.z.v - z);
    // Inclinação que põe os pés do jogador sempre na mesma altura da tela, sem perder o horizonte
    const pitch = clamp(Math.atan2(y, gone) - Math.atan((s.foot.v - 0.5) * 2 * Math.tan(fov / 2 * RAD)), 4 * RAD, (24 + net * 3) * RAD), far = 20;
    look.set(x + Math.cos(a) * far, y - Math.tan(pitch) * far + s.tilt.v, z + Math.sin(a) * far);
  }

  /* ---------- Vertical, dinâmica e transmissão ---------- */
  function wide(m, u, mode, dt) {
    const b = m.ball, p = u || b;
    const own = u && b.owner && b.owner.ref === u.ref;
    const kb = own || !u ? 1 : mode === 'vertical' ? 0.55 : 0.9;
    const sx = Math.abs(b.x - p.x), sz = Math.abs(b.z - p.z);
    const fx = lerp(p.x, b.x, kb) + (b.vx || 0) * 0.25, fz = lerp(p.z, b.z, kb) + (b.vz || 0) * 0.15;
    const atk = u && u.team === 1 ? -1 : 1;
    const sep = mode === 'vertical' ? sx + sz * 0.6 : sx + sz * 0.5;
    if (!ready) { s.x.set(fx); s.z.set(fz); s.sep.set(sep); }
    s.x.to(fx, 0.55, dt, 32); s.z.to(fz, 0.6, dt, 26); s.sep.to(sep, 0.9, dt, 22);
    const X = s.x.v, Z = s.z.v, S = clamp(s.sep.v, 0, 60);
    if (mode === 'vertical') {
      // Ancorada em quem está mais atrás (jogador ou bola, até 16 m), com inclinação fixa
      const rear = atk * Math.min(atk * p.x, Math.max(atk * b.x, atk * p.x - 16)) + (p.vx || 0) * 0.3;
      if (!ready) o.y.set(rear); o.y.to(rear, 0.6, dt, 30);
      const h = 10.5 + S * 0.16, back = 14.5 + S * 0.12;
      pos.set(clamp(o.y.v - atk * back, -62, 62), h, Z * 0.86);
      look.set(pos.x + atk * h * 2.05, 0, Z * 0.9);
      fov = 36; s.yaw.set(atk > 0 ? 0 : Math.PI);
    } else if (mode === 'dinamica') {
      const cz = clamp(Z * 0.45 + 31 + S * 0.16, 22, 47);
      pos.set(clamp(X * 0.97, -46, 46), 14 + S * 0.12, cz);
      look.set(clamp(X, -49, 49), 0.5, clamp(Z, -26, 24) - 1);
      fov = 29 + S * 0.38; s.yaw.set(-Math.PI / 2);
    } else {
      pos.set(clamp(X * 0.62, -34, 34), 21, 55);
      look.set(clamp(X, -44, 44), 0, clamp(Z * 0.75 - 1, -20, 18));
      fov = 21 + S * 0.36; s.yaw.set(-Math.PI / 2);
    }
    yawGoal = s.yaw.v;
  }

  /* ---------- Cinema ---------- */
  const o = { x: new Spring(0), z: new Spring(0), y: new Spring(1) };
  function cinema(c, m, dt) {
    if (c.kind === 'gol') {
      const p = c.target;
      if (!c.init) { c.init = true; c.a = Math.atan2(p.fz, p.fx) + 0.45; o.x.set(p.x); o.z.set(p.z); }
      o.x.to(p.x + (p.vx || 0) * 0.15, 0.22, dt); o.z.to(p.z + (p.vz || 0) * 0.15, 0.22, dt);
      const a = c.a + c.t * 0.16, d = 5.6 - Math.min(1, c.t * 0.25);
      pos.set(clamp(o.x.v + Math.cos(a) * d, -57, 57), 1.55 + c.t * 0.08, clamp(o.z.v + Math.sin(a) * d, -38.6, 38.6));
      if (Math.abs(pos.x) > 51.8 && Math.abs(pos.z) < 5) pos.y = 3.6;     // não filma de dentro da rede
      look.set(o.x.v, 1.25, o.z.v); fov = 36;
    } else if (c.kind === 'replay') {
      const b = m.ball, sx = c.side;                                       // gol em X = sx*52.5
      if (!c.init || c.cam !== c.lastCam) {
        c.init = true; c.lastCam = c.cam; o.x.set(b.x); o.z.set(b.z); o.y.set(b.y);
        const lat = (c.z0 > 0 ? -1 : 1);
        if (c.cam === 0) { c.px = clamp(c.x0 - sx * 7.5, -54, 54); c.pz = clamp(c.z0 + lat * 5.5, -37, 37); c.py = 1.5; }
        else if (c.cam === 1) { c.px = sx * 56.2; c.pz = -lat * 8.5; c.py = 3.3; }
        else if (c.cam === 2) { c.px = sx * 47; c.pz = -lat * 17; c.py = 0.75; }          // lateral baixo, quase na linha de fundo
        else { c.px = sx * 56.4; c.pz = lat * 2.2; c.py = 1.5; }                           // por trás da rede
      }
      o.x.to(b.x, 0.14, dt); o.z.to(b.z, 0.14, dt); o.y.to(b.y, 0.2, dt);
      if (c.cam === 0) {
        c.px += (clamp(b.x - sx * 7.5, -54, 54) - c.px) * Math.min(1, dt * 0.9);
        pos.set(c.px, c.py, c.pz); look.set(o.x.v, Math.max(0.9, o.y.v * 0.8), o.z.v); fov = 38;
      } else {
        pos.set(c.px, c.py, c.pz); look.set(lerp(sx * 48, o.x.v, 0.7), Math.max(0.8, o.y.v * 0.7), o.z.v * 0.8); fov = c.cam === 2 ? 27 : c.cam === 3 ? 50 : 42;
      }
    } else if (c.kind === 'abertura' && c.quem && c.t < 4.2) {      // seu jogador fazendo embaixadinha, antes da vista do estádio
      const u = c.quem, w = c.t / 4.2, g = Math.atan2(u.fz, u.fx) + lerp(0.75, 0.35, w), d = lerp(4.6, 3.9, w);
      pos.set(u.x + Math.cos(g) * d, lerp(0.75, 1.05, w), u.z + Math.sin(g) * d); look.set(u.x + u.fx * 0.25, 1.02, u.z + u.fz * 0.25); fov = 36;
    } else if (c.kind === 'abertura') {
      const k = smooth(0, 1, Math.min(1, c.t / (c.dur || 8))), a = lerp(2.45, 1.75, k);
      const d = lerp(60, 34, k);
      pos.set(Math.cos(a) * d, lerp(24, 7.5, k), Math.sin(a) * d * 0.9); look.set(0, lerp(3, 1.2, k), 0); fov = lerp(48, 40, k);
    } else {
      const a = 1.2 + c.t * 0.035;
      pos.set(Math.cos(a) * 44, 19, Math.sin(a) * 38); look.set(0, 2, -4); fov = 46;
    }
  }
  return rig;
}

return { MODES, create };
})();
if (typeof window !== 'undefined') window.CameraRig = CameraRig;
