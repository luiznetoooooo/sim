/* Players3D — jogadores humanos 3D (malha MakeHuman CC0 + mocap), uniforme em canvas, animação própria.
 * API: load(), create({ref,kit,isGK,quality}), createReferee({kind,quality}), createPreview(canvas,{ref,kit}).
 * Um jogador = 3 draw calls (pele, uniforme, cabelo) + sombra de contato. Geometria compartilhada entre todos. */
(function () {
  'use strict';
  var NB = 22;
  // índices dos ossos (ver docs/CREDITOS-modelos.md)
  var HIPS = 0, SP1 = 1, SP2 = 2, CHEST = 3, NECK = 4, HEAD = 5, HAND_L = 9, HAND_R = 13, FOOT_L = 16, FOOT_R = 20;
  var MIRROR = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17];
  var SKINS = [ // base da textura + tinta multiplicada
    { tex: 'skinLight2', tint: '#fff4ee', lift: 0 },
    { tex: 'skinLight', tint: '#fbeee6', lift: 0 },
    { tex: 'skinMid', tint: '#e2c9b6', lift: 0 },
    { tex: 'skinMid', tint: '#b0917b', lift: 0 },
    { tex: 'skinDark', tint: '#ffffff', lift: 0.20 },
    { tex: 'skinDark', tint: '#ffffff', lift: 0.05 }
  ];
  var VARIANTS = [[0, 3, 6], [0, 3, 6, 5], [2, 5, 3, 0], [2, 7, 5, 1], [1, 7, 4, 2], [4, 1, 7]];
  var HAIRCOL = ['#17120f', '#2e2019', '#54371f', '#8d6233', '#a98750', '#8f8a84', '#e9e2cf', '#a3281c', '#2352c9', '#d8579f'];
  var DYE = { 6: 1.25, 7: 1.3, 8: 1.3, 9: 1.25 };   // tintas: mais claras que os tons naturais
  // estilos: 0 raspado, 1 máquina, 2 curto, 3 topete, 4 penteado p/ trás, 5 franja lateral, 6 black, 7 tranças nagô, 8 coque/rabo, 9 longo
  var HAIR = [
    { scalp: 0.32 }, { scalp: 0.9 }, { mesh: 'h_short02', scalp: 0.9 }, { mesh: 'h_short01', scalp: 0.85 }, { mesh: 'h_short04', scalp: 0.8 },
    { mesh: 'h_short03', scalp: 0.8 }, { mesh: 'h_afro01', scalp: 0.95 }, { corn: 1 }, { mesh: 'h_ponytail01', scalp: 0.9 }, { mesh: 'h_long01', scalp: 0.9 },
    // 10 moicano, 11 topo reto, 12 cachos com degradê, 13 twists, 14 dreads longos, 15 coque
    { mesh: 'h_mohawk', scalp: 0.55, tex: 'h_afro01' }, { mesh: 'h_flat', scalp: 0.75, tex: 'h_afro01' }, { mesh: 'h_curls', scalp: 0.7, tex: 'h_afro01' }, { mesh: 'h_twists', scalp: 0.7, tex: 'h_afro01' }, { mesh: 'h_dreads', scalp: 0.95, tex: 'h_afro01' }, { mesh: 'h_bun', scalp: 0.95, tex: 'h_afro01' }
  ];
  var BOOTS = [
    ['#f4f5f7', '#15181d', '#e33b2e'], ['#14161a', '#f2f2f2', '#c9a24a'], ['#e8372c', '#ffffff', '#1a1a1a'], ['#d8f13a', '#111418', '#111418'],
    ['#2f7df0', '#f4f6ff', '#0b1c3a'], ['#ff6a1f', '#141414', '#fff3e6'], ['#f25fa8', '#fff', '#2b1230'], ['#21d3b8', '#0d1f22', '#ffffff'],
    ['#d9b04a', '#1a1408', '#fff6dc'], ['#7a3ff2', '#ffffff', '#d8f13a'], ['#0b0c0e', '#0b0c0e', '#3a3d44'], ['#0d7a4a', '#ffe14a', '#ffffff'],
    ['#ffffff', '#c9a24a', '#c9a24a'], ['#0b1e4f', '#5ad1ff', '#ffffff'], ['#e6b422', '#fff6d0', '#1a1408'], ['#101014', '#ffcf3a', '#ffcf3a'], ['#f3f3f0', '#e6e6e2', '#eeeeea']      // 12 a 15: liberadas pela História
  ];
  // parâmetros por qualidade: tamanho de textura e distâncias de troca de LOD (m)
  var Q = {
    baixa: { kit: 512, skin: 256, lod: [3.5, 17], half: 18, third: 34, lambert: true, normal: false, shadow: false },
    media: { kit: 512, skin: 512, lod: [7, 26], half: 26, third: 48, lambert: false, normal: true, shadow: false },
    alta: { kit: 1024, skin: 512, lod: [11, 38], half: 40, third: 65, lambert: false, normal: true, shadow: true, fino: true },
    ultra: { kit: 1024, skin: 512, lod: [16, 50], half: 60, third: 90, lambert: false, normal: true, shadow: true, fino: true }
  };

  var D = null;          // dados decodificados
  var loading = null;
  var geoCache = {}, skinCache = {}, kitBaseCache = {}, shared = {};

  // ---------- utilidades ----------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function b64(s) { var b = atob(s), n = b.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a.buffer; }
  function wrapPi(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function lum(hex) { var c = new THREE.Color(hex); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; }
  function shade(hex, k) { var c = new THREE.Color(hex); c.r = clamp(c.r * k, 0, 1); c.g = clamp(c.g * k, 0, 1); c.b = clamp(c.b * k, 0, 1); return '#' + c.getHexString(); }

  // ---------- carga ----------
  function load() {
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var A = window.ASSETS || {};
      if (!A.playerGeo || !A.playerAnim || !A.playerTex) { rej(new Error('Players3D: assets player-*.js não carregados')); return; }
      var d = { man: A.playerGeo.man, geo: b64(A.playerGeo.bin), anim: b64(A.playerAnim.b64), clips: {}, img: {} };
      Object.keys(A.playerAnim.clips).forEach(function (k) {
        var c = A.playerAnim.clips[k], q = new Int16Array(d.anim, c.o, c.n * NB * 4), h = new Int16Array(d.anim, c.o + c.n * NB * 8, c.n * 3);
        d.clips[k] = { n: c.n, loop: c.loop, dur: c.dur || 1, stride: c.stride || 0, speed: c.speed || 0, contact: c.contact || 0, fase: c.fase || 0, q: q, h: h };
      });
      if (A.playerPack) { var pb = b64(A.playerPack.b64); Object.keys(A.playerPack.clips).forEach(function (k) { var c = A.playerPack.clips[k]; d.clips[k] = { n: c.n, loop: c.loop, dur: c.dur || 1, bola: c.bola, stride: 0, speed: 0, contact: 0, fase: 0, q: new Int16Array(pb, c.o, c.n * NB * 4), h: new Int16Array(pb, c.o + c.n * NB * 8, c.n * 3) }; }); }
      if (A.playerFace) { d.face = A.playerFace; d.faceBin = b64(A.playerFace.bin); }
      if (A.keeperAnim) { var kb = b64(A.keeperAnim.b64); Object.keys(A.keeperAnim.clips).forEach(function (k) { var c = A.keeperAnim.clips[k]; d.clips[k] = { n: c.n, loop: c.loop, dur: 1, stride: 0, speed: 0, contact: 0, q: new Int16Array(kb, c.o, c.n * NB * 4), h: new Int16Array(kb, c.o + c.n * NB * 8, c.n * 3) }; }); }
      var keys = Object.keys(A.playerTex), left = keys.length;
      keys.forEach(function (k) {
        var im = new Image();
        im.onload = function () { d.img[k] = im; if (--left === 0) { D = d; tuneClips(); res(); } };
        im.onerror = function () { rej(new Error('Players3D: textura ' + k)); };
        im.src = A.playerTex[k];
      });
    });
    return loading;
  }
  var GAITS = null;
  /* Movimentos do pacote (arquivo opcional js/assets/player-pack.js): entram no lugar dos montados à mão. Sem o arquivo, ficam os antigos. */
  function usaPacote() {
    var C = D.clips; if (!C.ar_chapa) return;
    ACT.pass.c = ['ar_chapa', 'pass']; ACT.shoot.c = ['ar_pen1', 'shoot', 'ar_forte', 'shoot2', 'ar_pen2', 'shoot3'];
    ACT.tackle = { c: ['ar_bote', 'ar_bote2'], kick: 1, at: [0.35, 0.268] }; ACT.throwin = { c: ['ar_lateral'], at: [0.55, 0.497] };
    ACT.fe_joelho.c = ['ar_joelho']; ACT.fe_ceu = { c: ['ar_ceu'], upper: 1, rate: 0.57, solto: 1 }; ACT.fe_pulo = { c: ['ar_pulo'] }; ACT.jz_cartao.c = ['ar_amarelo']; ACT.jz_vermelho = { c: ['ar_vermelho'], half: 1 };
    if (C.ar_embaixa.bola) ACT.embaixa = { c: ['ar_embaixa'], loop: 1, rate: 1 / C.ar_embaixa.dur };
    C.marca = C.ar_marca2; ACRO.fe_ceu = ACRO.fe_pulo = 1;
  }
  function tuneClips() {
    usaPacote();
    // marcha: [clipe, velocidade natural m/s, passada (2 passos) em m]
    GAITS = [
      { c: D.clips.idle, v: 0, s: 1.0 }, { c: D.clips.walk, v: 1.35, s: 1.56 },
      { c: D.clips.jog, v: 3.4, s: 2.52 }, { c: D.clips.run2, v: 4.8, s: 3.03 }, { c: D.clips.sprint, v: 8.6, s: 4.6 } // em fase (pé esquerdo à frente em 0) e com o calcanhar alto; iguais a GAIT_S do motor
    ];
    CALM.c = D.clips.stroll; MANCA.c = D.clips.manca; MANCA.s = D.clips.manca.stride;
    [CALM, MANCA].concat(GAITS).forEach(function (g) { // pose média do ciclo: serve para cada jogador balançar mais ou menos os braços
      var c = g.c, m = g.m = new Pose(), t = new Pose(); sample(c, 0, false, m); for (var i = 1; i < c.n; i++) { c.wrap = true; sample(c, i / c.n, false, t); blend(m, t, 1 / (i + 1)); }
    });
  }

  // ---------- geometria ----------
  function part(name, lod, variant) {
    var e = D.man.meshes[name][lod], n = e.n, b = D.geo;
    return { n: n, i: new Uint16Array(b, e.i, e.t * 3), uv: new Uint16Array(b, e.uv, n * 2), si: new Uint8Array(b, e.si, n * 4), sw: new Uint8Array(b, e.sw, n * 4), p: new Int16Array(b, e.p + variant * n * 6, n * 3), nn: new Int8Array(b, e.nn + variant * n * 3, n * 3) };
  }
  // ---------- caimento do uniforme (ajustado na carga, uma vez por geometria) ----------
  // Ossos só do pano: meio giro de ombro (22, 23) e de coxa (24, 25). A dobra é repartida em duas: o ombro não afina e a lateral não vira asa.
  // 26 a 29: a barra na coxa (inteira e meio giro), que escorrega um pouco para baixo quando o joelho sobe e cobre a virilha.
  var NX = 30, HALF = [[22, CHEST, 7], [23, CHEST, 11], [24, HIPS, 14], [25, HIPS, 18]];
  var CUFF = 0.195, HEMY = 0.915, topoC = {}, fitC = {};   // punho (m a partir do ombro) e altura da barra
  var HEMB = { 14: 26, 18: 27, 24: 28, 25: 29 };
  // no esqueleto eles ficam depois dos ossos dos dedos (FB); aqui, logo depois dos 22
  function cid(b) { return b < NB ? b : b - FB; }
  function gauss(d) { return Math.exp(-d * d); }
  function topo(name, lod) { // costura (vértices no mesmo ponto) e vizinhança
    var key = name + lod; if (topoC[key]) return topoC[key];
    var p = part(name, lod, 0), map = {}, id = new Uint16Array(p.n), nw = 0, i, k, t;
    for (i = 0; i < p.n; i++) { k = p.p[i * 3] + '_' + p.p[i * 3 + 1] + '_' + p.p[i * 3 + 2]; if (map[k] == null) map[k] = nw++; id[i] = map[k]; }
    var nb = []; for (i = 0; i < nw; i++) nb.push([]);
    for (t = 0; t < p.i.length; t += 3) for (k = 0; k < 3; k++) { var a = id[p.i[t + k]], b = id[p.i[t + (k + 1) % 3]]; if (a !== b) { if (nb[a].indexOf(b) < 0) nb[a].push(b); if (nb[b].indexOf(a) < 0) nb[b].push(a); } }
    var cnt = {}, ed = new Uint8Array(nw); for (t = 0; t < p.i.length; t += 3) for (k = 0; k < 3; k++) { a = id[p.i[t + k]]; b = id[p.i[t + (k + 1) % 3]]; if (a !== b) { var e = Math.min(a, b) * 65536 + Math.max(a, b); cnt[e] = (cnt[e] || 0) + 1; } }
    Object.keys(cnt).forEach(function (e) { if (cnt[e] === 1) { ed[e % 65536] = 1; ed[Math.floor(e / 65536)] = 1; } });   // ed: aba da bainha, virada para dentro
    var out = new Float32Array(nw); for (i = 0; i < p.n; i++) out[id[i]] += p.nn[i * 3] * p.p[i * 3] + p.nn[i * 3 + 2] * (p.p[i * 3 + 2] - 400); for (i = 0; i < p.n; i++) if (p.p[i * 3 + 1] * D.man.q / 32767 < 0.09 && out[id[i]] < 0) ed[id[i]] = 1;
    return (topoC[key] = { id: id, n: nw, nb: nb, i: p.i, ed: ed });
  }
  function smooth(T, v, dim, times, wf) { // média com os vizinhos; wf(i) = força
    var o = new Float32Array(v.length), i, j, d, c;
    var act = [], m, w; for (d = 0; d < dim; d++) for (i = d; i < v.length; i += dim) if (v[i]) { act.push(d); break; }   // coluna toda zerada não muda
    while (times--) {
      for (i = 0; i < T.n; i++) {
        var nb = T.nb[i], f = nb.length ? (wf ? wf(i) : 0.5) : 0, on = f > 0.01; w = i * dim;
        for (m = 0; m < act.length; m++) { d = act[m]; if (on) { c = 0; for (j = 0; j < nb.length; j++) c += v[nb[j] * dim + d]; o[w + d] = v[w + d] * (1 - f) + c / nb.length * f; } else o[w + d] = v[w + d]; }
      }
      v.set(o);
    }
  }
  function ring(n, fill) { var a = new Float32Array(n); a.fill(fill); return a; }
  function ringAt(a, ang) { var n = a.length, u = (ang / (2 * Math.PI) + 1) % 1 * n, i = Math.floor(u) % n, f = u - Math.floor(u); return a[i] * (1 - f) + a[(i + 1) % n] * f; }
  function ringPut(a, ang, v, max) { var n = a.length, u = (ang / (2 * Math.PI) + 1) % 1 * n, i = Math.floor(u) % n, j = (i + 1) % n; if (max) { a[i] = Math.max(a[i], v); a[j] = Math.max(a[j], v); } else { a[i] = Math.min(a[i], v); a[j] = Math.min(a[j], v); } }
  function ringSoft(a, bad, times) { var n = a.length, i, g = 0; for (i = 0; i < n; i++) if (a[i] !== bad) g = a[i]; for (i = 0; i < 2 * n; i++) { if (a[i % n] === bad) a[i % n] = g; g = a[i % n]; } while (times--) { var b = a.slice(); for (i = 0; i < n; i++) a[i] = b[i] * 0.5 + (b[(i + 1) % n] + b[(i + n - 1) % n]) * 0.25; } return a; }
  function armAxis(J, x) { var sd = x > 0 ? 7 : 11, a = J[sd], b = J[sd + 1], dx = Math.abs(b[0] - a[0]), dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); return { x: Math.abs(a[0]), y: a[1], z: a[2], dx: dx / l, dy: dy / l, b: sd }; }
  // cós e quadril do calção: um pouco mais justo por baixo da camisa
  function slimShorts(P, U, o, n) { for (var k = o; k < o + n; k++) { var y = P[k * 3 + 1]; if (y < 0.8 || U[k * 2] > 46080) continue; var f = 1 - 0.075 * sm01((y - 0.8) / 0.09); P[k * 3] *= f; P[k * 3 + 2] = 0.02 + (P[k * 3 + 2] - 0.02) * f; } }
  var AR = 48, YB = 8;   // tabela de folga da barra: ângulo x altura
  function shapeShirt(P, U, T, n, J, long, F) { // P: posições dos n vértices da camisa; F: tabelas já medidas (LOD 0) ou null para medir
    var A = armAxis(J, 1), i, k, V = new Float32Array(T.n * 3), sl = new Uint8Array(T.n), side = new Uint8Array(T.n), x, y, z;
    for (i = 0; i < n; i++) { k = T.id[i]; V[k * 3] = P[i * 3]; V[k * 3 + 1] = P[i * 3 + 1]; V[k * 3 + 2] = P[i * 3 + 2]; if (U[i * 2] > 52400) sl[k] = 1; else side[k] = 1; }
    // cava: a costura da axila sobe para junto do ombro e a lateral do tronco fica reta
    var s0 = long ? 0.104 : 0.14, u0 = long ? -0.092 : -0.071, cx = A.x + A.dx * s0 - A.dy * u0, cy = A.y + A.dy * s0 + A.dx * u0, tx = A.x + A.dx * 0.082 + A.dy * 0.066, ty = A.y + A.dy * 0.082 - A.dx * 0.066, near = new Float32Array(T.n);
    for (k = 0; k < T.n; k++) {
      x = Math.abs(V[k * 3]); y = V[k * 3 + 1]; z = V[k * 3 + 2]; var sg = V[k * 3] < 0 ? -1 : 1;
      var g = gauss((x - cx) / 0.085) * gauss((y - cy) / 0.085) * gauss((z - 0.02) / 0.16); near[k] = Math.max(g, 0.5 * sm01((1.04 - y) / 0.08) * sm01((x - 0.08) / 0.06)); x += (tx - cx) * g; y += (ty - cy) * g;
      if (!sl[k] || side[k]) { var xl = lerp(0.166, 0.182, clamp((y - 1.12) / 0.24, 0, 1)) + clamp((y - 1.37) * 1.2, 0, 1) + clamp((1.12 - y) * 0.5, 0, 0.05); if (x > xl - 0.02) { var e = x - xl + 0.02; x = xl - 0.02 + 0.02 * (1 - Math.exp(-e / 0.02)); } }
      // cintura reta em vez de saia
      if (!sl[k]) x *= 1 + 0.09 * gauss((y - 1.17) / 0.09); /* só o tronco: na manga longa isto afastava o punho do pulso */ V[k * 3] = x * sg; V[k * 3 + 1] = y;
    }
    smooth(T, V, 3, T.n > 2000 ? 22 : T.n > 500 ? 9 : 3, function (q) { return Math.min(0.6, near[q] * 1.1); });
    var al = new Float32Array(T.n), an = new Float32Array(T.n);
    for (k = 0; k < T.n; k++) { x = Math.abs(V[k * 3]) - A.x; y = V[k * 3 + 1] - A.y; al[k] = x * A.dx + y * A.dy; an[k] = Math.atan2(V[k * 3 + 2] - A.z, y * A.dx - x * A.dy + 0.02) + (V[k * 3] < 0 ? 0 : 0); }
    if (!F.cuff) { // mede: comprimento da manga, barra e folga
      var c0 = ring(16, -9), c1 = ring(16, -9); F.hem = ring(32, 9);
      for (k = 0; k < T.n; k++) { if (sl[k] && !long) ringPut(V[k * 3] > 0 ? c0 : c1, an[k], al[k], true); if (V[k * 3 + 1] < 1.06) ringPut(F.hem, Math.atan2(V[k * 3], V[k * 3 + 2] - 0.02), V[k * 3 + 1], false); }
      if (!long) { ringSoft(c0, -9, 1); ringSoft(c1, -9, 1); } F.cuff = [c0, c1]; ringSoft(F.hem, 9, 2);
    }
    for (k = 0; k < T.n; k++) {
      sg = V[k * 3] < 0 ? -1 : 1;
      if (sl[k] && !long && al[k] > 0.075) { var end = ringAt(F.cuff[sg > 0 ? 0 : 1], an[k]), to = T.ed[k] ? CUFF - 0.004 : Math.min(CUFF, 0.075 + (al[k] - 0.075) * (CUFF - 0.063) / Math.max(0.03, end - 0.075)), dd = to - al[k]; V[k * 3] += sg * A.dx * dd; V[k * 3 + 1] += A.dy * dd; }
      y = V[k * 3 + 1]; x = V[k * 3]; z = V[k * 3 + 2]; if (y > 1.17 || sl[k]) continue;
      var ag = Math.atan2(x, z - 0.02), hy = ringAt(F.hem, ag), tg = HEMY + J[14][1] - 0.992 - 0.008 * Math.cos(ag) * -1; V[k * 3 + 1] = T.ed[k] ? tg + 0.005 : Math.max(tg, 1.17 - (1.17 - y) * (1.198 - tg) / (1.17 - hy));
    }
    if (long) { // punho comprido: corta reto antes da mão
      var w0 = J[8], w1 = J[9], wx = w1[0] - w0[0], wy = w1[1] - w0[1], wz = w1[2] - w0[2], wl = Math.hypot(wx, wy, wz); wx /= wl; wy /= wl; wz /= wl;
      for (k = 0; k < T.n; k++) { if (!sl[k]) continue; sg = V[k * 3] < 0 ? -1 : 1; x = V[k * 3] * sg - w0[0]; y = V[k * 3 + 1] - w0[1]; z = V[k * 3 + 2] - w0[2]; var tt = x * wx + y * wy + z * wz; if (tt < wl * 0.6) continue; var t2 = T.ed[k] && tt > wl * 0.8 ? wl - 0.008 : Math.min(tt, wl - 0.004), f2 = T.ed[k] ? 0.9 : 1; V[k * 3] = sg * (w0[0] + wx * t2 + (x - wx * tt) * f2); V[k * 3 + 1] = w0[1] + wy * t2 + (y - wy * tt) * f2; V[k * 3 + 2] = w0[2] + wz * t2 + (z - wz * tt) * f2; }
    }
    // folga: a manga passa por fora do braço
    if (!long) for (k = 0; k < T.n; k++) { if (!sl[k]) continue; x = V[k * 3]; sg = x < 0 ? -1 : 1; x = Math.abs(x) - A.x; y = V[k * 3 + 1] - A.y; var aa = x * A.dx + y * A.dy; if (aa < 0.08) continue; var up = y * A.dx - x * A.dy, dz = V[k * 3 + 2] - A.z, R = Math.hypot(up, dz), need = ringAt(F.arm, Math.atan2(dz, up)) + (T.ed[k] ? 0.004 : 0.011); if (R < need) { var gr = (need - R) * sm01((aa - 0.08) / 0.05) / R; V[k * 3] -= sg * A.dy * up * gr; V[k * 3 + 1] += A.dx * up * gr; V[k * 3 + 2] += dz * gr; } }
    // folga: a camisa passa por fora do calção
    function row(y) { return clamp((y - 0.84) / 0.18 * (YB - 1), 0, YB - 1); }
    function rowS(y) { return clamp((y - 0.75) / 0.27 * 11, 0, 11); }
    if (!F.gap) {
      F.gap = []; var out = []; for (i = 0; i < YB; i++) out.push(ring(AR, -9)); for (i = 0; i < 12; i++) F.gap.push(ring(AR, -9));
      for (k = 0; k < T.n; k++) if (V[k * 3 + 1] < 1.04 && !sl[k]) { var rr = row(V[k * 3 + 1]); [Math.floor(rr), Math.ceil(rr)].forEach(function (b) { ringPut(out[b], Math.atan2(V[k * 3], V[k * 3 + 2] - 0.02), Math.hypot(V[k * 3], V[k * 3 + 2] - 0.02), true); }); }
      var S0 = F.sh; for (i = 0; i < S0.length; i += 3) if (S0[i + 1] > 0.75) { rr = rowS(S0[i + 1]); [Math.floor(rr), Math.ceil(rr)].forEach(function (b) { ringPut(F.gap[b], Math.atan2(S0[i], S0[i + 2] - 0.02), Math.hypot(S0[i], S0[i + 2] - 0.02), true); }); }
      for (i = 0; i < YB; i++) ringSoft(out[i], -9, 2); for (i = 0; i < 12; i++) ringSoft(F.gap[i], -9, 0);
      // na frente e atrás conta também o calção mais abaixo: a barra escorrega até lá quando a coxa sobe
      var G2 = out.map(function (a, b) { return a.map(function (v, q) { var m = 0, lo = 0, c = Math.cos(q / AR * 2 * Math.PI), r = rowS(0.84 + 0.18 * b / (YB - 1)); for (var d = 0; d < 12; d++) for (var e = -2; e <= 2; e++) { var g = F.gap[d][(q + e + AR) % AR]; if (d > r + 1.5 || d < r - 4) continue; if (d >= r - 1.5) m = Math.max(m, g); lo = Math.max(lo, g); } return Math.max(0, Math.max(m, lerp(m, lo, c * c)) + 0.015 - v); }); });
      G2.forEach(function (a) { ringSoft(a, -9, 2); }); F.gap = G2;
    }
    for (k = 0; k < T.n; k++) { y = V[k * 3 + 1]; if (y > 1.1 || sl[k]) continue; x = V[k * 3]; z = V[k * 3 + 2] - 0.02; ag = Math.atan2(x, z); var r0 = Math.hypot(x, z), rw = row(y), ra = Math.floor(rw), dl = lerp(ringAt(F.gap[ra], ag), ringAt(F.gap[Math.min(YB - 1, ra + 1)], ag), rw - ra) * (1 - sm01((y - 1.0) / 0.1)), q = (r0 + dl - (T.ed[k] ? 0.006 : 0)) / r0; V[k * 3] = x * q; V[k * 3 + 2] = 0.02 + z * q; }
    for (i = 0; i < n; i++) { k = T.id[i]; P[i * 3] = V[k * 3]; P[i * 3 + 1] = V[k * 3 + 1]; P[i * 3 + 2] = V[k * 3 + 2]; }
    return V;
  }
  // reparte a mistura entre dois ossos com o osso de meio giro
  function split(w) { for (var h = 0; h < 4; h++) { var H = HALF[h], p = h < 2 ? -1 : 0, a = w[H[2]], b, m; if (h < 2) { b = w[1] + w[2] + w[3] + w[6] + w[10]; m = Math.min(a, b); if (m <= 0) continue; w[H[2]] -= m; [1, 2, 3, 6, 10].forEach(function (i) { w[i] -= m * w[i] / b; }); w[H[0]] += 2 * m; } else { b = w[p]; m = Math.min(a, b); w[H[2]] -= m; w[p] -= m; w[H[0]] += 2 * m; } } }
  function pack(w, S, W, i) { // 4 maiores pesos, soma 255
    var t = 0, q, j, b, c = [0, 0, 0, 0], s = [0, 0, 0, 0]; for (q = 0; q < 4; q++) { b = 0; for (j = 1; j < NX; j++) if (w[j] > w[b]) b = j; s[q] = b < NB ? b : b + FB; c[q] = Math.max(0, w[b]); t += c[q]; w[b] = -1; }
    var r = 255; for (q = 3; q > 0; q--) { j = Math.round(c[q] / t * 255); S[i * 4 + q] = s[q]; W[i * 4 + q] = j; r -= j; } S[i * 4] = s[0]; W[i * 4] = r;
  }
  function read(S, W, i, w) { w.fill(0); for (var q = 0; q < 4; q++) w[cid(S[i * 4 + q])] += W[i * 4 + q] / 255; }
  function measure(nm, variant) { // mede no LOD 0 e reaproveita nos outros
    var F = fitC[nm + variant]; if (F) return F; F = fitC[nm + variant] = {}; var i, a = part(nm, 0, variant), b = part('low', 0, variant), q = D.man.q / 32767, Pa = new Float32Array(a.n * 3), Pb = new Float32Array(b.n * 3), sh = [];
    for (i = 0; i < Pa.length; i++) Pa[i] = a.p[i] * q + (i % 3 === 1 ? 0.9 : 0); for (i = 0; i < Pb.length; i++) Pb[i] = b.p[i] * q + (i % 3 === 1 ? 0.9 : 0);
    slimShorts(Pb, b.uv, 0, b.n); for (i = 0; i < b.n; i++) if (Pb[i * 3 + 1] > 0.75 && b.uv[i * 2] < 46080) sh.push(Pb[i * 3], Pb[i * 3 + 1], Pb[i * 3 + 2]);
    var c = part('arms', 0, variant), A = armAxis(D.man.joints[variant], 1); F.arm = ring(16, -9); for (i = 0; i < c.n; i++) { var x = Math.abs(c.p[i * 3] * q) - A.x, y = c.p[i * 3 + 1] * q + 0.9 - A.y, al = x * A.dx + y * A.dy, up = y * A.dx - x * A.dy, dz = c.p[i * 3 + 2] * q - A.z; if (al > CUFF - 0.05 && al < CUFF + 0.02) ringPut(F.arm, Math.atan2(dz, up), Math.hypot(up, dz), true); } ringSoft(F.arm, -9, 1);
    F.sh = sh; shapeShirt(Pa, a.uv, topo(nm, 0), a.n, D.man.joints[variant], nm === 'long', F); if (!variant) { F.P = Pa; F.U = a.uv; F.I = a.i; F.L = Pb; F.LU = b.uv; F.LI = b.i; } return F;
  }
  // desenho na textura medido na malha: faixa onde campo(v) fica entre lo e hi
  function band(x, F, field, lo, hi) {
    x.beginPath(); for (var t = 0; t < F.I.length; t += 3) {
      var p = [], k, i; for (k = 0; k < 3; k++) { i = F.I[t + k]; p.push([F.U[i * 2] / 64, F.U[i * 2 + 1] / 64, field(F.P[i * 3], F.P[i * 3 + 1], F.P[i * 3 + 2], F.U[i * 2] / 64)]); }
      if (Math.max(p[0][2], p[1][2], p[2][2]) < lo || Math.min(p[0][2], p[1][2], p[2][2]) > hi) continue;
      [[lo, 1], [hi, -1]].forEach(function (c) { var o = []; for (k = 0; k < p.length; k++) { var a = p[k], b = p[(k + 1) % p.length], da = (a[2] - c[0]) * c[1], db = (b[2] - c[0]) * c[1], f; if (da >= 0) o.push(a); if ((da >= 0) !== (db >= 0)) { f = da / (da - db); o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); } } p = o; });
      if (p.length < 3) continue; var ar = 0; for (k = 0; k < p.length; k++) { var n = p[(k + 1) % p.length]; ar += p[k][0] * n[1] - n[0] * p[k][1]; } if (ar < 0) p.reverse();      // esquerda e direita dividem a textura: no mesmo sentido, uma não apaga a outra
      x.moveTo(p[0][0], p[0][1]); for (k = 1; k < p.length; k++) x.lineTo(p[k][0], p[k][1]); x.closePath();
    }
    x.fill(); x.lineJoin = 'round'; x.lineWidth = 1.5; x.strokeStyle = x.fillStyle; x.stroke();      // cantos redondos: em ponta, cada triângulo soltava um fiapo na borda da listra
  }
  // posição lateral no pano, seguindo a curva do tronco no lado (para listras e faixa retas)
  function across(x, y, z, u) { var a = Math.abs(x); if (a > 0.11) { var dz = Math.max(0, u < 400 ? 0.13 - z : z + 0.09) * sm01((a - 0.11) / 0.05) * clamp((1.38 - y) / 0.1, 0, 1); a = 0.11 + Math.hypot(a - 0.11, dz); } return x < 0 ? -a : a; }
  // número e nome retos: o texto é projetado de frente na malha, triângulo por triângulo, para a textura não entortar as letras
  function decal(x, P, U, I, src, cx, cy, r, back) {
    var i, k, a = [], n, X = 0, Y = 0, A = 0, B = 0, m = [0, 0, 0, 0], xx = 0, xy = 0, yy = 0; for (i = 0; i < U.length / 2; i++) { var u = U[i * 2] / 64 - cx, v = U[i * 2 + 1] / 64 - cy; if (Math.hypot(u, v) < r) a.push([P[i * 3], P[i * 3 + 1], u, v]); }
    n = a.length; if (n < 5) return; a.forEach(function (q) { X += q[0] / n; Y += q[1] / n; A += q[2] / n; B += q[3] / n; });
    a.forEach(function (q) { var x = q[0] - X, y = q[1] - Y; xx += x * x; xy += x * y; yy += y * y; m[0] += x * (q[2] - A); m[1] += y * (q[2] - A); m[2] += x * (q[3] - B); m[3] += y * (q[3] - B); });
    var de = xx * yy - xy * xy, ux = (m[0] * yy - m[1] * xy) / de, uy = (m[1] * xx - m[0] * xy) / de, vx = (m[2] * yy - m[3] * xy) / de, vy = (m[3] * xx - m[2] * xy) / de, jd = ux * vy - uy * vx, s = Math.sqrt(Math.abs(jd)), X0 = X + (-A * vy + B * uy) / jd, Y0 = Y + (A * vx - B * ux) / jd, w = src.width / 2, h = src.height / 2, sg = back ? -s : s;
    for (i = 0; i < I.length; i += 3) {
      var T = [], c = 0, d = 0, far = cy < 500 && (U[I[i] * 2] > 25600) !== back; for (k = 0; k < 3; k++) { var q = I[i + k], t = [w + (P[q * 3] - X0) * sg * 2, h - (P[q * 3 + 1] - Y0) * s * 2, U[q * 2] / 64, U[q * 2 + 1] / 64]; if (Math.abs(t[2] - cx) > w * 0.9 || Math.abs(t[3] - cy) > h) far = true; T.push(t); c += t[2] / 3; d += t[3] / 3; }
      if (far || Math.max(T[0][0], T[1][0], T[2][0]) < 0 || Math.min(T[0][0], T[1][0], T[2][0]) > 2 * w || Math.max(T[0][1], T[1][1], T[2][1]) < 0 || Math.min(T[0][1], T[1][1], T[2][1]) > 2 * h) continue;
      var p = T[0], e1 = T[1], e2 = T[2], x1 = e1[0] - p[0], y1 = e1[1] - p[1], x2 = e2[0] - p[0], y2 = e2[1] - p[1], D0 = x1 * y2 - x2 * y1; if (Math.abs(D0) < 0.05) continue;
      var u1 = e1[2] - p[2], v1 = e1[3] - p[3], u2 = e2[2] - p[2], v2 = e2[3] - p[3], g = [(u1 * y2 - u2 * y1) / D0, (v1 * y2 - v2 * y1) / D0, (u2 * x1 - u1 * x2) / D0, (v2 * x1 - v1 * x2) / D0];
      x.save(); x.beginPath(); for (k = 0; k < 3; k++) { var dx = T[k][2] - c, dy = T[k][3] - d, l = Math.hypot(dx, dy) || 1; x.lineTo(T[k][2] + dx / l * 1.8, T[k][3] + dy / l * 1.8); } x.clip(); x.transform(g[0], g[1], g[2], g[3], p[2] - g[0] * p[0] - g[2] * p[1], p[3] - g[1] * p[0] - g[3] * p[1]); x.drawImage(src, 0, 0); x.restore();
    }
  }
  function fitKit(names, lod, variant, P, N, U, S, W, I, ps) {
    var nm = names[0], long = nm === 'long', n = ps[0].n, o2 = n, n2 = ps[1].n, J = D.man.joints[variant], T = topo(nm, lod), i, j, k, a, b, c, w = new Float32Array(NX), F = fitC[nm + variant];
    if (!F) F = measure(nm, variant);
    slimShorts(P, U, o2, n2); var V = shapeShirt(P, U, T, n, J, long, F), C = new Float32Array(T.n * NX), A = armAxis(J, 1), top = [];
    for (i = o2; i < o2 + n2; i++) if (P[i * 3 + 1] > 0.6 && U[i * 2] < 46080) { read(S, W, i, w); split(w); if (P[i * 3 + 1] > 0.8) top.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], i); pack(w, S, W, i); }
    var seen = new Uint8Array(T.n);
    for (i = 0; i < n; i++) {
      k = T.id[i]; if (seen[k]) continue; seen[k] = 1; read(S, W, i, w);
      var x = V[k * 3], y = V[k * 3 + 1], z = V[k * 3 + 2], sd = x > 0 ? 7 : 11, ot = 18 - sd, m = w[sd] + w[sd + 1] + w[sd + 2], lo = m > 0.05 ? (w[sd + 1] + w[sd + 2]) / m : 0, hd = m > 0.05 ? w[sd + 2] / m : 0, tr = 0;
      w[ot] = w[ot + 1] = w[ot + 2] = 0; w[sd] = w[sd + 1] = w[sd + 2] = 0; for (j = 0; j < NX; j++) tr += w[j]; if (tr < 0.05) { w[CHEST] = 0.6; w[sd - 1] = 0.4; tr = 1; }
      var ux = Math.abs(x) - A.x, uy = y - A.y, along = ux * A.dx + uy * A.dy, up = uy * A.dx - ux * A.dy, u = clamp((0.06 - up) / 0.126, 0, 1), c = lerp(0.03, 0.108, u), hw = lerp(0.075, 0.045, u), f = sm01((along - c + hw) / (2 * hw)) * sm01((up + 0.115) / 0.04);
      for (j = 0; j < NX; j++) w[j] *= (1 - f) / tr; w[sd] = f * (1 - lo); w[sd + 1] = f * (lo - hd); w[sd + 2] = f * hd;
      for (j = 0; j < NX; j++) C[k * NX + j] = w[j];
    }
    smooth(T, C, NX, lod > 1 ? 0 : lod ? 2 : 6);
    var B = new Float32Array(T.n * NX);
    for (k = 0; k < T.n; k++) {
      for (j = 0; j < NX; j++) w[j] = C[k * NX + j]; split(w); y = V[k * 3 + 1]; var kh = 1 - sm01((y - 0.97) / 0.11);
      if (kh > 0) { // barra e quadril: os mesmos pesos do calção logo abaixo
        var w2 = new Float32Array(NX), tt = 0, best = 9; for (j = 0; j < top.length; j += 4) { var ex = top[j] - V[k * 3], ey = (top[j + 1] - Math.min(y, 0.985)) * 1.5, ez = top[j + 2] - V[k * 3 + 2], d2 = ex * ex + ey * ey + ez * ez; if (d2 < best) best = d2; }
        for (j = 0; j < top.length; j += 4) { ex = top[j] - V[k * 3]; ey = (top[j + 1] - Math.min(y, 0.985)) * 1.5; ez = top[j + 2] - V[k * 3 + 2]; d2 = ex * ex + ey * ey + ez * ez; if (d2 < best * 2.2 + 4e-4) { var g = 1 / (d2 + 1e-5); tt += g; for (var h = 0; h < 4; h++) { var cb = cid(S[top[j + 3] * 4 + h]); w2[HEMB[cb] || cb] += W[top[j + 3] * 4 + h] / 255 * g; } } }
        if (tt > 0) for (j = 0; j < NX; j++) w[j] = w[j] * (1 - kh) + w2[j] / tt * kh;
      }
      for (j = 0; j < NX; j++) B[k * NX + j] = w[j];
    }
    if (lod < 2) smooth(T, B, NX, 2, function (q) { return V[q * 3 + 1] < 1.12 ? 0.5 : 0; });
    for (i = 0; i < n; i++) { k = T.id[i]; for (j = 0; j < NX; j++) w[j] = B[k * NX + j]; pack(w, S, W, i); }
    panoTex(nm, lod, V, T, n);
    // calção escondido por baixo da camisa sai da malha
    var cut = HEMY + J[14][1] - 0.992 + 0.085;   // com folga: a coxa indo para trás descobre o tecido acima da barra
    for (i = ps[0].i.length; i < ps[0].i.length + ps[1].i.length; i += 3) if (U[I[i] * 2] < 46080 && P[I[i] * 3 + 1] > cut && P[I[i + 1] * 3 + 1] > cut && P[I[i + 2] * 3 + 1] > cut) I[i + 1] = I[i + 2] = I[i];
    for (i = o2; i < o2 + n2; i++) if (U[i * 2] < 46080 && P[i * 3 + 1] > cut - 0.077) { P[i * 3] *= 0.93; P[i * 3 + 2] = 0.02 + (P[i * 3 + 2] - 0.02) * 0.9; }   // o que resta acima da barra encolhe
    // normais da camisa na forma nova
    var Q = new Float32Array(T.n * 3), ti = T.i; for (i = 0; i < ti.length; i += 3) { a = T.id[ti[i]] * 3; b = T.id[ti[i + 1]] * 3; c = T.id[ti[i + 2]] * 3; var ax = V[b] - V[a], ay = V[b + 1] - V[a + 1], az = V[b + 2] - V[a + 2], bx = V[c] - V[a], by = V[c + 1] - V[a + 1], bz = V[c + 2] - V[a + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; [a, b, c].forEach(function (e) { Q[e] += nx; Q[e + 1] += ny; Q[e + 2] += nz; }); }
    smooth(T, Q, 3, lod ? 1 : 4); for (i = 0; i < n; i++) { k = T.id[i] * 3; var l = 127 / Math.max(1e-12, Math.hypot(Q[k], Q[k + 1], Q[k + 2])); N[i * 3] = Q[k] * l; N[i * 3 + 1] = Q[k + 1] * l; N[i * 3 + 2] = Q[k + 2] * l; }
  }
  // ---------- caimento por pose: js/assets/player-cloth.js guarda a camisa simulada como pano em 10 poses de braço e 6 de coxa ----------
  // Cada forma é um deslocamento por vértice; o shader soma as formas com os pesos que vão nos ossos 60 e 61 da textura de ossos (62: balanço).
  var CB = NX + 30, SL = 22, panoC = {};
  function panoTex(nm, lod, V, T, n) {
    var K = window.ASSETS.playerCloth; if (!K || panoC[nm + lod]) return; if (!D.pano) D.pano = b64(K.b64);
    var m = K.man.m[nm][lod], X = new Float32Array(SL * T.n * 3), q = K.man.q / 32767, s, i, k, d, a = K.man.arm.length;
    [[m.a, 0, a], [m.l, a, SL - a]].forEach(function (g) { var c = g[0][0], ix = new Uint16Array(D.pano, g[0][1], c), v = new Int16Array(D.pano, g[0][2], g[2] * c * 3); for (s = 0; s < g[2]; s++) for (i = 0; i < c; i++) for (d = 0; d < 3; d++) X[((g[1] + s) * T.n + T.id[ix[i]]) * 3 + d] = v[(s * c + i) * 3 + d] * q; });
    function nor(P) { var Q = new Float32Array(T.n * 3), ti = T.i; for (var i = 0; i < ti.length; i += 3) { var a = T.id[ti[i]] * 3, b = T.id[ti[i + 1]] * 3, c = T.id[ti[i + 2]] * 3, ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[c] - P[a], by = P[c + 1] - P[a + 1], bz = P[c + 2] - P[a + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; Q[a] += x; Q[a + 1] += y; Q[a + 2] += z; Q[b] += x; Q[b + 1] += y; Q[b + 2] += z; Q[c] += x; Q[c + 1] += y; Q[c + 2] += z; }
      smooth(T, Q, 3, lod ? 1 : 2); for (i = 0; i < Q.length; i += 3) { var l = 1 / Math.max(1e-12, Math.hypot(Q[i], Q[i + 1], Q[i + 2])); Q[i] *= l; Q[i + 1] *= l; Q[i + 2] *= l; } return Q; }
    var h = Math.ceil(n * SL * 2 / 1024), F = new Float32Array(1024 * h * 4), N0 = nor(V), A = new Float32Array(T.n * 3);
    for (s = 0; s < SL; s++) { for (i = 0; i < A.length; i++) A[i] = V[i] + X[s * A.length + i]; var N1 = nor(A); for (i = 0; i < n; i++) for (k = T.id[i] * 3, d = 0; d < 3; d++) { F[(i * SL + s) * 8 + d] = X[s * A.length + k + d]; F[(i * SL + s) * 8 + 4 + d] = N1[k + d] - N0[k + d]; } }
    var x = new THREE.DataTexture(F, 1024, h, THREE.RGBAFormat, THREE.FloatType); x.needsUpdate = true; panoC[nm + lod] = { tex: x, n: n };
  }
  var PANO_GL = 'uniform highp sampler2D pTex; uniform int pN; vec3 pDn;\nvec3 pano() { vec3 d = vec3(0.); pDn = vec3(0.); if (gl_VertexID >= pN) return d; mat4 a = getBoneMatrix(60.), b = getBoneMatrix(61.); float qL = dot(b[1], vec4(1.)) + b[2].x + b[2].y, qR = b[2].z + b[2].w + dot(b[3], vec4(1.)), qs = smoothstep(-.05, .05, position.x); qL = 1. - qR * (1. - qs); qR = 1. - dot(b[1], vec4(1.)) * qs - (b[2].x + b[2].y) * qs;\n for (int s = 0; s < 22; s++) { int j = s < 10 ? (position.x > 0. ? s : s + 10) : s + 10; float w = j < 16 ? a[j / 4][j % 4] : b[(j - 16) / 4][j % 4]; if (s > 9) w *= s < 16 ? qL : qR; if (w < .004) continue; int t = (gl_VertexID * 22 + s) * 2; ivec2 c = ivec2(t % 1024, t / 1024); d += w * texelFetch(pTex, c, 0).xyz; pDn += w * texelFetch(pTex, c + ivec2(1, 0), 0).xyz; }\n mat4 e = getBoneMatrix(62.); if (uv.x > .782 && uv.y < .488) { vec3 r = vec3(abs(position.x), position.yz) - vec3(.175, 1.455, .02); d += e[position.x > 0. ? 0 : 1].xyz * smoothstep(.07, .2, dot(r, vec3(.66, -.75, 0.))) * step(abs(r.x), .22); } else d += e[2].xyz * smoothstep(1.2, .87, position.y); return d; }\n';
  // coxa erguida: a barra encosta por cima do calção em vez de atravessar (cada perna é uma cápsula do quadril ao joelho)
  function coxaGL() {
    var J = D.man.joints[0], v = function (a) { return 'vec3(' + a.map(function (n) { return n.toFixed(4); }).join(',') + ')'; }, sh = measure('shirt', 0).sh, R = [[], [], [], []], a = J[14], b = J[15], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), i, k;
    for (i = 0; i < sh.length; i += 3) { if (sh[i] < 0.02) continue; var x = sh[i] - a[0], y = sh[i + 1] - a[1], z = sh[i + 2] - a[2], t = (x * d[0] + y * d[1] + z * d[2]) / l; k = Math.floor(t / 0.07); if (k >= 0 && k < 4) R[k].push(Math.sqrt(Math.max(0, x * x + y * y + z * z - t * t))); }
    R = R.map(function (e) { e.sort(function (p, q) { return p - q; }); return e.length ? e[Math.floor(e.length * 0.85)] : 0.12; }); coxaGL.R = R;
    return '\n if (gl_VertexID < pN && position.y < 1.16) { mat4 q = getBoneMatrix(0.); for (int i = 0; i < 2; i++) { float g = i == 0 ? 1. : -1.; mat4 m = getBoneMatrix(i == 0 ? 14. : 18.); vec3 a = ' + v(a) + ', b = ' + v(b) + '; a.x *= g; b.x *= g; a = (m * vec4(a, 1.)).xyz; vec3 e = (m * vec4(b, 1.)).xyz - a; float l = length(e); e /= l; float k = smoothstep(.3, .75, dot(e, q[2].xyz)); if (k < .01) continue; vec3 w = transformed - a; float t = dot(w, e); if (t < -.06 || t > .4) continue; vec3 n = w - e * t; vec3 c = normalize(q[2].xyz * .35 + q[1].xyz); c = normalize(c - e * dot(c, e)); float h = dot(n, c); if (h < -.1) continue; float r = mix(' + R[0].toFixed(3) + ', ' + R[2].toFixed(3) + ', clamp(t / .16, 0., 1.)) + .012, f = length(n); if (f >= r) continue; vec3 o = normalize(n + c * (.05 + .1 * (1. - f / r))) * r; transformed = mix(transformed, a + e * t + o, k * smoothstep(-.06, .02, t) * smoothstep(-.1, -.03, h)); } }';
  }
  function panoGL(s, u, depth) { // só em WebGL2 (gl_VertexID)
    s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>' + coxaGL());
    s.uniforms.pTex = u.pTex; s.uniforms.pN = u.pN; s.vertexShader = s.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + PANO_GL).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += ' + (depth ? 'pano()' : 'pDv') + ';');
    if (!depth) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vec3 pDv = pano(); objectNormal += pDn;');
  }
  // pesos das formas: direção do braço no tronco e da coxa no quadril, contra as poses-chave (somam 1 com a de repouso)
  var pg = new Float32Array(12);
  function panoPesos(M, J) {
    var K = window.ASSETS.playerCloth; if (!K || M.length < (CB + 3) * 16) return; K = K.man;
    for (var g = 0; g < 4; g++) {
      var arm = g < 2, sg = g % 2 ? -1 : 1, p = arm ? 48 : 0, b = (arm ? 7 + 4 * (g % 2) : 14 + 4 * (g % 2)) * 16, keys = arm ? K.arm : K.leg, k = arm ? 18 : 30, o = CB * 16 + (arm ? g * 10 : 20 + (g - 2) * 6), x = 0, y = -1, z = 0, r = [0, -1, 0];
      if (arm) { x = Math.abs(J[8][0]) - Math.abs(J[7][0]); y = J[8][1] - J[7][1]; z = J[8][2] - J[7][2]; var l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; r = [x, y, z]; x *= sg; }
      var wx = M[b] * x + M[b + 4] * y + M[b + 8] * z, wy = M[b + 1] * x + M[b + 5] * y + M[b + 9] * z, wz = M[b + 2] * x + M[b + 6] * y + M[b + 10] * z;
      x = (M[p] * wx + M[p + 1] * wy + M[p + 2] * wz) * sg; y = M[p + 4] * wx + M[p + 5] * wy + M[p + 6] * wz; z = M[p + 8] * wx + M[p + 9] * wy + M[p + 10] * wz;
      var t = Math.exp(k * (x * r[0] + y * r[1] + z * r[2] - 1)), i; for (i = 0; i < keys.length; i++) t += pg[i] = Math.exp(k * (x * keys[i][0] + y * keys[i][1] + z * keys[i][2] - 1));
      for (i = 0; i < keys.length; i++) M[o + i] = pg[i] / t;
    }
  }
  // o pano chega um pouco depois do corpo: pesos com atraso, manga e barra com mola
  function panoMola(M, st, dt) {
    if (M.length < (CB + 3) * 16) return; var o = CB * 16, i, j, k = 1 - Math.exp(-dt * 22), b = o + 32; if (!st.w) { st.w = M.slice(o, o + 32); st.p = new Float32Array(9); st.v = new Float32Array(9); st.a = new Float32Array(9); st.ok = false; }
    for (i = 0; i < 32; i++) { var mv = M[o + i], sw = st.w[i]; if (sw !== sw) sw = mv; M[o + i] = st.w[i] = mv === mv ? sw + (mv - sw) * k : sw; }
    for (j = 0; j < 3; j++) { var h = [8, 12, 0][j], q = [112, 176, 0][j], c = [0, 0, 0]; for (i = 0; i < 3; i++) c[i] = GP[h * 3 + i] - (j < 2 ? GP[9 + i] : 0);
      var d = [0, 0, 0]; if (st.ok && dt > 0 && dt < 0.06) for (i = 0; i < 3; i++) d[i] = clamp(-(c[i] - st.a[j * 3 + i]) / dt * (j < 2 ? 0.006 : 0.012), -0.014, 0.014);
      for (i = 0; i < 3; i++) { st.a[j * 3 + i] = c[i]; var n = j * 3 + i, s = Math.min(dt, 0.033); st.v[n] += ((d[i] - st.p[n]) * 260 - st.v[n] * 17) * s; st.p[n] = clamp(st.p[n] + st.v[n] * s, -0.018, 0.018); if (st.p[n] !== st.p[n] || st.v[n] !== st.v[n]) st.p[n] = st.v[n] = 0; }
      for (i = 0; i < 3; i++) M[b + j * 4 + i] = M[q + i * 4] * st.p[j * 3] + M[q + i * 4 + 1] * st.p[j * 3 + 1] + M[q + i * 4 + 2] * st.p[j * 3 + 2]; }
    st.ok = true;
  }
  function hideArm(P, I, J, ps, w) { // o braço por baixo da manga curta não é desenhado
    var A = armAxis(J, 1), o = 0, i, t; for (i = 0; i < w; i++) o += ps[i].i.length;
    function al(v) { return (Math.abs(P[v * 3]) - A.x) * A.dx + (P[v * 3 + 1] - A.y) * A.dy; }
    for (t = o; t < o + ps[w].i.length; t += 3) if (Math.max(al(I[t]), al(I[t + 1]), al(I[t + 2])) < (window.ASSETS.playerCloth ? 0.1 : CUFF - 0.01)) I[t + 1] = I[t + 2] = I[t];
    for (o = 0, i = 0; i < w; i++) o += ps[i].n; for (i = o; i < o + ps[w].n; i++) { var a = al(i), s = P[i * 3] < 0 ? -1 : 1; if (a > CUFF - 0.006) continue; var cx = A.x + A.dx * a, cy = A.y + A.dy * a, f = window.ASSETS.playerCloth ? 0.96 - 0.3 * sm01((CUFF - a) / 0.07) : 0.72; P[i * 3] = s * (cx + (P[i * 3] * s - cx) * f); P[i * 3 + 1] = cy + (P[i * 3 + 1] - cy) * f; P[i * 3 + 2] = A.z + (P[i * 3 + 2] - A.z) * f; }   // e o que entra na manga encolhe
  }
  function hideThigh(P, n) { for (var i = 0; i < n; i++) { var y = P[i * 3 + 1], x = P[i * 3]; if (y > 1.2 && y < 1.47) { var b = 1 - 0.24 * sm01((1.47 - y) / 0.045); P[i * 3] *= b; P[i * 3 + 2] *= b; } /* peito: para dentro da gola */ if (y > 0.54 && y < 1.2) { var c = x < 0 ? -0.135 : 0.135; var e = 1 - 0.5 * sm01((y - 0.555) / 0.07) - 0.48 * sm01((y - 0.615) / 0.03); P[i * 3] = c + (x - c) * e; P[i * 3 + 2] = 0.03 + (P[i * 3 + 2] - 0.03) * e; if (y > 0.61) P[i * 3 + 1] = 0.61 + (y - 0.61) * 0.02; } } }   // a coxa acaba logo acima da boca do calção
  // mapas do pano: apaga o ruído da costura debaixo do braço
  function cleanMap(name, col) { if (shared[name]) return shared[name]; var c = canvas(1024), x = c.getContext('2d'); x.drawImage(D.img[name], 0, 0, 1024, 1024); [[12, 205], [385, 205], [418, 215], [780, 215]].forEach(function (p) { var g = x.createRadialGradient(p[0], p[1], 8, p[0], p[1], 48); g.addColorStop(0, 'rgba(' + col + ',1)'); g.addColorStop(0.55, 'rgba(' + col + ',.85)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.fillRect(p[0] - 48, p[1] - 48, 96, 96); }); return c; }
  function stub(P, I, J, ps, w) { // manga longa: só o fim do antebraço, por dentro do punho, para a mão não ficar solta
    var A = armAxis(J, 1), o = 0, n = 0, i, t; for (i = 0; i < w; i++) { o += ps[i].i.length; n += ps[i].n; }
    function al(x, y) { return (Math.abs(x) - A.x) * A.dx + (y - A.y) * A.dy; }
    var L = al(J[HAND_L][0], J[HAND_L][1]), a = function (v) { return al(P[v * 3], P[v * 3 + 1]); };
    for (t = o; t < o + ps[w].i.length; t += 3) if (Math.min(a(I[t]), a(I[t + 1]), a(I[t + 2])) < L - 0.06) I[t + 1] = I[t + 2] = I[t];
    for (i = n; i < n + ps[w].n; i++) { // e afina para dentro da manga
      var sd = P[i * 3] > 0 ? HAND_L : HAND_R, h = J[sd], e = J[sd - 1], ux = e[0] - h[0], uy = e[1] - h[1], uz = e[2] - h[2], l = Math.sqrt(ux * ux + uy * uy + uz * uz); ux /= l; uy /= l; uz /= l;
      var d = (P[i * 3] - h[0]) * ux + (P[i * 3 + 1] - h[1]) * uy + (P[i * 3 + 2] - h[2]) * uz, f = 1 - 0.32 * sm01((d - 0.012) / 0.03); P[i * 3] = h[0] + ux * d + (P[i * 3] - h[0] - ux * d) * f; P[i * 3 + 1] = h[1] + uy * d + (P[i * 3 + 1] - h[1] - uy * d) * f; P[i * 3 + 2] = h[2] + uz * d + (P[i * 3 + 2] - h[2] - uz * d) * f;
    }
  }
  // cachos: cada tufo da malha vira espirais de fio, com tamanho, giro e queda próprios
  function cachos(P, U, S, W, I) {
    var n = P.length / 3, pai = new Int32Array(n), i, k, j, r = rng(77), g = {}, T = [], K = 5, A = 13, R = 3; function acha(x) { while (pai[x] !== x) x = pai[x] = pai[pai[x]]; return x; }
    for (i = 0; i < n; i++) pai[i] = i; var mapa = {}; for (i = 0; i < n; i++) { k = Math.round(P[i * 3] * 5000) + ',' + Math.round(P[i * 3 + 1] * 5000) + ',' + Math.round(P[i * 3 + 2] * 5000); if (mapa[k] == null) mapa[k] = i; else pai[acha(i)] = acha(mapa[k]); }
    for (i = 0; i < I.length; i += 3) { pai[acha(I[i])] = acha(I[i + 1]); pai[acha(I[i + 1])] = acha(I[i + 2]); }
    for (i = 0; i < n; i++) { k = acha(i); (g[k] || (g[k] = [])).push(i); } var cx = 0, cy = 0, cz = 0; for (i = 0; i < n; i++) { cx += P[i * 3] / n; cy += P[i * 3 + 1] / n; cz += P[i * 3 + 2] / n; } cy -= 0.055;
    Object.keys(g).forEach(function (q) { var L = g[q], x = 0, y = 0, z = 0; if (L.length < 5) return; L.forEach(function (v) { x += P[v * 3]; y += P[v * 3 + 1]; z += P[v * 3 + 2]; }); T.push([x / L.length, y / L.length, z / L.length, L[0]]); });
    var m = T.length * K * A * R, o = { n: m, P: new Float32Array(m * 3), N: new Int8Array(m * 3), U: new Uint16Array(m * 2), S: new Uint8Array(m * 4), W: new Uint8Array(m * 4), I: new Uint16Array(T.length * K * (A - 1) * R * 6) }, v = 0, t = 0;
    T.forEach(function (c) { for (k = 0; k < K; k++) {
      var d = new THREE.Vector3(c[0] - cx, c[1] - cy, c[2] - cz).normalize(), e = (d.x += (r() - 0.5) * 0.9, d.y += (r() - 0.5) * 0.7, d.z += (r() - 0.5) * 0.9, d.normalize(), new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5)).cross(d).normalize(), f = new THREE.Vector3().crossVectors(d, e), of = 0.0135 * Math.sqrt(r()), oa = r() * 6.283, raio = 0.0046 + r() * 0.0026, volta = (r() < 0.5 ? -1 : 1) * (1.5 + r() * 0.8) * 6.283, alt = 0.017 + r() * 0.011, fase = r() * 6.283, base = v, H = [];
      for (i = 0; i < A; i++) { var u = i / (A - 1), w = fase + u * volta, rr = raio * (0.55 + 0.6 * Math.sin(u * 2.7)), a = of * Math.cos(oa) + rr * Math.cos(w), b = of * Math.sin(oa) + rr * Math.sin(w), h = -0.013 + alt * u, dr = -0.010 * u * u; H.push(new THREE.Vector3(c[0] + e.x * a + f.x * b + d.x * h, c[1] + e.y * a + f.y * b + d.y * h + dr, c[2] + e.z * a + f.z * b + d.z * h)); }
      for (i = 0; i < A; i++) { var tg = new THREE.Vector3().subVectors(H[Math.min(A - 1, i + 1)], H[Math.max(0, i - 1)]).normalize(), p1 = new THREE.Vector3().crossVectors(tg, d).normalize(), p2 = new THREE.Vector3().crossVectors(tg, p1), gr = 0.0023 * (i === A - 1 ? 0.35 : 1);
        for (j = 0; j < R; j++) { var an = j * 6.283 / R, nx = p1.x * Math.cos(an) + p2.x * Math.sin(an), ny = p1.y * Math.cos(an) + p2.y * Math.sin(an), nz = p1.z * Math.cos(an) + p2.z * Math.sin(an); o.P[v * 3] = H[i].x + nx * gr; o.P[v * 3 + 1] = H[i].y + ny * gr; o.P[v * 3 + 2] = H[i].z + nz * gr;
          var q = [nx + d.x * 0.7, ny + d.y * 0.7, nz + d.z * 0.7], l = 127 / Math.hypot(q[0], q[1], q[2]); o.N[v * 3] = q[0] * l; o.N[v * 3 + 1] = q[1] * l; o.N[v * 3 + 2] = q[2] * l; o.U[v * 2] = U[c[3] * 2] + i * 6; o.U[v * 2 + 1] = U[c[3] * 2 + 1] + j * 6; for (var y = 0; y < 4; y++) { o.S[v * 4 + y] = S[c[3] * 4 + y]; o.W[v * 4 + y] = W[c[3] * 4 + y]; } v++; } }
      for (i = 0; i < A - 1; i++) for (j = 0; j < R; j++) { var a0 = base + i * R + j, a1 = base + i * R + (j + 1) % R; o.I[t++] = a0; o.I[t++] = a1; o.I[t++] = a0 + R; o.I[t++] = a1; o.I[t++] = a1 + R; o.I[t++] = a0 + R; }
    } });
    return o;
  }
  function geometry(names, lod, variant) {
    var key = names.join('+') + '|' + lod + '|' + variant; if (geoCache[key]) return geoCache[key];
    var ps = names.map(function (x) { return part(x === 'pulso' ? 'arms' : x, lod, variant); }), nv = 0, ni = 0;
    ps.forEach(function (p) { nv += p.n; ni += p.i.length; });
    var P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), U = new Uint16Array(nv * 2), S = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni), o = 0, oi = 0, q = D.man.q / 32767;
    ps.forEach(function (p) {
      for (var k = 0; k < p.n; k++) { P[(o + k) * 3] = p.p[k * 3] * q; P[(o + k) * 3 + 1] = p.p[k * 3 + 1] * q + 0.9; P[(o + k) * 3 + 2] = p.p[k * 3 + 2] * q; }
      N.set(p.nn, o * 3); U.set(p.uv, o * 2); S.set(p.si, o * 4); W.set(p.sw, o * 4);
      for (k = 0; k < p.i.length; k++) I[oi + k] = p.i[k] + o;
      if (names[ps.indexOf(p)] === 'hands') fingers(P, S, W, o, p.n, lod, variant);
      o += p.n; oi += p.i.length;
    });
    if (names[0] === 'shirt' || names[0] === 'long') fitKit(names, lod, variant, P, N, U, S, W, I, ps);
    if (names[0] === 'core') hideThigh(P, ps[0].n);
    if (names[0] === 'h_curls' && lod === 0) { var cz = cachos(P, U, S, W, I); P = cz.P; N = cz.N; U = cz.U; S = cz.S; W = cz.W; I = cz.I; nv = cz.n; ni = I.length; }
    if (names.indexOf('pulso') > 0) stub(P, I, D.man.joints[variant], ps, names.indexOf('pulso'));
    if (names.indexOf('arms') > 0) hideArm(P, I, D.man.joints[variant], ps, names.indexOf('arms'));
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.75);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.5, 0, -1.5), new THREE.Vector3(1.5, 2.6, 1.5));
    if (names[0] === 'core' && lod === 0 && D.face) g.setIndex(new THREE.BufferAttribute(faceSplit(I, D.man.meshes.core[0].n).rest, 1)); // o rosto vira malha à parte
    return (geoCache[key] = g);
  }

  // ---------- rosto (só no LOD 0): formas de boca, sobrancelha e pálpebra em js/assets/player-face.js ----------
  var faceGeos = {}, faceTri = null;
  function faceMoves() { var f = D.face, mv = new Uint8Array(D.man.meshes.core[0].n); f.sh.forEach(function (s) { var e = f.face[s], ix = new Uint16Array(D.faceBin, e.i, e.n); for (var i = 0; i < e.n; i++) mv[ix[i]] = 1; }); return mv; }
  // separa os triângulos que alguma forma move
  function faceSplit(I, n) {
    var mv = faceTri ? faceTri.mv : faceMoves(), a = [], b = [];
    for (var i = 0; i < I.length; i += 3) { var on = I[i] < n && (mv[I[i]] || mv[I[i + 1]] || mv[I[i + 2]]); (on ? a : b).push(I[i], I[i + 1], I[i + 2]); }
    if (!faceTri) faceTri = { mv: mv, tri: a }; return { rest: new Uint16Array(b) };
  }
  function meshNormals(P, I, grp, n) {
    var A = new Float32Array(n * 3), i, k, a, b, c;
    for (i = 0; i < I.length; i += 3) {
      a = I[i] * 3; b = I[i + 1] * 3; c = I[i + 2] * 3; var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (k = 0; k < 3; k++) { var g = grp[I[i + k]] * 3; A[g] += nx; A[g + 1] += ny; A[g + 2] += nz; }
    }
    var N = new Float32Array(n * 3); for (i = 0; i < n; i++) { g = grp[i] * 3; var l = 1 / (Math.sqrt(A[g] * A[g] + A[g + 1] * A[g + 1] + A[g + 2] * A[g + 2]) || 1); N[i * 3] = A[g] * l; N[i * 3 + 1] = A[g + 1] * l; N[i * 3 + 2] = A[g + 2] * l; } return N;
  }
  // malha com as formas: P repouso, I índices, at(s) -> {ix,d,s} da forma, id = vértice original
  function faceBuild(P, I, forms, variant, map, soft) {
    var n = P.length / 3, grp = new Uint16Array(n), seen = {}, i, eth = D.face.eth[variant]; for (i = 0; i < n; i++) { var k = Math.round(P[i * 3] * 5e3) + ',' + Math.round(P[i * 3 + 1] * 5e3) + ',' + Math.round(P[i * 3 + 2] * 5e3); if (soft && seen[k] != null) grp[i] = seen[k]; else grp[i] = seen[k] = i; }
    var g = new THREE.BufferGeometry(), n0 = meshNormals(P, I, grp, n), mp = [], mn = [];
    D.face.sh.forEach(function (s) {
      var e = forms[s], d = new Float32Array(n * 3), dn = new Float32Array(n * 3);
      if (e) {
        var ix = new Uint16Array(D.faceBin, e.i, e.n), q = e.b === 1 ? new Int8Array(D.faceBin, e.d, e.n * 9) : new Int16Array(D.faceBin, e.d, e.n * 9), u = e.s / (e.b === 1 ? 127 : 32767), Q = new Float32Array(P);
        for (var i = 0; i < e.n; i++) { var v = map ? map[ix[i]] : ix[i]; for (var c = 0; c < 3; c++) { var x = 0; for (var h = 0; h < 3; h++) x += q[(h * e.n + i) * 3 + c] * eth[h]; d[v * 3 + c] = x * u; Q[v * 3 + c] += x * u; } }
        var n1 = meshNormals(Q, I, grp, n); for (i = 0; i < n * 3; i++) dn[i] = n1[i] - n0[i];
        if (map) for (i = 0; i < n; i++) if (map.edge[i]) dn[i * 3] = dn[i * 3 + 1] = dn[i * 3 + 2] = 0; // borda igual à do pescoço
      }
      mp.push(new THREE.BufferAttribute(d, 3)); mn.push(new THREE.BufferAttribute(dn, 3));
    });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n0, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1));
    g.morphAttributes.position = mp; g.morphTargetsRelative = true;
    if (map) g.morphAttributes.normal = mn; else for (i = 0; i < n; i++) { n0[i * 3] *= 0.4; n0[i * 3 + 1] = n0[i * 3 + 1] * 0.2 + 0.35; n0[i * 3 + 2] = 0.85; } // boca: luz quase uniforme, a sombra já está na cor
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.75); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.5, 0, -1.5), new THREE.Vector3(1.5, 2.6, 1.5)); return g;
  }
  function faceGeo(variant) {
    if (faceGeos[variant]) return faceGeos[variant];
    var p = part('core', 0, variant), q = D.man.q / 32767, i, k; if (!faceTri) faceSplit(p.i, p.n);
    var map = new Uint16Array(p.n), src = [], I = faceTri.tri.map(function (v) { if (!map[v]) { src.push(v); map[v] = src.length; } return map[v] - 1; }), n = src.length;
    for (i = 0; i < p.n; i++) if (map[i]) map[i]--; map.edge = src.map(function (v) { return !faceTri.mv[v]; });
    var P = new Float32Array(n * 3), N = new Int8Array(n * 3), U = new Uint16Array(n * 2), S = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
    src.forEach(function (v, i) { for (k = 0; k < 3; k++) { P[i * 3 + k] = p.p[v * 3 + k] * q + (k === 1 ? 0.9 : 0); N[i * 3 + k] = p.nn[v * 3 + k]; } U[i * 2] = p.uv[v * 2]; U[i * 2 + 1] = p.uv[v * 2 + 1]; for (k = 0; k < 4; k++) { S[i * 4 + k] = p.si[v * 4 + k]; W[i * 4 + k] = p.sw[v * 4 + k]; } });
    var g = faceBuild(P, I, D.face.face, variant, map, true); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
    // interior da boca: gengiva, língua e dentes, com a cor no vértice
    var b = D.face.boca, bn = b.n, pp = new Int16Array(D.faceBin, b.p + variant * bn * 6, bn * 3), B = new Float32Array(bn * 3), bs = new Uint8Array(bn * 4), bw = new Uint8Array(bn * 4);
    for (i = 0; i < bn; i++) { for (k = 0; k < 3; k++) B[i * 3 + k] = pp[i * 3 + k] / b.q + b.o[k]; bs[i * 4] = HEAD; bw[i * 4] = 255; }
    var m = faceBuild(B, new Uint16Array(D.faceBin, b.i, b.t * 3), b.m, variant, null, false); m.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(D.faceBin, b.c, bn * 3), 3, true)); m.setAttribute('skinIndex', new THREE.BufferAttribute(bs, 4)); m.setAttribute('skinWeight', new THREE.BufferAttribute(bw, 4, true));
    return (faceGeos[variant] = { face: g, boca: m });
  }
  // Expressão: humor pela ação (ou pedido por fora), fala em sílabas irregulares e piscar sorteado.
  var MOODS = { // aberta, falaA, falaB, sorriso, esforco, triste
    grito: [0.85, 0, 0, 0.35, 0.35, 0], feliz: [0, 0.18, 0, 0.9, 0, 0], triste: [0, 0, 0, 0, 0, 1], esforco: [0, 0.12, 0, 0, 0.9, 0], folego: [0, 0.4, 0, 0, 0.28, 0]
  };
  var ACTMOOD = { vamos: 'grito', bola_vamos: 'grito', taca: 'grito', trofeu_alto: 'feliz', abraco: 'feliz', palmas_alto: 'feliz', maos_cabeca: 'triste', maos_joelho: 'folego', senta_chao: 'triste', reclama: 'grito', celebrate: 'grito', fe_aviao: 'grito', fe_ceu: 'feliz', fe_escudo: 'grito', fe_abraco: 'feliz', fe_vibra: 'grito', fe_soco: 'grito', fe_joelho: 'grito', fe_punho: 'grito', fe_dedo: 'feliz', fe_orelha: 'feliz', fe_chama: 'grito', fe_ombro: 'grito', fe_ombro2: 'feliz', fe_pulinho: 'grito', fe_berco: 'feliz', fe_giro: 'grito', fe_danca: 'feliz', fe_remo: 'feliz', fe_senta: 'feliz', fe_salto: 'grito', fe_ergue: 'grito', gk_chao: 'triste', sad: 'triste', shoot: 'esforco', lob: 'esforco', header: 'esforco', tackle: 'esforco', slide: 'esforco', fall: 'esforco', dive_l: 'esforco', dive_r: 'esforco', save: 'esforco', punch: 'esforco', wave: 'feliz', clap: 'feliz', br_levanta: 'esforco', br_testa: 'esforco', br_empurra: 'grito', br_tranco: 'esforco', br_xinga: 'grito', br_puxa: 'grito', br_reclama: 'grito', ca_gira: 'grito', ca_joga: 'grito', ca_tira: 'grito' };
  var ACTTALK = { talk: 1, sit_talk: 1, ask: 1 };
  function Face() { this.w = [0, 0, 0, 0, 0, 0, 0]; this.talk = null; this.mood = undefined; this.a = this.b = this.sil = 0; this.n = 6; this.bl = 0.5 + Math.random() * 3; this.bt = 9; this.t = Math.random() * 9; }
  Face.prototype.step = function (act, v, dt) {
    var w = this.w, i, mood = this.mood !== undefined ? this.mood : act ? ACTMOOD[act] : v > 6.2 ? 'folego' : null, M = MOODS[mood], talk = this.talk != null ? this.talk : act && ACTTALK[act] ? 1 : 0; this.t += dt;
    // sílabas: a cada 80–170 ms um novo alvo de boca; de vez em quando uma pausa de respiração
    if (talk > 0) { this.sil -= dt; if (this.sil <= 0) { if (--this.n < 0) { this.n = 5 + Math.random() * 9; this.a = this.b = 0; this.sil = 0.22 + Math.random() * 0.2; } else { var r = Math.random(), sh = this.a > 0.45; this.a = r < 0.3 ? 0.1 : sh ? 0.15 + Math.random() * 0.25 : 0.6 + Math.random() * 0.4; this.b = r < 0.3 ? 0.5 + Math.random() * 0.4 : Math.random() * 0.15; this.sil = 0.08 + Math.random() * 0.09; } } } else { this.a = this.b = 0; this.n = 6; }
    var km = 1 - Math.exp(-dt * 9), kt = 1 - Math.exp(-dt * 24), shout = mood === 'grito' ? 0.72 + 0.28 * Math.sin(this.t * 5.2) * Math.sin(this.t * 1.7) : 1;
    for (i = 0; i < 6; i++) { var g = M ? M[i] * (i === 0 ? shout : 1) : 0; if (i === 1) g = Math.max(g, this.a * talk); if (i === 2) g = Math.max(g, this.b * talk); w[i] += (g - w[i]) * (talk && (i === 1 || i === 2) ? kt : km); if (w[i] < 0.002) w[i] = 0; }
    this.bl -= dt; if (this.bl <= 0) { this.bt = 0; this.bl = Math.random() < 0.16 ? 0.28 : 1.6 + Math.random() * Math.random() * 6; }
    this.bt += dt; var b = this.bt < 0.06 ? this.bt / 0.06 : this.bt < 0.09 ? 1 : this.bt < 0.2 ? 1 - (this.bt - 0.09) / 0.11 : 0; w[6] = b * (1 - 0.17 * w[3] - 0.3 * w[4] - 0.13 * w[5]);
  };

  // ---------- mãos ----------
  // A malha tem dedos mas o esqueleto não: cada mão ganha 15 ossos auxiliares (5 dedos x 3 juntas) presos ao osso da mão.
  // HMAP: por vértice de 'hands' (LOD 0, 1 e 2), dedo (0 polegar .. 4 mínimo) e distância além da raiz do dedo.
  var FB = 30, HMAP = [
    '1Z1e1d1b1e1g1b1h1g1Y1X1V1d1b1a1a1X1d1i1i1k1j1i1h1j1g1Y1a1Y1T1T1T1j1l1k1j1h1d1h1S1X1T1S1Z1V1U1f1X1Z1S1Z1Z1S1T1a1X1j1e1e1Z1k1f1T1X1Y1d1b1a1k1l1k1i1l2i2h2i2U2X2U2f2b2c2i2k2k2k2g2i2j2j2j2l2m2m2k2l2e2S2U2R2l2m2i2f2j2f2g2h2k2k2X2a2U2X2a2U2b2U2d2c2Y2b2b2X2f2Y2U2X2c2Y2d2e2f2g2k2l2V2e2X2Z2T2m2m4R4V4S3g3c3f3Z3e3a2S3T3T3a3e3e2T3T2S3i3i3f3i3i3i3f3j3k3k3g3V3Z3U3Y3V3b2R3b3b3b2R3i3b3d3Q2P4T3c3c3d3h3e3h3f3Y3S3c4T3V3j3V3c3j3k3i3j3f3f3f4b4a4b4U4T4Y4T4S4Y4c4e4f4Y4Z4b4b4c4Z4g4f4d4g4g4e4g4e4Z4Y4Y4f4g4h4g4f4U4Z4Y4a4c4d4a4Y4b4V4U4Y4U4Y4c4b4e4g4g4h4b4c4U4c4h4g4h4h4e0Z0b0d0c0d0f0c0b0a0f0g0e0c0d0f0d0d0f0a0f0b0a0c0V0Y0U0Z0U0a0Z0f0d0g0h0a0Z0V0b0c0f0d0g0h0g0g2S2d3a4V4U1i1c1d1k1f2Z2d2a2c2e2f2j3d3Y3h2Q4S4S4S4T1R2R2Q2S2R4T2O4R4T4R4P4S4Q2O0O1Q2R2K0L2N2I2N2Q4N2O4M4Q4P1K1R1T1R1V2T4T2S4V3R4R2O4P1S2T0A0A0A0R0S0T0U0U0Y0Q0Q0Q0Q0U0S0T0S0S0M0M0N0N0Q0P0R0S0L0O0P0H0K4H0C0J0D0J4D4J4G4K2U4L4P4G4G0S0Q0O0N0I0C4A4A0B0A1A4A0A4C4A4F4A2Q1Q1Q1Q1P1Q1N1N1Q4Q1S4F4A4E0F4L4A4A4A0A0A0A0B0B0F4F4D4G0F0C0C0F0I0K4Q4P0Q0A0A0A0A0A0A0A0A0A0A0A0A1b1a1a1b1Z1e1Z1d1e1g1h1g1Z1d1X1Y1a1j1i1i1i1k1j1k1g1a1Y1Y1T1T1T1l1j1k1h1d1d1f1h1X1S1T1S1X1Z1S1T1S1Z1b1U1X1d1h1e1e1Z1k1j1f1T1X1Y1d1b1a1l1k1i1l1d2X2U2T2i2h2f2X2U2U2f2b2g2h2k2j2k2i2k2g2k2i2j2j2l2l2k2e2U2S2R2m2l2k2l2m2i2f2f2g2f2X2a2U2U2a2b2c2d2U2c2Y2b2Y2c2i2a2d2a2Y2X2V2d2b2e2j2m2Z2X2T2l2e2Z2R2R2T4R4V4S3Z3e3a3T2S3T4T4S3a3e3b3T2S3i3f3i3i3f3f3i3i3h3i3j3k3j3k3g3g3Z3V3U3i3k3e3Y3a3b2P3b3b3c3d3b3Q4T3S3d3a3h3f3f3Y3c4T3c3c3V3j3V3k3k3j3j3c3e3f4b4a4a4e4c4c4f4f4g4d4g4g4g4e4Y4Z4Y4h4g4g4g4f4h4e4f4Z4Y4Y4Z4a4c4b4d4Y4Y4b4Y4b4Y4V4U4Y4c4b4Z4b4g4e4h4c4b4U4U4c4g4h4h0a0Z0U0c0b0d0d0c0f0b0c0a0f0g0h0g0f0c0e0d0f0f0g0d0d0f0a0b0Y0U0a0U0d0d0a0Z0f0c0g0g0h0g0b0Z1j2S2d2m4U4V4T4T1i1c1V1f2e2j2c2f2a3h3d3Y3f4e4U2Q4S4T1R4S4U2R2S2S2R1R4S4P4T4R2O2N4Q1Q2O4P4R4R4Q0O0L2K2N2I2Q2O4N4M4Q4P1K0B0F1A1Q2Q1R1T2U4V3R4T2O4P1S1V1V4S2R4L0A0A0A0T0U0Y0V0Q0S0Q0Q0R0U0Q0S0T0V0S0M0M0N0P0S0N0R0S0O0L0P0K0H4H0J0D0C4J4G4K1T2T1Q4G4G4C4P0S0Q0O0N4L4F4E0I0F0A4A0A4A4F4A1Q1P4Q1S1N4F4A0J4A4A4E0A4A0A0A0B0B4F4D0C0C0F0F0I1N0Q0K0A0A0A0A0A0A0A0A0A0A1d2X2U2k2l2l2a2a3a3i3j3j3k3k0g1e1T4F4A4E0A0A0A4A1X2U2X2k2l2k2X2m3i3j3V0Z1e1k2Q0Q0C4D4A4A1Q1Q4A4G0A0A0A4A0A0A',
    '1d1e1a1j1i1g1k1d1h1d1Q1Z1Q1a2U1i1k2j2k2i2c2U2Y3R2e2k2m2e2a2e2k2m2S2b2m2m3b3g3d3d3k3h3j2R3b3e3j3Y3c3j3V3c4T3Y4T4Q4b4e4e4c4Z4S4g4a4Y4e4g4h4V0c0b0g0c0e0a0U0f0g0g0V2S4V4S4c1d1e4a4H0O4C2R1Q1X1R4Q0M0U0P0T0Q0P4A0C2U0T0A0F0A4A0Q4K0Q4A4A0A0A0C1e1j1k1i1g1Q1d1Z1a1i1h1k2e2b2j2k2m2k2i2c2Y2U3R2k2e2m2U2R2S2a2e2k2m2e2a2S2b3Y4V4Q4T3k3d3h3e3j3j3j3c4T3V3k3c4e4b4e4g4h4a4c4Y4Z4g4e0b0c0g0c0e0g0g0f0g0V0c0c1a3b3b2R4S4c1d1d2U1a1R3b4c4a1Q4H0O4C1X1Q0T0a0M0P0U0P0T0C0Q0F0A4Q0Q0A4A4S4V4K4A4A4K0A0A0C0A0A0A0A1a2b2e2k2U2a4T3k4c0c0g0c2U3b0A0V4A4A4K0A4A0A0A0A0A1d2U2m3d3g3Y4T0U1e0A0V4A2U0Q4A4A0A4A',
    '1k0Q1b1Y2m2X2Y3V3i2X3i3V2X4A0Q4b0g0J0Q0A4A1Y4b0Q1k1b2m1Y2X4Y4b4h0g0Q0Q3i2Y2X4A2X4A3V0J4A0Q0A1k1Y2Y2m0g0Q4A1Y1k2m2Y3V3i4h0g1Y'], HL = [0.043, 0.059, 0.064, 0.056, 0.044];
  // formas: [raiz, meio, ponta] em graus dobrados a partir da mão reta, por dedo (indicador..mínimo); ab = quanto sobra do leque; pol = direção do polegar (lado, comprimento, palma) e dobra
  var SHAPES = {
    relaxada: { d: [[18, 24, 10], [24, 28, 12], [28, 31, 13], [31, 32, 13]], ab: 0.3, pol: [0.36, 0.86, 0.36, 14] },
    solta: { d: [[36, 50, 22], [42, 54, 24], [47, 57, 25], [52, 56, 24]], ab: 0.2, pol: [0.14, 0.84, 0.52, 22] },   // trote: punho frouxo
    semi: { d: [[46, 72, 38], [52, 76, 40], [58, 78, 40], [78, 70, 30]], ab: 0.1, pol: [-0.05, 0.78, 0.62, 28] },
    punho: { d: [[88, 112, 74], [92, 110, 74], [97, 108, 72], [112, 100, 60]], ab: 0, pol: [-0.5, 0.6, 0.62, 44] },
    aberta: { d: [[3, 8, 4], [4, 9, 4], [5, 10, 5], [6, 10, 5]], ab: 0.8, pol: [0.72, 0.62, 0.30, 4] },
    bola: { d: [[10, 20, 16], [11, 21, 16], [13, 21, 16], [16, 20, 15]], ab: 0.95, pol: [0.8, 0.5, 0.42, 12] },   // cenas: palma na bola
    base: { d: [[34, 40, 22], [34, 40, 22], [36, 40, 22], [40, 38, 20]], ab: 0.9, pol: [0.85, 0.3, 0.5, 26] },   // cenas: palma aberta com os dedos subindo em volta da base
    dedo: { d: [[4, 8, 4], [92, 110, 74], [97, 108, 72], [112, 100, 60]], ab: 0, pol: [-0.5, 0.6, 0.62, 44] }
  }, SHN = Object.keys(SHAPES), handCache = {};
  function hs(ch) { return (ch - (ch > 96 ? 71 : 65)) * 0.004 - 0.09; }
  function hands(V) { // juntas e matrizes relativas de cada forma, no espaço do modelo em repouso
    if (handCache[V]) return handCache[V];
    var p = part('hands', 0, V), J = D.man.joints[V], q = D.man.q / 32767, H = { rel: {}, jt: [] }, v3 = function (a) { return new THREE.Vector3(a[0], a[1], a[2]); }, sd, f, k, i;
    function mean(sd, f, a, b) { var c = new THREE.Vector3(), n = 0; for (var k = 0; k < p.n; k++) { if ((p.p[k * 3] > 0) !== (sd === 0) || HMAP[0].charCodeAt(k * 2) - 48 !== f) continue; var s = hs(HMAP[0].charCodeAt(k * 2 + 1)); if (s < a || s > b) continue; c.x += p.p[k * 3] * q; c.y += p.p[k * 3 + 1] * q + 0.9; c.z += p.p[k * 3 + 2] * q; n++; } return c.multiplyScalar(1 / (n || 1)); }
    // a média dos vértices erra o centro de lado e os dedos saíam em leque: o lado de cada junta vem da reta que passa pelo dedo inteiro
    function alinha(sd, f, B, X, Y, N) {
      var n = 0, a = 0, b = 0, c = 0, d = 0, L = HL[f]; for (var k = 0; k < p.n; k++) { if ((p.p[k * 3] > 0) !== (sd === 0) || HMAP[0].charCodeAt(k * 2) - 48 !== f) continue; var s = hs(HMAP[0].charCodeAt(k * 2 + 1)); if (s < -0.01) continue; var x = p.p[k * 3] * q * X.x + (p.p[k * 3 + 1] * q + 0.9) * X.y + p.p[k * 3 + 2] * q * X.z; n++; a += s; b += x; c += s * s; d += s * x; }
      var g = (n * d - a * b) / (n * c - a * a), h = (b - g * a) / n; B[0].addScaledVector(Y, -0.018).addScaledVector(N, -0.006); [-0.02, L * 0.32, L * 0.67, L * 0.95].forEach(function (s, i) { B[i].addScaledVector(X, h + g * s - B[i].dot(X)); });
    }
    SHN.forEach(function (n) { H.rel[n] = new Float32Array(FB * 12); });
    for (sd = 0; sd < 2; sd++) {
      var W = v3(J[sd ? HAND_R : HAND_L]), Fg = [];
      for (f = 0; f < 5; f++) { var L = HL[f], r = mean(sd, f, -0.007, 0.007), p2 = mean(sd, f, L * (f ? 0.22 : 0.3), L * (f ? 0.42 : 0.55)), p3 = mean(sd, f, L * 0.58, L * 0.76), tp = mean(sd, f, L * 0.88, 1), m = r.clone().addScaledVector(p2.clone().sub(r).normalize(), f ? 0 : -0.034); Fg.push(f ? [m, p2, p3, tp] : [m, r, p2, tp]); }
      var Y = Fg[2][0].clone().sub(W).normalize(), X = Fg[1][0].clone().sub(Fg[4][0]), N; X.addScaledVector(Y, -X.dot(Y)).normalize(); N = new THREE.Vector3().crossVectors(X, Y); if (N.dot(Fg[2][3].clone().sub(Fg[2][0])) < 0) N.negate(); // X para o polegar, N para a palma
      (H.eixo = H.eixo || [])[sd] = [Y.clone(), N.clone()];
      for (f = 1; f < 5; f++) alinha(sd, f, Fg[f], X, Y, N);
      for (var n = 0; n < SHN.length; n++) {
        var sh = SHAPES[SHN[n]], out = H.rel[SHN[n]];
        for (f = 0; f < 5; f++) {
          var B = Fg[f], acc = new THREE.Matrix4(), Ax, dirs = [0, 1, 2].map(function (i) { return B[i + 1].clone().sub(B[i]).normalize(); });
          for (i = 0; i < 3; i++) {
            var Q = new THREE.Quaternion(), t;
            if (f) {
              if (i === 0) { t = -[0, 0.001, 0.005, 0.012][f - 1] * Math.min(1, sh.d[f - 1][0] / 90); acc.makeTranslation(N.x * t, N.y * t, N.z * t); // fechando, o mínimo e o anelar recolhem
                // raiz: fecha o leque e dobra num eixo que converge para o meio da palma
                var sg = new THREE.Vector3().crossVectors(Y, N).dot(X) < 0 ? -1 : 1, tilt = [-0.06, 0.02, 0.14, 0.3][f - 1] * Math.min(1, sh.d[f - 1][0] / 60), d0 = dirs[0].clone();
                Ax = X.clone().multiplyScalar(sg * Math.cos(tilt)).addScaledVector(Y, sg * Math.sin(tilt));
                t = new THREE.Quaternion().setFromAxisAngle(N, sg * Math.atan2(d0.dot(X), d0.dot(Y)) * (1 - sh.ab)); d0.applyQuaternion(t);
                Q.setFromAxisAngle(Ax, sh.d[f - 1][0] / 57.3 - Math.atan2(d0.dot(N), d0.dot(Y))).multiply(t); Ax.applyQuaternion(Q.clone().invert());
              } else { var rest = Math.atan2(new THREE.Vector3().crossVectors(dirs[i - 1], dirs[i]).dot(Ax), dirs[i - 1].dot(dirs[i])); Q.setFromAxisAngle(Ax, sh.d[f - 1][i] / 57.3 - rest); }
            } else if (i === 0) { t = X.clone().multiplyScalar(sh.pol[0]).addScaledVector(Y, sh.pol[1]).addScaledVector(N, sh.pol[2]).normalize(); Q.setFromUnitVectors(dirs[0].clone().add(dirs[1]).normalize(), t); }
            else Q.setFromAxisAngle(new THREE.Vector3().crossVectors(dirs[0], Y.clone().addScaledVector(X, -0.8)).normalize(), sh.pol[3] / 57.3 * (i === 1 ? 0.5 : 1));
            acc.multiply(new THREE.Matrix4().makeTranslation(B[i].x, B[i].y, B[i].z)).multiply(new THREE.Matrix4().makeRotationFromQuaternion(Q)).multiply(new THREE.Matrix4().makeTranslation(-B[i].x, -B[i].y, -B[i].z));
            var e = acc.elements, o = (sd * 15 + f * 3 + i) * 12; for (k = 0; k < 4; k++) { out[o + k * 3] = e[k * 4]; out[o + k * 3 + 1] = e[k * 4 + 1]; out[o + k * 3 + 2] = e[k * 4 + 2]; }
          }
        }
      }
    }
    return (handCache[V] = H);
  }
  function fingers(P, S, W, o, n, lod, V) { // troca o peso da mão pelos ossos dos dedos; no LOD longe a mão relaxada já vai pronta na malha
    var H = lod > 1 ? hands(V).rel.relaxada : null;
    for (var k = 0; k < n; k++) {
      var f = HMAP[lod].charCodeAt(k * 2) - 48, s = hs(HMAP[lod].charCodeAt(k * 2 + 1)), L = HL[f], sd = P[(o + k) * 3] > 0 ? 0 : 1, hb = sd ? HAND_R : HAND_L, b = NB + sd * 15 + f * 3, c = (o + k) * 4;
      var a1 = f ? sm01((s + 0.032) / 0.026) : sm01((s + 0.052) / 0.036), a2 = f ? sm01((s - L * 0.32) / 0.02 + 0.5) : sm01(s / 0.018 + 0.5), a3 = sm01((s - L * (f ? 0.67 : 0.42)) / 0.013 + 0.5), w = [1 - a1, a1 * (1 - a2), a1 * a2 * (1 - a3), a1 * a2 * a3];
      if (H) { var x = P[(o + k) * 3], y = P[(o + k) * 3 + 1], z = P[(o + k) * 3 + 2], r = [x * w[0], y * w[0], z * w[0]]; for (var i = 1; i < 4; i++) for (var j = 0, q = (b - NB + i - 1) * 12; j < 3; j++) r[j] += w[i] * (H[q + j] * x + H[q + 3 + j] * y + H[q + 6 + j] * z + H[q + 9 + j]); P.set(r, (o + k) * 3); continue; }
      if (a1 < 0.02) continue; // pulso: continua com os pesos originais, iguais aos do antebraço (sem fresta)
      var tot = 0; for (i = 0; i < 4; i++) { S[c + i] = i ? b + i - 1 : hb; W[c + i] = Math.round(w[i] * 255); tot += W[c + i]; } W[c + (a1 > 0.5 ? 1 : 0)] += 255 - tot;
    }
  }
  // qual forma a ação pede
  function handShape(act, tr, v, back) {
    if (act) { if (act === 'fe_soco' || act === 'fe_vibra' || act === 'fe_punho' || act === 'fe_salto' || act === 'fe_remo' || act === 'fe_giro' || act === 'gk_chao') return 'punho'; if (act === 'fe_dedo') return 'dedo'; if (act === 'fe_ombro' || act === 'fe_ombro2') return 'relaxada'; if (/^(fe_|celebrate|control|peito|coxa|dom|slide|fall|header|throwin|hold|clap|wave|pickup|cata|place|bate|palmas|maos|reclama|vamos|bola_)/.test(act)) return 'aberta'; if (act !== 'pass' && act !== 'shoot' && act !== 'lob' && act !== 'tackle') return 'relaxada'; }
    return tr === 'burst' || (v > 6.2 && !back) ? 'semi' : tr === 'brake' ? 'relaxada' : v > 2.6 && !back ? 'solta' : 'relaxada';
  }
  function poseHands(M, h, V, want, dt) { // escreve as matrizes dos dedos: osso da mão x forma (mistura curta entre formas)
    var R = hands(V).rel, i, j, k, n, A, w; if (h.want !== want) { h.from = h.want ? new Float32Array(h.cur) : null; h.want = want; h.t = 0; }
    if (h.t < 1) { h.t = h.from ? Math.min(1, h.t + dt / 0.22) : 1; w = sm01(h.t); A = R[want]; if (!h.cur) h.cur = new Float32Array(FB * 12); for (i = 0; i < FB * 12; i++) h.cur[i] = h.from ? h.from[i] + (A[i] - h.from[i]) * w : A[i]; }
    A = h.cur;
    for (i = 0; i < FB; i++) { n = (i < 15 ? HAND_L : HAND_R) * 16; k = (NB + i) * 16; for (j = 0; j < 4; j++) { var x = A[i * 12 + j * 3], y = A[i * 12 + j * 3 + 1], z = A[i * 12 + j * 3 + 2], q = k + j * 4, t = j === 3 ? 1 : 0; M[q] = M[n] * x + M[n + 4] * y + M[n + 8] * z + M[n + 12] * t; M[q + 1] = M[n + 1] * x + M[n + 5] * y + M[n + 9] * z + M[n + 13] * t; M[q + 2] = M[n + 2] * x + M[n + 6] * y + M[n + 10] * z + M[n + 14] * t; M[q + 3] = t; } }
  }

  // ---------- texturas ----------
  function tex(c, srgb) {
    var t = new THREE.CanvasTexture(c); t.flipY = false; t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  }
  function imgTex(name, srgb) { if (!shared[name]) { shared[name] = tex(name === 'h_short04' ? semTiras(D.img[name]) : D.img[name], srgb); shared[name].needsUpdate = true; } return shared[name]; }
  function semTiras(im) { // penteado para trás: mechas soltas viravam um risco na testa
    var c = canvas(im.width), x = c.getContext('2d'), w = im.width; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(0, w);
    [0, .625, .03, .617, .175, .604, .24, .587, .31, .56, .407, .507, .47, .437, .497, .38, .525, .432, .59, .502, .68, .56, .76, .592, .95, .627, 1, .63].forEach(function (v, i, a) { if (i % 2 === 0) x.lineTo(v * w, a[i + 1] * w); }); x.lineTo(w, w); x.fill(); return c;
  }
  /* O iPad tem um teto de memória para canvas e apaga o que passa dele (uniforme preto, jogo fechando): depois que a placa de vídeo
     recebe a textura, o canvas é esvaziado. refaz() pinta de novo se o contexto 3D se perder. */
  function solta(t, pinta) {
    t.onUpdate = function () { t.onUpdate = null; t.image.width = t.image.height = 1; };
    t.userData.refaz = function () { t.image = pinta(); t.needsUpdate = true; solta(t, pinta); }; return t;
  }
  var rasc = null;                                                    // um rascunho só, usado e descartado na hora
  function tinted(name, color, w, h) { // máscara (alfa) pintada com uma cor
    var c = rasc || (rasc = canvas(8)), x; c.width = w; c.height = h; x = c.getContext('2d'); x.drawImage(D.img[name], 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h); return c;
  }
  function skinTexture(L, size, fixa) {
    var hd = HAIR[L.hair], key = [L.skin, L.hair, L.hairColor, L.beard, L.brow, L.tattoo ? L.tattoo + '/' + L.seed : 0, L.under ? L.under + L.underCol : 0, L.calca || 0, size, fixa ? 1 : 0].join('|'), e = skinCache[key];
    if (e && e.tex.image.width > 1) { e.n++; return e; }      // já esvaziada: outro contexto 3D receberia uma textura preta, então pinta de novo
    var k = size / 1024, c = canvas(size), x = c.getContext('2d'), s = SKINS[L.skin], hc = HAIRCOL[L.hairColor], HW = Math.round(560 * k);
    x.drawImage(D.img[s.tex], 0, 0, size, size);
    if (s.tint !== '#ffffff') { x.globalCompositeOperation = 'multiply'; x.fillStyle = s.tint; x.fillRect(0, 0, size, size); }
    if (s.lift) { x.globalCompositeOperation = 'screen'; x.fillStyle = L.skin > 3 ? 'rgba(190,120,80,' + s.lift + ')' : 'rgba(255,225,210,' + s.lift + ')'; x.fillRect(0, 0, size, size); }
    x.globalCompositeOperation = 'source-over';
    var dark = shade(hc, L.hairColor > 5 ? 0.8 : L.hairColor > 2 ? 0.62 : 0.85);
    if (hd.corn) { x.drawImage(tinted('corn', dark, HW, size), 0, 0); }
    else { x.globalAlpha = hd.scalp; x.drawImage(tinted('scalp', dark, HW, size), 0, 0); if (hd.scalp > 0.6) { x.globalAlpha = hd.mesh ? 0.9 : 0.45; x.drawImage(tinted('scalp', dark, HW, size), 0, 0); } x.globalAlpha = 1; }
    if (L.beard === 3) { x.globalAlpha = 0.75; x.drawImage(tinted('beard1', shade(dark, 0.9), HW, size), 0, 0); x.globalAlpha = 1; }   // por baixo da barba cheia: fecha a falha sobre o lábio
    if (L.beard) { x.globalAlpha = [0, 0.5, 0.8, 0.85, 0.85, 0.85, 0.85][L.beard]; x.drawImage(tinted('beard' + L.beard, shade(dark, 0.9), HW, size), 0, 0); x.globalAlpha = 1; }
    if (L.beard > 1 && L.beard < 5) { // bigode: fios até a borda do lábio
      var rb = rng(L.seed + 7), nb = [0, 0, 420, 520, 520][L.beard]; x.save(); x.scale(k, k); x.strokeStyle = shade(dark, 0.9); x.lineWidth = 1.1;
      for (var fi = 0; fi < nb; fi++) { var fy = (rb() + rb() - 1) * 40, fa = Math.abs(fy) / 40, fx = 374 + 7 * fa * fa + rb() * (27 - 9 * fa); x.globalAlpha = 0.25 + 0.4 * rb(); x.beginPath(); x.moveTo(fx, 512 + fy); x.lineTo(fx + 5 + rb() * 3, 512 + fy * 1.07 + rb() * 2 - 1); x.stroke(); }
      x.restore();
    }
    var b = D.man.BROW, bn = ['brow001', 'brow008', 'brow010', 'brow012'][L.brow]; x.globalAlpha = 0.95;
    var bw = Math.max(1, Math.round(b[2] * k)), bh = Math.max(1, Math.round(b[3] * k)); x.drawImage(tinted(bn, shade(hc, 0.75), bw, bh), b[0] * k, b[1] * k, bw, bh); x.globalAlpha = 1;
    var ey = D.man.EY; x.drawImage(D.img[s.tex], ey[0], ey[1], ey[2], ey[3], ey[0] * k, ey[1] * k, ey[2] * k, ey[3] * k);
    var lg = x.getImageData(Math.round(700 * k), Math.round(650 * k), Math.max(2, Math.round(180 * k)), Math.max(2, Math.round(30 * k))).data, lr = 0, lgG = 0, lb = 0, ln = lg.length / 4; for (var li = 0; li < lg.length; li += 4) { lr += lg[li]; lgG += lg[li + 1]; lb += lg[li + 2]; }
    paintExtras(x, k, L); if (L.calca) pintaCalca(x, size, L.calca);
    e = { key: key, tex: tex(c, true), n: 1, leg: 'rgb(' + Math.min(255, Math.round(lr / ln * 1.05)) + ',' + Math.min(255, Math.round(lgG / ln * 1.05)) + ',' + Math.min(255, Math.round(lb / ln * 1.05)) + ')' }; skinCache[key] = e;
    if (!fixa) solta(e.tex, function () { var atual = skinCache[key]; delete skinCache[key]; var n = skinTexture(L, size), im = n.tex.image; n.tex.onUpdate = null; skinCache[key] = atual || e; return im; }); return e;
  }
  // agasalho da comissão técnica: a perna (abaixo do calção) na cor da calça
  function pintaCalca(x, size, cor) {
    var c = part('core', 0, 0), i, j, m = D.man.q / 32767, s = size / 65535; x.fillStyle = x.strokeStyle = cor; x.lineWidth = 3;
    for (i = 0; i < c.i.length; i += 3) { var ok = true; for (j = 0; j < 3; j++) if (c.p[c.i[i + j] * 3 + 1] * m + 0.9 > 0.8 || Math.abs(c.p[c.i[i + j] * 3] * m) > 0.4) ok = false; if (!ok) continue; x.beginPath(); for (j = 0; j < 3; j++) x.lineTo(c.uv[c.i[i + j] * 2] * s, c.uv[c.i[i + j] * 2 + 1] * s); x.closePath(); x.fill(); x.stroke(); }
  }
  // pintura no atlas da pele: segunda pele no braço e na coxa, tatuagem
  var UNDER = [null, '#f2f3f4', '#15171b', null];
  function paintExtras(x, k, L) {
    x.save(); x.scale(k, k); var i, j;
    if (L.tattoo) {
      x.save(); x.beginPath(); x.rect(568, 0, 456, 300); x.clip(); x.globalCompositeOperation = 'multiply'; x.strokeStyle = x.fillStyle = 'rgba(28,38,48,.72)'; x.lineJoin = 'round'; var r = rng(L.seed + 91);
      if (L.tattoo === 1) { x.lineWidth = 9; [70, 96].forEach(function (y) { x.beginPath(); x.moveTo(568, y); x.lineTo(1024, y); x.stroke(); }); x.lineWidth = 4; x.beginPath(); for (i = 0; i <= 30; i++) x.lineTo(568 + i * 15.2, i % 2 ? 108 : 122); x.stroke(); }
      else {
        for (j = 0; j < 7; j++) for (i = 0; i < 9; i++) { var cx = 580 + i * 54 + (j % 2) * 26, cy = 14 + j * 42, R = 15 + r() * 9, t = Math.floor(r() * 4), a; x.lineWidth = 3;
          if (t === 0) for (a = 0; a < 3; a++) { x.beginPath(); x.arc(cx, cy, R * (1 - a * 0.3), a, a + 5); x.stroke(); }
          else if (t === 1) for (a = 0; a < 6; a++) { x.beginPath(); x.ellipse(cx + Math.cos(a * 1.047) * R * 0.5, cy + Math.sin(a * 1.047) * R * 0.5, R * 0.5, R * 0.24, a * 1.047, 0, 7); x.stroke(); }
          else if (t === 2) { x.beginPath(); for (a = 0; a < 10; a++) { var q = a % 2 ? R * 0.42 : R, w = a * 0.628 - 1.57; x.lineTo(cx + Math.cos(w) * q, cy + Math.sin(w) * q); } x.closePath(); x.fill(); }
          else { x.beginPath(); x.moveTo(cx - R, cy + R * 0.6); x.quadraticCurveTo(cx - R * 0.2, cy - R * 1.4, cx + R, cy - R * 0.4); x.quadraticCurveTo(cx, cy - R * 0.1, cx - R, cy + R * 0.6); x.fill(); } }
      }
      x.restore();
    }
    if (L.under) { x.fillStyle = L.underCol; if (L.under & 1) x.fillRect(566, 0, 458, 334); if (L.under & 2) x.fillRect(566, 336, 458, 216); }
    x.restore();
  }
  /* Cabeça em alta definição (840 x 1536 só para o rosto e o couro cabeludo). É pintada quando o jogador chega perto, uma por vez, e as
     mais antigas são descartadas: o corpo fica com a textura menor e a memória total diminui. Imagens decodificadas não ficam guardadas. */
  var CAB = [], filaCab = [], pintandoCab = false, MAXCAB = 9, HEADW = 840, HEADH = 1536;
  function camadas(L) {
    var hd = HAIR[L.hair], hc = HAIRCOL[L.hairColor], dark = shade(hc, L.hairColor > 5 ? 0.8 : L.hairColor > 2 ? 0.62 : 0.85), bd = shade(dark, 0.9), l = [];
    if (hd.corn) l.push(['corn', dark, 1]); else { l.push(['scalp', dark, hd.mesh ? hd.scalp * 0.62 : hd.scalp]); if (hd.mesh) l.push(['r_' + hd.mesh.slice(2), shade(dark, 0.9), 0.96]); }
    if (L.beard === 3) l.push(['beard1', bd, 0.55]);
    if (L.beard) l.push(['beard' + L.beard, bd, [0, 0.55, 0.85, 0.9, 0.9, 0.9, 0.85][L.beard]]);
    l.push([['brow001', 'brow008', 'brow010', 'brow012'][L.brow], shade(hc, L.hairColor > 2 && L.hairColor < 5 ? 0.78 : 0.75), L.hairColor > 2 && L.hairColor < 5 ? 0.7 : 0.88]); return l;
  }
  function pintaCab(L, im) {
    var s = SKINS[L.skin], c = canvas(HEADW), x = c.getContext('2d'), t = canvas(HEADW), y = t.getContext('2d'); c.height = t.height = HEADH;
    x.drawImage(im[0], 0, 0, HEADW, HEADH);
    if (s.tint !== '#ffffff') { x.globalCompositeOperation = 'multiply'; x.fillStyle = s.tint; x.fillRect(0, 0, HEADW, HEADH); }
    if (s.lift) { x.globalCompositeOperation = 'screen'; x.fillStyle = L.skin > 3 ? 'rgba(190,120,80,' + s.lift + ')' : 'rgba(255,225,210,' + s.lift + ')'; x.fillRect(0, 0, HEADW, HEADH); }
    x.globalCompositeOperation = 'source-over';
    camadas(L).forEach(function (l, i) {
      y.globalCompositeOperation = 'copy'; if (/^brow/.test(l[0])) y.drawImage(im[i + 1], Math.floor(209 * 1.5) - 9, Math.floor(342 * 1.5) - 9); else y.drawImage(im[i + 1], 0, 0, HEADW, HEADH);
      y.globalCompositeOperation = 'source-in'; if (l[0] !== 'corn') { y.fillStyle = '#777'; y.fillRect(0, 0, HEADW, HEADH); x.globalCompositeOperation = 'saturation'; x.globalAlpha = 0.6; x.drawImage(t, 0, 0); x.globalCompositeOperation = 'source-over'; }      // a pele sob o fio perde cor: sem halo laranja
      y.fillStyle = l[1]; y.fillRect(0, 0, HEADW, HEADH); x.globalAlpha = l[2]; x.drawImage(t, 0, 0); }); x.globalAlpha = 1;
    t.width = t.height = 1; return c;
  }
  function andaCab() {
    if (pintandoCab || !filaCab.length) return; 
    filaCab = filaCab.filter(function (q) { return !q.morto; }); if (!filaCab.length) return; filaCab.sort(function (a, b) { return a.d - b.d; });      // o mais perto da câmera primeiro
    var e = filaCab[0], pr = CAB.filter(function (q) { return q.pronta && !q.fixa; }); if (!e.fixa && pr.length >= MAXCAB) { var v = pr.sort(function (a, b) { return b.d - a.d; })[0]; if (v.d < e.d * 1.4 + 1) return; soltaCab(v); }
    filaCab.shift(); pintandoCab = true; var A = window.ASSETS.playerHead;
    Promise.all([SKINS[e.L.skin].tex].concat(camadas(e.L).map(function (l) { return l[0]; })).map(function (n) { return new Promise(function (ok, ruim) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ruim(new Error('cabeça: ' + n)); }; im.src = A[n]; }); })).then(function (im) {
      if (!e.morto) { var t = tex(pintaCab(e.L, im), true); t.anisotropy = 8; if (!e.fixa) { t.onUpdate = function () { t.onUpdate = null; t.image.width = t.image.height = 1; }; } if (e.u.tHead.value) e.u.tHead.value.dispose(); e.u.tHead.value = t; e.u.uHead.value = 1; e.pronta = true; }
    }).catch(function (x) { console.warn(x.message); }).then(function () { pintandoCab = false; setTimeout(andaCab, 60); });
  }
  function pedeCab(e) { if (!window.ASSETS.playerHead || CAB.indexOf(e) >= 0) return; e.morto = false; CAB.push(e); filaCab.push(e); }
  function soltaCab(e) { var i = CAB.indexOf(e); if (i < 0) return; CAB.splice(i, 1); e.morto = true; e.pronta = false; e.u.uHead.value = 0; if (e.u.tHead.value) { e.u.tHead.value.dispose(); e.u.tHead.value = null; } }
  function olhoTex(n) { var k = 'olho' + n; if (!shared[k]) { var c = canvas(256), t = shared[k] = tex(c, true); c.getContext('2d').fillStyle = '#6b4a33'; c.getContext('2d').fillRect(0, 0, 256, 256); var im = new Image(); im.onload = function () { c.getContext('2d').drawImage(im, 0, 0, 256, 256); t.needsUpdate = true; }; im.src = window.ASSETS.playerHead[k]; } return shared[k]; }
  function releaseSkin(e) { if (--e.n <= 0) { e.tex.dispose(); if (skinCache[e.key] === e) delete skinCache[e.key]; } }

  function drawKitBase(kit, o, size) {
    var c = canvas(size), x = c.getContext('2d'), k = size / 1024; x.scale(k, k);
    var a = kit.shirt || '#ffffff', b = kit.shirt2 || a, pat = kit.pattern || 'solid', i;
    x.fillStyle = a; x.fillRect(0, 0, 1024, 500);
    var trim = trimOf(kit);
    var M0 = measure(o.longa ? 'long' : 'shirt', 0), body = function (f) { return function (px, py, pz, u) { return u > 800 ? -9 : f(across(px, py, pz, u), py, px); }; }; x.fillStyle = b;   // frente e costas: medido na malha, a listra fica reta
    if (pat === 'stripes') for (i = -9; i <= 9; i += 2) band(x, M0, body(function (s) { return s + 1; }), 1 + i * 0.041 - 0.0205, 1 + i * 0.041 + 0.0205);
    if (pat === 'hoops') for (i = 0; i < 7; i++) band(x, M0, body(function (s, y) { return y; }), 1.378 - i * 0.104, 1.43 - i * 0.104);
    if (pat === 'half') band(x, M0, body(function (s) { return s + 1; }), 1, 3);
    if (pat === 'sash') band(x, M0, body(function (s, y, px) { return ((s + 0.2) * 0.58 + (y - 1.47) * 0.39) / 0.7 + 1; }), 0.952, 1.048);
    x.fillStyle = (pat === 'sleeves') ? b : a; x.fillRect(800, 0, 224, 500); if (pat === 'half') { x.fillStyle = b; x.fillRect(800, 0, 224, 250); }
    if (pat === 'hoops') { x.fillStyle = b; var AX = armAxis(D.man.joints[0], 1); for (i = 0; i < (o.longa ? 6 : 2); i++) band(x, M0, function (px, py, pz, u) { return u > 800 ? 1 + (Math.abs(px) - AX.x) * AX.dx + (py - AX.y) * AX.dy : -9; }, 1.034 + i * 0.1, 1.084 + i * 0.1); }      // anéis retos em volta do braço, medidos na malha
    if (pat === 'stripes') { x.fillStyle = b; for (i = 0; i < 4; i++) { x.fillRect(820 + i * 56, 0, 28, 500); } }
    // gola e punhos (máscara medida na malha)
    x.save(); x.beginPath(); x.rect(0, 0, 800, 70); x.clip(); x.drawImage(tinted(o.longa ? 'trimL' : 'trimS', trim, 1024, 1024), 0, 0); x.restore();
    var F = measure(o.longa ? 'long' : 'shirt', 0);
    // costura da barra
    
    // calção
    var sh = kit.shorts || '#ffffff', st = lum(sh) > 0.5 ? (lum(a) < 0.6 ? a : shade(sh, 0.7)) : (lum(a) > 0.25 ? a : '#ffffff');
    x.fillStyle = sh; x.fillRect(0, 500, 720, 400); x.fillStyle = st; x.globalAlpha = 0.9;
    [0, 1].forEach(function (s) { var cx = s ? 530 : 196; x.fillRect(cx - 5, 500, 10, 330); }); x.globalAlpha = 1;
    // meião
    var sk = kit.socks || '#ffffff', s2 = kit.calca ? sk : lum(sk) > 0.5 ? (lum(a) < 0.6 ? a : shade(sk, 0.65)) : (lum(a) > 0.3 ? a : '#ffffff');
    x.fillStyle = sk; x.fillRect(720, 500, 304, 262); x.fillStyle = s2;
    var LW = { P: F.L, U: F.LU, I: F.LI }, st0 = -9, sy = function (px, py, pz, u) { return u > 721 ? py : -9; }; for (i = 0; i < F.LU.length / 2; i++) if (F.LU[i * 2] / 64 > 721 && F.LU[i * 2 + 1] / 64 < 760) st0 = Math.max(st0, F.L[i * 3 + 1]);
    band(x, LW, sy, st0 - 0.05, st0 - 0.034); band(x, LW, sy, st0 - 0.078, st0 - 0.062);      // listras do meião medidas na perna: ficam retas
    x.strokeStyle = 'rgba(0,0,0,.07)'; x.lineWidth = 1; for (i = 0; i < 76; i++) { x.beginPath(); x.moveTo(720 + i * 4, 500); x.lineTo(720 + i * 4, 762); x.stroke(); }
    return c;
  }
  function drawBoots(x, pal) {
    var bx = 720, by = 762, w = 304, h = 262, X = function (u) { return bx + u * w; }, Y = function (v) { return by + v * h; }, i;
    x.save(); x.beginPath(); x.rect(bx, by, w, h); x.clip();
    x.fillStyle = pal[0]; x.fillRect(bx, by, w, h);
    // biqueira texturizada
    x.fillStyle = 'rgba(0,0,0,.08)'; for (i = 0; i < 260; i++) { x.fillRect(X(0.2 + (i % 20) * 0.026), Y(0.68 + Math.floor(i / 20) * 0.02), 3, 2); }
    // faixas laterais (desenho próprio)
    x.fillStyle = pal[1]; [[1, 0], [-1, 0.96]].forEach(function (s) { x.beginPath(); x.moveTo(X(s[1] + s[0] * 0.10), Y(0.36)); x.lineTo(X(s[1] + s[0] * 0.22), Y(0.36)); x.lineTo(X(s[1] + s[0] * 0.36), Y(0.80)); x.lineTo(X(s[1] + s[0] * 0.27), Y(0.80)); x.fill(); });
    x.fillStyle = pal[2]; [[1, 0], [-1, 0.96]].forEach(function (s) { x.beginPath(); x.moveTo(X(s[1] + s[0] * 0.235), Y(0.36)); x.lineTo(X(s[1] + s[0] * 0.265), Y(0.36)); x.lineTo(X(s[1] + s[0] * 0.395), Y(0.80)); x.lineTo(X(s[1] + s[0] * 0.37), Y(0.80)); x.fill(); });
    // língua, cadarço, boca
    x.fillStyle = shade(pal[0], 0.82); x.fillRect(X(0.37), Y(0.40), w * 0.2, h * 0.30); x.fillStyle = '#17181b'; x.fillRect(X(0.24), Y(0.24), w * 0.45, h * 0.20);
    x.strokeStyle = pal[1]; x.lineWidth = 4; for (i = 0; i < 6; i++) { var yy = Y(0.47 + i * 0.043); x.beginPath(); x.moveTo(X(0.37), yy); x.lineTo(X(0.57), yy + 7); x.moveTo(X(0.57), yy); x.lineTo(X(0.37), yy + 7); x.stroke(); }
    // entressola + solado com travas
    x.strokeStyle = pal[1]; x.lineWidth = 7; x.beginPath(); x.moveTo(X(0.035), Y(0.34)); x.quadraticCurveTo(X(0.16), Y(0.86), X(0.42), Y(0.985)); x.quadraticCurveTo(X(0.74), Y(0.93), X(0.93), Y(0.34)); x.stroke();
    x.fillStyle = shade(pal[1], 0.8); x.fillRect(X(0.24), by, w * 0.76, h * 0.30); x.fillStyle = pal[2]; for (i = 0; i < 12; i++) { x.beginPath(); x.arc(X(0.32 + (i % 6) * 0.12), Y(i < 6 ? 0.09 : 0.21), 7, 0, 7); x.fill(); }
    x.restore();
  }
  var aoMaps = {};
  function kitTexture(kit, o, size) {
    var bk = [kit.shirt, kit.shirt2, kit.pattern, kit.shorts, kit.socks, o.longa ? 1 : 0, size].join('|');
    var kb = kitBaseCache[bk]; if (kb && !kb.getContext('2d').getImageData(4, 4, 1, 1).data[3]) delete kitBaseCache[bk];   // apagado pelo aparelho
    if (!kitBaseCache[bk]) { var ks = Object.keys(kitBaseCache); if (ks.length > 4) { kitBaseCache[ks[0]].width = 1; delete kitBaseCache[ks[0]]; } kitBaseCache[bk] = drawKitBase(kit, o, size); }
    var c = canvas(size), x = c.getContext('2d'), k = size / 1024; x.drawImage(kitBaseCache[bk], 0, 0); x.save(); x.scale(k, k);
    var num = kit.num || (lum(kit.shirt || '#fff') > 0.5 ? '#111111' : '#ffffff'), a = kit.shirt || '#fff', edge = Math.abs(lum(num) - lum(a)) < 0.3 || (kit.pattern && kit.pattern !== 'solid' && kit.pattern !== 'sleeves') ? (lum(num) > 0.5 ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.85)') : null;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; var kx = x, FK = measure(o.longa ? 'long' : 'shirt', 0);
    function txt(s, cx, cy, px, mw, sx, raio) { var cv = canvas(Math.ceil(mw * 2 + px * 0.5), Math.ceil(px * 2.8)), x = cv.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.scale(2, 2); x.save(); x.translate(cv.width / 4, cv.height / 4); x.font = '900 ' + px + 'px "Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif'; var w = x.measureText(s).width * (sx || 1); x.scale((w > mw ? mw / w : 1) * (sx || 1), 1); if (edge) { x.strokeStyle = edge; x.lineWidth = Math.max(3, px * 0.07); x.strokeText(s, 0, 0); } x.fillStyle = num; x.fillText(s, 0, 0); x.restore(); var tb = cy > 500; decal(kx, tb ? FK.L : FK.P, tb ? FK.LU : FK.U, tb ? FK.LI : FK.I, cv, cx, cy, raio || Math.max(45, px * 0.6), cx > 400 && cx < 800); cv.width = cv.height = 1; }
    if (o.num != null && o.num !== '') {
      txt(String(o.num), 600, 214, 190, 220, 0.88);
      txt(String(o.num), 143, 126, 54, 62);
      var ns = kit.shorts || '#fff'; x.save(); var n0 = num; if (Math.abs(lum(num) - lum(ns)) < 0.3) num = lum(ns) > 0.5 ? '#1a1a1a' : '#ffffff'; edge = null; txt(String(o.num), 122, 690, 46, 56); num = n0; x.restore();
    }
    if (o.name) { if (kit.pattern === 'solid' || !kit.pattern || kit.pattern === 'sleeves') edge = null; else edge = lum(num) > 0.5 ? 'rgba(0,0,0,.9)' : 'rgba(255,255,255,.95)'; if (Math.abs(lum(num) - lum(a)) < 0.25) num = lum(a) > 0.5 ? '#111' : '#fff'; txt(o.name, 600, 98, 36, 168); }
    // escudo genérico (sem marca de clube)
    x.fillStyle = num; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(258, 96); x.lineTo(282, 96); x.lineTo(282, 112); x.quadraticCurveTo(280, 124, 270, 129); x.quadraticCurveTo(260, 124, 258, 112); x.closePath(); if (!o.ref) x.fill(); x.globalAlpha = 1;
    if (o.glove) { x.fillStyle = o.glove; x.fillRect(0, 900, 720, 124); x.fillStyle = 'rgba(0,0,0,.22)'; for (var g = 0; g < 18; g++) x.fillRect(g * 20, 900, 3, 124); }
    if (o.sock === 1) { x.fillStyle = o.legCol; x.fillRect(720, 500, 304, 104); x.fillStyle = kit.socks || '#fff'; x.fillRect(720, 604, 304, 30); }   // meião baixo
    if (o.sock === 2) { x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(720, 552, 304, 12); x.fillRect(720, 690, 304, 26); }   // esparadrapo
    drawBoots(x, BOOTS[o.boots % BOOTS.length]);
    x.restore();
    x.globalCompositeOperation = 'multiply'; x.drawImage(aoMaps[o.longa ? 'kitAL' : 'kitAS'] || (aoMaps[o.longa ? 'kitAL' : 'kitAS'] = cleanMap(o.longa ? 'kitAL' : 'kitAS', '222,222,222')), 0, 0, size, size); x.globalCompositeOperation = 'source-over';
    return tex(c, true);
  }

  // ---------- aparência ----------
  function look(ref, isGK) {
    var app = ref.app || {}, seed = hash((ref.id != null ? ref.id : ref.name) + '#p'), r = rng(seed), pick = function (a) { return a[Math.floor(r() * a.length) % a.length]; };
    var sk = app.skin != null ? app.skin : (ref.skin != null ? ref.skin : pick([0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5])); sk = clamp(sk | 0, 0, 5);
    var h = pick(sk >= 4 ? [0, 1, 1, 1, 6, 7, 7, 1, 8, 2] : sk >= 2 ? [0, 1, 1, 2, 2, 3, 3, 4, 6, 7, 8] : [1, 2, 2, 3, 3, 4, 4, 5, 9, 0]), hc = pick(sk >= 3 ? [0, 0, 0, 0, 0, 1, 4] : sk === 2 ? [0, 0, 1, 1, 2] : [0, 1, 1, 2, 2, 3, 4]), bd = pick([0, 0, 1, 1, 1, 2, 3, 3]);
    var L = { skin: sk, hair: app.hair != null ? app.hair % HAIR.length : h, hairColor: app.hairColor != null ? app.hairColor % HAIRCOL.length : hc, beard: app.beard != null ? app.beard % 7 : bd, boots: app.boots != null ? app.boots % BOOTS.length : Math.floor(r() * 8), longa: isGK || app.sleeves === 'longa', brow: Math.floor(r() * 4), seed: seed }; L.olho = app.olho != null ? app.olho % 3 : L.skin > 2 || L.skin === 2 && L.hairColor < 3 ? 0 : L.hairColor > 2 && L.hairColor < 6 ? (seed >> 3) % 3 ? 2 : 1 : (seed >> 4) % 4 ? 0 : 1 + (seed >> 6) % 2;
    if (app.brow != null) L.brow = app.brow % 4;
    L.band = app.band | 0; L.wrist = app.wrist | 0; L.tattoo = app.tattoo | 0; L.under = app.under | 0; L.sock = app.sock | 0;   // itens opcionais: 0 = sem
    var vs = VARIANTS[sk]; L.variant = app.face != null ? app.face % 8 : vs[Math.floor(r() * vs.length) % vs.length];
    L.height = clamp((ref.height || (isGK ? 188 : 172 + Math.round(r() * 18))) / 180, 0.88, 1.13); L.width = 0.97 + r() * 0.07; L.rosto = app.forma == null ? { a: [0, 0, 0, 0], b: [0, 0, 0, 0] } : rosto(app.forma, rng(seed ^ 0x77a1));   // sem 'forma' (o jogador do usuário, juiz) o rosto é o do modelo
    return L;
  }
  /* Formato do rosto de cada um: largura, comprimento, queixo, nariz e boca saem dos mesmos 8 modelos de cabeça, deformados
   * no shader em torno de pontos do próprio modelo (ponta do nariz e pescoço). Cabelo e boca recebem a mesma conta. */
  function rosto(f, r) {
    f = String(f);
    var g = function () { return (r() + r() - 1); }, t = function (c) { return f.indexOf(c) >= 0 ? 1 : 0; };
    return { a: [g() * 0.05 - 0.045 * t('L') + 0.055 * t('R'), g() * 0.07 + 0.075 * t('L') - 0.05 * t('R'), g() * 0.09 + 0.12 * t('J') - 0.03 * t('L'), g() * 0.006],   // largura, comprimento, queixo, testa
      b: [g() * 0.0035 + 0.0055 * t('N'), g() * 0.14 + 0.24 * t('n') + 0.08 * t('N'), g() * 0.003, g() * 0.004] };                          // nariz p/ frente, nariz largo, lábios, bochecha
  }
  var marcos = {};
  function marco(V) { // ponta do nariz e altura do pescoço do modelo V, em coordenadas de repouso
    if (marcos[V]) return marcos[V]; var p = part('core', 0, V), q = D.man.q / 32767, y0 = D.man.joints[V][HEAD][1], b = [0, 0, -9], i;
    for (i = 0; i < p.n; i++) { var x = p.p[i * 3] * q, y = p.p[i * 3 + 1] * q + 0.9, z = p.p[i * 3 + 2] * q; if (Math.abs(x) < 0.012 && y > y0 && y < y0 + 0.12 && z > b[2]) b = [x, y, z]; }
    return (marcos[V] = new THREE.Vector4(b[1], b[2], y0, D.man.joints[V][HEAD][2]));
  }
  function rostoGL(mat, L, V) {
    var antes = mat.onBeforeCompile, k0 = mat.customProgramCacheKey(), U = { rA: { value: new THREE.Vector4().fromArray(L.rosto.a) }, rB: { value: new THREE.Vector4().fromArray(L.rosto.b) }, rM: { value: marco(V) } };
    mat.customProgramCacheKey = function () { return k0 + 'rosto'; };
    mat.onBeforeCompile = function (s, r) { if (antes) antes.call(mat, s, r); s.uniforms.rA = U.rA; s.uniforms.rB = U.rB; s.uniforms.rM = U.rM;
      s.vertexShader = 'uniform vec4 rA, rB, rM;\n' + s.vertexShader.replace('#include <skinning_vertex>', `{ // rosto
        vec3 h = transformed; float n = rM.x, k = smoothstep(n - .1, n - .055, h.y) * step(abs(h.x), .16), f = smoothstep(rM.w - .01, rM.y - .02, h.z), dy = h.y - n;
        float m = 1. - smoothstep(-.05, .0, dy), nz = exp(-(h.x * h.x) / .00045 - dy * dy / .0003), lb = exp(-(h.x * h.x) / .0009 - (dy + .035) * (dy + .035) / .00022);
        transformed.x *= 1. + k * (rA.x + rA.z * m * f + rB.y * nz * f + rB.w * 8. * exp(-(dy - .005) * (dy - .005) / .0009) * f);
        transformed.y += k * (rA.y * dy * (dy < 0. ? 1. : .55)); transformed.z += k * f * (rB.x * nz + rB.z * lb + rA.w * smoothstep(.05, .09, dy) + rA.z * .04 * m); }
      #include <skinning_vertex>`); };
  }
  function shirtName(ref) { if (ref.shirtName) return String(ref.shirtName).toUpperCase(); var n = String(ref.name || '').trim(); if (n.length <= 12) return n.toUpperCase(); var p = n.split(/\s+/), l = p[p.length - 1]; if (/^(jr\.?|junior|júnior|filho|neto)$/i.test(l) && p.length > 1) l = p[p.length - 2] + ' ' + l; return l.toUpperCase(); }

  // ---------- matemática de pose (sem alocação) ----------
  function Pose() { this.q = new Float32Array(NB * 4); this.h = new Float32Array(3); }
  function sample(clip, ph, mir, out) {
    var n = clip.n, f, i0, i1; if (clip.loop && clip.wrap !== false) { f = (ph - Math.floor(ph)) * n; i0 = Math.floor(f) % n; i1 = (i0 + 1) % n; f -= Math.floor(f); }
    else { f = clamp(ph, 0, 1) * (n - 1); i0 = Math.min(Math.floor(f), n - 1); i1 = Math.min(i0 + 1, n - 1); f -= i0; }
    var a = i0 * NB * 4, b = i1 * NB * 4, Qs = clip.q, o = out.q, j, k, s, t, x, y, z, w;
    for (j = 0; j < NB; j++) {
      k = j * 4; s = (Qs[a + k] * Qs[b + k] + Qs[a + k + 1] * Qs[b + k + 1] + Qs[a + k + 2] * Qs[b + k + 2] + Qs[a + k + 3] * Qs[b + k + 3]) < 0 ? -f : f; t = 1 - f;
      x = Qs[a + k] * t + Qs[b + k] * s; y = Qs[a + k + 1] * t + Qs[b + k + 1] * s; z = Qs[a + k + 2] * t + Qs[b + k + 2] * s; w = Qs[a + k + 3] * t + Qs[b + k + 3] * s;
      var l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1), m = mir ? MIRROR[j] * 4 : k; if (mir) { y = -y; z = -z; }
      o[m] = x * l; o[m + 1] = y * l; o[m + 2] = z * l; o[m + 3] = w * l;
    }
    for (j = 0; j < 3; j++) out.h[j] = (clip.h[i0 * 3 + j] * (1 - f) + clip.h[i1 * 3 + j] * f) / 10000; if (mir) out.h[0] = -out.h[0];
    return out;
  }
  function blend(dst, src, w, from, to) { // dst = lerp(dst, src, w)
    if (w <= 0) return; var a = dst.q, b = src.q, j, k, s, x, y, z, q, l; from = from || 0; to = to || NB;
    for (j = from; j < to; j++) { k = j * 4; s = (a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2] + a[k + 3] * b[k + 3]) < 0 ? -w : w; x = a[k] * (1 - w) + b[k] * s; y = a[k + 1] * (1 - w) + b[k + 1] * s; z = a[k + 2] * (1 - w) + b[k + 2] * s; q = a[k + 3] * (1 - w) + b[k + 3] * s; l = 1 / Math.sqrt(x * x + y * y + z * z + q * q || 1); a[k] = x * l; a[k + 1] = y * l; a[k + 2] = z * l; a[k + 3] = q * l; }
    if (from === 0) for (j = 0; j < 3; j++) dst.h[j] = lerp(dst.h[j], src.h[j], w);
  }
  /* Comemoração: punho na linha do antebraço (o clipe deixava a mão caída), cotovelo que cede e braços que
   * balançam com a passada, cada um no seu tempo, para ninguém ficar com o braço duro. */
  var ALTO = { fe_ceu: 1, fe_dedo: 1, fe_chama: 0.6, fe_pulinho: 0.8 };
  function dobra(q, k, mais) { // aumenta a flexão do cotovelo em torno do eixo em que ele já está dobrado
    var s = q[k + 3] < 0 ? -1 : 1, x = q[k] * s, y = q[k + 1] * s, z = q[k + 2] * s, n = Math.sqrt(x * x + y * y + z * z); if (n < 0.03) return;
    var h = Math.min(1.1, Math.atan2(n, q[k + 3] * s) + mais / 2), g = Math.sin(h) / n; q[k] = x * g; q[k + 1] = y * g; q[k + 2] = z * g; q[k + 3] = Math.cos(h);
  }
  var PULSO = { clap: 1, palmas_alto: 1, trofeu: 1, trofeu_alto: 1, taca: 1, vamos: 1, wave: 1, celebrate: 1 };
  /* Palmas: as mãos se encontram de verdade, na frente do peito (ou acima da cabeça), presas ao tronco. */
  /* Embaixadinha: onde a bola está, voando em arco entre um toque e outro do movimento gravado. */
  function bolaNoPe(model, p, out) {
    var C = D && D.clips.ar_embaixa, S = model._S, L = model.look; if (!C || !C.bola || S.actN !== 'embaixa') return false;
    var B = C.bola, t = (S.actPh % 1) * C.dur, i = 0, a, b, T, s, hw = L.height * L.width, c = Math.cos(S.yaw), n = Math.sin(S.yaw); while (i < B.length && B[i][0] <= t) i++;
    a = B[(i + B.length - 1) % B.length]; b = B[i % B.length]; T = b[0] - a[0]; s = t - a[0]; if (T <= 0) T += C.dur; if (s < 0) s += C.dur; var k = s / T, x = lerp(a[1], b[1], k), z = lerp(a[3], b[3], k);
    out.x = p.x + (x * c + z * n) * hw; out.z = p.z + (-x * n + z * c) * hw; out.y = lerp(a[2], b[2], k) + 4.9 * s * (T - s); return true;
  }
  function palmas(S, L, dt, alto) {
    var M = S.pal || (S.pal = { t: L.seed % 5, L: { j: 3, o: [0, 0, 0], n: [-1, 0, 0], d: [0, 1, 0], v: 10 }, R: { j: 3, o: [0, 0, 0], n: [1, 0, 0], d: [0, 1, 0], v: 10 } }), h = (L.seed * 0.37) % 1, i, y, z, g, q;
    M.t += dt * (alto ? 2.3 : 2.7 + h * 0.7); q = M.t % 1; g = q < 0.3 ? 1 - q / 0.3 : (q - 0.3) / 0.7; g = 0.008 + (alto ? 0.13 : 0.1) * g * g * (3 - 2 * g);
    y = alto ? 0.47 + h * 0.06 : 0.02 + h * 0.09; z = alto ? 0.27 : 0.33;
    for (i = 0; i < 2; i++) { var a = i ? M.R : M.L, s = i ? -1 : 1; a.o[0] = s * g; a.o[1] = y - g * 0.25; a.o[2] = z; a.n[0] = -s; a.n[1] = -g * 1.2; a.n[2] = 0; a.d[0] = -s * 0.1; a.d[1] = alto ? 0.95 : 0.72; a.d[2] = alto ? 0.25 : 0.68; a.cot = alto ? [0.8, -0.35, 0.1] : [0.6, -0.8, -0.1]; }
    return M;
  }
  /* Troféu na direita: a esquerda acena aberta para a torcida, com o cotovelo dobrado. */
  function aceno(S, dt) {
    var M = S.ace || (S.ace = { t: 0, L: { j: 3, o: [0, 0, 0], n: [0, 0, 1], d: [0.2, 1, 0], cot: [0.9, -0.5, 0], v: 5 } }), s = Math.sin((M.t += dt) * 6.5);
    M.L.o[0] = 0.40 + 0.05 * s; M.L.o[1] = 0.44; M.L.o[2] = 0.16; M.L.d[0] = 0.12 + 0.3 * s; return M;
  }
  function soltaBracos(q, n, w, ph, seed) {
    var j, k, s, l, t = ph * 6.2832 + (seed % 7), a = ALTO[n] || 0;
    for (j = 0; j < 2; j++) { k = j ? 52 : 36; s = q[k + 3] < 0 ? -1 : 1; l = 1 - 0.92 * w; q[k] *= l; q[k + 1] *= l; q[k + 2] *= l; q[k + 3] = s * Math.sqrt(Math.max(0, 1 - q[k] * q[k] - q[k + 1] * q[k + 1] - q[k + 2] * q[k + 2])); if (s < 0) { q[k] = q[k]; } }
    if (!a) return; var e = Math.sin(t), f = Math.sin(t * 0.5 + 1.1 + seed);
    dobra(q, 32, (0.38 + 0.26 * e) * a * w); dobra(q, 48, (0.46 - 0.28 * f) * a * w);
    preRot(q, 28, 0, 0, 1, 0.09 * f * a * w); preRot(q, 44, 0, 0, 1, -0.11 * e * a * w);
  }
  function preRot(q, k, ax, ay, az, ang) { // q[k] = R(eixo,ang) * q[k]
    var s = Math.sin(ang / 2), c = Math.cos(ang / 2), x = ax * s, y = ay * s, z = az * s, bx = q[k], by = q[k + 1], bz = q[k + 2], bw = q[k + 3];
    q[k] = c * bx + x * bw + y * bz - z * by; q[k + 1] = c * by - x * bz + y * bw + z * bx; q[k + 2] = c * bz + x * by - y * bx + z * bw; q[k + 3] = c * bw - x * bx - y * by - z * bz;
  }
  var PA = null, G = new Float32Array(NB * 4), GP = new Float32Array(NB * 3);
  var CLAV = 0.13; // ombros um pouco mais baixos que os do ator
  function halfBone(H, J, mats) { // osso do pano: meio giro entre o tronco e o membro, na junta do membro
    var a = H[1] * 4, b = H[2] * 4, s = G[a] * G[b] + G[a + 1] * G[b + 1] + G[a + 2] * G[b + 2] + G[a + 3] * G[b + 3] < 0 ? -1 : 1, x = G[a] + s * G[b], y = G[a + 1] + s * G[b + 1], z = G[a + 2] + s * G[b + 2], w = G[a + 3] + s * G[b + 3], l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1), m = (H[0] + FB) * 16, j = H[2], p = J[j]; x *= l; y *= l; z *= l; w *= l;
    var m0 = 1 - 2 * (y * y + z * z), m4 = 2 * (x * y - z * w), m8 = 2 * (x * z + y * w), m1 = 2 * (x * y + z * w), m5 = 1 - 2 * (x * x + z * z), m9 = 2 * (y * z - x * w), m2 = 2 * (x * z - y * w), m6 = 2 * (y * z + x * w), m10 = 1 - 2 * (x * x + y * y);
    mats[m] = m0; mats[m + 1] = m1; mats[m + 2] = m2; mats[m + 3] = 0; mats[m + 4] = m4; mats[m + 5] = m5; mats[m + 6] = m6; mats[m + 7] = 0; mats[m + 8] = m8; mats[m + 9] = m9; mats[m + 10] = m10; mats[m + 11] = 0;
    mats[m + 12] = GP[j * 3] - (m0 * p[0] + m4 * p[1] + m8 * p[2]); mats[m + 13] = GP[j * 3 + 1] - (m1 * p[0] + m5 * p[1] + m9 * p[2]); mats[m + 14] = GP[j * 3 + 2] - (m2 * p[0] + m6 * p[1] + m10 * p[2]); mats[m + 15] = 1;
  }
  function hemBones(mats) { // sentado (as duas coxas dobradas): a barra recua para o quadril em vez de cobrir o calção
    var fx = function (t) { return Math.acos(clamp(mats[4] * mats[t + 4] + mats[5] * mats[t + 5] + mats[6] * mats[t + 6], -1, 1)); }, sen = sm01((Math.min(fx(224), fx(288)) - 0.7) / 0.5); // a barra: copia a coxa e o meio giro, deslocados ao longo da coxa e um pouco para fora dela
    for (var i = 0; i < 2; i++) {
      var t = (14 + 4 * i) * 16, up = mats[4] * mats[t + 4] + mats[5] * mats[t + 5] + mats[6] * mats[t + 6], fw = -(mats[8] * mats[t + 4] + mats[9] * mats[t + 5] + mats[10] * mats[t + 6]), d = 0.08 * sm01(Math.acos(clamp(up, -1, 1)) / 1.4), dob = sen, o = 0.034 * clamp(fw / 0.7, -1, 1);
      for (var h = 0; h < 2; h++) { var s = h ? (24 + FB + i) * 16 : t, m = (26 + FB + i + 2 * h) * 16; for (var q = 0; q < 16; q++) mats[m + q] = mats[s + q]; for (q = 0; q < 3; q++) mats[m + 12 + q] += mats[t + 8 + q] * o - mats[t + 4 + q] * d * (h ? 0.7 : 1); if (dob) for (q = 0; q < 16; q++) mats[m + q] += ((q === 12 || q === 13 || q === 14 ? mats[q] + mats[q - 8] * 0.075 + mats[q - 4] * 0.02 : mats[q]) - mats[m + q]) * dob; }      // coxa erguida: a barra sobe com o quadril e passa por cima do calção
    }
  }
  function computeBones(pose, J, mats, hy) { // FK -> matrizes de skin em espaço do modelo
    preRot(pose.q, 24, 0, 0, 1, -CLAV); preRot(pose.q, 40, 0, 0, 1, CLAV);
    var q = pose.q, j, k, p, x, y, z, w, px, py, pz, pw, ox, oy, oz, tx, ty, tz;
    PA = PA || D.man.par;
    for (j = 0; j < NB; j++) {
      k = j * 4; p = PA[j];
      if (p < 0) { G[0] = q[0]; G[1] = q[1]; G[2] = q[2]; G[3] = q[3]; GP[0] = pose.h[0]; GP[1] = J[0][1] + pose.h[1] * hy; GP[2] = J[0][2] + pose.h[2]; }
      else {
        px = G[p * 4]; py = G[p * 4 + 1]; pz = G[p * 4 + 2]; pw = G[p * 4 + 3]; x = q[k]; y = q[k + 1]; z = q[k + 2]; w = q[k + 3];
        G[k] = pw * x + px * w + py * z - pz * y; G[k + 1] = pw * y - px * z + py * w + pz * x; G[k + 2] = pw * z + px * y - py * x + pz * w; G[k + 3] = pw * w - px * x - py * y - pz * z;
        ox = J[j][0] - J[p][0]; oy = J[j][1] - J[p][1]; oz = J[j][2] - J[p][2];
        tx = 2 * (py * oz - pz * oy); ty = 2 * (pz * ox - px * oz); tz = 2 * (px * oy - py * ox);
        GP[j * 3] = GP[p * 3] + ox + pw * tx + py * tz - pz * ty; GP[j * 3 + 1] = GP[p * 3 + 1] + oy + pw * ty + pz * tx - px * tz; GP[j * 3 + 2] = GP[p * 3 + 2] + oz + pw * tz + px * ty - py * tx;
      }
      x = G[k]; y = G[k + 1]; z = G[k + 2]; w = G[k + 3]; var m = j * 16, a = J[j];
      var m0 = 1 - 2 * (y * y + z * z), m4 = 2 * (x * y - z * w), m8 = 2 * (x * z + y * w), m1 = 2 * (x * y + z * w), m5 = 1 - 2 * (x * x + z * z), m9 = 2 * (y * z - x * w), m2 = 2 * (x * z - y * w), m6 = 2 * (y * z + x * w), m10 = 1 - 2 * (x * x + y * y);
      mats[m] = m0; mats[m + 1] = m1; mats[m + 2] = m2; mats[m + 3] = 0; mats[m + 4] = m4; mats[m + 5] = m5; mats[m + 6] = m6; mats[m + 7] = 0; mats[m + 8] = m8; mats[m + 9] = m9; mats[m + 10] = m10; mats[m + 11] = 0;
      mats[m + 12] = GP[j * 3] - (m0 * a[0] + m4 * a[1] + m8 * a[2]); mats[m + 13] = GP[j * 3 + 1] - (m1 * a[0] + m5 * a[1] + m9 * a[2]); mats[m + 14] = GP[j * 3 + 2] - (m2 * a[0] + m6 * a[1] + m10 * a[2]); mats[m + 15] = 1;
    }
    if (mats.length >= (NX + FB) * 16) for (j = 0; j < 4; j++) halfBone(HALF[j], J, mats);
    if (mats.length >= (NX + FB) * 16) hemBones(mats);
    panoPesos(mats, J);
  }
  var T1 = new Pose(), T2 = new Pose();
  function sm01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  // Inércia: numa troca de clipe guarda a diferença entre a pose anterior e a nova e a dissolve; a pose nunca salta.
  function Inertia() { this.last = new Pose(); this.of = new Pose(); this.t = 1; this.T = 0; this.ok = false; }
  Inertia.prototype.run = function (P, cut, dt) {
    var a = this.last, o = this.of, q = P.q, j, k, x, y, z, w, bx, by, bz, bw;
    if (cut > 0 && this.ok) {
      for (j = 0; j < NB; j++) { k = j * 4; bx = -q[k]; by = -q[k + 1]; bz = -q[k + 2]; bw = q[k + 3]; x = a.q[k]; y = a.q[k + 1]; z = a.q[k + 2]; w = a.q[k + 3];
        var rw = w * bw - x * bx - y * by - z * bz, sg = rw < 0 ? -1 : 1; o.q[k] = sg * (w * bx + x * bw + y * bz - z * by); o.q[k + 1] = sg * (w * by - x * bz + y * bw + z * bx); o.q[k + 2] = sg * (w * bz + x * by - y * bx + z * bw); o.q[k + 3] = sg * rw; }
      for (j = 0; j < 3; j++) o.h[j] = a.h[j] - P.h[j]; this.t = 0; this.T = cut;
    }
    var Ta = Math.max(this.T, 0.24); // os braços dissolvem mais devagar: não estalam de um clipe para o outro
    if (this.t < Ta) {
      this.t += dt; var fc = 1 - sm01(this.t / this.T), fa = 1 - sm01(this.t / Ta), f = fc;
      if (fa > 0) {
        for (j = 0; j < NB; j++) { k = j * 4; f = j > 5 && j < 14 ? fa : fc; x = o.q[k] * f; y = o.q[k + 1] * f; z = o.q[k + 2] * f; w = 1 - f + o.q[k + 3] * f; var l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1); x *= l; y *= l; z *= l; w *= l; bx = q[k]; by = q[k + 1]; bz = q[k + 2]; bw = q[k + 3];
          q[k] = w * bx + x * bw + y * bz - z * by; q[k + 1] = w * by - x * bz + y * bw + z * bx; q[k + 2] = w * bz + x * by - y * bx + z * bw; q[k + 3] = w * bw - x * bx - y * by - z * bz; }
        for (j = 0; j < 3; j++) P.h[j] += o.h[j] * fc;
      }
    }
    a.q.set(q); a.h.set(P.h); this.ok = true;
  };

  // ---------- sombra de contato ----------
  function blob(op) {
    if (!shared.blobGeo) {
      shared.blobGeo = new THREE.PlaneGeometry(1, 1); shared.blobGeo.rotateX(-Math.PI / 2);
      var c = canvas(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.45, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); shared.blobTex = new THREE.CanvasTexture(c);
    }
    var m = new THREE.Mesh(shared.blobGeo, new THREE.MeshBasicMaterial({ map: shared.blobTex, transparent: true, opacity: op, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1; return m;
  }

  var CALM = { c: null, v: 1.2, s: 1.53 }, MANCA = { c: null, v: 1.35, s: 1.45 };
  var TRS = { brake: ['brake', 'brake3'], burst: ['burst', 'burst3'] }, QUEDA = { 4: 'queda_costas', 5: 'queda_mao', 6: 'rola', 7: 'queda_frente' }, ACRO = { fe_mortal: 1, fe_estrela: 1, fe_mao: 1, fe_voo: 1, fe_rodopio: 1, fe_soco: 1, fe_soco2: 1, fe_dupla: 1 };
  var ACT = { // clipe, máscara: 'full' | 'upper' (pernas continuam na locomoção se estiver andando)
    // at: [instante do contato no motor, fase do clipe em que o pé cruza a bola]; dx: corpo sai para o lado e deixa o pé na linha da bola
    pass: { c: ['pass', 'pass2'], kick: 1, at: [0.4, 0.5], dx: 0.34 }, shoot: { c: ['shoot', 'shoot2', 'shoot3', 'shoot4'], kick: 1, at: [0.45, 0.555], dx: 0.27 }, lob: { c: ['lob', 'lob2'], kick: 1, at: [0.45, 0.565], dx: 0.4 }, header: { c: ['header', 'header2', 'header3', 'header4'] }, bicicleta: { c: ['queda_costas', 'fall'] }, peixinho: { c: ['queda_frente', 'fall'] }, control: { c: ['control'], kick: 1, half: 1, dom: 1, at: [0.333, 0.4] },
    // domínios: at como acima; o motor manda act.k = {dy: salto extra em m, mir: sai para a direita}
    peito: { c: ['peito'], half: 1, dom: 1, at: [0.343, 0.4] }, coxa: { c: ['coxa'], kick: 1, half: 1, dom: 1, at: [0.333, 0.4] }, dom_alto: { c: ['dom_alto'], kick: 1, half: 1, dom: 1, at: [0.355, 0.4] }, sola: { c: ['sola'], kick: 1, half: 1, dom: 1, at: [0.348, 0.45] }, dom_lado: { c: ['dom_lado'], half: 1, dom: 1, at: [0.348, 0.42] },
    puxada: { c: ['sola'], kick: 1, half: 1, dom: 1, at: [0.3, 0.4] }, corte: { c: ['dom_lado'], kick: 1, half: 1, dom: 1, at: [0.3, 0.4] }, pedalada: { c: ['dom_lado'], kick: 1, half: 1, dom: 1, at: [0.35, 0.4] },      // dribles do usuário
    elastico: { c: ['dom_lado'], kick: 1, half: 1, dom: 1, at: [0.3, 0.4] }, roleta: { c: ['sola'], kick: 1, half: 1, dom: 1, at: [0.3, 0.4] }, carretilha: { c: ['sola'], kick: 1, half: 1, dom: 1, at: [0.12, 0.4] },
    tackle: { c: ['tackle'], kick: 1 }, slide: { c: ['slide'], kick: 1 }, fall: { c: ['fall'], mirK: 1 }, dive_l: { c: ['dive_l'] }, dive_r: { c: ['dive_l'], mir: 1 }, 'catch': { c: ['catch'], half: 1 }, save: { c: ['catch'], half: 1 }, punch: { c: ['header'], half: 1 }, throwin: { c: ['throwin'], half: 1 }, tropeco: { c: ['br_tranco'], upper: 1, rate: 0.01 }, gkpe: { c: ['catch'] }, gkes: { c: ['catch'] }, gkmao: { c: ['catch'] },
    celebrate: { c: ['fe_ceu', 'fe_escudo', 'fe_ceu'], upper: 1, rate: 0.6 },
    // comemorações: braços por cima da corrida (upper) ou corpo inteiro (loop); joelho segue a duração da ação
    fe_aviao: { c: ['fe_aviao'], upper: 1, rate: 0.6, solto: 1 }, fe_ceu: { c: ['fe_ceu'], upper: 1, rate: 0.5, solto: 1 }, fe_escudo: { c: ['fe_escudo'], upper: 1, rate: 0.55, solto: 1 }, fe_abraco: { c: ['fe_abraco'], loop: 1, rate: 1.1 },
    fe_vibra: { c: ['fe_vibra'], loop: 1, rate: 0.62 }, fe_soco: { c: ['fe_soco'], loop: 1, rate: 0.74 }, fe_joelho: { c: ['fe_joelho'] }, sad: { c: ['sad1', 'sad2', 'maos_cintura'], upper: 1, rate: 0.3 },
    // solto: o tronco continua com o balanço da corrida por baixo do gesto; passo: ciclos do gesto por passada
    fe_punho: { c: ['fe_punho'], upper: 1, rate: 1.1, passo: 0.75, solto: 1 }, fe_dedo: { c: ['fe_dedo'], upper: 1, rate: 0.5, solto: 1 }, fe_orelha: { c: ['fe_orelha'], upper: 1, rate: 0.5, solto: 1 }, fe_chama: { c: ['fe_chama'], upper: 1, rate: 0.85, solto: 1 },
    fe_berco: { c: ['fe_berco'], upper: 1, rate: 0.55, solto: 1 }, fe_giro: { c: ['fe_giro'], upper: 1, rate: 1.5, solto: 1 }, fe_danca: { c: ['fe_danca'], loop: 1, rate: 0.52 }, fe_remo: { c: ['fe_remo'], loop: 1, rate: 0.62 }, fe_senta: { c: ['fe_senta'] },
    fe_ombro: { c: ['fe_ombro'], upper: 1, rate: 0.7, solto: 1 }, fe_ombro2: { c: ['fe_ombro'], upper: 1, rate: 0.7, solto: 1, mir: 1 },
    fe_pulinho: { c: ['fe_pulinho'], loop: 1, rate: 1.65 }, fe_salto: { c: ['fe_salto'] }, fe_mortal: { c: ['fe_mortal'] }, fe_estrela: { c: ['fe_estrela'] }, fe_mao: { c: ['fe_mao'] }, fe_voo: { c: ['fe_voo'] }, fe_rodopio: { c: ['fe_rodopio'] }, fe_ergue: { c: ['fe_ergue'] }, gk_chao: { c: ['gk_chao'], loop: 1, rate: 0.38 },
    // cenas: loop = corpo inteiro em laço; upper = só tronco e braços
    talk: { c: ['talk'], loop: 1, rate: 0.34 }, sit: { c: ['sit'], loop: 1, rate: 0.5 }, sit_talk: { c: ['sit_talk'], loop: 1, rate: 0.34 }, listen: { c: ['listen'], loop: 1, rate: 0.22 },
    wave: { c: ['wave'], upper: 1, rate: 0.9 }, clap: { c: ['clap'], upper: 1, rate: 2.1 }, hold: { c: ['hold'], upper: 1, rate: 0 }, hold_side: { c: ['hold_side'], upper: 1, rate: 0 }, ask: { c: ['ask'], upper: 1, rate: 0.55 },
    // confusão, cartão e camisa (js/scenes2.js)
    br_levanta: { c: ['br_levanta'] }, br_testa: { c: ['br_testa'], loop: 1, rate: 0.45 }, br_empurra: { c: ['br_empurra'], half: 1 }, br_tranco: { c: ['br_tranco'], half: 1 }, br_xinga: { c: ['br_xinga'], upper: 1, rate: 0.62 }, br_nada: { c: ['br_nada'], upper: 1, rate: 0.5 },
    br_calma: { c: ['br_calma'], upper: 1, rate: 0.6 }, br_segura: { c: ['br_segura'], upper: 1, rate: 0.7 }, br_contem: { c: ['br_contem'], upper: 1, rate: 0.7 }, br_puxa: { c: ['br_puxa'], upper: 1, rate: 0.8 }, br_reclama: { c: ['br_reclama'], upper: 1, rate: 0.6 },
    jz_apito: { c: ['jz_apito'], half: 1 }, jz_separa: { c: ['jz_separa'], upper: 1, rate: 0.5 }, jz_cartao: { c: ['jz_cartao'], half: 1 }, jz_vermelho: { c: ['jz_cartao'], half: 1 }, fe_pulo: { c: ['fe_salto'] }, embaixa: { c: ['idle'], loop: 1, rate: 0 }, ca_tira: { c: ['ca_tira'], half: 1 }, ca_gira: { c: ['ca_gira'], upper: 1, rate: 1.7 }, ca_joga: { c: ['ca_joga'], half: 1 },
    point: { c: ['point'], half: 1 }, shake: { c: ['shake'], half: 1 }, place: { c: ['place'] }, pickup: { c: ['pickup'] }, cata: { c: ['cata'] },
    // cenas de jogo: objetos nas mãos (placa, troféu, taça, bola), cumprimentos e reações
    placa: { c: ['placa'], upper: 1, rate: 0.3 }, trofeu: { c: ['trofeu'], upper: 1, rate: 0.35 }, trofeu_alto: { c: ['trofeu_alto'], upper: 1, rate: 0.8 }, taca: { c: ['taca'], upper: 1, rate: 1.2 }, entrega: { c: ['entrega'], half: 1 }, recebe: { c: ['recebe'], half: 1 },
    bate_mao: { c: ['bate_mao'], half: 1 }, abraco: { c: ['abraco'] }, bola_vamos: { c: ['bola_vamos'], upper: 1, rate: 0.95, solto: 1 }, vamos: { c: ['vamos'], upper: 1, rate: 1.05, solto: 1 }, palmas_alto: { c: ['palmas_alto'], upper: 1, rate: 1.9 },
    re_cabeca: { c: ['re_cabeca'], upper: 1, rate: 0.24 }, re_bravo: { c: ['re_bravo'], upper: 1, rate: 0.3 }, re_irrita: { c: ['re_irrita'], upper: 1, rate: 0.34 }, re_calma: { c: ['re_calma'], upper: 1, rate: 0.31 }, re_polegar: { c: ['re_polegar'], upper: 1, rate: 0.38 }, re_chama: { c: ['re_chama'], upper: 1, rate: 0.3 },
    fe_soco: { c: ['fe_soco'], upper: 1, rate: 0.95, solto: 1 }, fe_soco2: { c: ['fe_soco2'], upper: 1, rate: 0.95, solto: 1 }, fe_dupla: { c: ['fe_dupla'], upper: 1, rate: 0.6, solto: 1 },
    maos_cabeca: { c: ['maos_cabeca', 're_cabeca'], upper: 1, rate: 0.28 }, maos_joelho: { c: ['maos_cintura'], upper: 1, rate: 0.25 }, maos_cintura: { c: ['maos_cintura'], upper: 1, rate: 0.25 }, senta_chao: { c: ['senta_chao'], loop: 1, rate: 0.2 }, reclama: { c: ['reclama', 're_bravo', 're_irrita'], upper: 1, rate: 0.36 }, aquece: { c: ['aquece'], loop: 1, rate: 1.25 }
  };

  // ---------- jogador ----------
  function trimOf(kit) { var a = kit.shirt || '#ffffff', b = kit.shirt2 || a; return b.toLowerCase() !== a.toLowerCase() ? b : lum(a) > 0.55 ? shade(a, 0.72) : shade(a, 1.5); }
  // Shader do uniforme: o alto do calção é desenhado uns centímetros mais fundo (nunca atravessa a barra) e o punho é pintado pela distância até a borda, sempre reto.
  function kitShader(mat, J, long, kit) {
    var a = J[long ? 8 : 7], b = J[long ? 9 : 8], d = new THREE.Vector3(Math.abs(b[0]) - Math.abs(a[0]), b[1] - a[1], long ? b[2] - a[2] : 0), l = d.length(); d.divideScalar(l);
    var u = mat.userData.cuff = { cA: { value: new THREE.Vector3(Math.abs(a[0]), a[1], a[2]) }, cD: { value: d }, cE: { value: long ? [l - 0.004, 0.03] : [CUFF, 0.02] }, cT: { value: new THREE.Color(trimOf(kit)).convertSRGBToLinear() } }, pn = mat.userData.pano = window.ASSETS.playerCloth ? { pTex: { value: null }, pN: { value: 0 } } : null;
    mat.customProgramCacheKey = function () { return 'kit'; };
    mat.onBeforeCompile = function (s) {
      Object.keys(u).forEach(function (k) { s.uniforms[k] = u[k]; }); if (pn) panoGL(s, pn);
      s.vertexShader = 'uniform vec3 cA, cD; uniform float cE[2]; varying float vCuff, vTop;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vTop = -1.;\n vCuff = uv.x > .782 && uv.y < .488 ? dot(vec3(abs(position.x), position.yz) - cA, cD) - cE[0] + cE[1] : -1.;\n if (uv.x < .703 && uv.y > .488 && uv.y < .879) { mat4 rz = getBoneMatrix(0.), tz = getBoneMatrix(position.x > 0. ? 14. : 18.); vec3 ty = normalize(tz[1].xyz); if (dot(normalize(rz[2].xyz), ty) < -.35) vTop = position.y - .88 + .08 * smoothstep(0., 1.4, acos(clamp(dot(normalize(rz[1].xyz), ty), -1., 1.))) - .3 * smoothstep(.045, .0, position.z); if (position.y > .71) { float fx = 1. - dot(normalize(skinMatrix[1].xyz), getBoneMatrix(0.)[1].xyz); vec4 uz = projectionMatrix * (mvPosition - vec4(0., 0., (.03 + .2 * smoothstep(.06, .35, fx)) * smoothstep(.71, .775, position.y), 0.)); gl_Position.z = uz.z / uz.w * gl_Position.w; } }');
      s.fragmentShader = 'uniform vec3 cT; varying float vCuff, vTop;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]*;/, 'float faceDirection = dot(normalize(vNormal), normalize(vViewPosition)) > -.06 ? 1. : -1.;') + '\n { vec3 cima = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; float q = dot(normal, cima); if (q < 0.) normal = normalize(normal - cima * q * .9); }      // dobra virada para baixo não fica verde do gramado\n').replace('#include <map_fragment>', '#include <map_fragment>\n if (vTop > 0.) discard;\n #ifdef USE_MAP\n if (!gl_FrontFacing && vUv.x < .703 && vUv.y > .488 && vUv.y < .879) diffuseColor.rgb = texture2D(map, vUv, 4.).rgb * .8;      // avesso do calção: cor do pano, sem o número espelhado\n #endif\n { float w = max(fwidth(vCuff), .0004) * .7, k = smoothstep(-w, w, vCuff); diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .3 * smoothstep(-.0045, -.001, vCuff) * step(-.5, vCuff)), cT * .94, k); }');
    };
  }
  function build(o) {
    if (!D) throw new Error('Players3D.load() antes de create()');
    var q = Q[o.quality] || Q.media, ref = o.ref || {}, isGK = !!o.isGK, L = o.look || look(ref, isGK), kit = o.kit || {}, V = L.variant, J = D.man.joints[V];
    var root = new THREE.Group(); root.name = 'player';
    var body = new THREE.Group(); root.add(body); body.scale.set(L.height * L.width, L.height, L.height * L.width);
    var bones = []; for (var i = 0; i < NX + FB + 4; i++) bones.push(new THREE.Bone());
    var skel = new THREE.Skeleton(bones, bones.map(function () { return new THREE.Matrix4(); }));
    skel.update = function () { }; // as matrizes são escritas por computeBones
    L.underCol = L.under ? (lum(kit.shirt || '#fff') > 0.55 ? '#f1f2f3' : lum(kit.shirt || '#000') < 0.06 ? '#17191d' : shade(kit.shirt, 0.82)) : '';
    L.calca = kit.calca || '';
    var skinNames = ['core']; if (!isGK) skinNames.push('hands'); if (!L.longa) skinNames.push('arms'); else if (!isGK) skinNames.push('pulso');
    var kitNames = [L.longa ? 'long' : 'shirt', 'low']; if (isGK) kitNames.push('glove');
    var hairName = HAIR[L.hair].mesh, big = o.preview || (o.quality === 'alta' && ref.isUser);
    var st = skinTexture(L, o.preview ? 1024 : big ? 1024 : q.skin, !!o.preview);
    var gl = ['#f4f4f4', '#ff7a1a', '#d7f23c', '#2f7df0'][L.seed % 4];
    var kt = kitTexture(kit, { num: ref.num, name: o.noName ? '' : shirtName(ref), longa: L.longa, boots: L.boots, sock: L.sock, legCol: st.leg, glove: isGK ? gl : null, ref: o.noName }, o.preview || ref.isUser ? 1024 : q.kit), pinta = function (k2) { return kitTexture(k2, { num: ref.num, name: o.noName ? '' : shirtName(ref), longa: L.longa, boots: L.boots, sock: L.sock, legCol: st.leg, glove: isGK ? gl : null, ref: o.noName }, o.preview || ref.isUser ? 1024 : q.kit); };
    if (!o.preview) solta(kt, function () { return pinta(kit).image; });
    var M = q.lambert ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, mats = [], meshes = [];
    function mk(par) { if (q.lambert) { delete par.roughness; delete par.normalMap; delete par.normalScale; delete par.metalness; delete par.envMapIntensity; } var m = new M(par); mats.push(m); return m; }
    var mSkin = mk({ map: st.tex, roughness: 0.58, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 6 });
    var kp = { map: kt, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }; // roupa à frente da pele (o fator vai na pele: no pano, de dois lados, o avesso furava a frente na silhueta)
    if (q.normal) { var nk = L.longa ? 'kitNL' : 'kitNS'; kp.normalMap = shared[nk] || (shared[nk] = tex(cleanMap(nk, '128,128,255'), false)); kp.normalScale = new THREE.Vector2(1.1, 1.1); }
    var mKit = mk(kp); kitShader(mKit, J, L.longa, kit);
    var cab = null, Im = window.Imagem, liso = hairName && !HAIR[L.hair].tex && L.hair !== 6;   // materiais: js/imagem.js
    var mHair = hairName ? mk({ map: imgTex(HAIR[L.hair].tex || hairName, true), color: new THREE.Color(HAIRCOL[L.hairColor]).multiplyScalar(DYE[L.hairColor] || (L.hairColor > 2 ? 0.9 : 0.95)), roughness: HAIR[L.hair].tex || L.hair === 6 ? 1 : 0.74, metalness: 0, alphaTest: 0.4, side: THREE.DoubleSide }) : null;
    if (Im) { Im.pele(mSkin, { fino: q.fino || o.preview, claro: [1, 0.9, 0.7, 0.5, 0.25, 0.1][L.skin], barba: L.beard, olho: window.ASSETS.playerHead && (q.fino || o.preview) ? olhoTex(L.olho) : null }); if (mSkin.userData.cab && window.ASSETS.playerHead) cab = { L: L, u: mSkin.userData.cab, fixa: !!o.preview, perto: !!o.preview, d: 0 }; if (cab && o.preview) { pedeCab(cab); andaCab(); } Im.pano(mKit, q.fino || o.preview); if (mHair) { mHair.color.copy(new THREE.Color(HAIRCOL[L.hairColor]).convertSRGBToLinear().multiplyScalar(L.hairColor > 5 ? 1.5 : 1.9)).addScalar(0.006); Im.cabelo(mHair, !!liso, q.fino && !o.preview); } }
    rostoGL(mSkin, L, V); if (mHair) rostoGL(mHair, L, V);
    function sm(names, mat) { var m = new THREE.SkinnedMesh(geometry(names, 1, V), mat); m.bindMode = 'detached'; m.bind(skel, new THREE.Matrix4()); m.castShadow = q.shadow; m.receiveShadow = q.shadow; m.userData.names = names; body.add(m); meshes.push(m); return m; }
    sm(skinNames, mSkin); var mola = {}, pn = mKit.userData.pano, mk0 = sm(kitNames, mKit); if (pn && q.shadow) { var mDep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); mDep.customProgramCacheKey = function () { return 'pano'; }; mDep.onBeforeCompile = function (s) { panoGL(s, pn, true); }; mk0.customDepthMaterial = mDep; mats.push(mDep); } if (mHair) sm([hairName], mHair);
    var ACC = ['', '#f4f5f6', '#15171b', kit.shirt || '#c8102e'];
    if (L.band && !isGK) sm(['x_band'], mk({ color: new THREE.Color(ACC[L.band % 4]).convertSRGBToLinear(), roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
    if (L.wrist && !L.longa) sm(['x_wrist'], mk({ color: new THREE.Color(ACC[L.wrist % 4]).convertSRGBToLinear(), roughness: 0.9, metalness: 0 }));
    var sh = blob(q.shadow ? 0.45 : 0.75); root.add(sh);
    var Fc = null, mFace = null, mBoca = null, lastRaw = 0;
    function mkFace() { // criado quando o jogador chega perto pela primeira vez
      var g = faceGeo(V); Fc = Fc || new Face(); function one(geo, mat) { var m = new THREE.SkinnedMesh(geo, mat); m.bindMode = 'detached'; m.bind(skel, new THREE.Matrix4()); m.morphTargetInfluences = Fc.w; m.castShadow = meshes[0].castShadow; m.receiveShadow = meshes[0].receiveShadow; body.add(m); return m; }
      mFace = one(g.face, mSkin); var mB = new THREE.MeshLambertMaterial({ vertexColors: true }); rostoGL(mB, L, V); mats.push(mB); mBoca = one(g.boca, mB); mBoca.castShadow = mBoca.receiveShadow = false; mBoca.visible = false;
    }
    function faceStep(act, v, dt) { if (!mFace) return; if (S.lod !== 0) { mBoca.visible = false; return; } Fc.step(act, v, dt); var w = Fc.w; mBoca.visible = w[0] + w[1] + w[2] + w[3] + w[4] > 0.04; }

    // estado de animação
    var S = { ph: (L.seed % 100) / 100, idle: (L.seed % 77) / 77, v: 0, yaw: null, rel: 0, lean: 0, pitch: 0, hy: 0, hp: 0, actW: 0, actClip: null, actPh: 0, actMir: false, actUpper: false, actN: null, lod: -1, frame: L.seed % 6, acc: 0, turn: 0, rdy: 0, ps: 0, pb: 0, ws: 0, wb: 0, sm: false, back: false, tr: null, trP: 0, vm: 0, a2: 0, cd: 0 };
    var e1 = rng(L.seed ^ 0x5bd1), est = { solto: e1() * 0.24, abre: (e1() - 0.35) * 0.075, cot: (e1() - 0.5) * 0.2, f: e1() * 6.28 }; S.bola = 0; // jeito de cada um: amplitude, abertura e cotovelo
    var hand = { t: 0, want: null, from: null, cur: null }, In = new Inertia(), P = new Pose(), cur = new Pose(), first = true, lx = null, lz = null, foot = ref.foot === 'L';
    function setLod(l) { if (S.lod === l) return; S.lod = l; if (cab && !cab.fixa) { cab.perto = l === 0; if (l === 0) pedeCab(cab); else if (!cab.pronta) soltaCab(cab); } var c = l === 1 && q.fino && D.face ? 0 : l;      // à meia distância a cabeça e a pele continuam completas: a versão reduzida entorta a boca
      if (D.face) { if (c === 0 && !mFace) mkFace(); if (mFace) { mFace.visible = c === 0; if (l) mBoca.visible = false; } } for (var i = 0; i < meshes.length; i++) { var nn = meshes[i].userData.names; meshes[i].geometry = geometry(nn, nn === skinNames || nn[0] === hairName ? c : l, V); } if (pn) { var pc = panoC[kitNames[0] + l]; pn.pTex.value = pc.tex; pn.pN.value = pc.n; } mKit.normalMap && (mKit.normalScale.setScalar(l > 1 ? 0.6 : 1.1)); }

    function pose(p, m, dt) {
      var v = Math.hypot(p.vx || 0, p.vz || 0), fx = p.fx, fz = p.fz; if (fx == null || (fx === 0 && fz === 0)) { fx = 0; fz = 1; }
      var yaw = Math.atan2(fx, fz); if (S.yaw === null) S.yaw = yaw;
      var dy = wrapPi(yaw - S.yaw), k = 1 - Math.exp(-dt * (p.act && ACT[p.act.name] && ACT[p.act.name].at ? 28 : 14)), om = 0; S.yaw = wrapPi(S.yaw + dy * k); if (dt > 0) om = clamp(dy * k / dt, -7, 7); S.turn += (om - S.turn) * (1 - Math.exp(-dt * 7));
      root.rotation.y = S.yaw;
      var acc = dt > 0 ? (v - S.v) / dt : 0; S.v += (v - S.v) * (1 - Math.exp(-dt * 12)); v = S.v; S.acc += (clamp(acc, -8, 8) - S.acc) * (1 - Math.exp(-dt * 5));
      // direção do movimento relativa ao corpo
      var rel = 0, back = false, cut = 0, ar = 0; if (v > 0.35) { rel = wrapPi(Math.atan2(p.vx, p.vz) - S.yaw); ar = rel; if (Math.abs(rel) > (S.back ? 1.6 : 1.9)) { back = true; rel = wrapPi(rel + Math.PI); } rel = clamp(rel, -1.25, 1.25); }
      if (back !== S.back) { S.back = back; if (v > 0.5) cut = 0.22; }
      S.rel += (rel - S.rel) * (1 - Math.exp(-dt * 9));
      // passo lateral e corrida de costas têm clipe próprio até uns 5 m/s
      var aa = Math.abs(ar), slow = sm01((v - 0.35) / 0.5) * (1 - sm01((v - 4.8) / 1.2)), ks = 1 - Math.exp(-dt * 9);
      S.ws += (sm01((aa - 0.8) / 0.45) * sm01((2.5 - aa) / 0.4) * slow * (isGK ? 1 : 1 - sm01((v - 1.7) / 0.9)) - S.ws) * ks; S.wb += (sm01((aa - 2.15) / 0.4) * slow - S.wb) * ks;
      // locomoção: mistura das duas marchas vizinhas, fase proporcional à distância percorrida
      var vr = v; if (v < 0.8 && Math.abs(S.turn) > 0.8) v = Math.max(v, Math.min(1.05, (Math.abs(S.turn) - 0.5) * 0.3)); // gira no lugar dando passos
      var gi = 0; while (gi < GAITS.length - 2 && v > GAITS[gi + 1].v) gi++;
      var g0 = GAITS[gi], g1 = GAITS[gi + 1], t = clamp((v - g0.v) / (g1.v - g0.v), 0, 1), stride = (gi === 0 ? g1.s * lerp(0.62, 1, t) : lerp(g0.s, g1.s, t) * (1 + Math.max(0, v - 8.6) * 0.09)) * L.height;
      if (back) stride *= 0.8; S.ph += (back ? -1 : 1) * v * dt / stride; S.ph -= Math.floor(S.ph);
      // com a bola, a passada segue a fase do motor: o pé chega à frente no instante do toque
      if (p.gph != null && v > 0.5 && !back) { var gd = p.gph - S.ph; gd -= Math.round(gd); S.ph += gd * (1 - Math.exp(-dt * (p.hasBall ? 14 : 4))); S.ph -= Math.floor(S.ph); }
      S.idle += dt / 3.4; if (S.mc > 0) S.mc -= dt; if ((p.calm || S.mc > 0) && gi < 2) { var gz = S.mc > 0 ? MANCA : CALM; if (gi === 0) g1 = gz; else g0 = gz; }
      if (gi === 0) { sample(g0.c, S.idle, false, P); if (S.rdy > 0.01) { sample(D.clips.ready, 0, false, T1); if (isGK) blend(P, T1, S.rdy); else { blend(P, T1, S.rdy, 0, 6); blend(P, T1, S.rdy * 0.4, 6, 14); blend(P, T1, S.rdy, 14, NB); } } sample(g1.c, S.ph, false, T1); blend(P, T1, Math.min(1, t * 1.5)); }
      else { sample(g0.c, S.ph, false, P); sample(g1.c, S.ph, false, T1); blend(P, T1, t); blend(P, g0.m, (1 - t) * est.solto, 6, 14); blend(P, g1.m, t * est.solto, 6, 14); }
      // de frente para quem tem a bola: joelhos dobrados e tronco baixo
      var od = m && m.phase === 'play' && !isGK && !p.act && !p.hasBall ? m.ball.owner : null, mq = 0; if (od && od.team != null && od.team !== p.team) { var odx = od.x - p.x, odz = od.z - p.z, odd = Math.hypot(odx, odz); if (odd < 7 && (odx * fx + odz * fz) > odd * 0.4) mq = (1 - sm01((odd - 4) / 3)) * (1 - sm01((vr - 1.6) / 2)); }
      S.mk = (S.mk || 0) + (mq - (S.mk || 0)) * (1 - Math.exp(-dt * 6)); if (S.mk > 0.02) { sample(D.clips.marca, S.idle * (D.clips.ar_marca2 ? 1.1 : 1.5), foot, T1); blend(P, T1, S.mk * 0.85 * (1 - 0.6 * sm01((vr - 0.3) / 1.2)), 0, 1); blend(P, T1, S.mk * 0.85 * (1 - 0.8 * sm01((vr - 0.3) / 1)), 1, 14); blend(P, T1, S.mk * 0.85 * (1 - sm01((vr - 0.3) / 1.2)), 14, NB); }
      var live = m && m.phase === 'play', near = m && m.ball ? Math.hypot(m.ball.x - p.x, m.ball.z - p.z) : 99, wr = isGK ? (live && near < 38 ? 0.9 : 0.25) : (live && near < 22 ? 0.42 : 0.12); S.rdy += (wr - S.rdy) * (1 - Math.exp(-dt * 4));
      // quadril aponta para o movimento e o tronco compensa
      if (Math.abs(S.rel) > 0.01) { var rl = S.rel * (1 - S.ws), rt = clamp(rl * 0.8, -0.75, 0.75); preRot(P.q, 0, 0, 1, 0, rl); preRot(P.q, SP1 * 4, 0, 1, 0, -rt * 0.34); preRot(P.q, SP2 * 4, 0, 1, 0, -rt * 0.34); preRot(P.q, CHEST * 4, 0, 1, 0, -rt * 0.32); }      // o tronco torce até uns 43 graus; o resto acompanha a corrida
      if (S.ws > 0.02) { var left = ar > 0; if (left !== S.sm && S.ws > 0.1) cut = Math.max(cut, 0.2); S.sm = left; S.ps += vr * dt / (1.634 * L.height * lerp(0.72, 0.92, clamp(vr / 1.4, 0, 1))); sample(D.clips.side, S.ps, left, T1); var u0 = T1.q[0], u1 = T1.q[1], u2 = T1.q[2], u3 = T1.q[3]; T1.q[0] = u0 * 0.35; T1.q[2] = u2 * 0.35; u0 = 1 / Math.sqrt(T1.q[0] * T1.q[0] + u1 * u1 + T1.q[2] * T1.q[2] + u3 * u3); for (var qi = 0; qi < 4; qi++) T1.q[qi] *= u0; blend(P, T1, S.ws * 0.92, 0, 1); for (qi = 0; qi < 3; qi++) P.h[qi] = lerp(P.h[qi], T1.h[qi], S.ws * 0.12); blend(P, T1, S.ws * 0.45, 1, 14); blend(P, T1, S.ws * 0.92, 14, NB); }
      if (S.wb > 0.02) { S.pb += vr * dt / (2.216 * L.height * lerp(0.72, 0.97, clamp(vr / 1.4, 0, 1))); sample(D.clips.back, S.pb, false, T1); blend(P, T1, S.wb); }
      // arrancada e freada (captura): entram sozinhas quando a velocidade muda depressa, sem bola
      S.cd -= dt; S.vm = Math.max(vr, S.vm - dt * 9); S.a2 += (clamp(acc, -14, 14) - S.a2) * (1 - Math.exp(-dt * 14)); var cb = p.hasBall ? 1 : 0, can = !p.act && !(p.kick && !p.kick.done) && !(p.prot > 0.3) && S.ws + S.wb < 0.15 && !isGK;
      if (!S.tr && can && dt < 0.06) { if (S.a2 < (cb ? -5 : -6.5) && S.vm > (cb ? 4 : 4.8) && vr > 1.2 && S.cd <= 0) { S.tr = 'brake'; S.trC = null; S.cd = cb ? 1.1 : 2; S.trP = lerp(0.42, 0.18, clamp((vr - 3.5) / 3, 0, 1)); cut = 0.15; } else if (S.a2 > 3.6 && vr > 0.5 && vr < 2.2 && S.vm < 2.6) { S.tr = 'burst'; S.trC = null; S.trP = 0.36; cut = 0.12; } }
      if (S.tr) { if (!S.trC) { S.trN = (S.trN || L.seed) + 1; var tv = TRS[S.tr]; S.trC = D.clips[tv[S.trN % tv.length]]; if (S.tr !== 'vira') S.trM = false; } S.trP += dt / S.trC.dur; if (S.tr !== 'brake') S.ph = (3 + (S.trC.fase || 0.5) + (S.trM ? 0.5 : 0) + (S.trP - 1) * 1.3) % 1; // a passada sai da arrancada já no pé certo
        if (!can || S.trP >= 1 || (S.tr === 'brake' ? S.acc > 1 || vr < 0.2 && S.trP > 0.85 : S.tr === 'vira' ? vr < 1.2 : S.a2 < -1)) { S.tr = null; cut = Math.max(cut, 0.2); } else sample(S.trC, S.trP, S.trM, P); }
      v = vr;
      // corte: finca a perna de fora, baixa o quadril e puxa o tronco para o lado novo; os braços abrem
      var gq = !isGK && !p.act && vr > 1 ? sm01((Math.abs(S.turn) * Math.max(vr, 2.2) - 7) / 13) : 0; S.gw = (S.gw || 0) + (gq - (S.gw || 0)) * (1 - Math.exp(-dt * (gq > (S.gw || 0) ? 16 : 7))); if (gq > 0.05) S.gs = S.turn > 0 ? 1 : -1;
      if (S.gw > 0.02) { var gw = S.gw * (S.tr === 'vira' ? 0.25 : S.tr ? 0.6 : 1), gs = S.gs || 1, fo = gs > 0 ? 72 : 56, de = gs > 0 ? 56 : 72;
        P.h[1] -= 0.075 * gw; preRot(P.q, fo, 0, 0, 1, -gs * 0.34 * gw); preRot(P.q, fo + 4, 1, 0, 0, 0.22 * gw); preRot(P.q, de, 1, 0, 0, -0.3 * gw); preRot(P.q, de + 4, 1, 0, 0, 0.5 * gw);
        preRot(P.q, SP1 * 4, 0, 1, 0, gs * 0.26 * gw); preRot(P.q, SP1 * 4, 1, 0, 0, 0.14 * gw); preRot(P.q, NECK * 4, 0, 1, 0, gs * 0.2 * gw); preRot(P.q, 28, 0, 0, 1, (gs > 0 ? 0.2 : 0.5) * gw); preRot(P.q, 44, 0, 0, 1, -(gs > 0 ? 0.5 : 0.2) * gw); }
      // inclinação: curva (força centrípeta) e aceleração
      var ln = clamp(-S.turn * v * 0.028, -0.34, 0.34), pt = clamp(S.acc * 0.022, -0.16, 0.2) * Math.min(1, v); S.lean += (ln - S.lean) * (1 - Math.exp(-dt * 8)); S.pitch += (pt - S.pitch) * (1 - Math.exp(-dt * 6));
      if (Math.abs(S.lean) > 0.004 || Math.abs(S.pitch) > 0.004) { preRot(P.q, 0, 0, 0, 1, S.lean); preRot(P.q, 0, 1, 0, 0, S.pitch); P.h[0] -= Math.sin(S.lean) * 0.9; P.h[2] += Math.sin(S.pitch) * 0.9; P.h[1] -= (1 - Math.cos(S.lean)) * 0.9; }
      // goleiro atento: base baixa parado e mãos prontas também andando
      if (isGK && !p.act && !p.kick && S.rdy > 0.3 && !(m && m.ball && m.ball.held)) { if (D.clips.ar_gkpronto) sample(D.clips.ar_gkpronto, S.idle * 1.4, false, T1); else sample(D.clips.ready, 0, false, T1); var rq = S.rdy * 0.85 * (1 - sm01((vr - 0.6) / 2.4)); var cq = near < 9 ? sm01((9 - near) / 4) : 0; blend(P, T1, Math.max(rq, cq * 0.34)); blend(P, T1, Math.max(S.rdy * 0.6 * (1 - sm01((vr - 4) / 2)), cq * 0.8), 1, 14); }   // no um contra um chega agachado, de braços abertos
      // parado: o peso passa devagar de uma perna para a outra, com os pés no lugar
      if (!isGK && !p.act && vr < 0.4 && !p.seat) { var sx = 0.024 * Math.sin(S.idle * 2.1 + est.f) * (1 - vr / 0.4) * (1 - S.rdy), sa = -sx / 0.93; P.h[0] += sx; preRot(P.q, 56, 0, 0, 1, sa); preRot(P.q, 72, 0, 0, 1, sa); preRot(P.q, FOOT_L * 4, 0, 0, 1, -sa); preRot(P.q, FOOT_R * 4, 0, 0, 1, -sa); preRot(P.q, SP1 * 4, 0, 0, 1, sa * 0.8); }
      // parado com a bola há um instante: descansa a sola em cima dela (movimento gravado)
      var so = D.clips.ar_sola && !isGK && p.hasBall && !p.act && !p.kick && !(p.prot > 0.3) && vr < 0.25 && m && m.ball && m.ball.y < 0.2 && Math.hypot(m.ball.x - p.x, m.ball.z - p.z) < 0.75; S.so = so ? (S.so || 0) + dt : 0; S.sw = (S.sw || 0) + ((S.so > 0.45 ? 1 : 0) - (S.sw || 0)) * (1 - Math.exp(-dt * (so ? 6 : 14)));
      if (S.sw > 0.02) { sample(D.clips.ar_sola, 0.5 + 0.35 * Math.sin(S.idle * 2), false, T1); blend(P, T1, S.sw); }
      // ação
      var a = p.act, dbl = a && !isGK && window.Keeper3D && Keeper3D.DRIB[a.name], A = a && a.name && !dbl && ACT[a.name];      // dribles: passada + pé na bola, sem gravação por cima
      if (A) {
        if (S.actN !== a.name || a.t < S.actT - 0.05) { S.actN = a.name; S.nA = (S.nA || 0) + (A.kick || a.name === 'header' ? 1 : 0); S.actClip = D.clips[a.name === 'fall' && QUEDA[a.v] || A.c[(L.seed + S.nA + Math.floor(a.dur * 97)) % A.c.length]]; if (a.name === 'fall' && a.v === 2) S.mc = a.dur + 3; S.actMir = A.mir ? true : (A.dom || A.mirK) && a.k && a.k.mir != null ? a.k.mir : A.kick ? foot : false; S.actPh = a.ph0 || 0; cut = A.kick ? 0.1 : a.name.indexOf('dive') === 0 ? 0.12 : A.loop || A.upper ? 0.3 : 0.16; }
        S.actT = a.t; S.actUpper = !!A.upper || (!!A.half && v > 1.6 && !A.dom);
        S.actPh = A.upper || A.loop ? S.actPh + (A.passo ? Math.max(dt * A.rate * 0.6, vr * dt / stride * A.passo) : dt * A.rate) * (a.rt || 1) : clamp(a.t / (a.dur || 1), 0, 1); if (A.at) S.actPh = S.actPh < A.at[0] ? S.actPh / A.at[0] * A.at[1] : A.at[1] + (S.actPh - A.at[0]) / (1 - A.at[0]) * (1 - A.at[1]); S.actW = A.kick && !A.half && v > 1.5 ? 1 - sm01((S.actPh - 0.7) / 0.3) * 0.9 : A.dom ? (S.actPh < A.at[1] ? 1 : 1 - sm01((S.actPh - A.at[1]) / 0.45) * 0.92 * clamp((v - 0.8) / 2, 0, 1)) : 1; // correndo, o domínio não trava as pernas; o fim do chute já se dissolve na corrida
      } else { if (S.actN) cut = Math.max(cut, ACT[S.actN] && (ACT[S.actN].upper || ACT[S.actN].loop) ? 0.5 : 0.26); S.actN = null; S.actW = 0; }
      if (S.actW > 0 && S.actClip) { S.actClip.wrap = S.actClip.loop; if (!((isGK || a && (a.name === 'bicicleta' || a.name === 'peixinho')) && a && window.Keeper3D && Keeper3D.pose(a, D, T2, T1, sample, blend))) sample(S.actClip, S.actPh, S.actMir, T2); if (S.actUpper) { if (A && A.solto) { blend(P, T2, S.actW * lerp(0.96, 0.62, sm01((v - 1) / 3)), 1, 4); blend(P, T2, S.actW * 0.98, 4, 14); } else blend(P, T2, S.actW * 0.96, 1, 14); if (S.actN === 'celebrate' && v < 0.6) P.h[1] += Math.abs(Math.sin(S.actPh * Math.PI * 2)) * 0.16 * S.actW; } else { if (A && A.dx) { var kx = Math.sin(Math.PI * clamp(S.actPh / (A.at[1] * 2), 0, 1)); T2.h[0] += (foot ? -1 : 1) * A.dx * kx; } var kd = A && A.dom ? clamp((v - 1.4) / 2.4, 0, 1) : 0, lg = S.actW * lerp(1, S.actN === 'peito' ? 0.15 : S.actN === 'coxa' || S.actN === 'dom_alto' ? 0.85 : 0.35, kd); if (kd > 0) { blend(P, T2, lg, 0, 1); blend(P, T2, S.actW, 1, 14); blend(P, T2, lg, 14, NB); } else blend(P, T2, S.actW); if (A && A.dom && a.k && a.k.dy > 0.02) P.h[1] += a.k.dy * Math.sin(Math.PI * clamp(S.actPh / (A.at[1] * 2), 0, 1)); } }
      if (S.actN === 'carretilha') { // o calcanhar levanta a bola por trás do corpo
        var cw = Math.sin(Math.PI * clamp((a.t / a.dur) / 0.55, 0, 1)), cp = foot ? 72 : 56; preRot(P.q, SP1 * 4, 1, 0, 0, 0.3 * cw); preRot(P.q, cp, 1, 0, 0, 0.35 * cw); preRot(P.q, cp + 4, 1, 0, 0, 1.5 * cw);
      }
      if (S.actW > 0.02 && S.actN && !ACRO[S.actN] && (S.actN.indexOf('fe_') === 0 || PULSO[S.actN])) soltaBracos(P.q, S.actN, S.actW, S.ph, L.seed);
      if (p.seat) P.h[1] += p.seat;
      In.run(P, cut, dt);
      // olhar para a bola
      var ty = 0, tp = 0; if (m && m.ball && !(S.actN === 'fall' || S.actN === 'sad')) { var bx = m.ball.x - p.x, bz = m.ball.z - p.z, d = Math.hypot(bx, bz); if (d > 0.25) { ty = wrapPi(Math.atan2(bx, bz) - S.yaw); if (Math.abs(ty) > 2.3) ty = 0; ty = clamp(ty, -1.15, 1.15); tp = clamp(Math.atan2(1.62 * L.height - (m.ball.y || 0), Math.max(d, 0.5)), -0.55, 0.6) * (d < 12 ? 1 : 0.5); } }
      var hk = 1 - Math.exp(-dt * 7), w = 1 - (S.actW > 0.5 && !S.actUpper ? 0.55 : 0); S.hy += (ty * w - S.hy) * hk; S.hp += (tp * 0.75 * w - S.hp) * hk;
      preRot(P.q, CHEST * 4, 0, 1, 0, S.hy * 0.14); preRot(P.q, NECK * 4, 1, 0, 0, S.hp * 0.4); preRot(P.q, NECK * 4, 0, 1, 0, S.hy * 0.38); preRot(P.q, HEAD * 4, 1, 0, 0, S.hp * 0.5); preRot(P.q, HEAD * 4, 0, 1, 0, S.hy * 0.42);
      if (isGK && window.Keeper3D) Keeper3D.reach(p, m, S, L, S.yaw, P, J, D.man.par, CLAV, dt);
      if (!isGK && S.lod < 2 && window.Keeper3D) {
        S.pr = (S.pr || 0) + ((p.prot > 0.3 ? 1 : 0) - (S.pr || 0)) * (1 - Math.exp(-dt * 9)); if (S.pr > 0.02) Keeper3D.protege(S, D, P, T1, sample, blend, S.pr);
        if (p.act && p.act.name === 'tropeco') Keeper3D.tropeco(P, p.act); else if (p.act && p.act.name === 'fall') Keeper3D.queda(P, p.act); else if (p.act) { S.pd = foot ? 1 : -1; Keeper3D.batida(p, m, S, L, S.yaw, P, J, D.man.par); }
      }
      // postura de quem conduz: tronco sobre a bola, pés mais afastados e joelhos soltos; os braços abrem mais abaixo
      if (!isGK) { S.bola += ((p.hasBall && !p.seat ? 1 : 0) - S.bola) * hk; var po = S.bola * (1 - S.actW * 0.8) * (1 - (S.sw || 0)); if (po > 0.01) { var pa = 0.05 + 0.02 * sm01((v - 2) / 3); preRot(P.q, 4, 1, 0, 0, 0.13 * po); preRot(P.q, NECK * 4, 1, 0, 0, -0.07 * po); preRot(P.q, 56, 0, 0, 1, pa * po); preRot(P.q, 72, 0, 0, 1, -pa * po); preRot(P.q, 64, 0, 0, 1, -pa * po); preRot(P.q, 80, 0, 0, 1, pa * po); } }
      if (!isGK && (p.hasBall && !p.act && !p.kick || S.tq && S.tq.w > 0.02) && S.lod < 2 && window.Keeper3D) { S.pd = foot ? 1 : -1; if (S.sw > 0.02) Keeper3D.sola(p, m, S, L, S.yaw, P, J, D.man.par); Keeper3D.toque(p, m, S, L, S.yaw, P, J, D.man.par, dt); }      // condução: o pé toca a bola a cada passada
      if (!isGK && S.lod < 2 && window.Keeper3D && (dbl || S.dr)) Keeper3D.drible(p, m, S, L, S.yaw, P, J, D.man.par, dt);
      // na curva os braços abrem para equilibrar, o de fora um pouco mais
      var tl = (S.actW > 0.5 ? 0.25 : 1) * sm01((v - 2) / 2), tb = Math.min(0.3, Math.abs(S.lean) * 0.75) * tl; if (!isGK) { var ej = (1 - S.actW), solto = sm01((v - 1) / 2) * ej, ab = Math.max(S.bola, S.rec = Math.max(0, (S.rec || 0) - dt * 1.5)), fora = (0.1 + 0.42 * ab) * solto, eb = est.abre * ej + (0.05 + 0.33 * ab) * solto; if (fora > 0.01) { preRot(P.q, 28, 0, 1, 0, fora); preRot(P.q, 44, 0, 1, 0, -fora); } preRot(P.q, 28, 0, 0, 1, eb); preRot(P.q, 44, 0, 0, 1, -eb); preRot(P.q, 32, 0.755, 0.656, 0, -est.cot * ej); preRot(P.q, 48, 0.755, -0.656, 0, -est.cot * ej); } if (tb > 0.01) { preRot(P.q, 28, 0, 0, 1, tb * (S.lean > 0 ? 0.7 : 1.15)); preRot(P.q, 44, 0, 0, 1, -tb * (S.lean > 0 ? 1.15 : 0.7)); }
      if (S.lod < 2 && window.Keeper3D && !isGK) Keeper3D.rente(S, P, J, D.man.par, dt, !p.seat && (!p.act || dbl || S.actUpper && S.actN !== 'celebrate') && !(p.kick && !p.kick.done));
      // pé de apoio fincado no gramado: some o deslize entre a passada e o deslocamento
      if (S.lod < 2 && window.Keeper3D && !(isGK && live)) Keeper3D.finca(p, S, L, P, J, D.man.par, dt, !p.seat && !p.kick && (!p.act || !A || S.actUpper || A.loop || S.actW < 0.05) && S.actN !== 'fe_giro' && S.actN !== 'sit' && S.actN !== 'gk_chao' && S.actN !== 'senta_chao' && S.actN !== 'fe_remo' ? (live && v > 2 && !p.act ? 2 : 1) : 0);
      S.palmas = !p.maos && S.lod < 2 && S.actW > 0.4 && (S.actN === 'clap' || S.actN === 'palmas_alto') ? palmas(S, L, dt, S.actN !== 'clap') : S.lod < 2 && S.actN === 'trofeu_alto' && !(p.maos && p.maos.L) ? aceno(S, dt) : null;
      if (S.lod < 2 && window.Keeper3D && !(isGK && (p.act || S.gkw > 0.05)) ) Keeper3D.bracos(P.q, P.h, J, D.man.par, CLAV);
      if ((p.maos || S.palmas || p.jeito || S.mw) && window.Scenes2) { Scenes2.corpo(p, S, L, P, J, D.man.par, CLAV, hands(V).eixo, dt); if (S.mw && S.lod < 2 && window.Keeper3D && !isGK) Keeper3D.bracos(P.q, P.h, J, D.man.par, CLAV); }      // cenas: mãos presas a um ponto do mundo
      computeBones(P, J, skel.boneMatrices, 1); panoMola(skel.boneMatrices, mola, dt); if (!isGK && S.lod < 2) poseHands(skel.boneMatrices, hand, V, o.hand || p.dedos || handShape(S.actN, S.tr, v, S.wb + S.ws > 0.4), dt);
      skel.boneTexture && (skel.boneTexture.needsUpdate = true);
      // sombra de contato acompanha o quadril
      var hx = GP[0], hz = GP[2], lift = clamp(GP[1] - 1.05, 0, 0.6), low = clamp((0.75 - GP[1]) / 0.55, 0, 1); sh.position.set(hx * 0.9, 0.018, hz * 0.6); sh.scale.set(lerp(0.95, 1.7, low) * (1 - lift * 0.5), 1, lerp(0.8, 1.05, low) * (1 - lift * 0.5)); sh.material.opacity = (q.shadow ? 0.45 : 0.75) * (1 - lift);
    }
    var pend = 0, api = {
      root: root, look: L, meshes: meshes, sombra: function (on) { sh.visible = on; }, aquece: function () { meshes.forEach(function (x) { geometry(x.userData.names, 0, V); }); if (D.face) faceGeo(V); },   // malhas de perto prontas antes do primeiro close
      update: function (p, m, dt, camera) {
        dt = Math.min(dt || 0, 0.1); root.visible = p.onPitch !== false; if (!root.visible) return;
        root.position.set(p.x, 0, p.z); pend += dt; var d = 6;
        if (camera) { var cx = camera.position.x - p.x, cy = camera.position.y - 1, cz = camera.position.z - p.z, f = camera.fov ? camera.fov / 40 : 1; d = Math.sqrt(cx * cx + cy * cy + cz * cz) * f; }
        var l0 = p.closeup ? Math.max(6, q.lod[0]) : q.lod[0], l = d < l0 ? 0 : d < q.lod[1] ? 1 : 2; if (S.lod >= 0 && l !== S.lod) { var lim = Math.min(l, S.lod) ? q.lod[1] : l0; /* em cena (closeup) o rosto aparece mesmo na qualidade baixa */ if (Math.abs(d - lim) < lim * 0.06) l = S.lod; } setLod(l);
        if (cab) { cab.d = d; if (l === 0 && S.frame % 20 === 0) { pedeCab(cab); andaCab(); } } S.frame++; var ev = p.closeup || p.act && d < 45 ? 1 : d < q.half ? 1 : d < q.third ? 2 : 3; if (!first && S.frame % ev) return;
        first = false; pose(p, m, pend); faceStep(p.act && p.act.name, S.v, pend); pend = 0;
      },
      // posição mundial de um osso ('head','handL','handR','footL','footR','hips') após o último update; na mão, o centro da palma
      bone: function (n, out) {
        var j = { head: HEAD, handL: HAND_L, handR: HAND_R, footL: FOOT_L, footR: FOOT_R, hips: HIPS }[n], M = skel.boneMatrices, m = j * 16, x = J[j][0], y = J[j][1], z = J[j][2]; out = out || new THREE.Vector3();
        if (j === HAND_L || j === HAND_R) { var f = J[j - 1]; x += (x - f[0]) * 0.36; y += (y - f[1]) * 0.36; z += (z - f[2]) * 0.36; }
        out.set(M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12], M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13], M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]);
        root.updateMatrixWorld(true); return body.localToWorld(out);
      },
      joint: function (j, out, off) { var e = skel.boneMatrices, k = j * 16, a = off ? [J[j][0] + off[0], J[j][1] + off[1], J[j][2] + off[2]] : J[j], b = body.scale; out = out || new THREE.Vector3(); out.set((e[k] * a[0] + e[k + 4] * a[1] + e[k + 8] * a[2] + e[k + 12]) * b.x, (e[k + 1] * a[0] + e[k + 5] * a[1] + e[k + 9] * a[2] + e[k + 13]) * b.y, (e[k + 2] * a[0] + e[k + 6] * a[1] + e[k + 10] * a[2] + e[k + 14]) * b.z); return out.applyAxisAngle(root.up, root.rotation.y).add(root.position); },
      setKit: function (k2) { var o2 = kitTexture(k2, { num: ref.num, name: o.noName ? '' : shirtName(ref), longa: L.longa, boots: L.boots, sock: L.sock, legCol: st.leg, glove: isGK ? gl : null, ref: o.noName }, o.preview || ref.isUser ? 1024 : q.kit); mKit.map.dispose(); mKit.map = o2; if (!o.preview) solta(o2, function () { return pinta(k2).image; }); mKit.userData.cuff.cT.value.set(trimOf(k2)).convertSRGBToLinear(); },
      refaz: function () { [st.tex, mKit.map].forEach(function (t) { if (t.userData.refaz) t.userData.refaz(); }); if (cab && !cab.fixa && CAB.indexOf(cab) >= 0) { soltaCab(cab); if (cab.perto) { pedeCab(cab); andaCab(); } } },   // contexto 3D perdido: pinta de novo
      dispose: function () { vivos.delete(api); if (root.parent) root.parent.remove(root); releaseSkin(st); if (cab) soltaCab(cab); mKit.map.dispose(); mats.forEach(function (x) { x.dispose(); }); sh.material.dispose(); skel.dispose(); },
      // rosto: talk 0..1 (null = automático), mood 'grito' | 'feliz' | 'triste' | 'esforco' | 'folego' | null (undefined = pela ação)
      face: function (f) { Fc = Fc || new Face(); if ('talk' in f) Fc.talk = f.talk; if ('mood' in f) Fc.mood = f.mood; return Fc; },
      _pose: pose, _S: S, _setLod: setLod, _raw: function (clip, ph, mir) { var now = performance.now(); if (!lastRaw && mFace) { for (var i = 0; i < 12; i++) faceStep(clip, 0, 0.05); Fc.w[6] = 0; Fc.bt = 9; } else faceStep(clip, 0, Math.min(0.05, (now - lastRaw) / 1000)); lastRaw = now; /* foto: já entra com a expressão */ sample(D.clips[clip], ph, mir, P); if (!isGK && window.Keeper3D) Keeper3D.bracos(P.q, P.h, J, D.man.par, CLAV); computeBones(P, J, skel.boneMatrices, 1); if (!isGK) poseHands(skel.boneMatrices, hand, V, api._hand || handShape(/^(jog|sprint|burst|brake)/.test(clip) ? null : clip, clip, clip === 'sprint' ? 9 : /^jog/.test(clip) ? 4 : 0), 9); skel.boneTexture && (skel.boneTexture.needsUpdate = true); return GP; }
    };
    setLod(1); vivos.add(api); return api;
  }
  var vivos = new Set();   // todos os jogadores montados (sombras projetadas)
  function create(o) { return build(o || {}); }

  var REFKIT = { referee: { shirt: '#f2d21b', shirt2: '#141414', pattern: 'solid', shorts: '#141414', socks: '#141414', num: '#141414' }, assistant: { shirt: '#f2d21b', shirt2: '#141414', pattern: 'solid', shorts: '#141414', socks: '#141414', num: '#141414' } };
  function createReferee(o) {
    o = o || {}; var kind = o.kind || 'referee', id = 'ref-' + kind + (o.id || 0);
    return build({ ref: { id: id, name: '', num: '', height: 180, app: { skin: hash(id) % 4 + 1, hair: [1, 2, 4][hash(id) % 3], hairColor: 0, beard: 0, boots: 1 } }, kit: o.kit || REFKIT[kind] || REFKIT.referee, quality: o.quality, noName: true });
  }

  // ---------- prévia para o menu ----------
  function createPreview(cv, o) {
    var renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30), pl = null, raf = 0, dead = false, last = 0, ang = 0.35, drag = null, tok = 0, zoom = (o && o.focus) || 'body';
    window.Grade.apply(renderer, 'estudio'); renderer.setClearColor(0, 0); window.Grade.lights(scene); var amb = window.Imagem ? window.Imagem.estudio(renderer, scene, 0.7) : null; // luz e tom: js/grade.js; reflexo: js/imagem.js
    var piv = new THREE.Group(); scene.add(piv);
    function size() { var w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height, r = Math.min(window.devicePixelRatio || 1, 2); if (cv._w !== w || cv._h !== h) { cv._w = w; cv._h = h; renderer.setPixelRatio(r); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
    function set(n) {
      o = Object.assign({}, o, n); if (n && n.focus) zoom = n.focus; var my = ++tok; return load().then(function () {
        if (dead || my !== tok) return; if (pl) { pl.dispose(); }
        pl = build({ ref: o.ref || {}, kit: o.kit || {}, isGK: o.isGK || (o.ref && o.ref.pos === 'GK'), quality: 'alta', preview: true }); pl._setLod(0); piv.add(pl.root); pl.root.traverse(function (x) { x.castShadow = x.receiveShadow = false; });
      });
    }
    // parado; só gira com o dedo (no palco girado em retrato, o horizontal do jogo é o vertical da tela)
    function along(e) { return window.STAGE && window.STAGE.rot ? e.clientY : e.clientX; }
    cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
    function down(e) { drag = { x: along(e), a: ang }; } function move(e) { if (drag) ang = drag.a + (along(e) - drag.x) * 0.012; } function up() { drag = null; }
    cv.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    var time = 0;
    function frame(ts) {
      if (dead) return; raf = requestAnimationFrame(frame); var dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; size(); time += dt; piv.rotation.y = ang;
      var face = zoom === 'face'; cam.position.set(0, face ? 1.66 : 1.12, face ? 1.55 : (cam.aspect < 0.62 ? 4.6 * 0.62 / cam.aspect : 4.6)); cam.lookAt(0, face ? 1.62 : 0.92, 0);
      if (pl) pl._raw('pose', time / 3.6, false); renderer.render(scene, cam);
    }
    set(o); raf = requestAnimationFrame(frame);
    return { set: set, dispose: function () { dead = true; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (pl) pl.dispose(); if (amb) amb.dispose(); renderer.dispose(); }, get angle() { return ang; }, set angle(v) { ang = v; } };
  }

  window.Players3D = { _braco: function (P, J) { return Keeper3D.bracos(P.q, P.h, J, D.man.par, 0, true); }, _GP: GP, _coxa: function () { return coxaGL.R; }, _anda: andaCab, _cab: function () { return { cab: CAB.length, fila: filaCab.length, pintando: pintandoCab, prontas: CAB.filter(function (e) { return e.pronta; }).length, tem: !!window.ASSETS.playerHead }; }, bolaNoPe: bolaNoPe, vivos: vivos, load: load, create: create, createReferee: createReferee, createPreview: createPreview, HAIR_LABELS: ['Raspado', 'Máquina', 'Curto', 'Topete', 'Penteado para trás', 'Franja lateral', 'Black power', 'Tranças nagô', 'Rabo de cavalo', 'Longo', 'Moicano', 'Topo reto', 'Cachos com degradê', 'Twists', 'Dreads', 'Coque'], HAIR_COLORS: HAIRCOL, BOOT_COLORS: BOOTS.map(function (b) { return b[0]; }), BEARD_LABELS: ['Sem barba', 'Por fazer', 'Cavanhaque', 'Cheia', 'Bigode', 'Só no queixo', 'Contorno'], _data: function () { return D; } };
})();
