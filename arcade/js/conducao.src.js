/* ---------- Condução arcade (só com m.arcade) ----------
 * O jogador anda sempre para onde o corpo aponta e vira muito rápido; a bola fica presa à frente do pé bom e avança e volta com a passada. */
const ARC = { jog: .72, corre: 1.06, vira: 15, viraC: 11, resp: 10, lado: .13 };
function arcVira(p, dx, dz, r, h) { // gira o corpo; devolve quanto falta (cosseno)
  const l = hyp(dx, dz) || 1; dx /= l; dz /= l; const a = Math.atan2(p.fx * dz - p.fz * dx, p.fx * dx + p.fz * dz), s = clamp(a, -r * h, r * h), c = Math.cos(s), n = Math.sin(s), fx = p.fx * c - p.fz * n, fz = p.fx * n + p.fz * c, q = hyp(fx, fz) || 1;
  p.fx = fx / q; p.fz = fz / q; return p.fx * dx + p.fz * dz;
}
function arcade(m, p, i, h) {
  const b = m.ball, ml = Math.min(1, hyp(i.mx, i.mz)), busy = p.kick && !p.kick.done, corre = !!i.sprint && ml > .3 && p.stam > .02, dist = hyp(b.x - p.x, b.z - p.z);
  if (dist > 3) { setOwner(m, null); return; }
  if (!busy && m.usk > m.t && p.stun <= 0) { m.usk = 0; arcDrible(m, p, m.uskD ? Object.assign({}, i, { sdir: m.uskD }) : i); m.uskD = null; }
  if (p.sk && (busy || m.t > p.sk.fim)) p.sk = null;
  const k = p.sk, spr = p.vtop * ARC.corre; let sp = p.vx * p.fx + p.vz * p.fz, alvo = 0, lat = footOf(p) * ARC.lado, fr = null;
  if (busy) { // batida: o corpo vira para o lado da bola sem parar a corrida de uma vez
    if (p.kick.dx != null) arcVira(p, p.kick.dx, p.kick.dz, 24, h); alvo = sp * .55; fr = .5;
  } else if (m.uq && m.uq.kind === 'shoot' && m.uq.dir) { arcVira(p, m.uq.dir[0], m.uq.dir[1], 24, h); m.uq.dir = null; alvo = Math.min(sp, 3); fr = .45; }
  else if (k) {
    const w = clamp((m.t - k.ini) / k.arma, 0, 1);
    if (w < 1) { alvo = k.sp * (k.kind === 'pedalada' ? .85 : .5); if (k.kind === 'corte') { lat = lerp(lat, k.lado * .42, w); fr = .42; if (w > .5) arcVira(p, k.dx, k.dz, 14, h); } else if (k.kind === 'puxada') { fr = lerp(.46, .2, w); if (w > .5) arcVira(p, k.dx, k.dz, 16, h); } }
    else { const c = arcVira(p, ml > .3 && i.mx * k.dx + i.mz * k.dz > .2 * ml ? i.mx : k.dx, ml > .3 && i.mx * k.dx + i.mz * k.dz > .2 * ml ? i.mz : k.dz, 20, h); alvo = spr * 1.14 * clamp(.35 + .65 * c, .35, 1); sp = Math.max(sp, spr * .75 * Math.max(0, c)); }
  } else if (ml > .15) { const c = arcVira(p, i.mx, i.mz, corre ? ARC.viraC : ARC.vira, h); alvo = (corre ? spr : p.vtop * ARC.jog * clamp(.4 + ml * .7, 0, 1)) * clamp(.4 + .6 * c, .3, 1); }
  else { // parado com marcador perto: protege a bola com o corpo
    let q = null, qd = 1.9; for (const o of m.tm[1 - p.team].on) { const d = hyp(o.x - p.x, o.z - p.z); if (o.line !== 'G' && d < qd) { qd = d; q = o; } }
    p.prot = q ? (p.prot || 0) + h : 0; if (p.prot > .25) arcVira(p, p.x - q.x, p.z - q.z, 8, h);
  }
  if (ml > .15 || busy) p.prot = 0;
  sp += (alvo - sp) * (1 - Math.exp(-h * (alvo < sp ? ARC.resp * 1.3 : ARC.resp))); sp = Math.max(0, sp); p.vx = p.fx * sp; p.vz = p.fz * sp;
  // bola: sai do pé no toque, rola um pouco à frente e o corpo alcança; tudo no ritmo da passada
  const pe = footOf(p), ph = (p.gph - (pe > 0 ? .5 : 0) + 1) % 1, cyc = passo(sp) * p.height / 180 / Math.max(sp, .5), solta = clamp(sp / 8, 0, 1), am = solta * solta * (corre || k ? .5 : .28);
  if (fr == null) fr = .4 + .06 * solta + am * Math.sin(Math.PI * Math.pow(ph, .75));
  const nx = p.x + p.vx * h, nz = p.z + p.vz * h; let ex = nx + p.fx * fr - p.fz * lat - b.x - p.vx * h, ez = nz + p.fz * fr + p.fx * lat - b.z - p.vz * h; const e = hyp(ex, ez), mx = 15 * h; if (e > mx) { ex *= mx / e; ez *= mx / e; }
  b.vx = ex / h + p.vx; b.vz = ez / h + p.vz; if (b.y > R + .02) b.vy = Math.min(b.vy, -1); else b.vy = 0; b.sx = b.sy = b.sz = 0; b.slideTo = .3; b.kick = null; m.pred.dirty = true; touched(m, p);
  // o pé acompanha: marca o próximo toque e avisa quando ele acontece (desenho em keeper3d.toque)
  if (sp > .8 && !busy && !(k && m.t < k.ini + k.arma)) {
    const falta = (1 - ph) * cyc; if (p.arcPh != null && ph < p.arcPh - .5) { p.tu = { t: m.t, f: pe, x: b.x, z: b.z, nx: p.fx, nz: p.fz }; p.tq = null; }
    else if (falta < .13 && !p.tq) p.tq = { t0: m.t, tc: m.t + falta, T: cyc, f: pe, nx: p.fx, nz: p.fz };
  } else p.tq = null;
  p.arcPh = ph; p.holdT += h; p.volta = false; m.passHint = null;
}
/* Drible de um botão: para o lado = corte, para trás = puxada, parado ou em frente = pedalada e arranque */
function arcDrible(m, p, i) {
  if (m.t < (p.skCd || 0) || p.kick && !p.kick.done) return;
  const D = i.sdir, mx = D ? D.x : i.mx, mz = D ? D.z : i.mz, l = hyp(mx, mz); let dx = l > .25 ? mx / l : p.fx, dz = l > .25 ? mz / l : p.fz;
  const a = p.fx * dx + p.fz * dz, kind = a > .8 ? 'pedalada' : a > -.5 ? 'corte' : 'puxada', soon = m.t - (p.skT || -9) < 1.1, arma = kind === 'pedalada' ? .24 : .15;
  p.skT = m.t; p.skCd = m.t + .55; p.stam = Math.max(0, p.stam - .05);
  p.sk = { kind, dx, dz, v: 1, k: 1, ini: m.t, arma, dur: arma + .42, fim: m.t + arma + .42, sp: hyp(p.vx, p.vz), lado: -dx * p.fz + dz * p.fx > 0 ? 1 : -1, ax: p.fx, az: p.fz };
  const mir = dx * p.fz - dz * p.fx < 0; p.act = { name: kind, t: 0, dur: kind === 'pedalada' ? .26 : .34, k: { mir, sg: mir ? -1 : 1, l: footOf(p) } };
  let q = null, bd = 2.7; for (const o of m.tm[1 - p.team].on) { const d = hyp(o.x - p.x, o.z - p.z); if (o.line !== 'G' && d < bd) { bd = d; q = o; } }
  if (!q) return;
  const bote = q.act && q.act.name === 'tackle' && q.tk && !q.tk.done, w = clamp(.8 + (bote ? .15 : 0) - m.difficulty * .09 - (soon ? .3 : 0) - (kind === 'pedalada' && !bote ? .15 : 0), .1, .95);
  if (m.rng() < w) { if (q.tk) q.tk.done = true; q.stun = Math.max(q.stun, .85); q.tackleCd = Math.max(q.tackleCd, 1); q.vx = -dx * 1.8; q.vz = -dz * 1.8; tropeca(q); p.sk.ok = true; p.st.dribbles++; m.arcOk = (m.arcOk || 0) + 1; } else q.tackleCd = Math.min(q.tackleCd, .05);
}
