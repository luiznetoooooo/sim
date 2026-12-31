/* StadiumProps — beira do campo: bancos, comissão, 4º árbitro, fotógrafos, gandulas, câmeras de TV, seguranças,
 * faixas na mureta, túnel e painel de entrevista. Chamado por Stadium3D.build; poucas malhas fundidas.
 * Pessoas: modelos 3D próprios em js/assets/stadium-people.js (2 níveis de detalhe). */
window.StadiumProps = (() => {
'use strict';
const T = window.THREE, PI = Math.PI;
let raw = null;
function modelos() { // decodifica uma vez só
  if (raw) return raw; const A = (window.ASSETS || {}).stadium_people; if (!A) return null;
  const s = atob(A.b64), n = s.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = s.charCodeAt(i);
  raw = {}; for (const k in A.idx) raw[k] = A.idx[k].map(([o, nv, nt]) => { const b = u.buffer; let p = o; const P = new Int16Array(b.slice(p, p += nv * 6)), I = new Uint16Array(b.slice(p, p += nt * 6)), N = new Int8Array(b.slice(p, p += nv * 3)), C = new Uint8Array(b.slice(p, p += nv * 4)), M = new Uint8Array(b.slice(p, p + nv)); return { P, I, N, C, M, nv, nt }; });
  A.b64 = ''; return raw;                                            // libera o texto da memória
}
const PELE = [.92, .8, 1, .66, .86, .96, .58];

function build(cx) {
  const { pl, q, k: { Geo, lin, clamp, rngOf, canvas, ctex, mixHex, clipNear, lum } } = cx, r = rngOf(31), rico = pl.lv >= 3;
  const kh = cx.home.kits[0], ka = cx.awayKit, cor = [kh.shirt, ka.shirt], G = new Geo(), V = new Geo(), X = new Geo(), gente = [], manchas = [];
  const c3 = (h, k = 1) => { const c = lin(h); return [c.r * k, c.g * k, c.b * k]; };
  const tint = h => lum(h) < .12 ? mixHex(h, '#8d949c', .22) : h;    // preto puro vira grafite: não some no escuro
  const mun = { fundo: pl.B, faceS: pl.B - .02 };
  // quem: modelo, x, z, direção (dx, dz), cor da roupa, id p/ esconder, grupo de reação (0/1 = time)
  const quem = (m, x, z, dx, dz, tinta, id = 0, g = -1, y = 0, near = false) => { gente.push({ m, x, y, z, a: Math.atan2(dx, dz), tinta, id, g, near }); manchas.push([x, z, y ? .5 : .42]); };
  const metal = c3('#a9afb5', .8), escuro = c3('#1d2126'), branco = c3('#e8eaeb', .85);

  // ---------- bancos de reservas ----------
  const BZ0 = 38.75, N = rico ? 13 : pl.lv === 2 ? 11 : 9, esp = .68, W = N * esp + .5;
  const pontos = { banco: [], bancoVisitante: [], limite: { z: 38.4 } };
  [-1, 1].forEach((s, t) => {
    const X0 = s * 13.2, base = c3(tint(cor[t]), .9), assento = c3(pl.lv === 1 ? '#d8d4c8' : tint(kh.shirt), .75), alt = rico ? 2.15 : 2.0;
    G.box(X0, .06, BZ0 + .95, W + .3, .12, 1.95, c3('#6f7377', .7));                        // piso
    // perfil da cobertura: sobe do fundo e curva para a frente
    const perf = pl.lv === 1 ? [[1.85, .1], [1.85, 1.95], [-.05, 2.12]] : [[1.82, .12], [1.88, .8], [1.80, 1.35], [1.5, 1.8], [1.0, 2.05], [.35, alt], [-.12, alt - .03]];
    for (let i = 0; i < perf.length - 1; i++) { const [d0, y0] = perf[i], [d1, y1] = perf[i + 1];
      (pl.lv === 1 ? G : V).quad([X0 - W / 2, y0, BZ0 + d0], [X0 + W / 2, y0, BZ0 + d0], [X0 + W / 2, y1, BZ0 + d1], [X0 - W / 2, y1, BZ0 + d1], [0, 0, 1, 1], pl.lv === 1 ? c3('#c9c5b8', .7) : [.62, .74, .84]);
      if (pl.lv === 1) G.quad([X0 + W / 2, y0 + .04, BZ0 + d0 + .05], [X0 - W / 2, y0 + .04, BZ0 + d0 + .05], [X0 - W / 2, y1 + .04, BZ0 + d1 + .05], [X0 + W / 2, y1 + .04, BZ0 + d1 + .05], [0, 0, 1, 1], c3(tint(kh.shirt), .7));
      const nr = pl.lv === 1 ? 2 : 5; for (let j = 0; j <= nr; j++) { const x = X0 - W / 2 + W * j / nr, L = Math.hypot(d1 - d0, y1 - y0) + .03; barra(G, [x, y0, BZ0 + d0], [x, y1, BZ0 + d1], .055, L, j % nr ? metal : base); } }
    for (const e of [-1, 1]) { const x = X0 + e * W / 2; if (pl.lv === 1) G.box(x, 1, BZ0 + .95, .1, 2, 1.8, c3('#c9c5b8', .7)); else for (let i = 1; i < perf.length - 1; i++) V.quad([x, .12, BZ0 + perf[i][0]], [x, .12, BZ0 + perf[i + 1][0]], [x, perf[i + 1][1], BZ0 + perf[i + 1][0]], [x, perf[i][1], BZ0 + perf[i][0]], [0, 0, 1, 1], [.62, .74, .84]); }
    G.box(X0, alt - .02, BZ0 - .12, W + .1, .16, .08, base);                                  // testeira na cor do time
    G.box(X0, .32, BZ0 + 1.35, W - .3, .08, .1, escuro);
    for (let i = 0; i < N; i++) { const x = X0 - W / 2 + .25 + esp * (i + .5);
      if (pl.lv === 1) { if (!i) { G.box(X0, .44, BZ0 + 1.25, W - .4, .08, .45, assento); G.box(X0, .8, BZ0 + 1.52, W - .4, .4, .06, assento); } }
      else { G.box(x, .47, BZ0 + 1.22, .54, .12, .52, assento); G.quad([x + .27, .52, BZ0 + 1.44], [x - .27, .52, BZ0 + 1.44], [x - .25, 1.18, BZ0 + 1.60], [x + .25, 1.18, BZ0 + 1.60], [0, 0, 1, 1], assento); G.quad([x - .27, .52, BZ0 + 1.52], [x + .27, .52, BZ0 + 1.52], [x + .25, 1.18, BZ0 + 1.68], [x - .25, 1.18, BZ0 + 1.68], [0, 0, 1, 1], assento.map(v => v * .5)); G.box(x, 1.04, BZ0 + 1.58, .36, .22, .05, c3('#eceeee', .8)); G.box(x, .25, BZ0 + 1.3, .3, .4, .08, escuro); }
      const P = { x, z: BZ0 + 1.08, y: .06, fx: 0, fz: -1 }; pontos[t ? 'bancoVisitante' : 'banco'].push(P);
      if (i === 2 || (N > 10 && i === N - 3)) continue;                                      // lugares vagos
      const com = i < 2, colete = r() < .55; quem(['sentA', 'sentB', 'sentC', 'sentD'][(i * 3 + t) % 4], x + (r() - .5) * .08, BZ0 + 1.12, (r() - .5) * .3, -1, com ? '#20262e' : colete ? (t ? '#d6e23a' : '#ef7a1f') : cor[t], 3 + t, t, .10, true); }
    // técnico e auxiliar na área técnica
    const tx = s * 9.4; quem(t ? 'tecAponta' : 'tecCruz', tx, 36.7, -s * .25, -1, t ? '#28303b' : '#1b2430', 1 + t, t, 0, true); pontos[t ? 'tecnicoVisitante' : 'tecnico'] = { x: tx, z: 36.7, y: 0, fx: 0, fz: -1 };
    quem('emPe', s * 18.7, 37.9, -s * .5, -1, cor[t], 0, t, 0, true);
    // caixa térmica, garrafas, sacola de bolas e bolsa médica
    const gx = X0 + s * (W / 2 + .7); G.box(gx, .22, BZ0 + .4, .62, .40, .42, c3('#d8402f')); G.box(gx, .46, BZ0 + .4, .66, .08, .46, branco);
    for (let i = 0; i < 9; i++) { const bx = X0 - W / 2 + .4 + r() * (W - .8), bz = BZ0 - .28 - r() * .25; G.box(bx, .11, bz, .07, .20, .07, c3(i % 3 ? '#8fd0ea' : '#e9eef0', .8), r() * 3); G.box(bx, .23, bz, .035, .05, .035, c3('#2456a8')); }
    G.box(gx + s * .9, .2, BZ0 + .7, .9, .36, .42, c3('#1c2f55'), .2); for (let i = 0; i < 5; i++) bola(G, gx + s * (1.6 + (i % 3) * .24), .11 + (i > 2 ? .18 : 0), BZ0 + .55 + (i > 2 ? .1 : (i % 2) * .22));
    pontos[t ? 'subVisitante' : 'sub'] = { x: s * 3.2, z: 35.2, y: 0, fx: 0, fz: -1 };
  });

  // ---------- mesa do 4º árbitro ----------
  const mx = -5.4; G.box(mx, .74, BZ0 + .2, 1.7, .05, .65, branco); G.box(mx, .40, BZ0 - .10, 1.7, .66, .03, c3('#143a2a')); for (const e of [-.8, .8]) G.box(mx + e, .37, BZ0 + .45, .05, .74, .05, metal);
  G.box(mx + .3, .95, BZ0 + .15, .5, .32, .04, escuro); G.box(mx - .45, .82, BZ0 + .2, .3, .12, .22, c3('#d4d033')); G.box(mx, .46, BZ0 + 1.0, .5, .06, .45, escuro); G.box(mx, .75, BZ0 + 1.22, .5, .5, .05, escuro);
  quem('quarto', mx + 1.9, 37.6, .1, -1, '#14161a', 5, -1, 0, true); quem('sentD', mx, BZ0 + .98, 0, -1, '#14161a', 0, -1, .02, true); pontos.quarto = { x: -1.2, z: 35.3, y: 0, fx: 0, fz: -1, mesa: { x: mx, z: BZ0 + .2 } };

  // ---------- túnel ----------
  const tz = pl.B, dep = tz - 39.6; { const L = 1.75, ns = 7, arc = []; for (let i = 0; i <= ns; i++) { const a = PI * i / ns; arc.push([Math.cos(a) * L, 1.35 + Math.sin(a) * 1.15]); } arc.unshift([L, .02]); arc.push([-L, .02]);
    const nb = 4; for (let b = 0; b < nb; b++) { const z0 = 39.6 + dep * b / nb, z1 = 39.6 + dep * (b + 1) / nb, col = b % 2 ? c3('#e9eaec', .85) : c3(tint(kh.shirt), .95);
      for (let i = 0; i < arc.length - 1; i++) { const [x0, y0] = arc[i], [x1, y1] = arc[i + 1]; G.quad([x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [0, 0, 1, 1], col); G.quad([x1 * .95, y1 * .97, z0], [x1 * .95, y1 * .97, z1], [x0 * .95, y0 * .97, z1], [x0 * .95, y0 * .97, z0], [0, 0, 1, 1], col.map(v => v * .3)); } }
    for (let i = 0; i < arc.length - 1; i++) barra(G, [arc[i][0], arc[i][1], 39.58], [arc[i + 1][0], arc[i + 1][1], 39.58], .13, 0, branco);
    G.quad([-1.7, .02, tz - .06], [1.7, .02, tz - .06], [1.7, 2.5, tz - .06], [-1.7, 2.5, tz - .06], [0, 0, 1, 1], [.012, .013, .015]); G.box(0, .015, 38.6, 3.0, .03, 2.6, c3(tint(kh.shirt), .5)); }
  pontos.tunel = { x: 0, z: 39.4, y: 0, fx: 0, fz: -1 };
  quem('segA', -2.5, 39.4, 0, -1, '#e3e04a', 0, -1, 0, true); quem('segB', 2.5, 39.4, 0, -1, '#e3e04a', 0, -1, 0, true);

  // ---------- tecidos: um atlas com faixas, painel e bandeirão ----------
  const nome = (cx.home.name || 'Time').toUpperCase(), cid = (cx.home.city || nome).toUpperCase(), A1 = tint(kh.shirt), A2 = kh.shirt2 && Math.abs(lum(kh.shirt2) - lum(kh.shirt)) > .2 ? kh.shirt2 : lum(kh.shirt) > .5 ? '#15171b' : '#ffffff';
  const LT = lum(A1) > .5 ? '#101216' : '#ffffff';                   // letra sempre legível sobre a cor do clube
  const FAIXAS = [`VAMOS, ${nome}`, 'JOGAMOS JUNTOS ATÉ O FIM', `${cid} É A NOSSA CASA`, 'RAÇA E CORAÇÃO', 'SEMPRE AO SEU LADO', 'ESTA CAMISA TEM HISTÓRIA'];
  const atlas = canvas(2048, 1024, (g, w) => { // 6 faixas (2 colunas x 3), painel à esquerda e bandeirão à direita
    const texto = (t, x, y, L, H, f = .78) => { g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * f}px Anybody,"Arial Black",Arial,sans-serif`; const m = g.measureText(t).width, e = Math.min(1, (L - H * .5) / m); g.translate(x + L / 2, y + H * .54); g.scale(e, 1); g.fillText(t, 0, 0); g.restore(); };
    const pano = (x, y, L, H) => { for (let i = 0; i < 26; i++) { const p = x + r() * L, gr = g.createLinearGradient(p - 18, 0, p + 18, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, `rgba(0,0,0,${.05 + r() * .1})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(p - 18, y, 36, H); } };
    FAIXAS.forEach((t, i) => { const x = (i % 2) * 1024, y = (i / 2 | 0) * 128, inv = i % 3 === 1; g.fillStyle = inv ? A2 : A1; g.fillRect(x, y, 1024, 128); g.fillStyle = inv ? A1 : A2; g.fillRect(x, y + 6, 1024, 6); g.fillRect(x, y + 116, 1024, 6); g.fillStyle = inv ? (lum(A2) > .5 ? '#101216' : '#ffffff') : LT; texto(t, x, y + 12, 1024, 104); pano(x, y, 1024, 128); });
    g.fillStyle = '#f3f4f5'; g.fillRect(0, 384, 1024, 640); const M = window.PATROCINIOS ? PATROCINIOS.painel.map(i => { const p = PATROCINIOS.marcas[i]; return [p[0], p[2], p[3]]; }) : [['ZUMBRA', '#101014', '#d7ff1e'], ['BANCO LUMIVO', '#4b1fa8', '#fff'], ['VOAVIA', '#0b3f8f', '#ffd23c'], ['FIBRALUX', '#0a0f2c', '#38d6ff'], ['CAFÉ BRAVILHO', '#4a2412', '#ffe2b0']];
    for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const m = M[(i + j * 2) % 5], x = i * 256 + 14, y = 384 + j * 106 + 12; g.fillStyle = m[1]; g.fillRect(x, y, 228, 82); g.fillStyle = m[2]; texto(m[0], x, y, 228, 82, .42); }
    // bandeirão: padrão da camisa e o nome do time
    const bx = 1024, by = 384, bw = 1024, bh = 640; g.fillStyle = A1; g.fillRect(bx, by, bw, bh); g.fillStyle = A2;
    if (kh.pattern === 'stripes') for (let i = 0; i < 9; i += 2) g.fillRect(bx + (i + .5) * bw / 9, by, bw / 9, bh); else if (kh.pattern === 'hoops') for (let i = 0; i < 7; i += 2) g.fillRect(bx, by + (i + .5) * bh / 7, bw, bh / 7);
    else { g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip(); g.beginPath(); g.moveTo(bx, by + bh); g.lineTo(bx + 230, by + bh); g.lineTo(bx + bw, by); g.lineTo(bx + bw - 230, by); g.fill(); g.restore(); }
    g.fillStyle = A1; g.fillRect(bx, by + bh * .30, bw, bh * .40); g.fillStyle = A2; g.fillRect(bx, by + bh * .30, bw, 10); g.fillRect(bx, by + bh * .70 - 10, bw, 10); g.fillStyle = LT; texto(nome, bx, by + bh * .32, bw, bh * .36, .95); pano(bx, by, bw, bh); });
  const map = cx.own(ctex(atlas, false, Math.min(8, cx.maxAniso))); cx.panoTex = map;
  const fx = (i) => { const x = (i % 2) * .5, y = 1 - ((i / 2 | 0) + 1) * .125; return [x + .001, y + .002, x + .499, y + .123]; };
  { let i = 0; const H = Math.min(1.05, pl.tiers[0].y * .82), y0 = .16; const faixa = (x0, z0, x1, z1) => X.quad([x0, y0, z0], [x1, y0, z1], [x1, y0 + H, z1], [x0, y0 + H, z0], fx(i++ % 6), [1, 1, 1]);
    const a = pl.A - .1, b = pl.B - .1, L = 4.3; for (const x of rico ? [-38, -22, -7, 9, 24, 39] : [-30, 0, 30]) faixa(x - L, -b, x + L, -b); for (const x of [-40, -27, 27.5, 40]) faixa(x + L, b, x - L, b);
    for (const z of rico ? [-22, -8, 7, 21] : [-12, 12]) { if (pl.sides.E) faixa(a, z - L, a, z + L); if (pl.sides.W) faixa(-a, z + L, -a, z - L); } }
  // painel de entrevista
  const ix = 24.6, iz = 40.6; X.quad([ix + 1.9, .12, iz], [ix - 1.9, .12, iz], [ix - 1.9, 2.5, iz], [ix + 1.9, 2.5, iz], [.002, .002, .498, .623], [1, 1, 1]); G.box(ix, 1.3, iz + .05, 3.9, 2.45, .06, escuro); for (const e of [-1.6, 1.6]) barra(G, [ix + e, 1.6, iz + .08], [ix + e, .03, iz + .9], .05, 0, metal);
  pontos.entrevista = { x: ix, z: iz - .8, y: 0, fx: 0, fz: -1, painel: { x: ix, z: iz, w: 3.8, h: 2.4 } };

  // ---------- atrás dos gols ----------
  for (const s of [-1, 1]) {
    const nf = rico ? 8 : pl.lv === 2 ? 5 : 2;
    for (let i = 0; i < nf; i++) { const lado = i % 2 ? 1 : -1, z = lado * (7.6 + (i >> 1) * 1.9 + r() * .6), x = s * (55.75 + r() * .35), m = i % 3 === 1 ? 'fotoB' : 'fotoA'; if (m === 'fotoA') G.box(x, .23, z, .34, .46, .34, escuro); quem(m, x, z, -s, -z * .012, ['#e8792b', '#e8792b', '#58a8d8'][i % 3], 0, -1, 0, true); if (r() < .6) G.box(x + s * .1, .16, z + .62, .42, .32, .3, escuro, r()); }
    for (const z of [-13.8, 14.4]) if (rico || z > 0) quem('cinegra', s * 56.1, z * 1.32, -s, -z * .02, '#22303c', 0, -1, 0, true);
    for (const z of [-29.5, 28.2]) { quem(z > 0 ? 'gandula' : 'gandulaAg', s * 55.6, z, -s, -z * .02, '#f0e64a', 0, -1, 0, false); }
    for (const z of [-5.2, 5.2]) { barra(G, [s * 55.0, 0, z], [s * 55.0, .42, z], .03, 0, escuro); G.box(s * 55, .5, z, .34, .13, .13, c3('#5c6066')); } // microfones de campo
    const ns = rico ? 5 : 2; for (let i = 0; i < ns; i++) { const z = -26 + 52 * (i + .5) / ns; if (pl.sides[s > 0 ? 'E' : 'W']) quem(i % 2 ? 'segA' : 'segB', s * 58.7, z, s, 0, '#f07a1c'); }
  }
  // ---------- laterais ----------
  for (const x of [-37, -12, 14, 38]) quem(x % 2 ? 'gandula' : 'gandulaAg', x, -36.9, (r() - .5) * .3, 1, '#f0e64a');
  for (const x of [-33, 33]) quem('gandula', x, 36.9, 0, -1, '#f0e64a');
  if (pl.lv > 1) { quem('cinegra', 25.4, 37.0, -.25, -1, '#22303c', 0, -1, 0, true); quem('cinegra', -23.4, 37.2, .3, -1, '#22303c', 0, -1, 0, true); }
  const ns = rico ? 7 : 4; for (let i = 0; i < ns; i++) { const x = -44 + 88 * (i + .5) / ns; quem(i % 2 ? 'segB' : 'segA', x, -40.2, 0, -1, '#f07a1c'); if (Math.abs(x) > 28) quem('segA', x, 40.3, 0, 1, '#f07a1c'); }
  for (const s of [-1, 1]) for (const x of [-42, -21, 0, 21, 42]) { if (s > 0 && Math.abs(x) < 25) continue; const z = s * 37.1; G.box(x + 1.4, .06, z, .2, .12, .2, c3('#f3d13a')); bola(G, x + 1.4, .22, z); }
  // carrinho-maca
  if (pl.lv > 1) { const x = -26.6, z = 39.8; G.box(x, .5, z, 2.6, .5, 1.2, branco); G.box(x - .5, .85, z, 1.6, .16, .7, c3('#d8402f')); G.box(x + .9, 1.55, z, 1.1, .06, 1.2, branco); for (const e of [-1, 1]) { G.box(x + .4, 1.15, z + e * .55, .05, .8, .05, metal); G.box(x + 1.4, 1.15, z + e * .55, .05, .8, .05, metal); for (const f of [-.8, .85]) G.box(x + f, .2, z + e * .6, .42, .4, .14, escuro); } }

  // ---------- malhas ----------
  const luz = { vertexColors: true }, mk = (g, m, n) => { if (!g.i.length) return null; const o = new T.Mesh(cx.own(g.build()), cx.own(m)); o.name = n; cx.add(o); return o; };
  const mp = mk(G, clipNear(cx, new T.MeshLambertMaterial(luz)), 'beira'); if (q.shadow) mp.receiveShadow = true;
  mk(X, clipNear(cx, new T.MeshLambertMaterial({ ...luz, map, side: T.DoubleSide })), 'faixas');
  const vd = mk(V, new T.MeshLambertMaterial({ ...luz, transparent: true, opacity: .30, side: T.DoubleSide, depthWrite: false }), 'vidro'); if (vd) vd.renderOrder = 7;
  sombras(cx, manchas); const esconde = pessoas(cx, gente);
  pontos.torcidaCasa = pl.sides.W ? { x: -55.9, z: 25.2, y: 0, fx: -1, fz: 0, arquibancada: { x: -pl.A - 1.5, y: pl.tiers[0].y + 1.2, z: 25 } } : { x: 55.9, z: 18, y: 0, fx: 1, fz: 0, arquibancada: { x: pl.A + 1.5, y: pl.tiers[0].y + 1.2, z: 18 } };
  pontos.torcidaVisitante = { x: 54.6, z: -36.2, y: 0, fx: .7, fz: -.7, arquibancada: { x: pl.A - 2, y: pl.tiers[0].y + 1.2, z: -pl.B + 2 } };
  cx.pontos = pontos; cx.esconde = esconde;
}
/* barra quadrada entre dois pontos */
function barra(G, a, b, w, _L, col) {
  const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new T.Vector3(Math.abs(d.x) > .9 ? 0 : 1, Math.abs(d.x) > .9 ? 1 : 0, 0).cross(d).normalize().multiplyScalar(w / 2), v = d.clone().cross(u);
  const P = (p, s, t) => [p[0] + u.x * s + v.x * t, p[1] + u.y * s + v.y * t, p[2] + u.z * s + v.z * t], k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) { const m = k[i], n = k[(i + 1) % 4]; G.quad(P(a, ...m), P(a, ...n), P(b, ...n), P(b, ...m), [0, 0, 1, 1], col); }
}
/* bola reserva: octaedro dividido, 32 triângulos */
let gb = null;
function bola(G, x, y, z) {
  if (!gb) gb = new T.OctahedronGeometry(.11, 1).attributes.position.array;
  for (let i = 0; i < gb.length; i += 9) { const c = (i / 9) % 5 === 0 ? [.03, .03, .035] : [.72, .73, .72], p = j => [gb[i + j] + x, gb[i + j + 1] + y, gb[i + j + 2] + z]; G.quad(p(0), p(3), p(6), p(6), [0, 0, 1, 1], c); }
}
/* mancha de contato no chão */
function sombras(cx, L) {
  const G = new cx.k.Geo(); for (const [x, z, s] of L) G.quad([x - s, .018, z + s], [x + s, .018, z + s], [x + s, .018, z - s], [x - s, .018, z - s], [0, 0, 1, 1], [1, 1, 1]);
  const map = cx.own(new T.CanvasTexture(cx.k.canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(.45, 'rgba(0,0,0,.30)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })));
  const m = new T.Mesh(cx.own(G.build()), cx.own(new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); m.renderOrder = 0; m.name = 'contato'; cx.add(m);
}
/* todas as pessoas em uma malha; balanço e reação no vértice */
function pessoas(cx, L) {
  const M = modelos(); if (!M || !L.length) return () => {};
  // um grupo por lado do campo; de perto troca para o modelo detalhado (a câmera chega por cx.povoLod)
  const lado = p => Math.abs(p.x) > 50 ? (p.x > 0 ? 0 : 1) : p.z > 0 ? 2 : 3, hid = { value: new Float32Array(8) }, G = [];
  for (let s = 0; s < 4; s++) { const l = L.filter(p => lado(p) === s); if (!l.length) continue; const lo = malha(cx, l, M, 1, hid), hi = cx.q.povo ? malha(cx, l, M, 0, hid) : null; if (hi) hi.visible = false; G.push({ lo, hi, b: lo.geometry.boundingBox }); }
  const perto = cx.q.povo > 1 ? 34 : 20; cx.povoLod = c => { for (const g of G) if (g.hi) { const d = g.b.distanceToPoint(c.position) * (c.fov || 45) / 45, v = d < perto + (g.hi.visible ? 2 : 0); g.hi.visible = v; g.lo.visible = !v; } };
  cx.info.pessoas = L.length;
  const ID = { tecnico: 1, tecnicoVisitante: 2, banco: 3, bancoVisitante: 4, quarto: 5 };
  return (quem, sim) => { if (ID[quem]) hid.value[ID[quem]] = sim === false ? 0 : 1; };
}
function malha(cx, L, M, lod, hid) {
  const sel = L.map(p => M[p.m][lod]); let nv = 0, ni = 0; for (const m of sel) { nv += m.nv; ni += m.nt * 3; }
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 3), A = new Float32Array(nv * 4), I = new Uint32Array(ni); let v = 0, k = 0; const r = cx.k.rngOf(12);
  L.forEach((p, j) => { const m = sel[j], s = Math.sin(p.a), c = Math.cos(p.a), t = new T.Color(p.tinta), e = .96 + r() * .08, ph = r() * 6.28, pe = PELE[j % 7];
    for (let i = 0; i < m.nv; i++) { const a = i * 3, b = (v + i) * 3, x = m.P[a] / 1e4 * e, y = m.P[a + 1] / 1e4 * e, z = m.P[a + 2] / 1e4 * e; P[b] = p.x + x * c + z * s; P[b + 1] = p.y + y; P[b + 2] = p.z - x * s + z * c;
      const nx = m.N[a], nz = m.N[a + 2]; N[b] = nx * c + nz * s; N[b + 1] = m.N[a + 1]; N[b + 2] = -nx * s + nz * c;
      const q = i * 4, f = m.M[i] / 255, ao = m.C[q + 3] / 255; for (let h = 0; h < 3; h++) { const o = m.C[q + h], tt = [t.r, t.g, t.b][h] * 255 * (.35 + .65 * o / 186), pele = f < .1 && m.C[q] > m.C[q + 2] * 1.25 && m.C[q] > 80 ? pe : 1; C[b + h] = Math.min(255, (o * .88 * pele * (1 - f) + tt * .92 * f) * ao); }
      const w = (v + i) * 4; A[w] = ph; A[w + 1] = p.y + y; A[w + 2] = p.id; A[w + 3] = p.g; }
    for (let i = 0; i < m.nt * 3; i++) I[k++] = m.I[i] + v; v += m.nv; });
  const g = cx.own(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3, true)); g.setAttribute('color', new T.BufferAttribute(C, 3, true)); g.setAttribute('aP', new T.BufferAttribute(A, 4)); g.setIndex(new T.BufferAttribute(I, 1));
  const mat = cx.k.clipNear(cx, cx.own(new T.MeshLambertMaterial({ vertexColors: true }))), prev = mat.onBeforeCompile;
  const MOVE = `float eq=aP.w<-.5?0.:aP.w<.5?uEx.x:uEx.y;float alt=smoothstep(.1,1.6,aP.y);transformed.x+=sin(uT*(.7+fract(aP.x)*.6)+aP.x)*.022*alt;transformed.z+=sin(uT*(.5+fract(aP.x*3.)*.5)+aP.x*2.)*.018*alt;
    transformed.y+=smoothstep(.3,.9,eq)*abs(sin(uT*(5.+fract(aP.x*5.)*2.)+aP.x))*.26;int hi=int(aP.z+.5);if(hi>0&&uHid[hi]>.5)transformed=vec3(0.,-50.,0.);`;
  const inj = s => { Object.assign(s.uniforms, { uT: cx.uT, uEx: cx.uEx, uHid: hid }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP;uniform float uT;uniform vec2 uEx;uniform float uHid[8];').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MOVE); };
  mat.onBeforeCompile = s => { inj(s); prev(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=pow(max(vColor,vec3(0.)),vec3(2.2));'); }; mat.customProgramCacheKey = () => 'beira-povo';
  const m = new T.Mesh(g, mat); m.name = 'pessoas'; g.computeBoundingBox(); g.boundingBox.expandByScalar(.5); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()); cx.add(m); return m;
}
return { build, barra, modelos };
})();
