# aplica o passe no ponto futuro. uso: patch1.py <pasta js origem> <pasta js destino>
import sys,os
src,dst=sys.argv[1:3]
s=open(src+'/engine.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: sys.exit('trecho %dx: %r'%(c,a[:90]))
    s=s.replace(a,b)
r("const passArr = D => Math.min(12, 8 + D * .25), THRU_ARR = 5.6,","const passArr = D => Math.min(10.8, 6.6 + D * .24), THRU_ARR = 5.6,")
r("""/* ---------- Solução balística ---------- */""","""/* ---------- Ponto futuro ----------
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
    if (!best || s > best.s) best = { x, z, v, t, safe, val: lane * (.75 + .25 * sw), s, D, wx: wx * c, wz: wz * c };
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

/* ---------- Solução balística ---------- */""")
# --- passe
r("""  let tx, tz, D, v;
  if (k.target) {
    const q = k.target;
    tx = q.x; tz = q.z;
    for (let i = 0; i < 3; i++) { // conduz o passe à frente do companheiro
      D = Math.max(2, hyp(tx - b.x, tz - b.z)); v = groundSpeed(D, passArr(D));
      const t = groundTime(D, v);
      tx = q.x + q.vx * t * .85; tz = q.z + q.vz * t * .85;
    }
  } else { tx = k.x; tz = k.z; D = Math.max(3, hyp(tx - b.x, tz - b.z)); v = groundSpeed(D, passArr(D) * .85); }
""","""  let tx, tz, D, v;
  const pw = k.power, arr = pw == null ? 1 : .62 + pw * .85;     // força escolhida no botão: fraca no pé, forte rompe linhas
  if (k.target) {
    const s = passSpot(m, p.team, k.target, arr);
    tx = s.x; tz = s.z; v = s.v; k.target.mw = [s.wx, s.wz];
  } else { tx = k.x; tz = k.z; D = Math.max(3, hyp(tx - b.x, tz - b.z)); v = groundSpeed(D, passArr(D) * .85 * (pw == null ? 1 : .8 + pw * .3)); }
""")
r("  let hx = T.dir * 7 + q.vx, hz = q.vz * .8 - Math.sign(q.z) * (Math.abs(q.z) < 18 ? 1 : 0);\n","  const w = wish(m, q);\n  let hx = T.dir * 7 + (q.vx + w[0]) * .5, hz = (q.vz + w[1]) * .4 - Math.sign(q.z) * (Math.abs(q.z) < 18 ? 1 : 0);\n  if (q === userOn(m) && hyp(w[0], w[1]) > 3) { hx = w[0] + T.dir * 1.5; hz = w[1]; }         // o usuário já mostrou para onde corre\n")
r("  const s = throughSpot(m, p, q, hx, hz);\n  if (!s) { doPass(m, p, k); return; }\n","  const s = throughSpot(m, p, q, hx, hz, k.power);\n  if (!s) { doPass(m, p, k); return; }\n  q.mw = [hx * q.vtop * .92, hz * q.vtop * .92];\n")
r("function throughSpot(m, p, q, hx, hz) {","function throughSpot(m, p, q, hx, hz, pw) { // pw: o usuário escolheu a profundidade segurando o botão")
r("Math.abs(tb - tq) * .28 + safe * .35;","Math.abs(tb - tq) * .28 + safe * .35 - (pw == null ? 0 : Math.abs(L - 5 - pw * 18) * .22);")
# lançamento: intenção no lugar da velocidade
r("      for (let i = 0; i < 2; i++) { const t = lobTime(hyp(tx - b.x, tz - b.z)); tx = q.x + q.vx * t * .8; tz = q.z + q.vz * t * .8; }\n    }",
"""      const w = wish(m, q), wx = w[0] * .8, wz = w[1] * .8;
      for (let i = 0; i < 3; i++) { const t = lobTime(hyp(tx - b.x, tz - b.z)); tx = q.x + runTo(q.vx, wx, t); tz = q.z + runTo(q.vz, wz, t); }
      q.mw = [wx, wz];
    }
    if (k.power != null) { // força: cai mais curto ou mais longo na mesma linha
      const D0 = hyp(tx - b.x, tz - b.z) || 1, D1 = clamp(LOB_D(k.power), D0 - 7, D0 + 9); tx = b.x + (tx - b.x) / D0 * D1; tz = b.z + (tz - b.z) / D0 * D1;
    }""")
r("const lobTime = D => .35 + D / 21;","const lobTime = D => .35 + D / 21;\nconst PASS_D = w => 6 + w * 32, LOB_D = w => 12 + w * 46;       // distância pedida pela força do botão (0..1)")
# escolha do alvo
r("k.ax * ax + k.az * az < .72) k.target = bestMate(m, p, k.kind, ax, az, k.target);","k.ax * ax + k.az * az < .72) k.target = bestMate(m, p, k.kind, ax, az, k.target, k.power);")
r("  if (!k.target) { const L = k.kind === 'lob' ? 28 : k.kind === 'throwin' ? 10 : 14;","  if (!k.target) { const w = k.power, L = k.kind === 'lob' ? (w == null ? 28 : LOB_D(w)) : k.kind === 'throwin' ? 10 : w == null ? 14 : PASS_D(w);")
r("function bestMate(m, p, kind, ax, az, keep) {","function bestMate(m, p, kind, ax, az, keep, pw) { // pw: força do botão; escolhe também pela distância pedida")
r("    c += kind === 'lob' ? Math.abs(D - 28) * .006 :","    if (pw != null && kind !== 'throwin') c += Math.min(.75, Math.abs(D - (kind === 'lob' ? LOB_D(pw) : PASS_D(pw))) * (kind === 'through' ? .012 : .03));\n    else c += kind === 'lob' ? Math.abs(D - 28) * .006 :")
# IA escolhe o passe olhando o ponto futuro
r("""      const v0 = groundSpeed(D0, passArr(D0)), t = groundTime(D0, v0);
      const x = q.x + q.vx * t * .85, z = q.z + q.vz * t * .85;
      if (Math.abs(x) < FX - .5 && Math.abs(z) < FZ - .3) {
        const sp = clamp(spaceAt(m, p.team, x, z) / 6, 0, 1);
        const safe = laneSafety(m, p.team, b.x, b.z, x, z, v0) * (1 - Math.max(0, D0 - 22) * .012);
""","""      const s = passSpot(m, p.team, q, 1), x = s.x, z = s.z;
      if (Math.abs(q.x) < FX - .5 && Math.abs(q.z) < FZ - .3) {
        const sp = clamp(spaceAt(m, p.team, x, z) / 6, 0, 1);
        const safe = s.val * (1 - Math.max(0, D0 - 22) * .012);
""")
# enfiada: só com vantagem real sobre quem corta no caminho
r("        const over = s.safe < .35 ? .62 : s.safe;","        const over = s.safe < .35 ? .62 : s.safe * (.7 + .3 * sweep(m, p.team, q, (s.x - b.x) / s.D, (s.z - b.z) / s.D, s.D, groundSpeed(s.D, THRU_ARR)));")
# recepção da IA
r("    if (b.target === p) t -= .55;\n","""    if (b.target === p) {
      t -= .55;
      if (p.mw && p.line !== 'G') { const q = runMeet(m, p, p.mw[0], p.mw[1], 1.5); if (q.ok) { p.ix = q.x; p.iz = q.z; p.itT = q.t; p.itAt = m.t; } else p.itAt = null; } else p.itAt = null;
    }
""")
r("  T.chase = best; T.chaseT = bt; T.second = second; T.secT = st;\n}","  T.chase = best; T.chaseT = bt; T.second = second; T.secT = st; T.chaseAt = m.t; T.cutT = ct;\n}")
r("    if (l < .8 && p.itT > .35) moveTo(p, tx, tz, p.vtop * .5, h);\n","""    if (b.target === p && p.itAt != null) { // chega junto com a bola: regula o ritmo em vez de esperar parado
      const v = Math.min(p.vtop, l / Math.max(.08, p.itT - (m.t - p.itAt)) * 1.04), q = 1 / (l || 1);
      accel(p, (tx - p.x) * q * v, (tz - p.z) * q * v, h, 1.1);
    } else if (l < .8 && p.itT > .35) moveTo(p, tx, tz, p.vtop * .5, h);
""")
r("  b.slideTo = 0; b.shot = null; b.target = null;\n  b.kick = {","  b.slideTo = 0; b.shot = null; b.target = null;\n  if (kind === 'shot' || kind === 'throwin') for (const q of m.players) q.mw = null;\n  b.kick = {")
# recepção do usuário
r("""  if (coming) { // passe para ele ou bola solta""","""  if (coming && !sobra && !vai) { // passe para ele: curva a corrida e regula o ritmo para encontrar a bola andando
    if (m.t > (p.uiT || 0) || m.pred.t > p.uiT - .1) {
      p.uiT = m.t + .1;
      const w = ml < .15 ? p.mw || [p.vx * .5, p.vz * .5] : [vx, vz], q = runMeet(m, p, w[0], w[1], 1.6);
      p.uiA = m.t; p.uiC = q.ok ? q.e : 9;
      if (q.ok) { p.ix = q.x; p.iz = q.z; p.itT = q.t; } else { const it = meet(m, p, 0, 1.6); p.ix = it.x; p.iz = it.z; p.itT = it.t; }
    }
    const dx = p.ix - p.x, dz = p.iz - p.z, l = hyp(dx, dz) || 1, rem = Math.max(.08, p.itT - (m.t - p.uiA));
    let v = p.uiC < 9 ? Math.min(p.vtop * .97, l / rem * 1.03) : Math.min(p.vtop * .95, l * 4.5), k = 1;
    if (ml > .15) k = clamp((1.62 - (p.uiC < 9 ? p.uiC : l < 1.5 ? .5 : 1.4)) / .4, 0, 1) * lerp(.88, .97, m.assist);      // frear ou curvar pode; comando claro para longe da bola manda mais que a ajuda
    vx = lerp(vx, dx / l * v, k); vz = lerp(vz, dz / l * v, k);
  } else if (coming) { // passe para ele ou bola solta""")
r("    if (ml < .15) { if (!sobra || vai || p.itT < 1.6)","    p.uiA = null;\n    if (ml < .15) { if (!sobra || vai || p.itT < 1.6)")
r("""// Liga ou desliga o controle do usuário no meio""","""// Passe já a caminho do usuário no começo de um lance: qual seria a bola boa, no ponto futuro? null se não há como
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
  b.vx = Math.cos(a) * s.v; b.vz = Math.sin(a) * s.v; b.y = R; b.vy = 0; b.sx = b.sy = b.sz = 0; b.slideTo = 0; m.pred.dirty = true; m.aiT = 0; b.kick.t = m.t;      // vale como passe recém-saído: a reação dos rivais recomeça
  u.mw = [s.wx, s.wz]; u.dom = null;
  if (w > 1) { const v = Math.min(w, Math.max(sp, 4)); u.vx = s.wx / w * v; u.vz = s.wz / w * v; u.fx = s.wx / w; u.fz = s.wz / w; }
  return s.safe;
}
// Liga ou desliga o controle do usuário no meio""")
r("shotPreview, setLive, stage,","shotPreview, setLive, stage, passeEm, afina,")
r("    if (d < reach && d < pd) { pd = d; pick = p; }\n","    if (b.target && p !== b.target && p !== u && b.target.team === p.team && b.lastTouchTeam === p.team && m.tm[p.team].chase === b.target && d > .3) continue;      // passe para outro: deixa a bola passar\n    if (d < reach && d < pd) { pd = d; pick = p; }\n")
r("    if (d > .5 && b.y < .5 && hyp(","    const aperto = b.target === p && nearestOpp(m, p) < 2.2;      // rival chegando: estica a perna já\n    if (!aperto && d > .5 && b.y < .5 && hyp(")
r("bonus = m.callT > 0 ? .085 : .012; ","bonus = m.callT > 0 ? .15 : .016; ")
r("(.55 * valueAt(-uu, -ww) + .022) + bonus +","(.55 * valueAt(-uu, -ww) + .022) + (q === u ? bonus * safe * (kind === 'lob' ? .35 : 1) : bonus) +")
r("(kind === 'through' || q === u && m.callT > 0 ? .6 : 1)) return;","(kind === 'through' ? .6 : q === u && m.callT > 0 ? .85 : 1)) return;")
r("  let best = null, bt = 99, second = null, st = 99;\n","  let best = null, bt = 99, second = null, st = 99, ct = 9;          // ct: quando alguém deste time corta mesmo a bola\n")
r("    let t = it.t; p.itT = t;","    if (it.ok && it.t < ct) ct = it.t;\n    let t = it.t; p.itT = t;")
t=dst+'/engine.js.tmp%d'%os.getpid()
open(t,'w',encoding='utf8').write(s)
if os.system('node --check --input-type=commonjs < '+t): os.remove(t); sys.exit('sintaxe')
os.replace(t,dst+'/engine.js')
