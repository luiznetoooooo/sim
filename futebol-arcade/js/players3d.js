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
  var HAIRCOL = ['#17120f', '#2e2019', '#54371f', '#8d6233', '#cfa763', '#8f8a84', '#e9e2cf', '#a3281c', '#2352c9', '#d8579f'];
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
    ['#d9b04a', '#1a1408', '#fff6dc'], ['#7a3ff2', '#ffffff', '#d8f13a'], ['#0b0c0e', '#0b0c0e', '#3a3d44'], ['#0d7a4a', '#ffe14a', '#ffffff']
  ];
  // parâmetros por qualidade: tamanho de textura e distâncias de troca de LOD (m)
  var Q = {
    baixa: { kit: 512, skin: 256, lod: [3.5, 17], half: 18, third: 34, lambert: true, normal: false, shadow: false },
    media: { kit: 512, skin: 512, lod: [7, 26], half: 26, third: 48, lambert: false, normal: true, shadow: false },
    alta: { kit: 1024, skin: 512, lod: [11, 38], half: 40, third: 65, lambert: false, normal: true, shadow: true }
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
        d.clips[k] = { n: c.n, loop: c.loop, dur: c.dur || 1, stride: c.stride || 0, speed: c.speed || 0, contact: c.contact || 0, q: q, h: h };
      });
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
  function tuneClips() {
    // marcha: [clipe, velocidade natural m/s, passada (2 passos) em m]
    GAITS = [
      { c: D.clips.idle, v: 0, s: 1.0 }, { c: D.clips.walk, v: 1.35, s: D.clips.walk.stride },
      { c: D.clips.jog, v: 3.4, s: D.clips.jog.stride }, { c: D.clips.jog2, v: 4.8, s: D.clips.jog2.stride }, { c: D.clips.sprint, v: 7.4, s: D.clips.sprint.stride }
    ];
    CALM.c = D.clips.stroll;
  }

  // ---------- geometria ----------
  function part(name, lod, variant) {
    var e = D.man.meshes[name][lod], n = e.n, b = D.geo;
    return { n: n, i: new Uint16Array(b, e.i, e.t * 3), uv: new Uint16Array(b, e.uv, n * 2), si: new Uint8Array(b, e.si, n * 4), sw: new Uint8Array(b, e.sw, n * 4), p: new Int16Array(b, e.p + variant * n * 6, n * 3), nn: new Int8Array(b, e.nn + variant * n * 3, n * 3) };
  }
  // Camisa: o pano do tronco, abaixo da axila, não pode ser puxado pelo braço (senão vira asa quando ele sobe).
  function armpit(P, S, W, n, J) {
    for (var k = 0; k < n; k++) {
      var x = P[k * 3], y = P[k * 3 + 1], sd = x > 0 ? 7 : 11, a = J[sd], b = J[sd + 1], dx = Math.abs(b[0]) - Math.abs(a[0]), dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); dx /= l; dy /= l;
      var ux = Math.abs(x) - Math.abs(a[0]), uy = y - a[1], along = ux * dx + uy * dy, under = ux * dy - uy * dx;   // under: distância abaixo do eixo do braço, para o lado do tronco
      var keep = 1 - clamp((under - ARMPIT[0]) / ARMPIT[1], 0, 1); keep = keep * keep * (3 - 2 * keep); if (keep > 0.995) continue;
      var cut = 0, best = -1; for (var i = 0; i < 4; i++) { var q = k * 4 + i, bn = S[q]; if (bn >= sd && bn <= sd + 2) { var w = W[q], nw = Math.round(w * keep); cut += w - nw; W[q] = nw; } }
      if (!cut) continue;
      var to = y > (J[2][1] + J[3][1]) / 2 ? 3 : y > (J[1][1] + J[2][1]) / 2 ? 2 : 1;
      for (i = 0; i < 4; i++) if (S[k * 4 + i] === to) best = k * 4 + i;
      if (best < 0) for (i = 0; i < 4; i++) { q = k * 4 + i; if (S[q] < 4 && W[q] > 0 && (best < 0 || W[q] > W[best])) best = q; }
      if (best < 0) { for (i = 0; i < 4; i++) { q = k * 4 + i; if (best < 0 || W[q] < W[best]) best = q; } cut += W[best]; W[best] = 0; S[best] = to; }
      W[best] = Math.min(255, W[best] + cut); void along;
    }
  }
  var ARMPIT = [0.05, 0.04];
  function geometry(names, lod, variant) {
    var key = names.join('+') + '|' + lod + '|' + variant; if (geoCache[key]) return geoCache[key];
    var ps = names.map(function (x) { return part(x, lod, variant); }), nv = 0, ni = 0;
    ps.forEach(function (p) { nv += p.n; ni += p.i.length; });
    var P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), U = new Uint16Array(nv * 2), S = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni), o = 0, oi = 0, q = D.man.q / 32767;
    ps.forEach(function (p) {
      for (var k = 0; k < p.n; k++) { P[(o + k) * 3] = p.p[k * 3] * q; P[(o + k) * 3 + 1] = p.p[k * 3 + 1] * q + 0.9; P[(o + k) * 3 + 2] = p.p[k * 3 + 2] * q; }
      N.set(p.nn, o * 3); U.set(p.uv, o * 2); S.set(p.si, o * 4); W.set(p.sw, o * 4);
      for (k = 0; k < p.i.length; k++) I[oi + k] = p.i[k] + o;
      o += p.n; oi += p.i.length;
    });
    if (names[0] === 'shirt' || names[0] === 'long') armpit(P, S, W, ps[0].n, D.man.joints[variant]);
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.75);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.5, 0, -1.5), new THREE.Vector3(1.5, 2.6, 1.5));
    return (geoCache[key] = g);
  }

  // ---------- texturas ----------
  function tex(c, srgb) {
    var t = new THREE.CanvasTexture(c); t.flipY = false; t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  }
  function imgTex(name, srgb) { if (!shared[name]) { shared[name] = tex(D.img[name], srgb); shared[name].needsUpdate = true; } return shared[name]; }
  function tinted(name, color, w, h) { // máscara (alfa) pintada com uma cor
    var c = canvas(w, h), x = c.getContext('2d'); x.drawImage(D.img[name], 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h); return c;
  }
  function skinTexture(L, size) {
    var hd = HAIR[L.hair], key = [L.skin, L.hair, L.hairColor, L.beard, L.brow, L.tattoo ? L.tattoo + '/' + L.seed : 0, L.under ? L.under + L.underCol : 0, size].join('|'), e = skinCache[key];
    if (e) { e.n++; return e; }
    var k = size / 1024, c = canvas(size), x = c.getContext('2d'), s = SKINS[L.skin], hc = HAIRCOL[L.hairColor], HW = Math.round(560 * k);
    x.drawImage(D.img[s.tex], 0, 0, size, size);
    if (s.tint !== '#ffffff') { x.globalCompositeOperation = 'multiply'; x.fillStyle = s.tint; x.fillRect(0, 0, size, size); }
    if (s.lift) { x.globalCompositeOperation = 'screen'; x.fillStyle = L.skin > 3 ? 'rgba(190,120,80,' + s.lift + ')' : 'rgba(255,225,210,' + s.lift + ')'; x.fillRect(0, 0, size, size); }
    x.globalCompositeOperation = 'source-over';
    var dark = shade(hc, L.hairColor > 5 ? 0.8 : L.hairColor > 2 ? 0.62 : 0.85);
    if (hd.corn) { x.drawImage(tinted('corn', dark, HW, size), 0, 0); }
    else { x.globalAlpha = hd.scalp; x.drawImage(tinted('scalp', dark, HW, size), 0, 0); if (hd.scalp > 0.6) { x.globalAlpha = hd.mesh ? 0.9 : 0.45; x.drawImage(tinted('scalp', dark, HW, size), 0, 0); } x.globalAlpha = 1; }
    if (L.beard) { x.globalAlpha = [0, 0.62, 0.8, 0.85, 0.85, 0.85, 0.85][L.beard]; x.drawImage(tinted('beard' + L.beard, shade(dark, 0.9), HW, size), 0, 0); x.globalAlpha = 1; }
    var b = D.man.BROW, bn = ['brow001', 'brow008', 'brow010', 'brow012'][L.brow]; x.globalAlpha = 0.95;
    var bw = Math.max(1, Math.round(b[2] * k)), bh = Math.max(1, Math.round(b[3] * k)); x.drawImage(tinted(bn, shade(hc, 0.75), bw, bh), b[0] * k, b[1] * k, bw, bh); x.globalAlpha = 1;
    var ey = D.man.EY; x.drawImage(D.img[s.tex], ey[0], ey[1], ey[2], ey[3], ey[0] * k, ey[1] * k, ey[2] * k, ey[3] * k);
    var lg = x.getImageData(Math.round(700 * k), Math.round(650 * k), Math.max(2, Math.round(180 * k)), Math.max(2, Math.round(30 * k))).data, lr = 0, lgG = 0, lb = 0, ln = lg.length / 4; for (var li = 0; li < lg.length; li += 4) { lr += lg[li]; lgG += lg[li + 1]; lb += lg[li + 2]; }
    paintExtras(x, k, L);
    e = { key: key, tex: tex(c, true), n: 1, leg: 'rgb(' + Math.min(255, Math.round(lr / ln * 1.05)) + ',' + Math.min(255, Math.round(lgG / ln * 1.05)) + ',' + Math.min(255, Math.round(lb / ln * 1.05)) + ')' }; skinCache[key] = e; return e;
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
  function releaseSkin(e) { if (--e.n <= 0) { e.tex.dispose(); delete skinCache[e.key]; } }

  function drawKitBase(kit, o, size) {
    var c = canvas(size), x = c.getContext('2d'), k = size / 1024; x.scale(k, k);
    var a = kit.shirt || '#ffffff', b = kit.shirt2 || a, pat = kit.pattern || 'solid', i;
    x.fillStyle = a; x.fillRect(0, 0, 1024, 500);
    var trim = (b.toLowerCase() !== a.toLowerCase()) ? b : (lum(a) > 0.55 ? shade(a, 0.72) : shade(a, 1.5));
    [[199.5, 0], [600.2, 400]].forEach(function (f) { // frente e costas
      x.save(); x.beginPath(); x.rect(f[1], 0, 400, 500); x.clip(); x.fillStyle = b;
      if (pat === 'stripes') for (i = -5; i <= 5; i += 2) x.fillRect(f[0] + i * 34 - 17 + 0, 0, 34, 500);
      if (pat === 'hoops') for (i = 0; i < 6; i++) x.fillRect(f[1], 74 + i * 84, 400, 42);
      if (pat === 'half') x.fillRect(f[1] ? f[0] : f[0], 0, f[1] ? 220 : 220, 500);
      if (pat === 'sash') { var m = f[1] ? -1 : 1; x.beginPath(); x.moveTo(f[0] - m * 205, 60); x.lineTo(f[0] - m * 120, 60); x.lineTo(f[0] + m * 200, 470); x.lineTo(f[0] + m * 95, 470); x.closePath(); x.fill(); }
      x.restore();
    });
    x.fillStyle = (pat === 'sleeves') ? b : a; x.fillRect(800, 0, 224, 500);
    if (pat === 'hoops') { x.fillStyle = b; for (i = 0; i < 4; i++) { x.fillRect(800, 30 + i * 62, 224, 30); x.fillRect(800, 280 + i * 62, 224, 30); } }
    if (pat === 'stripes') { x.fillStyle = b; for (i = 0; i < 4; i++) { x.fillRect(820 + i * 56, 0, 28, 500); } }
    // gola e punhos (máscara medida na malha)
    x.drawImage(tinted(o.longa ? 'trimL' : 'trimS', trim, 1024, 1024), 0, 0);
    // costura da barra
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2; x.beginPath(); x.moveTo(5, 476); x.lineTo(395, 476); x.moveTo(405, 430); x.lineTo(795, 430); x.stroke();
    // calção
    var sh = kit.shorts || '#ffffff', st = lum(sh) > 0.5 ? (lum(a) < 0.6 ? a : shade(sh, 0.7)) : (lum(a) > 0.25 ? a : '#ffffff');
    x.fillStyle = sh; x.fillRect(0, 500, 720, 400); x.fillStyle = st; x.globalAlpha = 0.9;
    [0, 1].forEach(function (s) { var cx = s ? 530 : 196; x.fillRect(cx - 5, 500, 10, 330); }); x.globalAlpha = 1;
    // meião
    var sk = kit.socks || '#ffffff', s2 = lum(sk) > 0.5 ? (lum(a) < 0.6 ? a : shade(sk, 0.65)) : (lum(a) > 0.3 ? a : '#ffffff');
    x.fillStyle = sk; x.fillRect(720, 500, 304, 262); x.fillStyle = s2; x.fillRect(720, 519, 304, 8); x.fillRect(720, 533, 304, 8);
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
  function kitTexture(kit, o, size) {
    var bk = [kit.shirt, kit.shirt2, kit.pattern, kit.shorts, kit.socks, o.longa ? 1 : 0, size].join('|');
    if (!kitBaseCache[bk]) { var ks = Object.keys(kitBaseCache); if (ks.length > 12) delete kitBaseCache[ks[0]]; kitBaseCache[bk] = drawKitBase(kit, o, size); }
    var c = canvas(size), x = c.getContext('2d'), k = size / 1024; x.drawImage(kitBaseCache[bk], 0, 0); x.save(); x.scale(k, k);
    var num = kit.num || (lum(kit.shirt || '#fff') > 0.5 ? '#111111' : '#ffffff'), a = kit.shirt || '#fff', edge = Math.abs(lum(num) - lum(a)) < 0.3 || (kit.pattern && kit.pattern !== 'solid' && kit.pattern !== 'sleeves') ? (lum(num) > 0.5 ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.85)') : null;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    function txt(s, cx, cy, px, mw, sx) { x.save(); x.translate(cx, cy); x.font = '900 ' + px + 'px "Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif'; var w = x.measureText(s).width * (sx || 1); x.scale((w > mw ? mw / w : 1) * (sx || 1), 1); if (edge) { x.strokeStyle = edge; x.lineWidth = Math.max(3, px * 0.07); x.strokeText(s, 0, 0); } x.fillStyle = num; x.fillText(s, 0, 0); x.restore(); }
    if (o.num != null && o.num !== '') {
      txt(String(o.num), 600, 214, 190, 220, 0.88);
      txt(String(o.num), 143, 126, 54, 62);
      var ns = kit.shorts || '#fff'; x.save(); var n0 = num; if (Math.abs(lum(num) - lum(ns)) < 0.3) num = lum(ns) > 0.5 ? '#1a1a1a' : '#ffffff'; edge = null; txt(String(o.num), 104, 696, 50, 60); num = n0; x.restore();
    }
    if (o.name) { if (kit.pattern === 'solid' || !kit.pattern || kit.pattern === 'sleeves') edge = null; else edge = lum(num) > 0.5 ? 'rgba(0,0,0,.9)' : 'rgba(255,255,255,.95)'; if (Math.abs(lum(num) - lum(a)) < 0.25) num = lum(a) > 0.5 ? '#111' : '#fff'; txt(o.name, 600, 98, 36, 168); }
    // escudo genérico (sem marca de clube)
    x.fillStyle = num; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(258, 96); x.lineTo(282, 96); x.lineTo(282, 112); x.quadraticCurveTo(280, 124, 270, 129); x.quadraticCurveTo(260, 124, 258, 112); x.closePath(); if (!o.ref) x.fill(); x.globalAlpha = 1;
    if (o.glove) { x.fillStyle = o.glove; x.fillRect(0, 900, 720, 124); x.fillStyle = 'rgba(0,0,0,.22)'; for (var g = 0; g < 18; g++) x.fillRect(g * 20, 900, 3, 124); }
    if (o.sock === 1) { x.fillStyle = o.legCol; x.fillRect(720, 500, 304, 104); x.fillStyle = kit.socks || '#fff'; x.fillRect(720, 604, 304, 30); }   // meião baixo
    if (o.sock === 2) { x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(720, 552, 304, 12); x.fillRect(720, 690, 304, 26); }   // esparadrapo
    drawBoots(x, BOOTS[o.boots % BOOTS.length]);
    x.restore();
    x.globalCompositeOperation = 'multiply'; x.drawImage(D.img[o.longa ? 'kitAL' : 'kitAS'], 0, 0, size, size); x.globalCompositeOperation = 'source-over';
    return tex(c, true);
  }

  // ---------- aparência ----------
  function look(ref, isGK) {
    var app = ref.app || {}, seed = hash((ref.id != null ? ref.id : ref.name) + '#p'), r = rng(seed), pick = function (a) { return a[Math.floor(r() * a.length) % a.length]; };
    var sk = app.skin != null ? app.skin : (ref.skin != null ? ref.skin : pick([0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5])); sk = clamp(sk | 0, 0, 5);
    var h = pick(sk >= 4 ? [0, 1, 1, 1, 6, 7, 7, 1, 8, 2] : sk >= 2 ? [0, 1, 1, 2, 2, 3, 3, 4, 6, 7, 8] : [1, 2, 2, 3, 3, 4, 4, 5, 9, 0]), hc = pick(sk >= 3 ? [0, 0, 0, 0, 0, 1, 4] : sk === 2 ? [0, 0, 1, 1, 2] : [0, 1, 1, 2, 2, 3, 4]), bd = pick([0, 0, 1, 1, 1, 2, 3, 3]);
    var L = { skin: sk, hair: app.hair != null ? app.hair % HAIR.length : h, hairColor: app.hairColor != null ? app.hairColor % HAIRCOL.length : hc, beard: app.beard != null ? app.beard % 7 : bd, boots: app.boots != null ? app.boots % BOOTS.length : Math.floor(r() * 8), longa: isGK || app.sleeves === 'longa', brow: Math.floor(r() * 4), seed: seed };
    if (app.brow != null) L.brow = app.brow % 4;
    L.band = app.band | 0; L.wrist = app.wrist | 0; L.tattoo = app.tattoo | 0; L.under = app.under | 0; L.sock = app.sock | 0;   // itens opcionais: 0 = sem
    var vs = VARIANTS[sk]; L.variant = app.face != null ? app.face % 8 : vs[Math.floor(r() * vs.length) % vs.length];
    L.height = clamp((ref.height || (isGK ? 188 : 172 + Math.round(r() * 18))) / 180, 0.88, 1.13); L.width = 0.97 + r() * 0.07;
    return L;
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
  function preRot(q, k, ax, ay, az, ang) { // q[k] = R(eixo,ang) * q[k]
    var s = Math.sin(ang / 2), c = Math.cos(ang / 2), x = ax * s, y = ay * s, z = az * s, bx = q[k], by = q[k + 1], bz = q[k + 2], bw = q[k + 3];
    q[k] = c * bx + x * bw + y * bz - z * by; q[k + 1] = c * by - x * bz + y * bw + z * bx; q[k + 2] = c * bz + x * by - y * bx + z * bw; q[k + 3] = c * bw - x * bx - y * by - z * bz;
  }
  var PA = null, G = new Float32Array(NB * 4), GP = new Float32Array(NB * 3);
  var CLAV = 0.13; // ombros um pouco mais baixos que os do ator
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
    if (this.t < this.T) {
      this.t += dt; var f = 1 - sm01(this.t / this.T);
      if (f > 0) {
        for (j = 0; j < NB; j++) { k = j * 4; x = o.q[k] * f; y = o.q[k + 1] * f; z = o.q[k + 2] * f; w = 1 - f + o.q[k + 3] * f; var l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1); x *= l; y *= l; z *= l; w *= l; bx = q[k]; by = q[k + 1]; bz = q[k + 2]; bw = q[k + 3];
          q[k] = w * bx + x * bw + y * bz - z * by; q[k + 1] = w * by - x * bz + y * bw + z * bx; q[k + 2] = w * bz + x * by - y * bx + z * bw; q[k + 3] = w * bw - x * bx - y * by - z * bz; }
        for (j = 0; j < 3; j++) P.h[j] += o.h[j] * f;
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

  var CALM = { c: null, v: 1.2, s: 1.53 };
  var ACT = { // clipe, máscara: 'full' | 'upper' (pernas continuam na locomoção se estiver andando)
    // at: [instante do contato no motor, fase do clipe em que o pé cruza a bola]; dx: corpo sai para o lado e deixa o pé na linha da bola
    pass: { c: ['pass', 'pass2'], kick: 1, at: [0.4, 0.5], dx: 0.34 }, shoot: { c: ['shoot', 'shoot2'], kick: 1, at: [0.45, 0.555], dx: 0.27 }, lob: { c: ['lob'], kick: 1, at: [0.45, 0.565], dx: 0.4 }, header: { c: ['header'] }, control: { c: ['control'], kick: 1, half: 1 },
    tackle: { c: ['tackle'], kick: 1 }, slide: { c: ['slide'], kick: 1 }, fall: { c: ['fall'] }, dive_l: { c: ['dive_l'] }, dive_r: { c: ['dive_l'], mir: 1 }, 'catch': { c: ['catch'], half: 1 }, save: { c: ['catch'], half: 1 }, punch: { c: ['header'], half: 1 }, throwin: { c: ['throwin'], half: 1 },
    celebrate: { c: ['fe_ceu', 'fe_escudo', 'fe_ceu'], upper: 1, rate: 0.6 },
    // comemorações: braços por cima da corrida (upper) ou corpo inteiro (loop); joelho segue a duração da ação
    fe_aviao: { c: ['fe_aviao'], upper: 1, rate: 0.75 }, fe_ceu: { c: ['fe_ceu'], upper: 1, rate: 0.5 }, fe_escudo: { c: ['fe_escudo'], upper: 1, rate: 0.55 }, fe_abraco: { c: ['fe_abraco'], loop: 1, rate: 1.1 },
    fe_vibra: { c: ['fe_vibra'], loop: 1, rate: 0.62 }, fe_soco: { c: ['fe_soco'], loop: 1, rate: 0.74 }, fe_joelho: { c: ['fe_joelho'] }, sad: { c: ['sad1', 'sad2'], upper: 1, rate: 0.3 },
    // cenas: loop = corpo inteiro em laço; upper = só tronco e braços
    talk: { c: ['talk'], loop: 1, rate: 0.34 }, sit: { c: ['sit'], loop: 1, rate: 0.5 }, sit_talk: { c: ['sit_talk'], loop: 1, rate: 0.34 }, listen: { c: ['listen'], loop: 1, rate: 0.22 },
    wave: { c: ['wave'], upper: 1, rate: 0.9 }, clap: { c: ['clap'], upper: 1, rate: 2.1 }, hold: { c: ['hold'], upper: 1, rate: 0 }, hold_side: { c: ['hold_side'], upper: 1, rate: 0 }, ask: { c: ['ask'], upper: 1, rate: 0.55 },
    point: { c: ['point'], half: 1 }, shake: { c: ['shake'], half: 1 }, place: { c: ['place'] }, pickup: { c: ['pickup'] }
  };

  // ---------- jogador ----------
  function build(o) {
    if (!D) throw new Error('Players3D.load() antes de create()');
    var q = Q[o.quality] || Q.media, ref = o.ref || {}, isGK = !!o.isGK, L = o.look || look(ref, isGK), kit = o.kit || {}, V = L.variant, J = D.man.joints[V];
    var root = new THREE.Group(); root.name = 'player';
    var body = new THREE.Group(); root.add(body); body.scale.set(L.height * L.width, L.height, L.height * L.width);
    var bones = []; for (var i = 0; i < NB; i++) bones.push(new THREE.Bone());
    var skel = new THREE.Skeleton(bones, bones.map(function () { return new THREE.Matrix4(); }));
    skel.update = function () { }; // as matrizes são escritas por computeBones
    L.underCol = L.under ? (lum(kit.shirt || '#fff') > 0.55 ? '#f1f2f3' : lum(kit.shirt || '#000') < 0.06 ? '#17191d' : shade(kit.shirt, 0.82)) : '';
    var skinNames = ['core']; if (!isGK) skinNames.push('hands'); if (!L.longa) skinNames.push('arms');
    var kitNames = [L.longa ? 'long' : 'shirt', 'low']; if (isGK) kitNames.push('glove');
    var hairName = HAIR[L.hair].mesh, big = o.preview || (o.quality === 'alta' && ref.isUser);
    var st = skinTexture(L, o.preview ? 1024 : big ? 1024 : q.skin);
    var gl = ['#f4f4f4', '#ff7a1a', '#d7f23c', '#2f7df0'][L.seed % 4];
    var kt = kitTexture(kit, { num: ref.num, name: o.noName ? '' : shirtName(ref), longa: L.longa, boots: L.boots, sock: L.sock, legCol: st.leg, glove: isGK ? gl : null, ref: o.noName }, o.preview ? 1024 : q.kit);
    var M = q.lambert ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, mats = [], meshes = [];
    function mk(par) { if (q.lambert) { delete par.roughness; delete par.normalMap; delete par.normalScale; delete par.metalness; delete par.envMapIntensity; } var m = new M(par); mats.push(m); return m; }
    var mSkin = mk({ map: st.tex, roughness: 0.58, metalness: 0 });
    var kp = { map: kt, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6 }; // roupa à frente da pele
    if (q.normal) { kp.normalMap = imgTex(L.longa ? 'kitNL' : 'kitNS', false); kp.normalScale = new THREE.Vector2(1.1, 1.1); }
    var mKit = mk(kp), mHair = hairName ? mk({ map: imgTex(HAIR[L.hair].tex || hairName, true), color: new THREE.Color(HAIRCOL[L.hairColor]).multiplyScalar(DYE[L.hairColor] || (L.hairColor > 2 ? 0.9 : 0.95)), roughness: HAIR[L.hair].tex || L.hair === 6 ? 1 : 0.74, metalness: 0, alphaTest: 0.4, side: THREE.DoubleSide }) : null;
    function sm(names, mat) { var m = new THREE.SkinnedMesh(geometry(names, 1, V), mat); m.bindMode = 'detached'; m.bind(skel, new THREE.Matrix4()); m.castShadow = q.shadow; m.receiveShadow = q.shadow; m.userData.names = names; body.add(m); meshes.push(m); return m; }
    sm(skinNames, mSkin); sm(kitNames, mKit); if (mHair) sm([hairName], mHair);
    var ACC = ['', '#f4f5f6', '#15171b', kit.shirt || '#c8102e'];
    if (L.band && !isGK) sm(['x_band'], mk({ color: new THREE.Color(ACC[L.band % 4]).convertSRGBToLinear(), roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
    if (L.wrist && !L.longa) sm(['x_wrist'], mk({ color: new THREE.Color(ACC[L.wrist % 4]).convertSRGBToLinear(), roughness: 0.9, metalness: 0 }));
    var sh = blob(q.shadow ? 0.45 : 0.75); root.add(sh);

    // estado de animação
    var S = { ph: (L.seed % 100) / 100, idle: (L.seed % 77) / 77, v: 0, yaw: null, rel: 0, lean: 0, pitch: 0, hy: 0, hp: 0, actW: 0, actClip: null, actPh: 0, actMir: false, actUpper: false, actN: null, lod: -1, frame: L.seed % 6, acc: 0, turn: 0, rdy: 0, ps: 0, pb: 0, ws: 0, wb: 0, sm: false, back: false, tr: null, trP: 0, vm: 0, a2: 0, cd: 0 };
    var In = new Inertia(), P = new Pose(), cur = new Pose(), first = true, lx = null, lz = null, foot = ref.foot === 'L';
    function setLod(l) { if (S.lod === l) return; S.lod = l; for (var i = 0; i < meshes.length; i++) meshes[i].geometry = geometry(meshes[i].userData.names, l, V); mKit.normalMap && (mKit.normalScale.setScalar(l > 1 ? 0.6 : 1.1)); }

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
      S.ws += (sm01((aa - 0.8) / 0.45) * sm01((2.5 - aa) / 0.4) * slow - S.ws) * ks; S.wb += (sm01((aa - 2.15) / 0.4) * slow - S.wb) * ks;
      // locomoção: mistura das duas marchas vizinhas, fase proporcional à distância percorrida
      var vr = v; if (v < 0.8 && Math.abs(S.turn) > 0.8) v = Math.max(v, Math.min(1.05, (Math.abs(S.turn) - 0.5) * 0.3)); // gira no lugar dando passos
      var gi = 0; while (gi < GAITS.length - 2 && v > GAITS[gi + 1].v) gi++;
      var g0 = GAITS[gi], g1 = GAITS[gi + 1], t = clamp((v - g0.v) / (g1.v - g0.v), 0, 1), stride = (gi === 0 ? g1.s * lerp(0.62, 1, t) : lerp(g0.s, g1.s, t)) * L.height;
      if (back) stride *= 0.8; S.ph += (back ? -1 : 1) * v * dt / stride; S.ph -= Math.floor(S.ph);
      // com a bola, a passada segue a fase do motor: o pé chega à frente no instante do toque
      if (p.gph != null && v > 0.5) { var gd = p.gph - S.ph; gd -= Math.round(gd); S.ph += gd * (1 - Math.exp(-dt * (p.hasBall ? 14 : 4))); S.ph -= Math.floor(S.ph); }
      S.idle += dt / 3.4; if (p.calm && gi < 2) { if (gi === 0) g1 = CALM; else g0 = CALM; }
      if (gi === 0) { sample(g0.c, S.idle, false, P); if (S.rdy > 0.01) { sample(D.clips.ready, 0, false, T1); blend(P, T1, S.rdy); } sample(g1.c, S.ph, false, T1); blend(P, T1, Math.min(1, t * 1.5)); }
      else { sample(g0.c, S.ph, false, P); sample(g1.c, S.ph, false, T1); blend(P, T1, t); }
      var live = m && m.phase === 'play', near = m && m.ball ? Math.hypot(m.ball.x - p.x, m.ball.z - p.z) : 99, wr = isGK ? (live && near < 38 ? 0.9 : 0.25) : (live && near < 22 ? 0.42 : 0.12); S.rdy += (wr - S.rdy) * (1 - Math.exp(-dt * 4));
      // quadril aponta para o movimento e o tronco compensa
      if (Math.abs(S.rel) > 0.01) { preRot(P.q, 0, 0, 1, 0, S.rel); preRot(P.q, SP1 * 4, 0, 1, 0, -S.rel * 0.33); preRot(P.q, SP2 * 4, 0, 1, 0, -S.rel * 0.33); preRot(P.q, CHEST * 4, 0, 1, 0, -S.rel * 0.30); }
      if (S.ws > 0.02) { var left = ar > 0; if (left !== S.sm && S.ws > 0.1) cut = Math.max(cut, 0.2); S.sm = left; S.ps += vr * dt / (1.634 * L.height * lerp(0.6, 1.05, clamp(vr / 3.4, 0, 1))); sample(D.clips.side, S.ps, left, T1); var u0 = T1.q[0], u1 = T1.q[1], u2 = T1.q[2], u3 = T1.q[3]; T1.q[0] = u0 * 0.35; T1.q[2] = u2 * 0.35; u0 = 1 / Math.sqrt(T1.q[0] * T1.q[0] + u1 * u1 + T1.q[2] * T1.q[2] + u3 * u3); for (var qi = 0; qi < 4; qi++) T1.q[qi] *= u0; blend(P, T1, S.ws * 0.72, 0, 1); for (qi = 0; qi < 3; qi++) P.h[qi] = lerp(P.h[qi], T1.h[qi], S.ws * 0.12); blend(P, T1, S.ws * 0.3, 1, 14); blend(P, T1, S.ws * 0.72, 14, NB); }
      if (S.wb > 0.02) { S.pb += vr * dt / (2.216 * L.height * lerp(0.6, 1.1, clamp(vr / 2.6, 0, 1))); sample(D.clips.back, S.pb, false, T1); blend(P, T1, S.wb); }
      // arrancada e freada (captura): entram sozinhas quando a velocidade muda depressa, sem bola
      S.cd -= dt; S.vm = Math.max(vr, S.vm - dt * 9); S.a2 += (clamp(acc, -14, 14) - S.a2) * (1 - Math.exp(-dt * 14)); var can = !p.act && !p.hasBall && S.ws + S.wb < 0.15 && !isGK;
      if (!S.tr && can && dt < 0.06) { if (S.a2 < -6.5 && S.vm > 4.8 && vr > 1.2 && S.cd <= 0) { S.tr = 'brake'; S.cd = 2; S.trP = lerp(0.42, 0.18, clamp((vr - 3.5) / 3, 0, 1)); cut = 0.15; } else if (S.a2 > 3.6 && vr > 0.5 && vr < 2.2 && S.vm < 2.6) { S.tr = 'burst'; S.trP = 0.36; cut = 0.12; } }
      if (S.tr) { S.trP += dt / D.clips[S.tr].dur; if (S.tr === 'burst') S.ph = (2.5 + (S.trP - 1) * 1.3) % 1; // a passada sai da arrancada já no pé certo
        if (!can || S.trP >= 1 || (S.tr === 'brake' ? S.acc > 1 || vr < 0.2 && S.trP > 0.85 : S.a2 < -1)) { S.tr = null; cut = Math.max(cut, 0.2); } else sample(D.clips[S.tr], S.trP, false, P); }
      v = vr;
      // inclinação: curva (força centrípeta) e aceleração
      var ln = clamp(-S.turn * v * 0.028, -0.34, 0.34), pt = clamp(S.acc * 0.022, -0.16, 0.2) * Math.min(1, v); S.lean += (ln - S.lean) * (1 - Math.exp(-dt * 8)); S.pitch += (pt - S.pitch) * (1 - Math.exp(-dt * 6));
      if (Math.abs(S.lean) > 0.004 || Math.abs(S.pitch) > 0.004) { preRot(P.q, 0, 0, 0, 1, S.lean); preRot(P.q, 0, 1, 0, 0, S.pitch); P.h[0] -= Math.sin(S.lean) * 0.9; P.h[2] += Math.sin(S.pitch) * 0.9; P.h[1] -= (1 - Math.cos(S.lean)) * 0.9; }
      // goleiro atento: base baixa parado e mãos prontas também andando
      if (isGK && !p.act && !p.kick && S.rdy > 0.3 && !(m && m.ball && m.ball.held)) { sample(D.clips.ready, 0, false, T1); var rq = S.rdy * 0.85 * (1 - sm01((vr - 0.6) / 2.4)); var cq = near < 9 ? sm01((9 - near) / 4) : 0; blend(P, T1, Math.max(rq, cq * 0.34)); blend(P, T1, Math.max(S.rdy * 0.6 * (1 - sm01((vr - 4) / 2)), cq * 0.8), 1, 14); }   // no um contra um chega agachado, de braços abertos
      // ação
      var a = p.act, A = a && a.name && ACT[a.name];
      if (A) {
        if (S.actN !== a.name || a.t < S.actT - 0.05) { S.actN = a.name; S.actClip = D.clips[A.c[(L.seed + Math.floor(a.dur * 97)) % A.c.length]]; S.actMir = A.mir ? true : A.kick ? foot : false; S.actPh = 0; cut = A.kick ? 0.1 : a.name.indexOf('dive') === 0 ? 0.12 : A.loop || A.upper ? 0.3 : 0.16; }
        S.actT = a.t; S.actUpper = !!A.upper || (!!A.half && v > 1.6 && a.name !== 'control');
        S.actPh = A.upper || A.loop ? S.actPh + dt * A.rate : clamp(a.t / (a.dur || 1), 0, 1); if (A.at) S.actPh = S.actPh < A.at[0] ? S.actPh / A.at[0] * A.at[1] : A.at[1] + (S.actPh - A.at[0]) / (1 - A.at[0]) * (1 - A.at[1]); S.actW = A.kick && !A.half && v > 1.5 ? 1 - sm01((S.actPh - 0.7) / 0.3) * 0.9 : a.name === 'control' ? lerp(0.95, 0.3, clamp((v - 1.2) / 3, 0, 1)) : 1; // correndo, o domínio não trava as pernas; o fim do chute já se dissolve na corrida
      } else { if (S.actN) cut = Math.max(cut, 0.26); S.actN = null; S.actW = 0; }
      if (S.actW > 0 && S.actClip) { S.actClip.wrap = S.actClip.loop; if (!(isGK && a && window.Keeper3D && Keeper3D.pose(a, D, T2, T1, sample, blend))) sample(S.actClip, S.actPh, S.actMir, T2); if (S.actUpper) { blend(P, T2, S.actW * 0.96, 1, 14); if (S.actN === 'celebrate' && v < 0.6) P.h[1] += Math.abs(Math.sin(S.actPh * Math.PI * 2)) * 0.16 * S.actW; } else { if (A && A.dx) { var kx = Math.sin(Math.PI * clamp(S.actPh / (A.at[1] * 2), 0, 1)); T2.h[0] += (foot ? -1 : 1) * A.dx * kx; } blend(P, T2, S.actW); } }
      if (p.seat) P.h[1] += p.seat;
      In.run(P, cut, dt);
      // olhar para a bola
      var ty = 0, tp = 0; if (m && m.ball && !(S.actN === 'fall' || S.actN === 'sad')) { var bx = m.ball.x - p.x, bz = m.ball.z - p.z, d = Math.hypot(bx, bz); if (d > 0.25) { ty = wrapPi(Math.atan2(bx, bz) - S.yaw); if (Math.abs(ty) > 2.3) ty = 0; ty = clamp(ty, -1.15, 1.15); tp = clamp(Math.atan2(1.62 * L.height - (m.ball.y || 0), Math.max(d, 0.5)), -0.55, 0.6) * (d < 12 ? 1 : 0.5); } }
      var hk = 1 - Math.exp(-dt * 7), w = 1 - (S.actW > 0.5 && !S.actUpper ? 0.55 : 0); S.hy += (ty * w - S.hy) * hk; S.hp += (tp * 0.75 * w - S.hp) * hk;
      preRot(P.q, CHEST * 4, 0, 1, 0, S.hy * 0.14); preRot(P.q, NECK * 4, 1, 0, 0, S.hp * 0.4); preRot(P.q, NECK * 4, 0, 1, 0, S.hy * 0.38); preRot(P.q, HEAD * 4, 1, 0, 0, S.hp * 0.5); preRot(P.q, HEAD * 4, 0, 1, 0, S.hy * 0.42);
      if (isGK && window.Keeper3D) Keeper3D.reach(p, m, S, L, S.yaw, P, J, D.man.par, CLAV, dt);
      computeBones(P, J, skel.boneMatrices, 1); skel.boneTexture && (skel.boneTexture.needsUpdate = true);
      // sombra de contato acompanha o quadril
      var hx = GP[0], hz = GP[2], lift = clamp(GP[1] - 1.05, 0, 0.6), low = clamp((0.75 - GP[1]) / 0.55, 0, 1); sh.position.set(hx * 0.9, 0.018, hz * 0.6); sh.scale.set(lerp(0.95, 1.7, low) * (1 - lift * 0.5), 1, lerp(0.8, 1.05, low) * (1 - lift * 0.5)); sh.material.opacity = (q.shadow ? 0.45 : 0.75) * (1 - lift);
    }
    var pend = 0, api = {
      root: root, look: L, meshes: meshes,
      update: function (p, m, dt, camera) {
        dt = Math.min(dt || 0, 0.1); root.visible = p.onPitch !== false; if (!root.visible) return;
        root.position.set(p.x, 0, p.z); pend += dt; var d = 6;
        if (camera) { var cx = camera.position.x - p.x, cy = camera.position.y - 1, cz = camera.position.z - p.z, f = camera.fov ? camera.fov / 40 : 1; d = Math.sqrt(cx * cx + cy * cy + cz * cz) * f; }
        var l = d < q.lod[0] ? 0 : d < q.lod[1] ? 1 : 2; if (S.lod >= 0 && l !== S.lod) { var lim = q.lod[Math.min(l, S.lod)]; if (Math.abs(d - lim) < lim * 0.06) l = S.lod; } setLod(l);
        S.frame++; var ev = p.act && d < 45 ? 1 : d < q.half ? 1 : d < q.third ? 2 : 3; if (!first && S.frame % ev) return;
        first = false; pose(p, m, pend); pend = 0;
      },
      // posição mundial de um osso ('head','handL','handR','footL','footR','hips') após o último update; na mão, o centro da palma
      bone: function (n, out) {
        var j = { head: HEAD, handL: HAND_L, handR: HAND_R, footL: FOOT_L, footR: FOOT_R, hips: HIPS }[n], M = skel.boneMatrices, m = j * 16, x = J[j][0], y = J[j][1], z = J[j][2]; out = out || new THREE.Vector3();
        if (j === HAND_L || j === HAND_R) { var f = J[j - 1]; x += (x - f[0]) * 0.36; y += (y - f[1]) * 0.36; z += (z - f[2]) * 0.36; }
        out.set(M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12], M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13], M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]);
        root.updateMatrixWorld(true); return body.localToWorld(out);
      },
      joint: function (j, out) { var e = skel.boneMatrices, k = j * 16, a = J[j], b = body.scale; out = out || new THREE.Vector3(); out.set((e[k] * a[0] + e[k + 4] * a[1] + e[k + 8] * a[2] + e[k + 12]) * b.x, (e[k + 1] * a[0] + e[k + 5] * a[1] + e[k + 9] * a[2] + e[k + 13]) * b.y, (e[k + 2] * a[0] + e[k + 6] * a[1] + e[k + 10] * a[2] + e[k + 14]) * b.z); return out.applyAxisAngle(root.up, root.rotation.y).add(root.position); },
      setKit: function (k2) { var o2 = kitTexture(k2, { num: ref.num, name: o.noName ? '' : shirtName(ref), longa: L.longa, boots: L.boots, sock: L.sock, legCol: st.leg, glove: isGK ? gl : null, ref: o.noName }, o.preview ? 1024 : q.kit); mKit.map.dispose(); mKit.map = o2; },
      dispose: function () { if (root.parent) root.parent.remove(root); releaseSkin(st); mKit.map.dispose(); mats.forEach(function (x) { x.dispose(); }); sh.material.dispose(); skel.dispose(); },
      _pose: pose, _S: S, _setLod: setLod, _raw: function (clip, ph, mir) { sample(D.clips[clip], ph, mir, P); computeBones(P, J, skel.boneMatrices, 1); skel.boneTexture && (skel.boneTexture.needsUpdate = true); return GP; }
    };
    setLod(1); return api;
  }
  function create(o) { return build(o || {}); }

  var REFKIT = { referee: { shirt: '#f2d21b', shirt2: '#141414', pattern: 'solid', shorts: '#141414', socks: '#141414', num: '#141414' }, assistant: { shirt: '#f2d21b', shirt2: '#141414', pattern: 'solid', shorts: '#141414', socks: '#141414', num: '#141414' } };
  function createReferee(o) {
    o = o || {}; var kind = o.kind || 'referee', id = 'ref-' + kind + (o.id || 0);
    return build({ ref: { id: id, name: '', num: '', height: 180, app: { skin: hash(id) % 4 + 1, hair: [1, 2, 4][hash(id) % 3], hairColor: 0, beard: 0, boots: 1 } }, kit: o.kit || REFKIT[kind] || REFKIT.referee, quality: o.quality, noName: true });
  }

  // ---------- prévia para o menu ----------
  function createPreview(cv, o) {
    var renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30), pl = null, raf = 0, dead = false, last = 0, ang = 0.35, drag = null, tok = 0, zoom = (o && o.focus) || 'body';
    window.Grade.apply(renderer, 'estudio'); renderer.setClearColor(0, 0); window.Grade.lights(scene); // luz e tom: js/grade.js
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
    return { set: set, dispose: function () { dead = true; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (pl) pl.dispose(); renderer.dispose(); }, get angle() { return ang; }, set angle(v) { ang = v; } };
  }

  window.Players3D = { load: load, create: create, createReferee: createReferee, createPreview: createPreview, HAIR_LABELS: ['Raspado', 'Máquina', 'Curto', 'Topete', 'Penteado para trás', 'Franja lateral', 'Black power', 'Tranças nagô', 'Rabo de cavalo', 'Longo', 'Moicano', 'Topo reto', 'Cachos com degradê', 'Twists', 'Dreads', 'Coque'], HAIR_COLORS: HAIRCOL, BOOT_COLORS: BOOTS.map(function (b) { return b[0]; }), BEARD_LABELS: ['Sem barba', 'Por fazer', 'Cavanhaque', 'Cheia', 'Bigode', 'Só no queixo', 'Contorno'], _data: function () { return D; } };
})();
