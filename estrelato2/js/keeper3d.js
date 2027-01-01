/* Keeper3D — escolha do clipe de goleiro pela altura e pelo lado da bola, e mãos que vão até ela.
 * O motor manda em p.act.k: at = segundos até o contato, y = altura da bola, e = alcance lateral (m).
 * Nos clipes, a fase 0.40 é a mão na bola, 0.60 o corpo no chão e 1 de pé. */
(function () {
  'use strict';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  var OWN = { dive_l: 1, dive_r: 1, save: 1, punch: 1, 'catch': 1 };
  var PROPRIA = { gkpe: 1, gkes: 1, gkmao: 1 };      // poses montadas aqui, sem clipe
  var D0 = { at: 0.35, y: 1, e: 1.25 };

  function phase(a) {
    var k = a.k || D0, t = a.t, at = k.at, dive = a.name.charCodeAt(0) === 100;
    if (t < at) return 0.4 * Math.pow(t / at, 0.85);
    if (!dive || k.e < 0.7) return clamp(0.4 + 0.6 * (t - at) / Math.max(0.1, a.dur - at), 0, 1);
    if (t < at + 0.24) return 0.4 + 0.2 * (t - at) / 0.24;
    return clamp(0.6 + 0.4 * (t - at - 0.24) / Math.max(0.1, a.dur - at - 0.24), 0, 1);
  }
  function giro(q, j, x, y, z, a) { var s = Math.sin(a / 2); mul(q1, [x * s, y * s, z * s, Math.cos(a / 2)], get(q2, q, j)); q[j * 4] = q1[0]; q[j * 4 + 1] = q1[1]; q[j * 4 + 2] = q1[2]; q[j * 4 + 3] = q1[3]; }
  function reta(q, j, w) { var k = j * 4, s = q[k + 3] < 0 ? -1 : 1, i, l = 0; for (i = 0; i < 4; i++) { q[k + i] = q[k + i] * s * (1 - w) + (i === 3 ? w : 0); l += q[k + i] * q[k + i]; } l = 1 / Math.sqrt(l); for (i = 0; i < 4; i++) q[k + i] *= l; }
  function perna(q, A, w) { for (var i = 0; i < 3; i++) reta(q, A + i, w); }
  function braco(q, h, abre, frente, dobra, w) { // h: 1 = esquerdo. Parte do braço caído ao lado do corpo
    var s = h > 0 ? 1 : -1, A = h > 0 ? 7 : 11; giro(q, A, 0, 0, 1, s * abre * w); giro(q, A, 1, 0, 0, -frente * w); giro(q, A + 1, 1, 0, 0, -dobra * w);
  }
  // Esquadro: um joelho no chão, a outra perna reta para o lado, peito de frente e braços abertos para baixo. k.l: 1 = perna esquerda
  function esq(a, D, out, sample) {
    var at = Math.max(0.12, a.k.at), l = a.k.l, w = sm(a.t / at) * (1 - sm((a.dur - 0.22 - a.t) < 0 ? (a.t - a.dur + 0.22) / 0.22 : 0)), q = out.q, A = l > 0 ? 14 : 18, B = l > 0 ? 18 : 14;
    sample(D.clips.ready, 0, false, out); perna(q, A, w); perna(q, B, w);
    giro(q, A, 0, 0, 1, l * 1.06 * w); giro(q, A, 0, 1, 0, -l * 0.25 * w); giro(q, A + 2, 0, 0, 1, -l * 0.55 * w);
    giro(q, B, 1, 0, 0, -0.22 * w); giro(q, B, 0, 0, 1, -l * 0.16 * w); giro(q, B + 1, 1, 0, 0, 1.72 * w); giro(q, B + 1, 0, 0, 1, -l * 0.3 * w); giro(q, B + 2, 1, 0, 0, 0.75 * w);
    out.h[1] = out.h[1] * (1 - w) - 0.44 * w; out.h[0] *= 1 - w;
    for (var i = 1; i < 4; i++) reta(q, i, w * 0.7); giro(q, 1, 1, 0, 0, 0.16 * w); giro(q, 1, 0, 0, 1, -l * 0.07 * w);
    braco(q, 1, 0.78, 0.22, -0.2, w); braco(q, -1, 0.78, 0.22, -0.2, w);
    return true;
  }
  // Espacate: as duas pernas abertas rente ao chão, tronco em pé caindo para o lado da bola
  function pe(a, D, out, sample) {
    var at = Math.max(0.12, a.k.at), l = a.k.l, w = sm(a.t / at) * (1 - sm((a.t - a.dur + 0.42) / 0.42)), q = out.q, A = l > 0 ? 14 : 18, B = l > 0 ? 18 : 14;
    sample(D.clips.ready, 0, false, out); perna(q, A, w); perna(q, B, w);
    giro(q, A, 0, 0, 1, l * 1.42 * w); giro(q, A, 0, 1, 0, -l * 0.2 * w); giro(q, A + 2, 1, 0, 0, -0.35 * w);
    giro(q, B, 0, 0, 1, -l * 1.3 * w); giro(q, B, 0, 1, 0, -l * 0.32 * w); giro(q, B + 1, 1, 0, 0, 0.25 * w);
    out.h[1] = out.h[1] * (1 - w) - 0.72 * w; out.h[0] = out.h[0] * (1 - w) + l * 0.12 * w;
    for (var i = 1; i < 4; i++) reta(q, i, w * 0.7); giro(q, 1, 1, 0, 0, 0.22 * w); giro(q, 1, 0, 0, 1, -l * 0.16 * w); giro(q, 2, 0, 0, 1, -l * 0.1 * w);
    braco(q, l, 0.5, 0.35, -0.2, w); braco(q, -l, 1.05, 0.15, -0.35, w);
    return true;
  }
  // Reposição com a mão: passada à frente com a esquerda, tronco baixa; a mão direita segue a bola (hands)
  function mao(a, D, out, sample) {
    var f = a.t / a.dur, w = sm(f / 0.5) * (1 - sm((f - 0.68) / 0.32)), q = out.q;
    sample(D.clips.ready, 0, false, out);
    for (var i = 0; i < 3; i++) { reta(q, 14 + i, w); reta(q, 18 + i, w); }
    giro(q, 14, 1, 0, 0, -0.95 * w); giro(q, 15, 1, 0, 0, 1.15 * w); giro(q, 16, 1, 0, 0, -0.2 * w);
    giro(q, 18, 1, 0, 0, 0.5 * w); giro(q, 19, 1, 0, 0, 0.75 * w); giro(q, 20, 1, 0, 0, -0.5 * w);
    giro(q, 1, 1, 0, 0, 0.55 * w); giro(q, 4, 1, 0, 0, -0.3 * w); giro(q, 7, 0, 0, 1, 0.5 * w);
    out.h[1] = out.h[1] * (1 - w) - 0.27 * w;
    return true;
  }
  // Preenche `out` com a pose do goleiro. Devolve false se a ação não é dele.
  // Bicicleta e peixinho: poses próprias no ar; depois da queda, o movimento gravado de levantar. k = {at, y: altura da bola, l: 1 perna esquerda}
  function acro(a, D, out, tmp, sample, blend) {
    var C = D.clips, k = a.k, t = a.t, at = k.at, bk = a.name === 'bicicleta', tl = at + (bk ? 0.36 : 0.34), q = out.q, l = k.l > 0 ? 1 : -1, w, u, d, h, i;
    if (t < tl + 0.2) {
      sample(C.ready, 0, false, out); w = sm(t / 0.12); perna(q, 14, w); perna(q, 18, w); for (i = 1; i < 6; i++) reta(q, i, w);
      if (bk) {
        var A = l > 0 ? 14 : 18, E = l > 0 ? 18 : 14; h = clamp(k.y - 1.72, -0.35, 0.42); d = t - at;
        u = 0.3 * sm(t / 0.16) + 1.28 * sm((t - 0.08) / (at - 0.06)) - 0.02 * sm(d / 0.3);
        giro(q, A, 1, 0, 0, d < 0 ? 0.35 * sm(t / 0.14) * (1 - sm((t - 0.14) / 0.1)) - 1.72 * sm((t - 0.16) / (at - 0.16)) : -1.72 - 0.25 * sm(d / 0.1) + 1.35 * sm((d - 0.08) / 0.26)); giro(q, A + 1, 1, 0, 0, d < 0 ? 1.15 * sm(t / 0.2) * (1 - sm((t - 0.24) / 0.15)) : 0.7 * sm((d - 0.04) / 0.25)); giro(q, A + 2, 1, 0, 0, 0.5 * w);
        giro(q, E, 1, 0, 0, -1.5 * sm(t / 0.2) * (1 - sm((t - 0.2) / 0.2)) - 0.55 * sm((d + 0.05) / 0.3)); giro(q, E + 1, 1, 0, 0, 1.3 * sm(t / 0.2) * (1 - 0.45 * sm((t - 0.24) / 0.2)));
        braco(q, 1, 0.95, -0.35, 0.3, w); braco(q, -1, 0.95, -0.35, 0.3, w); giro(q, 4, 1, 0, 0, 0.35 * w); giro(q, 5, 1, 0, 0, 0.35 * w); giro(q, 0, 1, 0, 0, -u);
        out.h[1] = d < 0 ? h * sm(t / at) - 0.12 * Math.sin(Math.PI * clamp(t / 0.2, 0, 1)) : lerp(h, -0.84, Math.pow(clamp(d / 0.36, 0, 1), 1.7)); out.h[2] = 0.06 * sm(t / at); out.h[0] = -l * 0.1 * sm(t / at);
      } else {
        d = t - at; u = 0.45 * sm(t / 0.14) + 1.0 * sm((t - 0.08) / (at - 0.08)) + 0.1 * sm(d / 0.3);
        giro(q, 14, 1, 0, 0, 0.12 * w + (l > 0 ? -0.8 : 0) * sm(t / 0.1) * (1 - sm((t - 0.1) / 0.16))); giro(q, 18, 1, 0, 0, 0.12 * w + (l > 0 ? 0 : -0.8) * sm(t / 0.1) * (1 - sm((t - 0.1) / 0.16))); giro(q, 15, 1, 0, 0, 0.55 * sm(t / at) * (1 - 0.6 * sm(d / 0.3))); giro(q, 19, 1, 0, 0, 0.75 * sm(t / at) * (1 - 0.6 * sm(d / 0.3))); giro(q, 16, 1, 0, 0, 0.7 * w); giro(q, 20, 1, 0, 0, 0.7 * w);
        giro(q, 1, 1, 0, 0, -0.14 * w); giro(q, 2, 1, 0, 0, -0.14 * w); giro(q, 4, 1, 0, 0, -0.42 * w + 0.4 * sm((t - at + 0.1) / 0.1) * (1 - sm(d / 0.14))); giro(q, 5, 1, 0, 0, -0.45 * w + 0.3 * sm((t - at + 0.1) / 0.1) * (1 - sm(d / 0.14)));
        var ar = sm(d / 0.2); braco(q, 1, 0.75 - 0.35 * ar, -0.7 + 2.5 * ar, 0.35 + 0.6 * ar, w); braco(q, -1, 0.75 - 0.35 * ar, -0.7 + 2.5 * ar, 0.35 + 0.6 * ar, w); giro(q, 0, 1, 0, 0, u);
        h = clamp(k.y - 1.0, -0.42, 0.3); out.h[1] = d < 0 ? h * sm(t / at) : lerp(h, -0.8, Math.pow(clamp(d / 0.34, 0, 1), 1.5)); out.h[2] = 0.35 * sm(t / at); out.h[0] = 0;
      }
    }
    if (t > tl - 0.02) { // no chão e de volta em pé
      var f0 = bk ? 0.3 : 0.24, r = clamp((t - tl - (bk ? 0.12 : 0.22)) / (a.dur - tl - (bk ? 0.12 : 0.22)), 0, 1), c = bk ? C.queda_costas : C.queda_frente; if (!c) return true;
      sample(c, f0 + (bk ? 0.7 : 0.62) * r, false, tmp); w = sm((t - tl) / 0.2); if (t < tl + 0.2) blend(out, tmp, w); else { for (i = 0; i < 88; i++) q[i] = tmp.q[i]; for (i = 0; i < 3; i++) out.h[i] = tmp.h[i]; }
      var z0 = (bk ? 0.06 : 0.35) * (1 - sm(r)); out.h[2] += z0 * w; if (!bk) out.h[1] -= 0.16 * w * (1 - sm(r / 0.35));
    }
    return true;
  }
  function lerp(x, y, f) { return x + (y - x) * f; }
  function pose(a, D, out, tmp, sample, blend) {
    if (a.name === 'bicicleta' || a.name === 'peixinho') return a.k && D.clips.ready ? acro(a, D, out, tmp, sample, blend) : false;
    if (PROPRIA[a.name] && D.clips.ready) return a.name === 'gkes' ? esq(a, D, out, sample) : a.name === 'gkpe' ? pe(a, D, out, sample) : mao(a, D, out, sample);
    if (!OWN[a.name] || !D.clips.gk_mid) return false;
    var C = D.clips, k = a.k || D0, ph = phase(a), dive = a.name.charCodeAt(0) === 100, mir = a.name === 'dive_r', c0, c1, w;
    if (a.name === 'punch') { sample(C.gk_punch, ph, false, out); return true; }
    if (dive && k.e < 0.7) { c0 = C.gk_side; c1 = k.y < 0.7 ? C.gk_clow : C.gk_chigh; w = k.y < 0.7 ? sm((0.7 - k.y) / 0.5) * 0.5 : sm((k.y - 1.5) / 0.8) * 0.6; }
    else if (dive) { if (k.y < 1) { c0 = C.gk_low; c1 = C.gk_mid; w = sm((k.y - 0.35) / 0.6); } else { c0 = C.gk_mid; c1 = C.gk_high; w = sm((k.y - 1.1) / 0.75); } }
    else if (C.ar_gkalto && a.name === 'save' && k.y > 1.6) { c0 = C.ar_gkalto; w = 0; }
    else if (C.ar_gkbaixo && k.y < 0.45) { c0 = C.ar_gkbaixo; w = 0; }
    else if (k.y < 1.1) { c0 = C.gk_clow; c1 = C.gk_cmid; w = sm((k.y - 0.4) / 0.6); }
    else { c0 = C.gk_cmid; c1 = C.gk_chigh; w = sm((k.y - 1.5) / 0.7); }
    sample(c0, ph, mir, out); if (w > 0.01) { sample(c1, ph, mir, tmp); blend(out, tmp, w); }
    return true;
  }

  // ---------- mãos na bola: resolve ombro e cotovelo ----------
  var G = new Float32Array(22 * 4), P = new Float32Array(22 * 3), CH = [0, 1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13], q1 = [0, 0, 0, 1], q2 = [0, 0, 0, 1], q3 = [0, 0, 0, 1], a1 = [0, 0, 0, 1], f1 = [0, 0, 0, 1];
  function mul(o, a, b) { var ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; }
  function get(o, A, j) { var k = j * 4; o[0] = A[k]; o[1] = A[k + 1]; o[2] = A[k + 2]; o[3] = A[k + 3]; return o; }
  function conj(o) { o[0] = -o[0]; o[1] = -o[1]; o[2] = -o[2]; return o; }
  function rot(q, v, o) { var x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]), a = v[0], b = v[1], c = v[2]; o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; return o; }
  function len(v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
  function setLocal(Pq, j, parentG, g, w) { // aproxima o osso local de inv(pai) * g
    var a = q3, k = j * 4, i, l = 0; a[0] = -parentG[0]; a[1] = -parentG[1]; a[2] = -parentG[2]; a[3] = parentG[3]; var r = mul([0, 0, 0, 1], a, g), d = r[0] * Pq[k] + r[1] * Pq[k + 1] + r[2] * Pq[k + 2] + r[3] * Pq[k + 3], s = d < 0 ? -w : w;
    for (i = 0; i < 4; i++) { r[i] = Pq[k + i] * (1 - w) + r[i] * s; l += r[i] * r[i]; } l = 1 / Math.sqrt(l || 1); for (i = 0; i < 4; i++) Pq[k + i] = r[i] * l;
  }
  var tv = [0, 0, 0], ov = [0, 0, 0];
  function hands(pq, ph, J, par, clav, tx, ty, tz, w, side, um) {      // um: 0 = as duas mãos; 1 = só a esquerda; 2 = só a direita
    var i, j, p, k;
    for (i = 0; i < CH.length; i++) {
      j = CH[i]; p = par[j]; k = j * 4; get(q1, pq, j);
      if (j === 6 || j === 10) { var s = (j === 6 ? -clav : clav) / 2; q2[0] = q2[1] = 0; q2[2] = Math.sin(s); q2[3] = Math.cos(s); mul(q1, q2, q1); }
      if (p < 0) { G.set(q1, 0); P[0] = ph[0]; P[1] = J[0][1] + ph[1]; P[2] = J[0][2] + ph[2]; continue; }
      get(q2, G, p); mul(q3, q2, q1); G.set(q3, k); tv[0] = J[j][0] - J[p][0]; tv[1] = J[j][1] - J[p][1]; tv[2] = J[j][2] - J[p][2]; rot(q2, tv, ov); P[j * 3] = P[p * 3] + ov[0]; P[j * 3 + 1] = P[p * 3 + 1] + ov[1]; P[j * 3 + 2] = P[p * 3 + 2] + ov[2];
    }
    for (var h = 0; h < 2; h++) {
      var fora = um && um !== h + 1; if (fora && um > 0 && side < 0.5) continue;
      var A = h ? 11 : 7, c = A - 1, sg = h ? -1 : 1, S = [P[A * 3], P[A * 3 + 1], P[A * 3 + 2]], E = [P[A * 3 + 3], P[A * 3 + 4], P[A * 3 + 5]], W = [P[A * 3 + 6], P[A * 3 + 7], P[A * 3 + 8]];
      var U = [S[0] - E[0], S[1] - E[1], S[2] - E[2]], F = [(W[0] - E[0]) * 1.32, (W[1] - E[1]) * 1.32, (W[2] - E[2]) * 1.32], L1 = len(U), L2 = len(F);
      // cada mão fica do seu lado da bola; no mergulho, uma acima da outra
      var T = [tx + sg * 0.1 * (1 - side), ty + sg * 0.09 * side, tz - 0.05]; if (um && !fora) T = [tx, ty, tz - 0.04];
      if (fora) { var fx = tx - S[0], fy = ty - S[1], fz = tz - S[2], fl = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1, fr = (L1 + L2) * 0.8; T = [S[0] + fx / fl * fr, S[1] + fy / fl * fr - 0.06, S[2] + fz / fl * fr + 0.1]; }      // a outra mão acompanha, mais curta
      var R = [T[0] - S[0], T[1] - S[1], T[2] - S[2]], d = clamp(len(R), 0.2, L1 + L2 - 0.004);
      var c0 = clamp((U[0] * F[0] + U[1] * F[1] + U[2] * F[2]) / (L1 * L2 || 1), -1, 1), c1 = clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1), da = Math.acos(c0) - Math.acos(c1);
      var n = [F[1] * U[2] - F[2] * U[1], F[2] * U[0] - F[0] * U[2], F[0] * U[1] - F[1] * U[0]], nl = len(n); if (nl < 1e-5) { n = [1, 0, 0]; nl = 1; }
      var sn = Math.sin(da / 2) / nl; q1[0] = n[0] * sn; q1[1] = n[1] * sn; q1[2] = n[2] * sn; q1[3] = Math.cos(da / 2); rot(q1, F, F);
      var H = [E[0] + F[0] - S[0], E[1] + F[1] - S[1], E[2] + F[2] - S[2]], hl = len(H) || 1, rl = len(R) || 1, dt = (H[0] * R[0] + H[1] * R[1] + H[2] * R[2]) / (hl * rl);
      q2[0] = (H[1] * R[2] - H[2] * R[1]) / (hl * rl); q2[1] = (H[2] * R[0] - H[0] * R[2]) / (hl * rl); q2[2] = (H[0] * R[1] - H[1] * R[0]) / (hl * rl); q2[3] = 1 + Math.max(dt, -0.98); var ql = 1 / Math.sqrt(q2[0] * q2[0] + q2[1] * q2[1] + q2[2] * q2[2] + q2[3] * q2[3]); for (i = 0; i < 4; i++) q2[i] *= ql;
      mul(a1, q2, get(f1, G, A)); mul(q1, q2, q1); mul(f1, q1, get([0, 0, 0, 1], G, A + 1));
      setLocal(pq, A, get([0, 0, 0, 1], G, c), a1, w); setLocal(pq, A + 1, a1, f1, w);
    }
  }
  // Peso e alvo: antes do contato as mãos procuram a bola; com ela segura, abraçam.
  function reach(p, m, S, L, yaw, P0, J, par, clav, dt) {
    var b = m && m.ball, w = 0, side = 0; if (!b) { S.gkw = 0; return; }
    var a = p.act, dx = b.x - p.x, dz = b.z - p.z, perna = a && (a.name === 'gkes' || a.name === 'gkpe') && !a.arm && (a.k || D0).y > 0.4, own = a && OWN[a.name] || perna, near = Math.sqrt(dx * dx + dz * dz), held = b.held && (b.owner === p || b.owner === p.src) || b.held == null && own && a.t > (a.k || D0).at && near < 0.6;
    var solta = a && a.name === 'gkmao' && p.kick && !p.kick.done;
    if (held && (!p.kick || solta)) w = 1;
    else if (own) { var k = a.k || D0; w = sm(1 - (Math.abs(a.t - k.at) - 0.05) / 0.16) * sm((2.4 - near) / 0.7); }
    if (own && a.name.charCodeAt(0) === 100 && a.t < (a.k || D0).at + 0.5) side = 1;
    S.gkw = (S.gkw || 0) + (w - (S.gkw || 0)) * (1 - Math.exp(-dt * (w > (S.gkw || 0) ? 26 : 12))); if (S.gkw < 0.02) return;
    var c = Math.cos(yaw), s = Math.sin(yaw), hw = L.height * L.width, lx = (dx * c - dz * s) / hw, ly = b.y / L.height, lz = (dx * s + dz * c) / hw;
    if (!held) { // o alvo é o ponto que o motor escolheu; só cola na bola se ela passar mesmo ali
      if (own) { var kk = a.k || D0, sg = a.name === 'dive_r' ? -1 : a.name === 'dive_l' ? 1 : perna ? kk.l : 0; S.gx = sg * kk.e / hw; S.gy = kk.y / L.height; }
      var ex = S.gx || 0, ey = S.gy || 1, q = sm(((own ? 0.95 : 0.46) - Math.hypot(lx - ex, ly - ey)) / 0.3) * sm((0.9 - Math.abs(lz)) / 0.5) * sm((lz + 0.35) / 0.3);
      lx = ex + (lx - ex) * q; ly = ey + (ly - ey) * q; lz = 0.22 + (lz - 0.22) * q;
    }
    hands(P0.q, P0.h, J, par, clav, lx, ly, lz, S.gkw, side, solta ? 2 : perna ? (a.k.l > 0 ? 1 : 2) : own && a.k && a.k.um ? (a.name === 'dive_l') === (a.k.y > 1.2) ? 2 : 1 : 0);
  }
  // ---------- pé na bola: leva o tornozelo até o alvo (espaço do corpo) sem mudar o plano do joelho ----------
  var CL = [0, 14, 15, 16, 18, 19, 20];
  function pe2(pq, ph, J, par, A, T, w, yaw, ponta, estica, soPerna) {
    var i, j, p, k;
    for (i = 0; i < CL.length; i++) {
      j = CL[i]; p = par[j]; k = j * 4; get(q1, pq, j);
      if (p < 0) { G.set(q1, 0); P[0] = ph[0]; P[1] = J[0][1] + ph[1]; P[2] = J[0][2] + ph[2]; continue; }
      get(q2, G, p); mul(q3, q2, q1); G.set(q3, k); tv[0] = J[j][0] - J[p][0]; tv[1] = J[j][1] - J[p][1]; tv[2] = J[j][2] - J[p][2]; rot(q2, tv, ov); P[j * 3] = P[p * 3] + ov[0]; P[j * 3 + 1] = P[p * 3 + 1] + ov[1]; P[j * 3 + 2] = P[p * 3 + 2] + ov[2];
    }
    var S = [P[A * 3], P[A * 3 + 1], P[A * 3 + 2]], E = [P[A * 3 + 3], P[A * 3 + 4], P[A * 3 + 5]], W = [P[A * 3 + 6], P[A * 3 + 7], P[A * 3 + 8]];
    T = [W[0] + (T[0] - W[0]) * w, W[1] + (T[1] - W[1]) * w, W[2] + (T[2] - W[2]) * w];
    var U = [S[0] - E[0], S[1] - E[1], S[2] - E[2]], F = [W[0] - E[0], W[1] - E[1], W[2] - E[2]], L1 = len(U), L2 = len(F), R = [T[0] - S[0], T[1] - S[1], T[2] - S[2]]; if (soPerna) estica = Math.max(0.965, Math.min(0.998, len([W[0] - S[0], W[1] - S[1], W[2] - S[2]]) / (L1 + L2)));   // não estica a perna além do que a passada já esticou
    var d = clamp(len(R), 0.2, (L1 + L2) * (estica || 0.992));
    var da = Math.acos(clamp((U[0] * F[0] + U[1] * F[1] + U[2] * F[2]) / (L1 * L2), -1, 1)) - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    var n = [F[1] * U[2] - F[2] * U[1], F[2] * U[0] - F[0] * U[2], F[0] * U[1] - F[1] * U[0]], nl = len(n); if (nl < 0.01) { rot(get(f1, G, 0), [1, 0, 0], n); n = [-n[0], -n[1], -n[2]]; nl = 1; }
    if (soPerna) { var bx = rot(get(f1, G, 0), [1, 0, 0], [0, 0, 0]), kb = 0.35 * L1 * L2; n = [n[0] - bx[0] * kb, n[1] - bx[1] * kb, n[2] - bx[2] * kb]; nl = len(n) || 1; }   // joelho quase reto: o eixo vem do quadril, sem pular
    var sn = Math.sin(da / 2) / nl; q1[0] = n[0] * sn; q1[1] = n[1] * sn; q1[2] = n[2] * sn; q1[3] = Math.cos(da / 2); rot(q1, F, F);
    var H = [E[0] + F[0] - S[0], E[1] + F[1] - S[1], E[2] + F[2] - S[2]], hl = len(H) || 1, rl = len(R) || 1;
    q2[0] = (H[1] * R[2] - H[2] * R[1]) / (hl * rl); q2[1] = (H[2] * R[0] - H[0] * R[2]) / (hl * rl); q2[2] = (H[0] * R[1] - H[1] * R[0]) / (hl * rl); q2[3] = 1 + Math.max((H[0] * R[0] + H[1] * R[1] + H[2] * R[2]) / (hl * rl), -0.98); var ql = 1 / Math.sqrt(q2[0] * q2[0] + q2[1] * q2[1] + q2[2] * q2[2] + q2[3] * q2[3]); for (i = 0; i < 4; i++) q2[i] *= ql;
    mul(a1, q2, get(f1, G, A)); mul(q1, q2, q1); mul(f1, q1, get([0, 0, 0, 1], G, A + 1));
    setLocal(pq, A, get([0, 0, 0, 1], G, par[A]), a1, 1); setLocal(pq, A + 1, a1, f1, 1);
    // o pé: vira de peito ou de lado e levanta a ponta, sem herdar o giro da canela
    if (soPerna) { setLocal(pq, A + 2, f1, get([0, 0, 0, 1], G, A + 2), 1); return; }      // sola como estava
    var y = yaw / 2, c = ponta / 2, g = mul([0, 0, 0, 1], [0, Math.sin(y), 0, Math.cos(y)], [Math.sin(c), 0, 0, Math.cos(c)]);
    setLocal(pq, A + 2, f1, g, w * 0.85);
  }
  /* Toque da condução: o motor diz quando, com que pé e para onde (p.tq marcado, p.tu dado). O pé vem de trás da
   * bola na direção do empurrão, bate com o peito do pé (ponta para baixo) e acompanha um pouco. */
  // O alvo fica no corpo de quem corre (onde a bola estará na hora do toque) e o peso sobe e desce macio: a
  // perna sai da passada, estica até a bola sem travar o joelho e volta para a passada.
  /* Sola em cima da bola parada, com o pé direito. */
  function sola(p, m, S, L, yaw, P0, J, par) {
    var b = m.ball, c = Math.cos(yaw), s = Math.sin(yaw), hw = L.height * L.width, dx = b.x - p.x, dz = b.z - p.z, x = (dx * c - dz * s) / hw, z = (dx * s + dz * c) / hw;
    if (z < 0.05) return; pe2(P0.q, P0.h, J, par, 18, [x, 0.29, z - 0.02], S.sw, 0, -0.25 * S.sw, 0.97);
  }
  function toque(p, m, S, L, yaw, P0, J, par, dt) {
    var b = m && m.ball, q = p.tq, u = p.tu, K = S.tq || (S.tq = { w: 0, f: 0, x: 0, z: 0, a: 0 }), alvo = 0, tx, tz, a, f = K.f, c = Math.cos(yaw), s = Math.sin(yaw), hw = L.height * L.width, dx, dz, n, d, r, vel = 11;
    if (b && b.y < 0.5 && p.hasBall && !p.act && !p.kick) {
      if (q) { r = Math.max(0, q.tc - m.t); n = q; f = q.f; d = -0.25 - Math.min(0.2, r * 1.6); dx = b.x + (b.vx - p.vx) * r + n.nx * d - p.x; dz = b.z + (b.vz - p.vz) * r + n.nz * d - p.z; alvo = 1; vel = Math.max(15, 2.6 / Math.max(0.03, q.tc - q.t0)); }
      else if (u && m.t - u.t < 0.06 && K.wx != null && K.w > 0.02) { r = m.t - u.t; n = u; f = u.f; dx = K.wx + n.nx * r * 1.6; dz = K.wz + n.nz * r * 1.6; alvo = 1; vel = 15; }
    }
    if (alvo && f !== K.f && K.w > 0.12) { alvo = 0; vel = 22; }      // troca de pé: solta um antes de pegar o outro
    else if (alvo) {
      tx = (dx * c - dz * s) / hw; tz = (dx * s + dz * c) / hw; a = clamp(Math.atan2(n.nx * c - n.nz * s, n.nx * s + n.nz * c), -0.8, 0.8);
      var g = K.w < 0.05 ? 1 : 1 - Math.exp(-dt * 30); K.f = f; K.x += (tx - K.x) * g; K.z += (tz - K.z) * g; K.a += (a - K.a) * g; if (q) { K.wx = dx; K.wz = dz; }
    }
    K.w += (alvo - K.w) * (1 - Math.exp(-dt * vel)); if (K.w < 0.02) return;
    pe2(P0.q, P0.h, J, par, K.f < 0 ? 14 : 18, [K.x, 0.19, K.z], K.w, K.a, 0.5 * K.w, 0.955);
  }
  /* Pé de apoio: enquanto a sola está embaixo, o pé fica preso ao ponto do gramado em que pisou (até 17 cm de correção);
   * quando sobe, a correção se desfaz aos poucos. par de estados em S.fn: ponto preso, erro e peso de cada pé. */
  var fk = new Float32Array(90);
  function peDe(pq, ph, J, par, A, o) { // tornozelo e ponta do pé no corpo
    var L = [0, A, A + 1, A + 2, A + 3], i, j, k, p;
    for (i = 0; i < 5; i++) { j = L[i]; k = j * 4; p = i ? L[i - 1] : -1; get(q1, pq, j); if (p < 0) { G.set(q1, 0); fk[0] = ph[0]; fk[1] = J[0][1] + ph[1]; fk[2] = J[0][2] + ph[2]; continue; } get(q2, G, p); mul(q3, q2, q1); G.set(q3, k); tv[0] = J[j][0] - J[p][0]; tv[1] = J[j][1] - J[p][1]; tv[2] = J[j][2] - J[p][2]; rot(q2, tv, ov); fk[j * 3] = fk[p * 3] + ov[0]; fk[j * 3 + 1] = fk[p * 3 + 1] + ov[1]; fk[j * 3 + 2] = fk[p * 3 + 2] + ov[2]; }
    for (i = 0; i < 3; i++) { o[i] = fk[(A + 2) * 3 + i]; o[i + 3] = fk[(A + 3) * 3 + i]; } return o;
  }
  var pa = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]];
  function finca(p, S, L, P0, J, par, dt, vale) {
    var F = S.fn || (S.fn = [{ on: 0, x: 0, z: 0, ex: 0, ez: 0 }, { on: 0, x: 0, z: 0, ex: 0, ez: 0 }]), hw = L.height * L.width, c = Math.cos(S.yaw), s = Math.sin(S.yaw), i, f, a;
    if (!vale && !F[0].ex && !F[0].ez && !F[1].ex && !F[1].ez) { F[0].on = F[1].on = 0; return; }
    for (i = 0; i < 2; i++) peDe(P0.q, P0.h, J, par, i ? 18 : 14, pa[i]);
    for (i = 0; i < 2; i++) {
      f = F[i]; a = pa[i]; var wx = p.x + (a[3] * c + a[5] * s) * hw, wz = p.z + (-a[3] * s + a[5] * c) * hw, vg = f.px == null || dt <= 0 ? 0 : Math.hypot(wx - f.px, wz - f.pz) / dt, vc = Math.hypot(p.vx || 0, p.vz || 0), solo = vale && a[4] < (vale > 1 ? 0.12 : 0.085) && (vale < 2 || vg < (f.on ? 0.62 : 0.42) * vc + 0.4) && a[4] <= pa[1 - i][4] + (f.on ? 0.03 : 0.004);
      f.px = wx; f.pz = wz; if (solo) { f.y = (f.y || 0) + (Math.max(0, a[4] - 0.048) * (vale > 1 ? 1 : 0) - (f.y || 0)) * (1 - Math.exp(-dt * 40)); if (!f.on) { f.on = 1; f.x = wx + f.ex; f.z = wz + f.ez; } var ex = f.x - wx, ez = f.z - wz, e = Math.sqrt(ex * ex + ez * ez); if (e > 0.17) { ex *= 0.17 / e; ez *= 0.17 / e; f.x = wx + ex; f.z = wz + ez; if (e > 0.6) { ex = ez = 0; f.on = 0; } } f.ex = ex; f.ez = ez; }
      else { f.on = 0; var g = Math.exp(-dt * 13); f.y = (f.y || 0) * Math.exp(-dt * 22); f.ex *= g; f.ez *= g; if (Math.abs(f.ex) + Math.abs(f.ez) < 0.002) f.ex = f.ez = 0; }
      if (f.ex || f.ez || f.y > 0.002) pe2(P0.q, P0.h, J, par, i ? 18 : 14, [a[0] + (f.ex * c - f.ez * s) / hw, a[1] - (f.y || 0), a[2] + (f.ex * s + f.ez * c) / hw], 1, 0, 0, 0.995, 1);
    }
  }
  // Batida: o pé encontra a bola onde ela está. Bola no alto vira voleio: o corpo tomba e a perna sobe.
  var TC = { shoot: 0.252, pass: 0.144, lob: 0.225 };
  function batida(p, m, S, L, yaw, P0, J, par) {
    var a = p.act, b = m && m.ball, f = S.pd || -1; if (!b || !TC[a.name]) return;
    var t = a.t - (p.kick && p.kick.tc || TC[a.name]), q = P0.q, B = f > 0 ? 18 : 14;
    if (t < 0.01) {
      var c = Math.cos(yaw), s = Math.sin(yaw), hw = L.height * L.width, dx = b.x - p.x, dz = b.z - p.z;
      S.bt = Math.sqrt(dx * dx + dz * dz) < 1.1 && b.y < 1.35 ? [(dx * c - dz * s) / hw, b.y / L.height, (dx * s + dz * c) / hw] : null;
    }
    // o braço contrário abre alto na armação e varre para a frente; o tronco sai de cima da bola e a perna cruza o corpo depois dela
    if (b && !(p.kick && p.kick.head)) {
      var am = a.name === 'pass' ? 0.72 : 1, ab = sm((t + 0.24) / 0.17) * am, vr = sm(t / 0.2), cz = sm((t - 0.02) / 0.12) * (1 - sm((t - 0.2) / 0.22)) * am, O = f > 0 ? 11 : 7, M = f > 0 ? 7 : 11;
      giro(q, O, 0, 0, 1, -f * (1.0 - 0.35 * vr) * ab); giro(q, O, 0, 1, 0, -f * (0.5 - 0.9 * vr) * ab); giro(q, M, 0, 0, 1, f * (0.4 + 0.25 * vr) * ab); giro(q, M, 0, 1, 0, f * 0.45 * ab);
      var in2 = f * 0.15 * ab * (1 - 0.5 * vr); giro(q, 0, 0, 0, 1, in2); giro(q, B, 0, 0, 1, -in2); giro(q, 3, 0, 1, 0, f * (0.16 * (1 - vr) - 0.24 * vr) * ab);
      if (cz > 0.01) giro(q, f > 0 ? 14 : 18, 0, 0, 1, -f * 0.34 * cz);
      if (t > 0) S.rec = am;
    }
    if (!S.bt || t > 0.45) return;
    var V = sm((S.bt[1] - 0.3) / 0.35) * sm((t + 0.24) / 0.2) * (1 - sm((t - 0.05) / 0.35)), T = S.bt, w = t < 0 ? sm((t + 0.13) / 0.11) : 1 - sm(t / 0.12);
    if (V > 0.02) { var g = f * 0.42 * V; giro(q, 0, 0, 0, 1, g); giro(q, B, 0, 0, 1, -g); giro(q, 1, 0, 0, 1, g * 0.35); giro(q, 7, 0, 0, 1, 0.6 * V); giro(q, 11, 0, 0, 1, -0.6 * V); }
    if (w > 0.02 && T[2] > -0.15) pe2(q, P0.h, J, par, f > 0 ? 14 : 18, [T[0], T[1] + 0.02, T[2] - 0.2], w, 0, 0.5 + 0.3 * V);
  }
  // Protegendo a bola: base baixa, tronco para trás e braços abertos segurando o marcador
  function protege(S, D, P0, T1, sample, blend, w) {
    sample(D.clips.ready, 0, false, T1); blend(P0, T1, w * 0.85); var q = P0.q;
    giro(q, 1, 1, 0, 0, -0.1 * w); giro(q, 7, 0, 0, 1, 0.55 * w); giro(q, 11, 0, 0, 1, -0.55 * w); giro(q, 7, 1, 0, 0, 0.35 * w); giro(q, 11, 1, 0, 0, 0.35 * w);
  }
  // Tropeço: tronco cai para a frente, braços remam para achar o equilíbrio
  // quedas por cima do clipe: 1 rola e levanta, 2 rola e fica segurando a canela, 3 cai de lado
  function queda(P0, a) {
    var f = a.t / a.dur, q = P0.q, l = a.k && a.k.mir ? -1 : 1, v = a.v, gx = 0, h = 0;
    if (v === 1) { gx = 6.2832 * sm((f - 0.3) / 0.42); h = Math.abs(Math.sin(gx / 2)) * 0.04; }
    else if (v === 2) { h = sm((f - 0.3) / 0.2) * (1 - sm((f - 0.74) / 0.2)); gx = 3.1416 * (sm((f - 0.3) / 0.2) + sm((f - 0.74) / 0.2));
      giro(q, l > 0 ? 14 : 18, 1, 0, 0, -1.25 * h); giro(q, l > 0 ? 15 : 19, 1, 0, 0, 1.7 * h); giro(q, 1, 1, 0, 0, 0.5 * h); giro(q, 5, 1, 0, 0, 0.35 * h); h *= -0.02; }
    else if (v === 3) { h = sm(f / 0.3) * (1 - sm((f - 0.7) / 0.28)); gx = 1.15 * h; giro(q, 14, 1, 0, 0, -0.5 * h); giro(q, 15, 1, 0, 0, 0.8 * h); h *= -0.05; }
    else return;
    giro(q, 0, 0, 0, 1, gx * l); P0.h[1] += h;
  }
  // Cabeceio: os braços sobem dobrados na impulsão, puxam para trás na hora da testada e descem abertos na queda
  function cabeceio(P0, a) {
    var f = a.t / a.dur, e = sm(f / 0.1) * (1 - sm((f - 0.78) / 0.22)), up = sm(f / 0.3), px = sm((f - 0.34) / 0.15), q = P0.q, i, cai = sm((f - 0.62) / 0.25);
    var nx = (a.v || 0) * 0.12; for (i = 7; i < 14; i++) if (i !== 9 && i !== 10 && i !== 13) reta(q, i, 0.9 * e);
    var fr = 1.25 * up * (1 - px) - 1.15 * px * (1 - cai), ab = 0.35 * up + 0.5 * px, db = 1.25 * up - 0.1 * px - 0.7 * cai;
    braco(q, 1, ab, fr, db, e); braco(q, -1, ab + nx, fr * 0.88, db + 0.15, e);
    giro(q, 1, 1, 0, 0, (-0.12 * up * (1 - px) + 0.02 * px * (1 - cai)) * e); giro(q, 4, 1, 0, 0, (-0.2 * up * (1 - px) + 0.05 * px * (1 - cai)) * e);
  }
  function tropeco(P0, a) {
    var f = a.t / a.dur, w = sm(f / 0.25) * (1 - sm((f - 0.5) / 0.5)), q = P0.q, o = Math.sin(f * 9) * 0.35;
    giro(q, 1, 1, 0, 0, 0.42 * w); giro(q, 2, 1, 0, 0, 0.22 * w); giro(q, 1, 0, 0, 1, o * 0.4 * w); giro(q, 5, 1, 0, 0, -0.3 * w);
    giro(q, 7, 0, 0, 1, (0.95 + o) * w); giro(q, 11, 0, 0, 1, (-0.95 + o) * w); giro(q, 7, 1, 0, 0, 0.5 * w); giro(q, 11, 1, 0, 0, -0.4 * w); P0.h[1] -= 0.09 * w;
    giro(q, 14, 1, 0, 0, -0.3 * w); giro(q, 15, 1, 0, 0, 0.5 * w); giro(q, 19, 1, 0, 0, 0.35 * w);
  }
  /* Braço fora do tronco: o tronco é uma elipse que acompanha a coluna. Cotovelo, antebraço, pulso ou mão que entrar nela é levado para
   * a superfície girando o braço inteiro no ombro. Vale para qualquer animação ou cena; devolve quanto entrou (m), para os testes. */
  var PT = [[0, 1, 0, 0.034], [0.5, 0.5, 0, 0.036], [0, 1, 1, 0.034], [0, 1, 1.32, 0.034]];      // cotovelo, meio do antebraço, pulso, mão: (raio)
  function bracos(pq, ph, J, par, clav, medir) {
    var i, j, p, k, h, n, it, pior = 0;
    for (i = 0; i < CH.length; i++) {
      j = CH[i]; p = par[j]; k = j * 4; get(q1, pq, j);
      if (j === 6 || j === 10) { var s = (j === 6 ? -clav : clav) / 2; q2[0] = q2[1] = 0; q2[2] = Math.sin(s); q2[3] = Math.cos(s); mul(q1, q2, q1); }
      if (p < 0) { G.set(q1, 0); P[0] = ph[0]; P[1] = J[0][1] + ph[1]; P[2] = J[0][2] + ph[2]; continue; }
      get(q2, G, p); mul(q3, q2, q1); G.set(q3, k); tv[0] = J[j][0] - J[p][0]; tv[1] = J[j][1] - J[p][1]; tv[2] = J[j][2] - J[p][2]; rot(q2, tv, ov); P[j * 3] = P[p * 3] + ov[0]; P[j * 3 + 1] = P[p * 3 + 1] + ov[1]; P[j * 3 + 2] = P[p * 3 + 2] + ov[2];
    }
    var O = [P[0], P[1], P[2]], a = [(P[18] + P[30]) / 2 - O[0], (P[19] + P[31]) / 2 - O[1], (P[20] + P[32]) / 2 - O[2]], a2 = a[0] * a[0] + a[1] * a[1] + a[2] * a[2], X0 = rot(get(f1, G, 0), [1, 0, 0], [0, 0, 0]), Z0 = rot(f1, [0, 0, 1], [0, 0, 0]), X1 = rot(get(f1, G, 3), [1, 0, 0], [0, 0, 0]), Z1 = rot(f1, [0, 0, 1], [0, 0, 0]);
    for (h = 0; h < 2; h++) {
      var A = h ? 11 : 7, S = [P[A * 3], P[A * 3 + 1], P[A * 3 + 2]], E = [P[A * 3 + 3], P[A * 3 + 4], P[A * 3 + 5]], W = [P[A * 3 + 6], P[A * 3 + 7], P[A * 3 + 8]], R = [0, 0, 0, 1], mexeu = false, lado = h ? -1 : 1;
      for (it = 0; it < 4; it++) {
        var pr = 0.004, px = null, D = null;
        for (n = 0; n < 4; n++) {
          var c = PT[n], X = c[2] ? [E[0] + (W[0] - E[0]) * c[2], E[1] + (W[1] - E[1]) * c[2], E[2] + (W[2] - E[2]) * c[2]] : n ? [(E[0] + W[0]) / 2, (E[1] + W[1]) / 2, (E[2] + W[2]) / 2] : E;
          var d0 = X[0] - O[0], d1 = X[1] - O[1], d2 = X[2] - O[2], t = (d0 * a[0] + d1 * a[1] + d2 * a[2]) / a2; if (t < -0.22 || t > 0.97) continue;
          var u = t < 0 ? 0 : t > 1 ? 1 : t, xa = [X0[0] + (X1[0] - X0[0]) * u, X0[1] + (X1[1] - X0[1]) * u, X0[2] + (X1[2] - X0[2]) * u], za = [Z0[0] + (Z1[0] - Z0[0]) * u, Z0[1] + (Z1[1] - Z0[1]) * u, Z0[2] + (Z1[2] - Z0[2]) * u], zc = 0.02 - (J[0][2] + ((J[6][2] + J[10][2]) / 2 - J[0][2]) * t);
          var cx = d0 - a[0] * t, cy = d1 - a[1] * t, cz = d2 - a[2] * t, lx = cx * xa[0] + cy * xa[1] + cz * xa[2], lz = cx * za[0] + cy * za[1] + cz * za[2] - zc, m = 1 - Math.pow(Math.abs(t - 0.45) / 0.55, 2), ba = 0.022 * Math.max(0, 1 - Math.max(0, t) / 0.35), Rx = 0.176 - 0.012 * Math.max(0, m) + c[3] + ba, Rz = 0.13 - 0.006 * Math.max(0, m) + c[3] + ba;      // a barra da camisa é mais larga que a cintura
          if (t > 0.8) { var q = (t - 0.8) / 0.17; Rx *= 1 - 0.35 * q; Rz *= 1 - 0.25 * q; }
          var r = Math.sqrt(lx * lx / (Rx * Rx) + lz * lz / (Rz * Rz)); if (r >= 1) continue;
          if (r < 0.35) { lx += lado * 0.35 * Rx * (1 - r / 0.35); r = Math.max(0.2, Math.sqrt(lx * lx / (Rx * Rx) + lz * lz / (Rz * Rz))); }
          var f = 1 / r - 1, gx = lx * f, gz = lz * f, g = Math.sqrt(gx * gx + gz * gz); if (g > pr) { pr = g; px = X; D = [xa[0] * gx + za[0] * gz, xa[1] * gx + za[1] * gz, xa[2] * gx + za[2] * gz]; }
        }
        if (!px) break; if (!it) pior = Math.max(pior, pr); if (medir) break; mexeu = true;
        var U = [px[0] - S[0], px[1] - S[1], px[2] - S[2]], V = [U[0] + D[0], U[1] + D[1], U[2] + D[2]], lu = len(U) || 1, lv = len(V) || 1;
        q2[0] = (U[1] * V[2] - U[2] * V[1]) / (lu * lv); q2[1] = (U[2] * V[0] - U[0] * V[2]) / (lu * lv); q2[2] = (U[0] * V[1] - U[1] * V[0]) / (lu * lv); q2[3] = 1 + (U[0] * V[0] + U[1] * V[1] + U[2] * V[2]) / (lu * lv); var l = 1 / Math.sqrt(q2[0] * q2[0] + q2[1] * q2[1] + q2[2] * q2[2] + q2[3] * q2[3]); for (i = 0; i < 4; i++) q2[i] *= l;
        [E, W].forEach(function (v) { tv[0] = v[0] - S[0]; tv[1] = v[1] - S[1]; tv[2] = v[2] - S[2]; rot(q2, tv, ov); v[0] = S[0] + ov[0]; v[1] = S[1] + ov[1]; v[2] = S[2] + ov[2]; }); R = mul([0, 0, 0, 1], q2, R);
      }
      if (mexeu) { mul(a1, R, get(f1, G, A)); setLocal(pq, A, get([0, 0, 0, 1], G, A - 1), a1, 1); }
    }
    return pior;
  }
  /* Rente ao gramado: na fase aérea da passada o pé mais baixo fica no máximo a uns 3 cm do chão. */
  function rente(S, P0, J, par, dt, vale) {
    var e = 0; if (vale) { peDe(P0.q, P0.h, J, par, 14, pa[0]); peDe(P0.q, P0.h, J, par, 18, pa[1]); e = clamp(Math.min(pa[0][4], pa[1][4]) - 0.085, 0, 0.16); }
    S.rt = (S.rt || 0) + (e - (S.rt || 0)) * (1 - Math.exp(-dt * 22)); if (S.rt > 0.002) P0.h[1] -= S.rt * 0.9;
  }
  /* Dribles: a passada continua por baixo; o pé bom vai para a bola, o quadril baixa e o tronco finge para um lado antes de sair para o outro.
   * a.k: sg = lado da saída no corpo (+1 esquerda dele), l = 1 pé direito. A bola é levada pelo motor (conduzFinta) no mesmo tempo. */
  var DRIB = { corte: 0.46, puxada: 0.5, elastico: 0.62, roleta: 0.6, pedalada: 0.86 };
  function drible(p, m, S, L, yaw, P0, J, par, dt) {
    var a = p.act, b = m && m.ball, q = P0.q, lim = a && DRIB[a.name], D = S.dr || (S.dr = { w: 0, s: 0, x: 0, y: 0.29, z: 0.4, f: 1 }), al = 0, inc = 0, tx, ty, tz, t = 0;
    if (lim && b) {
      t = clamp(a.t / a.dur, 0, 1); var c = Math.cos(yaw), s = Math.sin(yaw), hw = L.height * L.width, dx = b.x - p.x, dz = b.z - p.z, x = (dx * c - dz * s) / hw, z = (dx * s + dz * c) / hw, sg = a.k.sg || 1, u = clamp(t / lim, 0, 1);
      D.f = a.k.l || 1; al = t < lim && b.y < 0.5 && Math.hypot(dx, dz) < 1.1 ? 1 : 0; tx = x; ty = 0.285; tz = z - 0.03;
      if (a.name === 'elastico') { var v = u < 0.5 ? 1 : -1; tx = x + sg * 0.1 * v; ty = 0.15; tz = z - 0.07; inc = -sg * 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.15)); }
      else if (a.name === 'pedalada') { var g = u * 6.283; tx = x + sg * 0.24 * Math.sin(g); tz = z - 0.02 + 0.2 * Math.cos(g) * (u < 0.25 || u > 0.75 ? -1 : 1); ty = 0.2 + 0.13 * Math.sin(Math.PI * u); inc = -sg * 0.3 * Math.sin(g); }
      else if (a.name === 'corte') inc = -sg * 0.34 * Math.sin(Math.PI * Math.min(1, u * 1.1));
      else if (a.name === 'puxada') inc = sg * 0.1 * u;
      if (t >= lim && a.name !== 'pedalada' && a.name !== 'puxada') inc = sg * 0.2 * Math.sin(Math.PI * (t - lim) / (1 - lim));      // na saída, cai para o lado novo
      var k = D.w < 0.05 ? 1 : 1 - Math.exp(-dt * 34); if (al) { D.x += (tx - D.x) * k; D.y += (ty - D.y) * k; D.z += (tz - D.z) * k; }
    }
    D.w += (al - D.w) * (1 - Math.exp(-dt * (al ? 24 : 16))); D.s += ((lim ? 1 : 0) * Math.sin(Math.PI * clamp(t * 0.9 + 0.1, 0, 1)) - D.s) * (1 - Math.exp(-dt * 18)); D.i = (D.i || 0) + (inc - (D.i || 0)) * (1 - Math.exp(-dt * 20));
    if (D.w < 0.02 && D.s < 0.02 && Math.abs(D.i) < 0.01) return;
    P0.h[1] -= 0.085 * D.s; giro(q, 0, 0, 0, 1, -D.i * 0.45); giro(q, 1, 0, 0, 1, -D.i * 0.6); giro(q, 1, 0, 1, 0, D.i * 0.5); giro(q, 1, 1, 0, 0, 0.16 * D.s); P0.h[0] += D.i * 0.22;
    giro(q, 7, 0, 0, 1, 0.5 * D.s); giro(q, 11, 0, 0, 1, -0.5 * D.s);
    if (D.w > 0.02) pe2(q, P0.h, J, par, D.f < 0 ? 14 : 18, [D.x, D.y, D.z], D.w, 0, a && a.name === 'elastico' ? 0.35 : -0.22 * D.w, 0.965);
  }
  window.Keeper3D = { bracos: bracos, rente: rente, drible: drible, DRIB: DRIB, queda: queda, tropeco: tropeco, cabeceio: cabeceio, batida: batida, protege: protege, toque: toque, sola: sola, finca: finca, pose: pose, reach: reach, phase: phase, OWN: OWN };
})();
