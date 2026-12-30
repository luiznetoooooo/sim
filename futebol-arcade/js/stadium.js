/* Stadium3D — gramado, gols, arquibancadas, torcida, luzes, placas e céu.
 * Tudo em metros; X = comprimento (gols em ±52.5), Z = largura (±34), Y = altura.
 * Texturas: js/assets/stadium-tex.js (atlas de torcedores e grama renderizados offline). */
window.Stadium3D = (() => {
'use strict';
const T = window.THREE;
const FX = 52.5, FZ = 34, GW = 3.66, GH = 2.44, PI = Math.PI;
const BX = 57, BZ = 38;                       // linha das placas de publicidade
const TIMES = {
  dia:   { sun: [.42, .80, .43], sunC: '#fff6e8', sunI: 2.5, sky: '#cfe0ff', gnd: '#7a7f5e', hemiI: .92, exp: .66,
           top: '#2f6fc4', hor: '#cfe2f3', cloud: .75, fog: '#c3d3e0', fogD: .0011, led: .85, lamp: .12, amb: [.50, .55, .62], csun: 1.25 },
  tarde: { sun: [.74, .40, .54], sunC: '#ffd9ab', sunI: 2.7, sky: '#c3d0ea', gnd: '#80705a', hemiI: 1.1, exp: .68,
           top: '#2f63ae', hor: '#ffc07a', cloud: .6, fog: '#dcc4a6', fogD: .0014, led: .95, lamp: .5, amb: [.47, .48, .54], csun: 1.35 },
  noite: { sun: [.34, .86, .38], sunC: '#f6f9ff', sunI: 2.15, sky: '#e2ebff', gnd: '#66705a', hemiI: .78, exp: .68,
           top: '#04070f', hor: '#141d30', cloud: .1, fog: '#1c2536', fogD: .0012, led: 1.15, lamp: 1, amb: [.34, .37, .44], csun: .28 },
};
const QUAL = {
  baixa: { crowd: 13000, seg: 2, flags: 14, tex: .5, shadow: 0, aniso: 2, net: 10 },
  media: { crowd: 20000, seg: 2, flags: 34, tex: .5, shadow: 0, aniso: 4, net: 14 },
  alta:  { crowd: 36000, seg: 4, flags: 60, tex: 1, shadow: 2048, aniso: 8, net: 20 },
};
// Anunciantes FICTÍCIOS
const ADS = [
  ['ZUMBRA', 'ENERGÉTICO', '#101014', '#d7ff1e'], ['BANCO LUMIVO', 'a sua conta em campo', '#4b1fa8', '#ffffff'],
  ['TINTAS COLORÊ', '', '#f4f4f2', '#e0352b'], ['VOAVIA', 'LINHAS AÉREAS', '#0b3f8f', '#ffd23c'],
  ['PNEUS RODAGÁS', '', '#f2b705', '#161616'], ['MERCADO PITANGUÁ', 'tem de tudo', '#0c7a43', '#ffffff'],
  ['FIBRALUX', 'INTERNET', '#0a0f2c', '#38d6ff'], ['CAFÉ BRAVILHO', 'torrado no capricho', '#4a2412', '#ffe2b0'],
];

// ---------- utilidades ----------
const lin = c => new T.Color(c).convertSRGBToLinear();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rngOf(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function ctex(c, rep, aniso) {
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = aniso || 4;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
const images = {};
function loadImage(name) {
  if (!images[name]) images[name] = new Promise((ok, no) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = (window.ASSETS || {})['stadium_' + name] || '';
  });
  return images[name];
}
const preload = () => Promise.all(['crowdColor', 'crowdMask', 'grass'].map(loadImage)).then(() => true, () => false);
/* textura vinda de asset; escala reduz memória nas qualidades menores */
function assetTex(name, scale, srgb, opts) {
  const t = new T.Texture(); if (srgb) t.encoding = T.sRGBEncoding; Object.assign(t, opts || {});
  t.userData = {};
  loadImage(name).then(img => {
    if (t.userData.dead) return;
    // não passar por canvas: ele destruiria a cor sob alfa 0
    t.image = img;
    if (scale < 1 && window.createImageBitmap && img.width > 1024) {
      createImageBitmap(img, { resizeWidth: img.width * scale, resizeHeight: img.height * scale, premultiplyAlpha: 'none', imageOrientation: 'flipY', resizeQuality: 'high' })
        .then(b => { if (t.userData.dead) return; t.image = b; t.flipY = false; t.needsUpdate = true; }, () => { t.needsUpdate = true; });
    } else t.needsUpdate = true;
  }, () => {});
  return t;
}
/* ruído periódico (R, G, B = oitavas diferentes) */
function noiseTex() {
  const N = 256, r = rngOf(9), d = new Uint8Array(N * N * 4);
  const layer = f => { const g = []; for (let i = 0; i < f * f; i++) g.push(r()); return (x, y) => {
    x = x / N * f; y = y / N * f; const xi = x | 0, yi = y | 0; let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const G = (a, b) => g[(b % f) * f + a % f]; return (G(xi, yi) * (1 - u) + G(xi + 1, yi) * u) * (1 - v) + (G(xi, yi + 1) * (1 - u) + G(xi + 1, yi + 1) * u) * v; }; };
  const L = [4, 8, 16, 32, 64, 128].map(layer);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = L.map(l => l(x, y)), i = (y * N + x) * 4;
    d[i] = 255 * (v[0] * .5 + v[1] * .27 + v[2] * .15 + v[3] * .08);
    d[i + 1] = 255 * (v[2] * .45 + v[3] * .3 + v[4] * .25);
    d[i + 2] = 255 * (v[4] * .5 + v[5] * .5); d[i + 3] = 255;
  }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* acumulador de quads com cor por vértice */
class Geo {
  constructor() { this.p = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, uv, col) {
    const n = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d);
    const [u0, v0, u1, v1] = uv || [0, 0, 1, 1]; this.u.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let k = 0; k < 4; k++) { const q = Array.isArray(col[0]) ? col[k] : col; this.c.push(q[0], q[1], q[2]); }
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  box(cx, cy, cz, sx, sy, sz, col, ry = 0) {
    const s = Math.sin(ry), k = Math.cos(ry);
    const P = (x, y, z) => [cx + (x * sx * k + z * sz * s) / 2, cy + y * sy / 2, cz + (-x * sx * s + z * sz * k) / 2];
    const f = [[-1,-1,1, 1,-1,1, 1,1,1, -1,1,1], [1,-1,-1, -1,-1,-1, -1,1,-1, 1,1,-1], [1,-1,1, 1,-1,-1, 1,1,-1, 1,1,1], [-1,-1,-1, -1,-1,1, -1,1,1, -1,1,-1], [-1,1,1, 1,1,1, 1,1,-1, -1,1,-1], [-1,-1,-1, 1,-1,-1, 1,-1,1, -1,-1,1]];
    for (const q of f) this.quad(P(q[0], q[1], q[2]), P(q[3], q[4], q[5]), P(q[6], q[7], q[8]), P(q[9], q[10], q[11]), [0, 0, sx / 4, sy / 4], col);
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}

// ---------- planta do estádio ----------
function planFor(cap) {
  const A = 62, B = 43, R = 13;
  const all = { N: 1, S: 1, E: 1, W: 1, C: 1 };
  if (cap < 9000) return { lv: 1, A: 60.5, B: 42, R: 8, sides: { N: 1, S: 1, E: 1 }, tiers: [{ d: 0, y: 1.1, rows: 12, dep: .85, r0: .42, r1: .46 }],
    rowsBy: { S: 5, E: 6 }, roof: { sides: { N: 1 }, inn: 3, h: 4.2, slope: -.12 }, towers: true, fill: .62, open: true };
  if (cap < 26000) return { lv: 2, A: 61, B: 42, R: 11, sides: all, tiers: [{ d: 0, y: 1.3, rows: 21, dep: .85, r0: .38, r1: .5 }],
    rowsBy: { E: 17, W: 17, C: 17, S: 19 }, roof: { sides: { N: 1 }, inn: 5, h: 5, slope: -.1 }, towers: true, fill: .82, open: true };
  if (cap < 50000) return { lv: 3, A, B, R, sides: all, tiers: [{ d: 0, y: 1.4, rows: 21, dep: .85, r0: .36, r1: .46 }, { d: 14.8, y: 13.6, rows: 19, dep: .85, r0: .55, r1: .66 }],
    rowsBy: {}, roof: { sides: all, inn: 5, h: 6.5, slope: .06 }, fill: .9 };
  return { lv: 4, A, B, R, sides: all, tiers: [{ d: 0, y: 1.4, rows: 22, dep: .85, r0: .34, r1: .44 }, { d: 16.2, y: 13.2, rows: 9, dep: .85, r0: .5, r1: .52 }, { d: 21.4, y: 21, rows: 23, dep: .85, r0: .62, r1: .74 }],
    rowsBy: {}, roof: { sides: all, inn: 9, h: 7, slope: .05 }, fill: .94 };
}
/* módulos de ~14 m ao longo do anel; at(t,d) devolve ponto e normal externa */
function modulesOf(pl) {
  const { A, B, R } = pl, out = [];
  const straight = (side, x0, z0, x1, z1, nx, nz) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 14));
    for (let i = 0; i < n; i++) out.push({ side, w: () => L / n, u: i, at: (t, d) => { const k = (i + t) / n; return [x0 + (x1 - x0) * k + nx * d, z0 + (z1 - z0) * k + nz * d, nx, nz]; } });
  };
  const arc = (cx, cz, a0) => { for (let i = 0; i < 2; i++) out.push({ side: 'C', cx, cz, w: d => (R + d) * PI / 4, u: i, at: (t, d) => { const a = a0 + (i + t) * PI / 4, c = Math.cos(a), s = Math.sin(a); return [cx + c * (R + d), cz + s * (R + d), c, s]; } }); };
  straight('E', A, -B + R, A, B - R, 1, 0); arc(A - R, B - R, 0);
  straight('S', A - R, B, -A + R, B, 0, 1); arc(-A + R, B - R, PI / 2);
  straight('W', -A, B - R, -A, -B + R, -1, 0); arc(-A + R, -B + R, PI);
  straight('N', -A + R, -B, A - R, -B, 0, -1); arc(A - R, -B + R, 1.5 * PI);
  return out.filter(m => pl.sides[m.side]);
}
function ringDist(pl, x, z) { const qx = Math.abs(x) - pl.A + pl.R, qz = Math.abs(z) - pl.B + pl.R; return Math.min(Math.max(qx, qz), 0) + Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - pl.R; }
function sideAt(pl, x, z) { const qx = Math.abs(x) - pl.A + pl.R, qz = Math.abs(z) - pl.B + pl.R; if (qx > 0 && qz > 0) return 'C'; return qx > qz ? (x > 0 ? 'E' : 'W') : (z > 0 ? 'S' : 'N'); }
const rowsOf = (pl, ti, side) => ti === 0 && pl.rowsBy[side] ? pl.rowsBy[side] : pl.tiers[ti].rows;
function rowY(t, r) { return t.y + r * t.r0 + r * r * (t.r1 - t.r0) / (2 * t.rows); }
function topOf(pl, side) { const i = pl.tiers.length - 1, t = pl.tiers[i], n = rowsOf(pl, i, side); return { d: t.d + n * t.dep, y: rowY(t, n) }; }

// ---------- gramado ----------
function buildPitch(cx) {
  const { q, tm, pl } = cx;
  const grass = cx.own(assetTex('grass', 1, true, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: Math.min(q.aniso * 2, cx.maxAniso) }));
  // sombra do estádio pré-calculada
  const W = 256, H = 176, X = 66, Z = 46, sd = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let v = 0; const x = ((i + .5) / W * 2 - 1) * X, z = ((j + .5) / H * 2 - 1) * Z;
    for (const [a, b] of [[-.3, -.3], [.3, -.1], [-.1, .3], [.25, .3]]) v += cx.sunLit(x + a, 0, z + b);
    const k = (j * W + i) * 4; sd[k] = sd[k + 1] = sd[k + 2] = (.62 + .38 * v / 4) * 255; sd[k + 3] = 255;
  }
  const bake = cx.own(new T.DataTexture(sd, W, H)); bake.magFilter = bake.minFilter = T.LinearFilter; bake.needsUpdate = true;
  const mat = cx.own(new T.MeshLambertMaterial({ color: 0xffffff }));
  mat.color.setScalar(cx.time === 'noite' ? 1.5 : cx.time === 'tarde' ? 1.35 : 1);   // campo legível fora do sol do meio-dia
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tGrass: { value: grass }, tNoise: { value: cx.noise }, tBake: { value: bake }, uPlain: { value: pl.lv === 1 ? 1 : 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform sampler2D tGrass,tNoise,tBake; uniform float uPlain;
      // cobertura analítica de uma faixa de meia-largura h (sem serrilhado a qualquer distância)
      float cov(float d,float h,float a){a=max(a,.004);return clamp((min(d+a*.5,h)-max(d-a*.5,-h))/a,0.,1.);}
      float seg(float v,float a,float b,float w){w=max(w,.004);return clamp((v-a)/w+.5,0.,1.)*clamp((b-v)/w+.5,0.,1.);}
      float lines(vec2 p){
        vec2 q=abs(p),w=fwidth(p); const float h=.06; float l=0.;
        l=max(l,cov(q.y-34.,h,w.y)*seg(q.x,-1.,52.56,w.x));
        l=max(l,cov(q.x-52.5,h,w.x)*seg(q.y,-1.,34.06,w.y));
        l=max(l,cov(p.x,h,w.x)*seg(q.y,-1.,34.,w.y));
        l=max(l,cov(q.x-36.,h,w.x)*seg(q.y,-1.,20.22,w.y));
        l=max(l,cov(q.y-20.16,h,w.y)*seg(q.x,35.94,52.5,w.x));
        l=max(l,cov(q.x-47.,h,w.x)*seg(q.y,-1.,9.22,w.y));
        l=max(l,cov(q.y-9.16,h,w.y)*seg(q.x,46.94,52.5,w.x));
        float r=length(p); l=max(l,cov(r-9.15,h,fwidth(r))); l=max(l,cov(r,.15,max(w.x,w.y)));
        vec2 s=q-vec2(41.5,0.); r=length(s); float fr=max(length(dFdx(p)),length(dFdy(p)))*.7;
        l=max(l,cov(r,.13,max(w.x,w.y))); l=max(l,cov(r-9.15,h,min(fr,fwidth(r)+.002))*seg(q.x,0.,36.,w.x));
        s=q-vec2(52.5,34.); r=length(s); l=max(l,cov(r-1.,h,fr)*step(s.x,0.)*step(s.y,0.));
        return l;
      }`)
      .replace('#include <map_fragment>', `
      vec2 p=vWp.xz,q=abs(p); float far=length(vWp-cameraPosition);
      vec4 n1=texture2D(tNoise,p/83.),n2=texture2D(tNoise,p.yx/19.+.37),n3=texture2D(tNoise,p/5.3);
      vec3 g1=texture2D(tGrass,p/1.35).rgb,g2=texture2D(tGrass,mat2(.8,.6,-.6,.8)*p/4.1).rgb;
      const vec3 gm=vec3(.0265,.0705,.0160);
      vec3 det=mix(g1/gm,g2/gm,smoothstep(8.,45.,far)*.65+.12); det=mix(vec3(dot(det,vec3(.3,.6,.1))),det,.45); det=mix(vec3(1.),det,mix(.95,.55,smoothstep(10.,60.,far)));
      // corte em faixas de 5,25 m
      float ph=p.x/10.5, wd=max(fwidth(ph),.012); float tri=abs(fract(ph)-.5)*2.; float mow=clamp((tri-.5)/(wd*2.)+.5,0.,1.);
      float inF=step(q.x,56.5)*step(q.y,37.5);
      vec3 cA=vec3(.052,.101,.022),cB=vec3(.034,.073,.0165);
      vec3 gr=mix(cB,cA,mix(.5,mow,mix(.9,.35,uPlain)*mix(.4,1.,inF)));
      gr*=.80+.42*n1.r; gr*=.90+.2*n2.g; gr=mix(gr,gr*vec3(1.28,1.05,.8),smoothstep(.42,.75,n1.g)*.4+uPlain*.45*n2.r);
      // desgaste: pequena área, marca do pênalti, centro, bandeirinhas
      float we=exp(-pow(length((q-vec2(50.6,0.))/vec2(2.6,5.2)),2.))*1.1+exp(-dot(q-vec2(41.5,0.),q-vec2(41.5,0.))/2.2)*.6+exp(-dot(p,p)/5.)*.45
        +exp(-pow((q.y-35.3)/.55,2.))*.35*step(q.x,52.)+uPlain*.35*smoothstep(.5,.72,n1.r);
      we*=smoothstep(.22,.62,n3.g*.6+n2.b*.4)*1.15; gr=mix(gr,vec3(.175,.135,.062),clamp(we,0.,.72));
      gr*=det;
      // fora do campo: pista/borda
      float out1=clamp((max(q.x-59.6,q.y-40.4))/.05+.5,0.,1.);
      vec3 trk=mix(vec3(.12,.125,.13),vec3(.20,.13,.08),uPlain)*(.8+.4*n2.g)*(.9+.2*n3.b); gr=mix(gr,trk,out1);
      float L=lines(p); gr=mix(gr,vec3(.78,.80,.76)*mix(.72,1.,clamp(det.g*.6+.3,0.,1.)),L*(.86+.14*n3.b)*(1.-.25*uPlain));
      diffuseColor.rgb=gr;`)
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, geometry, directLight );',
        'getDirectionalLightInfo( directionalLight, geometry, directLight ); directLight.color*=texture2D(tBake,vWp.xz/vec2(132.,92.)+.5).r;'));
  };
  const g = cx.own(new T.PlaneGeometry(220, 180)); g.rotateX(-PI / 2);
  const m = new T.Mesh(g, mat); m.receiveShadow = true; m.name = 'gramado'; cx.add(m);
}

// ---------- gols ----------
function buildGoals(cx) {
  const white = cx.own(new T.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .35, metalness: .1 }));
  const geos = []; const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
  const tube = (a, b, r, seg = 12) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), L = D.length(), g = new T.CylinderGeometry(r, r, L, seg);
    g.applyMatrix4(M.compose(A.addScaledVector(D, .5), Q.setFromUnitVectors(UP, D.normalize()), new T.Vector3(1, 1, 1))); geos.push(g); };
  for (const s of [-1, 1]) {
    const x = s * (FX + .06), r = .06;
    tube([x, 0, -GW - r], [x, GH + r * 2, -GW - r], r); tube([x, 0, GW + r], [x, GH + r * 2, GW + r], r); tube([x, GH + r, -GW - r], [x, GH + r, GW + r], r);
    for (const z of [-1, 1]) { tube([s * (FX + 2.5), 0, z * (GW + .5)], [s * (FX + 2.5), 2.55, z * (GW + .5)], .035, 8); tube([x + s * .1, .03, z * (GW + r)], [s * (FX + 2.05), .03, z * (GW + r)], .025, 6); }
    tube([s * (FX + 2.05), .03, -GW], [s * (FX + 2.05), .03, GW], .025, 6);
    for (const z of [-1, 1]) tube([s * FX, 0, z * FZ], [s * FX, 1.55, z * FZ], .018, 6);
  }
  const g = cx.own(merge(geos)), m = new T.Mesh(g, white); m.castShadow = true; cx.add(m);
  // rede
  const c = canvas(64, 64, (k, w) => { k.clearRect(0, 0, w, w); k.strokeStyle = '#fff'; k.lineWidth = 5; k.strokeRect(0, 0, w, w); });
  const nt = cx.own(ctex(c, true, cx.maxAniso)); nt.premultiplyAlpha = false;
  const mat = cx.own(new T.MeshLambertMaterial({ map: nt, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: .8, emissive: 0x30343a }));
  // evita franja preta nos mips: cor sempre branca, alfa da textura
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'float na=texture2D(map,vUv).a; diffuseColor.a*=clamp(na*1.25,0.,1.);'); };
  return [-1, 1].map(s => new Net(cx, s, mat));
}
function merge(gs) {
  const p = [], n = [], u = [], ix = []; let o = 0;
  for (const g of gs) { p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); for (const i of g.index.array) ix.push(i + o); o += g.attributes.position.count; g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
/* rede: fundo+teto em uma folha e duas laterais; molas simples por vértice */
class Net {
  constructor(cx, s, mat) {
    this.s = s; const nu = cx.q.net * 2, nv = cx.q.net, P = [], U = [], I = [], pin = [], mesh = .12;
    const prof = t => { // da trave (0) ao chão no fundo (1)
      const a = 1.55, L = a + 2.5, l = t * L;
      if (l < a) { const k = l / a; return [k * 1.75, GH + .1 - .10 * Math.sin(k * PI) - .02 * k, l]; }
      const k = (l - a) / 2.5; return [1.75 + .3 * k + .10 * Math.sin(k * PI), (GH + .08) * (1 - k), l]; };
    const sheet = (n, m, f, pf) => { const o = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, y, z, u, v] = f(i / n, j / m); P.push(s * (FX + .06 + x), y, z); U.push(u / mesh, v / mesh); pin.push(pf(i / n, j / m)); }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } };
    const W = 2 * GW;
    sheet(nu, nv, (a, b) => { const [x, y, l] = prof(b); return [x, y - .06 * Math.sin(a * PI) * Math.sin(b * PI), (a - .5) * W, a * W, l]; },
      (a, b) => Math.min(1, 3 * b, 4 * (1 - b) + .15, 6 * a + .1, 6 * (1 - a) + .1));
    for (const z of [-1, 1]) sheet(8, 8, (a, b) => { const l0 = prof(1 - b * 2.5 / 4.05), y = b * (GH + .08), x = a * l0[0]; return [x, y, z * (GW + .06 * Math.sin(a * PI) * Math.sin(b * PI)), a * 2, y]; },
      (a, b) => Math.min(1, 4 * a, 4 * (1 - a) + .1, 4 * (1 - b) + .1, 4 * b + .1));
    const g = cx.own(new T.BufferGeometry()); this.attr = new T.Float32BufferAttribute(P, 3); this.attr.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.attr); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    this.rest = Float32Array.from(P); this.pin = pin; this.d = new Float32Array(P.length); this.v = new Float32Array(P.length); this.e = 0;
    const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; cx.add(m); this.t = 0;
  }
  hit(y, z, pow) { this.push(FX + 2.0, y, z, pow, 1.3); this.e = 3; }
  push(bx, y, z, pow, rad) { const R = this.rest, V = this.v; for (let i = 0; i < this.pin.length; i++) { const k = i * 3, dx = Math.abs(R[k]) - bx, dy = R[k + 1] - y, dz = R[k + 2] - z, w = Math.exp(-(dx * dx + dy * dy + dz * dz) / (rad * rad)) * this.pin[i] * pow; V[k] += this.s * w; V[k + 1] += w * .25; V[k + 2] += Math.sign(R[k + 2]) * (Math.abs(R[k + 2]) > GW - .1 && Math.abs(dz) < 1 ? w * .7 : 0); } }
  update(dt, ball) {
    const s = this.s;
    if (ball && ball.x * s > FX + .2 && ball.x * s < FX + 3.2 && Math.abs(ball.z) < GW + .6 && ball.y < GH + .3) {
      const sp = Math.hypot(ball.vx || 0, ball.vy || 0, ball.vz || 0);
      if (ball.x * s > FX + 1.35 || Math.abs(ball.z) > GW - .35) { this.push(ball.x * s, ball.y, ball.z, Math.min(sp, 26) * .22 * dt * 60 * .35, .75); this.e = 2.5; }
    }
    if (this.e <= 0) return; this.e -= dt; dt = Math.min(dt, .033);
    const { d, v, rest, pin } = this, a = this.attr.array, off = this.e <= 0;
    for (let i = 0; i < d.length; i++) { const p = pin[(i / 3) | 0]; v[i] += (-70 * d[i] - 4.2 * v[i]) * dt; d[i] = off ? 0 : clamp(d[i] + v[i] * dt, -.75, .75) * (p > .02 ? 1 : 0); if (off) v[i] = 0; a[i] = rest[i] + d[i]; }
    this.attr.needsUpdate = true;
  }
}

// ---------- arquibancada ----------
function seatTexture(cx, painted) {
  const { c1, c2 } = cx.homeCols, r = rngOf(4), W = 1024, seat = cx.pl.lv === 1 ? '#8b8f92' : mixHex(c1, '#7f858c', .25);
  return canvas(W, 128, (g, w) => {
    g.fillStyle = '#85847f'; g.fillRect(0, 0, w, 128);            // piso (metade de baixo) e espelho (cima)
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < .5 ? '30,30,30' : '220,220,215'},${r() * .07})`; g.fillRect(r() * w, r() * 128, 2 + r() * 22, 1 + r() * 3); }
    g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 64, w, 9); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w, 6);
    const n = 26, sw = w * .92 / n;
    if (cx.pl.lv === 1) { g.fillStyle = '#b9b7ae'; g.fillRect(w * .04, 58, w * .92, 7); }
    else for (let i = 0; i < n; i++) { const x = w * .04 + i * sw; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 66, sw, 34); g.fillStyle = seat; g.fillRect(x + sw * .08, 4, sw * .84, 60 - 28); g.fillStyle = mixHex(seat, '#000000', .35); g.fillRect(x + sw * .08, 36, sw * .84, 6); g.fillStyle = mixHex(seat, '#ffffff', .12); g.fillRect(x + sw * .1, 42, sw * .8, 22); }
    if (painted) for (let i = 0; i < n; i++) { if (r() > painted) continue; const x = w * .04 + (i + .5) * sw, k = r(); // público ao fundo nas qualidades menores
      g.fillStyle = k < .5 ? c1 : k < .72 ? c2 : ['#e8e8e8', '#23262b', '#7d8692', '#b9a58a'][(r() * 4) | 0]; g.beginPath(); g.ellipse(x, 58, sw * .47, 34, 0, 0, 7); g.fill();
      g.fillStyle = ['#caa184', '#8a5f45', '#5a3b2a', '#d9b59c'][(r() * 4) | 0]; g.beginPath(); g.ellipse(x, 17, sw * .22, 11, 0, 0, 7); g.fill(); g.fillStyle = '#20150f'; g.beginPath(); g.ellipse(x, 10, sw * .23, 7, 0, 0, 7); g.fill(); }
    // escadas de acesso nas pontas do módulo
    for (const x of [0, w * .96]) { g.fillStyle = '#a5a39b'; g.fillRect(x, 0, w * .04, 128); g.fillStyle = '#d8b13a'; g.fillRect(x, 58, w * .04, 6); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 64, w * .04, 8); g.fillRect(x, 24, w * .04, 5); }
  });
}
function mixHex(a, b, k) { const A = new T.Color(a), B = new T.Color(b); return '#' + A.lerp(B, k).getHexString(); }
function facadeTexture(cx) { // painel entre anéis: camarotes, guarda-corpo
  return canvas(1024, 256, (g, w, h) => { const r = rngOf(8), nt = cx.time === 'noite';
    g.fillStyle = '#5d6166'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2d31'; g.fillRect(0, 40, w, 128);
    for (let i = 0; i < 10; i++) { const x = i * w / 10 + 5, L = w / 10 - 10; const gr = g.createLinearGradient(0, 40, 0, 168); const warm = r() < (nt ? .85 : .35);
      gr.addColorStop(0, warm ? '#f3cf94' : '#4d5b68'); gr.addColorStop(1, warm ? '#8d6a3e' : '#262d35'); g.fillStyle = gr; g.fillRect(x, 48, L, 112);
      for (let k = 0; k < 4; k++) { g.fillStyle = ['#1a1c20', '#e9e6df', cx.homeCols.c1, '#3c4552'][(r() * 4) | 0]; const px = x + 12 + r() * (L - 24); g.beginPath(); g.ellipse(px, 158, 10, 34, 0, 0, 7); g.fill(); g.fillStyle = '#a87c60'; g.beginPath(); g.arc(px, 118, 7, 0, 7); g.fill(); g.fillStyle = '#1d1511'; g.beginPath(); g.arc(px, 115, 7, PI, 0); g.fill(); }
      g.strokeStyle = 'rgba(210,225,235,.35)'; g.lineWidth = 3; g.strokeRect(x, 48, L, 112); }
    g.fillStyle = '#8b9095'; g.fillRect(0, 168, w, 12); g.fillStyle = cx.homeCols.c1; g.fillRect(0, 180, w, 76); g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 10; i++) g.fillRect(i * w / 10, 180, 3, 76); });
}
function roofTexture() {
  return canvas(512, 512, (g, w, h) => { g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.05)'; g.fillRect(i * 32, 0, 32, h); }
    g.fillStyle = 'rgba(215,232,245,.55)'; g.fillRect(0, 0, w, 130);
    g.strokeStyle = '#4b5056'; g.lineWidth = 7; for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.lineWidth = 16; g.beginPath(); g.moveTo(8, 0); g.lineTo(8, h); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#666c73';
    for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(16, y); g.lineTo(54, y + 32); g.lineTo(16, y + 64); g.stroke(); } g.beginPath(); g.moveTo(54, 0); g.lineTo(54, h); g.stroke(); });
}
function clipNear(cx, mat) { // some com o que estiver colado na câmera quando ela fica dentro da arquibancada
  mat.onBeforeCompile = s => { s.uniforms.uClip = cx.uClip;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform float uClip;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uClip>0.&&distance(vWp,cameraPosition)<uClip)discard;'); };
  return mat;
}
const isVom = (ti, r, rows, t) => ti !== 1 && rows > 14 && r >= 7 && r <= 10 && Math.abs(t - .5) < .11;
function buildStands(cx) {
  const { pl, mods, q } = cx, steps = new Geo(), conc = new Geo(), fac = new Geo(), roof = new Geo(), lamps = new Geo();
  const cc = lin('#b4b2ab'), dark = lin('#1b1d20'), wall = lin('#8f9294'), club = lin(cx.homeCols.c1);
  const mul = (c, k) => [c.r * k, c.g * k, c.b * k];
  const shade = (x, y, z, occ) => { const l = cx.sunLit(x, y, z), a = cx.time === 'noite' ? .5 : (.42 + .58 * l); const v = a * occ; return [v, v, v]; };
  for (const m of mods) {
    const S = m.side === 'C' ? q.seg : 1, tp = topOf(pl, m.side), hasRoof = !!pl.roof.sides[m.side];
    for (let k = 0; k < S; k++) {
      const t1 = k / S, t0 = (k + 1) / S, pt = (t, d, y) => { const a = m.at(t, d); return [a[0], y, a[1]]; };
      // visto de dentro, t cresce para a direita → ordem (t1 menor, t0 maior) dá face voltada ao campo
      const strip = (G, dA, yA, dB, yB, uv, col) => G.quad(pt(t1, dA, yA), pt(t0, dA, yA), pt(t0, dB, yB), pt(t1, dB, yB), uv, col);
      strip(conc, 0, 0, 0, pl.tiers[0].y + .15, [0, 0, 3, .4], mul(pl.lv === 1 ? lin('#d9d6cc') : club, .8));
      pl.tiers.forEach((t, ti) => {
        const rows = rowsOf(pl, ti, m.side);
        for (let r = 0; r < rows; r++) {
          const d0 = t.d + r * t.dep, d1 = d0 + t.dep, y0 = rowY(t, r), y1 = rowY(t, r + 1), c = m.at((t0 + t1) / 2, d0);
          const occ = hasRoof ? 1 - .45 * clamp((d0 - tp.d * .35) / tp.d, 0, 1) : 1, s = shade(c[0], y0 + .5, c[1], occ);
          strip(steps, d0, y0, d1, y0, [t1, 0, t0, .5], s); strip(steps, d1, y0, d1, y1, [t1, .5, t0, 1], s);
        }
        if (ti < pl.tiers.length - 1) { const n = pl.tiers[ti + 1], yb = rowY(t, rows), de = t.d + rows * t.dep;
          strip(conc, de, yb, de, n.y - 1.2, [0, 0, 3, 1], mul(dark, 1.4)); // fundo sombreado
          strip(fac, n.d, n.y - 3.1, n.d, n.y + .9, [t1, 0, t0, 1], shade(...(p => [p[0], n.y, p[1]])(m.at(.5, n.d)), .9)); strip(conc, de + 2, n.y - 3.1, n.d, n.y - 3.1, [0, 0, 3, 1], mul(dark, 1.2)); }
        else { const de = t.d + rows * t.dep, yb = rowY(t, rows), h = hasRoof ? pl.roof.h + 1 : 1.3; strip(conc, de, yb, de, yb + h, [0, 0, 3, h / 4], mul(wall, hasRoof ? .38 : .9)); if (!hasRoof) strip(conc, de + .3, yb + h, de, yb + h, [0, 0, 1, 1], mul(wall, 1)); }
      });
      if (hasRoof) {
        const dO = tp.d + 2, dI = pl.roof.inn, yO = tp.y + pl.roof.h, yI = yO + (dO - dI) * pl.roof.slope;
        const nt = cx.time === 'noite' ? .55 : .75;
        roof.quad(pt(t0, dI, yI), pt(t1, dI, yI), pt(t1, dO, yO), pt(t0, dO, yO), [t0 * 2, 1, t1 * 2, 0], [[nt * 1.3, nt * 1.3, nt * 1.3], [nt * 1.3, nt * 1.3, nt * 1.3], [nt * .55, nt * .55, nt * .55], [nt * .55, nt * .55, nt * .55]]);
        roof.quad(pt(t1, dI - .3, yI + 1.5), pt(t0, dI - .3, yI + 1.5), pt(t0, dO, yO + 1.2), pt(t1, dO, yO + 1.2), [0, 0, 2, .2], [.8, .8, .82]);
        roof.quad(pt(t1, dI, yI), pt(t0, dI, yI), pt(t0, dI - .3, yI + 1.5), pt(t1, dI - .3, yI + 1.5), [0, .3, 3, .33], [.95, .95, .98]);
        if (pl.lv > 2) lamps.quad(pt(t1, dI + .1, yI - 1.0), pt(t0, dI + .1, yI - 1.0), pt(t0, dI + .1, yI - .05), pt(t1, dI + .1, yI - .05), [0, 0, m.w(0) / S / 3.2, 1], [1, 1, 1]);
        if (pl.lv < 3) for (const t of [.02]) { const a = m.at(t, dI + 1.5), yy = yI - .1 + 1.5 * -pl.roof.slope; conc.box(a[0], yy / 2 + 1, a[1], .22, yy - 2, .22, mul(lin('#c9ccce'), .8)); }
      }
      // vomitórios
      if (k === (S >> 1)) pl.tiers.forEach((t, ti) => { const rows = rowsOf(pl, ti, m.side); if (!isVom(ti, 8, rows, .5)) return;
        const a = m.at(S > 1 ? .5 : .5, t.d + 9 * t.dep), y = rowY(t, 7), ry = Math.atan2(-a[2], -a[3]), h = 2.3; const c = mul(cc, .62);
        const ox = Math.cos(ry), oz = -Math.sin(ry), f = m.at(.5, t.d + 7.2 * t.dep);
        for (const sx of [-1, 1]) conc.box(a[0] + ox * sx * 1.35, y + h / 2, a[1] + oz * sx * 1.35, .22, h, 3.2, c, ry);
        conc.box(a[0], y + h, a[1], 2.9, .22, 3.2, c, ry); conc.box(f[0] + a[2] * .6, y + h / 2, f[1] + a[3] * .6, 2.5, h, .1, mul(dark, .5), ry); });
    }
  }
  // muro onde não há arquibancada (estádio pequeno), casamatas e túnel
  if (pl.lv === 1) { const w = mul(lin('#dcd9cf'), .75); conc.box(-66, 1.2, 0, .3, 2.4, 100, w); for (const s of [-1, 1]) { conc.box(0, 1.2, s * 58, 134, 2.4, .3, w); } conc.box(68, 1.2, 0, .3, 2.4, 116, w); }
  for (const s of [-1, 1]) { const X = s * 13, zz = BZ + 2.2, W = 9; const sh = mul(lin('#e9ebec'), .75), dk = mul(lin('#2b3138'), .8);
    conc.box(X, .95, zz + 1.15, W, 1.9, .08, dk); conc.box(X, 1.98, zz + .45, W + .2, .1, 1.7, sh); for (const e of [-1, 1]) conc.box(X + e * W / 2, 1, zz + .55, .08, 2, 1.3, sh);
    conc.box(X, .42, zz + .75, W - .3, .12, .5, mul(club, .9)); conc.box(X, .8, zz + 1.02, W - .3, .7, .1, mul(club, .8)); }
  conc.box(0, 1.35, BZ + 4.0, 5.4, 2.7, .3, mul(dark, .6)); conc.box(0, 2.75, BZ + 3.2, 5.8, .25, 2.4, mul(club, .9)); for (const e of [-1, 1]) conc.box(e * 2.75, 1.35, BZ + 3.2, .25, 2.7, 2.2, mul(wall, .8));
  const mk = (G, map, extra) => { if (!G.i.length) return null; const mat = clipNear(cx, cx.own(new T.MeshLambertMaterial({ vertexColors: true, ...(map ? { map: cx.own(ctex(map, true, q.aniso)) } : {}), ...extra }))); const m = new T.Mesh(cx.own(G.build()), mat); cx.add(m); return m; };
  mk(steps, seatTexture(cx, q.crowd < 30000 ? (q.crowd < 15000 ? .8 : .6) * pl.fill : 0));
  mk(conc, canvas(256, 256, (g, w) => { const r = rngOf(2); g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * .07})`; g.fillRect(r() * w, r() * w, 1 + r() * 9, 1 + r() * 30); } }));
  mk(fac, facadeTexture(cx), cx.time === 'noite' ? { emissive: 0x0c0a08 } : {});
  const rm = mk(roof, roofTexture(), cx.time === 'noite' ? { emissive: 0x0b0d10 } : { emissive: 0x15181c }); if (rm) rm.castShadow = false;  // a sombra da cobertura deixava o gramado escuro demais para jogar
  // refletores
  if (pl.towers) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const H = pl.lv === 1 ? 22 : 34, x = sx * (pl.lv === 1 ? 50 : 72), z = sz * (pl.lv === 1 ? 54 : 66), ry = Math.atan2(-x, -z); cx.towers.push([x, H, z]);
    const tg = new Geo(), ox = Math.cos(ry), oz = -Math.sin(ry), W = 5.5; tg.box(x, H / 2, z, .5, H, .5, mul(lin('#8b9094'), .7)); tg.box(x, H + 1.2, z, W + .4, 3.6, .3, mul(lin('#33373b'), .8), ry); mk(tg);
    const fx = Math.sin(ry) * .25, fz = Math.cos(ry) * .25, P = (a, b) => [x + ox * a * W / 2 + fx, H + 1.2 + b * 1.6, z + oz * a * W / 2 + fz]; lamps.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [0, 0, 1, 3], [1, 1, 1]); }
  if (lamps.i.length) {
    const map = cx.own(ctex(canvas(256, 64, (g, w, h) => { g.fillStyle = '#16181b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const x = (i + .5) * w / 6, R = 19, gr = g.createRadialGradient(x, 32, 0, x, 32, R); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.7, '#f4f8ff'); gr.addColorStop(1, '#707a85'); g.fillStyle = gr; g.beginPath(); g.arc(x, 32, R, 0, 7); g.fill(); } }), true, 4));
    const L = .25 + 5 * cx.tm.lamp; cx.add(new T.Mesh(cx.own(lamps.build()), cx.own(new T.MeshBasicMaterial({ map, color: new T.Color(L, L, L * 1.03), side: T.DoubleSide, fog: false }))));
  }
}
/* halo dos refletores */
function buildGlow(cx) {
  if (cx.tm.lamp < .4) return; const P = cx.towers.map(p => [p[0], p[1] + 1.2, p[2], 1]);
  if (cx.pl.lv > 2) cx.mods.forEach((m, i) => { const tp = topOf(cx.pl, m.side), dI = cx.pl.roof.inn, y = tp.y + cx.pl.roof.h + (tp.d + 2 - dI) * cx.pl.roof.slope - .5; for (const t of [.25, .75]) { const a = m.at(t, dI); P.push([a[0], y, a[1], .42]); } });
  const g = cx.own(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('s', new T.Float32BufferAttribute(P.map(p => p[3]), 1));
  const k = cx.tm.lamp; const mat = cx.own(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uH: cx.uH, uK: { value: k } },
    vertexShader: 'attribute float s;uniform float uH;void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(s*24.*uH*projectionMatrix[1][1]*.5/max(-v.z,1.),uH*.6);}',
    fragmentShader: 'uniform float uK;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float a=exp(-r*r*9.)*.5+.10*pow(max(1.-r,0.),2.);a+=.16*exp(-abs(p.y)*38.)*max(1.-r,0.);gl_FragColor=vec4(vec3(.86,.93,1.)*a*uK,1.);}' }));
  const m = new T.Points(g, mat); m.frustumCulled = false; m.renderOrder = 8; cx.add(m);
}

// ---------- torcida ----------
const PAT = { solid: 0, stripes: 1, hoops: 2, half: 3, sash: 3, sleeves: 0 };
function buildCrowd(cx) {
  const { pl, mods, q } = cx, r = rngOf(77), seats = [];
  const col = c => { const k = new T.Color(c); return [k.r * 255, k.g * 255, k.b * 255]; };
  const kitOf = k => ({ a: col(k.shirt || '#888'), b: col(k.shirt2 || k.shirt || '#fff'), p: PAT[k.pattern] || 0 });
  const H = kitOf(cx.home.kits[0]), A = kitOf(cx.awayKit);
  const plain = ['#f2f2f0', '#e9e9e6', '#1c1d21', '#2a2e38', '#6f7780', '#39507a', '#7c2f2f', '#c8b38b', '#3d5a45', '#b9c6d3', '#d98b3a', '#5b4a6e'].map(col);
  mods.forEach((m, mi) => pl.tiers.forEach((t, ti) => {
    const rows = rowsOf(pl, ti, m.side), tp = topOf(pl, m.side), hasRoof = !!pl.roof.sides[m.side];
    for (let ro = 0; ro < rows; ro++) {
      const d = t.d + (ro + .32) * t.dep, y = rowY(t, ro), w = m.w(d), n = Math.floor(w * .92 / .52);
      for (let i = 0; i < n; i++) {
        const u = .04 + .92 * (i + .5) / n; if (isVom(ti, ro, rows, u) || (ti !== 1 && rows > 14 && ro > 4 && ro < 7 && Math.abs(u - .5) < .09)) continue;
        const [x, z, nx, nz] = m.at(u, d); const occ = hasRoof ? 1 - .42 * clamp((d - tp.d * .35) / tp.d, 0, 1) : 1;
        // visitante: canto nordeste; organizadas atrás dos gols
        const away = x > 0 && z < 0 && m.side === 'C', sep = away ? 0 : (m.side === 'N' && x > pl.A - pl.R - 5) || (m.side === 'E' && z < -pl.B + pl.R + 4);
        if (sep) continue;
        const ultra = !away && ti === 0 && (m.side === 'E' || m.side === 'W') && Math.abs(z) < (m.side === 'W' ? 30 : 16);
        let p = pl.fill * (away ? .8 : ultra ? 1.04 : 1) * (ti === pl.tiers.length - 1 && ti ? .93 - .18 * (ro / rows) : 1) * (.86 + .28 * Math.sin(mi * 2.3 + ro * .21 + u * 2) * .5 + .07);
        const pr = r() * (ti === 0 ? .55 : ti === 1 ? .85 : 1) * (away || ultra ? .6 : 1) * (m.side === 'S' ? 1.15 : 1);
        if (r() < p) seats.push({ x: x + (r() - .5) * .16, y, z: z + (r() - .5) * .16, l: cx.sunLit(x, y + 1.2, z), occ, side: away ? 128 : ultra ? 64 : 0, pr });
      }
    }
  }));
  if (seats.length > q.crowd) { seats.sort((a, b) => a.pr - b.pr); seats.length = q.crowd; }
  // reservas, comissão, fotógrafos, gandulas e seguranças (mesmo draw call)
  const staff = (x, z, stand, c) => seats.push({ x, y: 0, z, l: cx.sunLit(x, 1, z), occ: 1, side: stand ? 224 : 255, c: col(c) });
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) staff(s * 13 - 3.8 + i * .95, BZ + 2.75, false, s < 0 ? (cx.home.kits[0].shirt) : cx.awayKit.shirt); staff(s * 9.5, BZ - 2.2, true, '#15181d'); }
  for (const s of [-1, 1]) { for (const z of [-17, -14.5, -12, 11.5, 13, 16, 19]) staff(s * (BX + .9), z + r(), false, '#2f3338'); for (const z of [-26, 25]) staff(s * (BX - 1), z, true, '#e6e04a'); }
  for (const x of [-34, 0, 34]) staff(x, -BZ + 1, true, '#e6e04a');
  if (pl.lv > 1) for (let i = 0; i < 22; i++) { const m = mods[(i * 5 + 2) % mods.length], a = m.at(r(), -1.4); staff(a[0], a[1], true, '#f07a1c'); }
  const quad = [[], [], [], []]; seats.forEach(s => quad[Math.abs(s.x) / 62 > Math.abs(s.z) / 43 ? (s.x > 0 ? 0 : 1) : (s.z > 0 ? 2 : 3)].push(s));
  const map = cx.own(assetTex('crowdColor', q.tex, true, { anisotropy: 2 })), mask = cx.own(assetTex('crowdMask', q.tex, false, {}));
  const mat = cx.own(new T.ShaderMaterial({
    side: T.DoubleSide, alphaToCoverage: true,
    uniforms: { map: { value: map }, mask: { value: mask }, uT: cx.uT, uEx: cx.uEx, uWave: cx.uWave, uClip: cx.uClip, uAmb: { value: new T.Color(...cx.tm.amb) }, uSun: { value: lin(cx.tm.sunC).multiplyScalar(cx.tm.csun) }, uFog: { value: lin(cx.tm.fog) }, uFd: { value: cx.tm.fogD } },
    vertexShader: `attribute vec3 iPos;attribute vec4 iA,iC1,iC2;uniform float uT,uWave,uClip;uniform vec2 uEx;varying vec2 vUv,vL;varying vec3 vC1,vC2;varying float vPt,vH,vD;
      float h(float x){return fract(sin(x*91.17)*4371.31);}
      vec3 s2l(vec3 c){return pow(c,vec3(2.2));}
      void main(){
        float pr=floor(iA.x*255.+.5),s=iA.y+pr*.013+fract(iPos.x*.37+iPos.z*.73),sd=floor(iC1.a*255.+.5);
        bool staff=sd>200.,away=sd>100.&&!staff,ultra=sd>50.&&sd<100.||away;
        float ex=staff?0.:away?uEx.y:uEx.x,ang=atan(iPos.z,iPos.x);
        float wv=uWave>-10.?smoothstep(.34,.0,abs(mod(ang-uWave+9.4248,6.2832)-3.1416)):0.; if(staff)wv=0.;
        float slot=floor(uT*(.16+.12*h(s))+h(s+3.)*9.),k=h(slot+s*17.),row=0.,jump=0.,b1=step(.5,fract(uT*(1.9+.5*h(s+5.))+h(s)));
        if(staff){row=sd>240.?0.:2.;}
        else if(h(s+1.)<ex||wv>.3){row=k<.5?5.:k<.8?6.:7.;if(h(s+8.)<.25)row=3.+b1;jump=max(ex*abs(sin(uT*(5.6+1.6*h(s+2.))+s*9.))*.34,wv*.12);}
        else if(ultra){row=k<.30?3.+b1:k<.52?5.:k<.74?6.:k<.86?7.:2.;jump=abs(sin(uT*4.6+iPos.y*.35+ang*2.))*.16*step(.35,h(s+4.));}
        else{row=h(s+6.)<.74?(k<.55?0.:1.):(k<.6?2.:k<.78?3.+b1:k<.86?7.:2.);}
        vec3 toC=cameraPosition-iPos;float dist=length(toC);vec2 f=normalize(toC.xz);vec3 rt=vec3(f.y,0.,-f.x);
        float sc=(.94+.13*h(s+7.));if(uClip>0.&&dist<uClip+3.)sc=0.;
        float sway=sin(uT*(.8+h(s))+s*20.)*(.015+.05*ex);
        vec3 p=iPos+rt*((position.x*1.19+sway*position.y)*sc)+vec3(0.,(position.y*2.38-.04)*sc+jump,0.);
        float cu=position.x+.5;if(h(s+11.)>.5)cu=1.-cu;
        vUv=vec2((pr+.012+cu*.976)/16.,1.-(row+1.-(.004+position.y*.992))/8.);
        vC1=s2l(iC1.rgb);vC2=s2l(iC2.rgb);vPt=iC2.a*255.;vL=iA.zw;vH=staff?1.:position.y;vD=dist;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `uniform sampler2D map,mask;uniform vec3 uAmb,uSun,uFog;uniform float uFd;varying vec2 vUv,vL;varying vec3 vC1,vC2;varying float vPt,vH,vD;
      void main(){
        vec4 c=texture2D(map,vUv);vec2 px=fwidth(vUv)*vec2(${2048 * q.tex}.);float lod=log2(max(max(px.x,px.y),1.));
        float a=c.a*(1.+lod*.28);if(a<.4)discard;
        vec3 m=texture2D(mask,vUv).rgb;float sel=vPt<.5?0.:vPt<1.5?smoothstep(.35,.65,m.g):vPt<2.5?smoothstep(.35,.65,m.b):smoothstep(.45,.55,fract(vUv.x*16.));
        vec3 sh=mix(vC1,vC2,sel)*c.rgb*1.95+c.rgb*.012;
        vec3 o=mix(c.rgb,sh,smoothstep(.15,.7,m.r));
        o=mix(vec3(dot(o,vec3(.3,.6,.1))),o,.88);o*=(uAmb+uSun*vL.x)*vL.y*mix(.34,1.,smoothstep(.02,.40,vH));
        o=mix(uFog,o,exp(-vD*vD*uFd*uFd));
        gl_FragColor=vec4(o,clamp((a-.4)*3.+.4,0.,1.));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
  const base = new T.PlaneGeometry(1, 1); base.translate(0, .5, 0);
  for (const L of quad) {
    const n = L.length; if (!n) continue; const P = new Float32Array(n * 3), a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), c = new Uint8Array(n * 4);
    // de frente para trás ajuda o teste de profundidade
    L.sort((s, t) => (Math.abs(s.x) + Math.abs(s.z)) - (Math.abs(t.x) + Math.abs(t.z)));
    L.forEach((s, i) => { P.set([s.x, s.y, s.z], i * 3); a.set([(r() * 16) | 0, r() * 255, s.l * 255, s.occ * 255], i * 4);
      let k1, k2, pt = 0; const v = r(), aw = s.side === 128, K = aw ? A : H, fan = s.side === 64 || aw ? .86 : pl.lv === 1 ? .42 : .6;
      if (s.c) { k1 = k2 = s.c; } else if (v < fan) { if (r() < .82) { k1 = K.a; k2 = K.b; pt = K.p; } else { k1 = K.b; k2 = K.a; } } else { k1 = plain[(Math.pow(r(), 1.35) * plain.length) | 0]; k2 = k1; }
      b.set([...k1, s.side], i * 4); c.set([...k2, pt], i * 4); });
    const g = cx.own(new T.InstancedBufferGeometry()); g.setAttribute('position', base.attributes.position); g.setIndex(base.index);
    g.setAttribute('iPos', new T.InstancedBufferAttribute(P, 3)); g.setAttribute('iA', new T.InstancedBufferAttribute(a, 4, true)); g.setAttribute('iC1', new T.InstancedBufferAttribute(b, 4, true)); g.setAttribute('iC2', new T.InstancedBufferAttribute(c, 4, true));
    g.instanceCount = n; const bx = new T.Box3().setFromArray(P).expandByScalar(2.5); g.boundingBox = bx; g.boundingSphere = bx.getBoundingSphere(new T.Sphere());
    const mesh = new T.Mesh(g, mat); mesh.name = 'torcida'; cx.add(mesh);
  }
  cx.info.crowd = seats.length;
}

// ---------- bandeiras (de escanteio, de mastro e bandeirões) ----------
function buildFlags(cx) {
  const { pl, mods, q } = cx, r = rngOf(5), F = [], k = cx.home.kits[0], ak = cx.awayKit;
  const add = (o, R, U, ph, kind, c1, c2, pt) => F.push({ o, R, U, ph, kind, c1: lin(c1), c2: lin(c2), pt });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add([sx * FX, 1.18, sz * FZ], [-sx * .42, 0, -sz * .12], [0, .34, 0], r() * 6, 0, '#e8321f', '#f7d51d', 0);
  const pool = []; mods.forEach(m => { const away = m.side === 'C' && m.cx > 0 && m.cz < 0, end = m.side === 'E' || m.side === 'W', t = pl.tiers[0], rows = rowsOf(pl, 0, m.side);
    for (let i = 0; i < (away || end ? 7 : 2); i++) { const ro = 2 + r() * (rows - 3), a = m.at(.08 + .84 * r(), t.d + ro * t.dep); pool.push({ a, y: rowY(t, ro) + 2.3 + r() * .6, away, w: (away || end ? 0 : .5) + r() }); } });
  pool.sort((a, b) => a.w - b.w); const nf = pl.lv === 1 ? 8 : q.flags;
  pool.slice(0, nf).forEach(p => { const K = p.away ? ak : k, s = .95 + r() * .95, dir = r() < .5 ? 1 : -1, tilt = (r() - .5) * .5; const rx = -p.a[3] * dir, rz = p.a[2] * dir;
    add([p.a[0], p.y, p.a[1]], [rx * s * 1.45, 0, rz * s * 1.45], [rx * tilt, s, rz * tilt], r() * 6, 1, K.shirt, K.shirt2 || '#ffffff', r() < .3 ? 4 : r() < .5 ? 2 : 1); });
  if (pl.lv > 1 && q.crowd > 9000) for (const side of ['W', pl.lv > 2 ? 'N' : '']) { // bandeirões sobre a galera
    const L = mods.filter(m => m.side === side); if (!L.length) continue; const m = L[(L.length / 2) | 0], t = pl.tiers[side === 'N' ? pl.tiers.length - 1 : 0], rows = rowsOf(pl, 0, side), r0 = 6, r1 = Math.min(rows - 3, 15);
    const a = m.at(1.02, t.d + r0 * t.dep), b = m.at(.02, t.d + r0 * t.dep), c = m.at(1.02, t.d + r1 * t.dep), y0 = rowY(t, r0) + 1.75, y1 = rowY(t, r1) + 1.75;
    add([a[0], y0, a[1]], [b[0] - a[0], 0, b[1] - a[1]], [c[0] - a[0], y1 - y0, c[1] - a[1]], 1, 2, k.shirt, k.shirt2 || '#ffffff', k.pattern === 'hoops' ? 2 : k.pattern === 'stripes' ? 1 : 4); }
  const g = cx.own(new T.InstancedBufferGeometry()), pg = new T.PlaneGeometry(1, 1, 12, 6); pg.translate(.5, .5, 0); {
    const p = [...pg.attributes.position.array], ix = [...pg.index.array], n = p.length / 3; p.push(-.03, -1.3, 1, 0, -1.3, 1, 0, 1.04, 1, -.03, 1.04, 1); ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); }
  const at = (n, f, s) => g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(F.flatMap(f)), s));
  at('iO', f => f.o, 3); at('iR', f => f.R, 3); at('iU', f => f.U, 3); at('iK', f => [f.ph, f.kind, f.pt], 3); at('iC', f => [f.c1.r, f.c1.g, f.c1.b], 3); at('iD', f => [f.c2.r, f.c2.g, f.c2.b], 3); g.instanceCount = F.length;
  const mat = cx.own(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT: cx.uT, uEx: cx.uEx, uClip: cx.uClip, uL: { value: new T.Color(...cx.tm.amb).add(lin(cx.tm.sunC).multiplyScalar(cx.tm.csun * .45)) } },
    vertexShader: `attribute vec3 iO,iR,iU,iK,iC,iD;uniform float uT,uClip;uniform vec2 uEx;varying vec2 vU;varying vec3 vC,vD;varying float vS,vP;
      void main(){float x=position.x,y=position.y,t=uT+iK.x;vec3 R=iR,U=iU;float am=.10,big=step(1.5,iK.y);vec3 N=normalize(cross(R,U));vec3 o=iO;
        if(iK.y>.5&&big<.5){float a=sin(t*(1.5+uEx.x*2.))*.55;vec3 r2=R*cos(a)+vec3(0.,length(R)*sin(a),0.);U=U*cos(a)-normalize(R)*length(U)*sin(a);R=r2;am=.21;}
        float ph=x*7.-t*6.+y*1.8;float w=sin(ph)*am*x*(1.+.4*sin(y*4.+t))*length(iR);float sl=cos(ph)*x;
        if(big>.5){w=(sin(x*15.+t*2.6)+sin(y*9.-t*2.1+x*4.))*.20;sl=cos(x*15.+t*2.6)*.8+cos(y*9.-t*2.1+x*4.)*.6;}
        vec3 p=o+R*x+U*y+N*w;vS=.80+.42*sl*mix(.35,1.,x);vU=position.xy;if(position.z>.5){vP=-1.;if(big>.5||iK.y<.5)p=o;}else vP=iK.z;vC=iC;vD=iD;
        if(uClip>0.&&distance(p,cameraPosition)<uClip+4.)p=iO;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 uL;varying vec2 vU;varying vec3 vC,vD;varying float vS,vP;
      void main(){float s=0.;if(vP<-.5){gl_FragColor=vec4(.35,.33,.28,1.);return;}if(vP>.5&&vP<1.5)s=step(.5,fract(vU.x*3.+.25));else if(vP>1.5&&vP<3.)s=step(.5,fract(vU.y*2.5));else if(vP>3.)s=step(abs(vU.y-vU.x),.16);
        gl_FragColor=vec4(mix(vC,vD,s)*uL*vS,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
  const m = new T.Mesh(g, mat); m.frustumCulled = false; cx.add(m);
}

// ---------- fumaça ----------
function buildSmoke(cx) {
  const n = cx.q.crowd < 15000 ? 26 : 60, P = [], K = [], r = rngOf(3), pl = cx.pl, t = pl.tiers[0];
  for (let i = 0; i < n; i++) { const c = i % 3; const z = [-14, 3, 17][c] * (pl.lv === 1 ? .6 : 1); const s = pl.sides.W ? -1 : 1; P.push(s * (pl.A + 3.4), rowY(t, 4) + 2, z); K.push(r(), r(), c === 1 ? 1 : 0); }
  const g = cx.own(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 3));
  const k = cx.home.kits[0]; cx.uSmoke = { value: 0 };
  const mat = cx.own(new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: cx.uT, uH: cx.uH, uS: cx.uSmoke, tN: { value: cx.noise }, c1: { value: lin(mixHex(k.shirt, '#ffffff', .3)) }, c2: { value: lin(mixHex(k.shirt2 || '#ffffff', '#ffffff', .45)) }, uL: { value: new T.Color(...cx.tm.amb).addScalar(cx.tm.csun * .35) } },
    vertexShader: `attribute vec3 k;uniform float uT,uH;varying float vA,vR;varying vec3 vK;void main(){float a=fract(uT*.085+k.x);vec3 p=position+vec3(1.5*a+sin(k.y*9.+a*3.)*a*2.5,a*9.,(k.y-.4)*a*13.);vA=a;vK=k;vR=k.y*6.+uT*.12;
      vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min((1.6+a*8.)*uH*projectionMatrix[1][1]*.5/max(-v.z,2.),uH*.5);}`,
    fragmentShader: `uniform sampler2D tN;uniform float uS;uniform vec3 c1,c2,uL;varying float vA,vR;varying vec3 vK;void main(){vec2 p=gl_PointCoord*2.-1.;float c=cos(vR),s=sin(vR);vec2 q=mat2(c,s,-s,c)*p;
      float n=texture2D(tN,q*.16+vK.xy).r;float r=length(p)+ (n-.5)*1.1;float a=smoothstep(1.,.15,r)*smoothstep(0.,.08,vA)*(1.-vA)*.34*uS;if(a<.004)discard;
      gl_FragColor=vec4(mix(c1,c2,vK.z)*uL*(.75+.5*n),a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` }));
  const m = cx.smoke = new T.Points(g, mat); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; cx.add(m);
}

// ---------- placas LED ----------
function buildBoards(cx) {
  const { pl, q } = cx, H = 128, c = canvas(1024, H * 8, (g, w) => ADS.forEach(([a, b, bg, fg], i) => {
    const y = i * H; g.save(); g.beginPath(); g.rect(0, y, w, H); g.clip(); g.fillStyle = bg; g.fillRect(0, y, w, H); g.globalAlpha = .16; g.fillStyle = fg; for (let k = -1; k < 6; k++) { g.beginPath(); g.moveTo(k * 220 + i * 17, y + H); g.lineTo(k * 220 + 90 + i * 17, y); g.lineTo(k * 220 + 130 + i * 17, y); g.lineTo(k * 220 + 40 + i * 17, y + H); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = fg; g.textBaseline = 'middle'; g.font = `900 ${b ? 84 : 92}px "Arial Black",Arial,sans-serif`; const wa = Math.min(g.measureText(a).width, 700); g.font = '700 36px Arial,sans-serif'; const wb = b ? Math.min(g.measureText(b).width, 330) + 26 : 0;
    let x = (w - wa - wb) / 2; g.font = `900 ${b ? 84 : 92}px "Arial Black",Arial,sans-serif`; g.fillText(a, x, y + H / 2 + 5, 700); g.font = '700 36px Arial,sans-serif'; if (b) { g.fillRect(x + wa + 11, y + 30, 5, H - 60); g.fillText(b, x + wa + 26, y + H / 2 + 4, 330); } g.restore(); }));
  const map = cx.own(ctex(c, false, cx.maxAniso)); map.wrapS = T.RepeatWrapping;
  const G = new Geo(), h = .95, y0 = .04; let u = 0;
  const run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); G.quad([x0, y0, z0], [x1, y0, z1], [x1, y0 + h, z1], [x0, y0 + h, z0], [u, 0, u + L / 8, 1], [1, 1, 1]); u += L / 8; };
  run(-BX + 3, -BZ, BX - 3, -BZ); run(BX - 3, -BZ, BX, -BZ + 3); run(BX, -BZ + 3, BX, BZ - 3); run(BX, BZ - 3, BX - 3, BZ); run(BX - 3, BZ, -BX + 3, BZ); run(-BX + 3, BZ, -BX, BZ - 3); run(-BX, BZ - 3, -BX, -BZ + 3); run(-BX, -BZ + 3, -BX + 3, -BZ);
  if (pl.lv === 4) { const t = pl.tiers[2]; for (const m of cx.mods) { const S = m.side === 'C' ? q.seg : 1; for (let k = 0; k < S; k++) { const a = m.at(k / S, t.d - .12), b = m.at((k + 1) / S, t.d - .12), L = m.w(t.d) / S / 8; G.quad([a[0], t.y - .15, a[1]], [b[0], t.y - .15, b[1]], [b[0], t.y + .85, b[1]], [a[0], t.y + .85, a[1]], [u, 0, u + L, 1], [1, 1, 1]); u += L; } } }
  const mat = cx.own(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: map }, uT: cx.uT, uLed: { value: pl.lv === 1 ? .55 : cx.tm.led }, uAn: { value: pl.lv === 1 ? 0 : 1 }, uClip: cx.uClip, uFog: { value: lin(cx.tm.fog) }, uFd: { value: cx.tm.fogD } },
    vertexShader: 'varying vec2 vU;varying float vD;varying vec3 vW;void main(){vU=uv;vW=position;vD=distance(position,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float uT,uLed,uAn,uFd,uClip;uniform vec3 uFog;varying vec2 vU;varying float vD;varying vec3 vW;
      void main(){if(uClip>0.&&vD<uClip)discard;if(!gl_FrontFacing){gl_FragColor=vec4(.02,.022,.025,1.);}
        else{float pan=floor(vU.x),t=uT*uAn/7.+pan*.0,id=floor(t),f=smoothstep(.90,1.,fract(t));vec2 gx=dFdx(vU),gy=dFdy(vU);
        float v=vU.y-f;if(v<0.){v+=1.;id+=1.;}float k=mod(pan*3.+id,8.);vec2 uv=vec2(vU.x,1.-(k+1.-clamp(v,.012,.988))/8.);
        vec3 c=textureGrad(map,uv,gx,gy/vec2(1.,8.)).rgb;
        vec2 g=vU*vec2(320.,38.);float w=max(fwidth(g.x),fwidth(g.y));vec2 d=abs(fract(g)-.5);float led=1.-smoothstep(.28,.5,max(d.x,d.y))*.75;c*=mix(led*1.25,1.,clamp(w*1.6,0.,1.)*uAn+1.-uAn);
        c*=uLed;c*=1.-.35*step(abs(vU.y-.5),.5)*step(.965,vU.y);c=mix(uFog,c,exp(-vD*vD*uFd*uFd));gl_FragColor=vec4(c,1.);}
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`.replace('gy/vec2(1.,8.)', 'gy*vec2(1.,.125)').replace('uv,gx,', 'uv,gx*vec2(1.,.125),') }));
  const m = new T.Mesh(cx.own(G.build()), mat); m.frustumCulled = false; cx.add(m);
}

// ---------- telão ----------
function buildScreens(cx) {
  const { pl } = cx, cv = canvas(512, 256, () => {}), tex = cx.own(ctex(cv, false, 4)), G = new Geo(), F = new Geo(); let key = '';
  const put = (x, y, z, w, h, ry) => { const c = Math.cos(ry), s = -Math.sin(ry), fx = Math.sin(ry) * .32, fz = Math.cos(ry) * .32, P = (a, b) => [x + c * a * w / 2 + fx, y + b * h / 2, z + s * a * w / 2 + fz]; G.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [0, 0, 1, 1], [1, 1, 1]); F.box(x, y, z, w + .7, h + .7, .6, [.02, .021, .024], ry); };
  if (pl.lv === 1) { put(63.5, 7.6, 0 - 24, 7, 3.5, -PI / 2); F.box(63.8, 3, -24, .3, 6, .3, [.3, .3, .3]); }
  else if (pl.lv === 2) for (const s of [1]) { const t = topOf(pl, 'E'); put(s * (pl.A + t.d + 1), t.y + 4.2, 0, 13, 6.5, -s * PI / 2); }
  else for (const s of [-1, 1]) { const t = topOf(pl, 'E'), d = pl.roof.inn, y = t.y + pl.roof.h + (t.d + 2 - d) * pl.roof.slope - 5.4; put(s * (pl.A + d + 1), y, 0, 16, 8, -s * PI / 2); }
  const L = .5 + .55 * cx.tm.led; cx.add(new T.Mesh(cx.own(G.build()), cx.own(new T.MeshBasicMaterial({ map: tex, color: new T.Color(L, L, L), fog: false })))); cx.add(new T.Mesh(cx.own(F.build()), cx.own(new T.MeshLambertMaterial({ vertexColors: true }))));
  const nm = c => (c.short || (c.name || '').slice(0, 3)).toUpperCase();
  return (m, flash) => { const sc = m && m.score || [0, 0], mi = m ? Math.floor(m.minute || 0) : 0, k = sc + '|' + mi + '|' + flash; if (k === key) return; key = k;
    const g = cv.getContext('2d'), hk = cx.home.kits[0], ak = cx.awayKit; g.fillStyle = '#080b12'; g.fillRect(0, 0, 512, 256); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (flash) { g.fillStyle = flash > 1 ? ak.shirt : hk.shirt; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 40, 512, 176); g.fillStyle = '#fff'; g.font = '900 150px "Arial Black",Arial'; g.fillText('GOL!', 256, 136, 480); }
    else { [[0, hk, cx.home], [1, ak, cx.away]].forEach(([i, kk, t]) => { const x = i ? 384 : 128; g.fillStyle = kk.shirt; g.fillRect(x - 100, 28, 200, 58); g.fillStyle = kk.shirt2 && kk.shirt2 !== kk.shirt ? kk.shirt2 : '#fff'; g.fillRect(x - 100, 86, 200, 8); g.fillStyle = lum(kk.shirt) > .55 ? '#111' : '#fff'; g.font = '900 46px Arial'; g.fillText(nm(t), x, 59, 190); g.fillStyle = '#fff'; g.font = '900 104px "Arial Black",Arial'; g.fillText(sc[i], x, 152); });
      g.fillStyle = '#ffce3a'; g.font = '700 40px Arial'; g.fillText(mi + "'", 256, 225); g.fillStyle = '#777'; g.fillText('×', 256, 150); }
    tex.needsUpdate = true; };
}
function lum(h) { const c = new T.Color(h); return .3 * c.r + .59 * c.g + .11 * c.b; }

// ---------- céu, entorno e luzes ----------
function buildSky(cx) {
  const { tm, pl } = cx, L = cx.L;
  const mat = cx.own(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: lin(tm.top) }, b: { value: lin(tm.hor) }, tN: { value: cx.noise }, uL: { value: L }, uC: { value: tm.cloud }, uS: { value: lin(tm.sunC) }, uT: cx.uT, uN: { value: cx.time === 'noite' ? 1 : 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform vec3 a,b,uL,uS;uniform sampler2D tN;uniform float uC,uT,uN;varying vec3 d;void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(b,a,pow(y,.55));
      float s=max(dot(n,uL),0.);if(uN<.5)c+=uS*(pow(s,350.)*6.+pow(s,9.)*.22);
      vec2 u=n.xz/(n.y+.18)*.13+uT*.0006;float q=texture2D(tN,u).r*.65+texture2D(tN,u*3.1).r*.35;float k=smoothstep(.53,.80,q)*uC*smoothstep(0.,.16,y);
      float q2=texture2D(tN,u+uL.xz*.02).r*.65+texture2D(tN,u*3.1).r*.35;vec3 cl=mix(uS*1.1,mix(a,b,.62)*.78,clamp((q2-.45)*2.2,0.,1.));c=mix(c,uN>.5?b*1.4:cl,k);c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.25);gl_FragColor=vec4(max(c,0.)*1.45,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` }));
  const m = new T.Mesh(cx.own(new T.SphereGeometry(300, 24, 16)), mat); m.frustumCulled = false; m.renderOrder = -10; cx.add(m);
  if (!pl.open) return;
  // horizonte de cidade do interior: morros, casario e árvores
  const c = canvas(2048, 256, (g, w, h) => { const r = rngOf(21), nt = cx.time === 'noite'; g.clearRect(0, 0, w, h);
    const hill = (y, a, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) { const t = x / w * 2 * PI; g.lineTo(x, y - a * (Math.sin(t * 2 + 1) * .5 + Math.sin(t * 5) * .3 + Math.sin(t * 11 + 2) * .15)); } g.lineTo(w, h); g.fill(); };
    const haze = al => { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = al; g.fillStyle = cx.time === 'tarde' ? '#f0cfa8' : nt ? '#141d30' : '#cfe0ee'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
    hill(120, 34, nt ? '#0c1420' : '#8fa5b5'); hill(155, 26, nt ? '#0a1016' : '#6d8878');
    for (let i = 0; i < 260; i++) { if (i === 170) haze(.32); const x = r() * w, b = 9 + r() * 20, y = 184 + r() * 22, tall = r() < .10 ? 26 + r() * 30 : 8 + r() * 13; g.fillStyle = nt ? ['#1a1d24', '#22252c', '#15181e'][(r() * 3) | 0] : ['#d9cdb8', '#c9b9a5', '#e6e2da', '#b98f78', '#cfd6d8'][(r() * 5) | 0]; g.fillRect(x, y - tall, b, tall + 90); if (tall < 40) { g.fillStyle = nt ? '#221a18' : '#a3563a'; g.beginPath(); g.moveTo(x - 3, y - tall); g.lineTo(x + b / 2, y - tall - 9); g.lineTo(x + b + 3, y - tall); g.fill(); }
      for (let k = 0; k < tall / 9; k++) for (let j = 3; j < b - 4; j += 6) { g.fillStyle = nt ? (r() < .35 ? '#ffd68a' : '#0c0e12') : 'rgba(40,50,60,.55)'; g.fillRect(x + j, y - tall + 4 + k * 9, 2.5, 4); } }
    haze(.38);
    for (let i = 0; i < 330; i++) { if (i === 200) haze(.15); const x = r() * w, y = 212 + r() * 24, R = 8 + r() * 20; for (let k = 0; k < 60; k++) { const a = r() * 7, q = Math.sqrt(r()) * R, v = clamp(.55 - Math.sin(a) * q / R * .45 + (r() - .5) * .3, .1, 1); g.fillStyle = nt ? `rgb(${8 + 8 * v},${14 + 14 * v},${10 + 8 * v})` : `rgb(${30 + 62 * v},${52 + 72 * v},${24 + 34 * v})`; g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q * .8, 2 + r() * 4, 0, 7); g.fill(); } }
    g.fillStyle = nt ? '#0a120c' : '#4c6238'; g.fillRect(0, 236, w, 20); });
  const tx = cx.own(ctex(c, false, 4)); tx.wrapS = T.RepeatWrapping; const k = cx.time === 'tarde' ? [.95, .78, .62] : cx.time === 'dia' ? [.85, .9, .95] : [1, 1, 1];
  const g = cx.own(new T.CylinderGeometry(190, 190, 46, 48, 1, true)), pm = new T.Mesh(g, cx.own(new T.MeshBasicMaterial({ map: tx, side: T.BackSide, transparent: true, alphaTest: .02, color: new T.Color(...k), fog: false, depthWrite: false }))); pm.position.y = 21; pm.renderOrder = -9; cx.add(pm);
}
function buildLights(cx) {
  const { tm, q, scene, renderer } = cx;
  window.Grade.apply(renderer, cx.time); renderer.physicallyCorrectLights = false;
  renderer.shadowMap.enabled = !!q.shadow; renderer.shadowMap.type = T.PCFSoftShadowMap;
  scene.fog = new T.FogExp2(lin(tm.fog), tm.fogD); scene.background = null;
  cx.add(new T.HemisphereLight(lin(tm.sky), lin(tm.gnd), tm.hemiI));
  const s = cx.sunLight = new T.DirectionalLight(lin(tm.sunC), tm.sunI), L = cx.L; s.position.copy(L).multiplyScalar(120); cx.add(s); cx.add(s.target);
  if (q.shadow) { s.castShadow = true; s.shadow.mapSize.set(q.shadow, q.shadow); const c = s.shadow.camera; c.left = c.bottom = -30; c.right = c.top = 30; c.near = 2; c.far = 260; s.shadow.bias = -.0006; s.shadow.normalBias = .03; s.shadow.radius = cx.time === 'noite' ? 3 : 1.6; }
  if (cx.time === 'noite') { const b = new T.DirectionalLight(lin('#dce8ff'), .55); b.position.set(-60, 70, -50); cx.add(b); }
  // mapa de ambiente procedural p/ materiais PBR dos jogadores
  const es = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: lin(tm.top) }, b: { value: lin(tm.hor) }, g: { value: lin(cx.time === 'noite' ? '#3d6a2c' : '#4f7d34') }, k: { value: lin(cx.homeCols.c1) }, n: { value: cx.time === 'noite' ? 1 : 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 d;uniform vec3 a,b,g,k;uniform float n;void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(b,a,smoothstep(.3,.9,y))*(n>.5?1.5:1.1);vec3 st=mix(vec3(.16),k,.35)*(.7+.3*sin(atan(v.z,v.x)*40.));c=mix(st,c,smoothstep(.30,.42,y));c=mix(g*.8,c,smoothstep(-.03,.03,y));gl_FragColor=vec4(c,1.);}' })); es.add(dome);
  const lampM = new T.MeshBasicMaterial({ color: new T.Color(1, 1, 1).multiplyScalar(cx.time === 'noite' ? 14 : 0) }), sunM = new T.MeshBasicMaterial({ color: lin(tm.sunC).multiplyScalar(22) });
  if (cx.time === 'noite') for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, b = new T.Mesh(new T.BoxGeometry(9, 1.6, .5), lampM); b.position.set(Math.cos(a) * 34, 22, Math.sin(a) * 34); b.lookAt(0, 0, 0); es.add(b); }
  else { const b = new T.Mesh(new T.SphereGeometry(3, 12, 8), sunM); b.position.copy(L).multiplyScalar(42); es.add(b); }
  const pm = new T.PMREMGenerator(renderer), tm0 = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; const rt = pm.fromScene(es, .035, .1, 100); renderer.toneMapping = tm0; pm.dispose(); scene.environment = rt.texture; cx.own(rt); es.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
}

// ---------- montagem ----------
function build(scene, renderer, o) {
  o = o || {}; const time = TIMES[o.time] ? o.time : 'dia', q = QUAL[o.quality] || QUAL.media, tm = TIMES[time], cap = o.capacity || 30000;
  const defKit = { shirt: '#c0c4c8', shirt2: '#ffffff', pattern: 'solid' }, norm = c => Object.assign({ name: 'Time', short: 'TIM' }, c, { kits: c && c.kits && c.kits.length ? c.kits : [c && c.kit || defKit] });
  const home = norm(o.home), away = norm(o.away), pl = planFor(cap), group = new T.Group(); group.name = 'estadio'; scene.add(group);
  const owned = [], L = new T.Vector3(...tm.sun); if (time === 'tarde' && pl.lv > 2) L.y = .74; L.normalize(); // em arena fechada o sol precisa entrar no campo
  // torcida visitante usa a camisa 1; se confundir com a da casa, usa a reserva
  const dist = (a, b) => { const A = new T.Color(a), B = new T.Color(b); return Math.abs(A.r - B.r) + Math.abs(A.g - B.g) + Math.abs(A.b - B.b); };
  const awayKit = away.kits[1] && dist(away.kits[0].shirt, home.kits[0].shirt) < .5 ? away.kits[1] : away.kits[0];
  const cx = { scene, renderer, q, tm, time, pl, home, away, awayKit, L, group, mods: null, towers: [], info: {}, maxAniso: Math.min(16, renderer.capabilities.getMaxAnisotropy()),
    homeCols: { c1: home.kits[0].shirt, c2: home.kits[0].shirt2 || '#ffffff' }, noise: null,
    uT: { value: 0 }, uEx: { value: new T.Vector2(.02, .02) }, uWave: { value: -99 }, uClip: { value: 0 }, uH: { value: 720 },
    add: m => { group.add(m); return m; }, own: x => { owned.push(x); return x; } };
  cx.noise = cx.own(noiseTex()); cx.mods = modulesOf(pl);
  cx.sunLit = (x, y, z) => { if (time === 'noite') return 1; // luz direta do sol: passa pela abertura da cobertura?
    for (const h of [0, 1]) { const tp = topOf(pl, 'N'), roofY = pl.lv > 2 ? tp.y + pl.roof.h + (h ? (tp.d + 2 - pl.roof.inn) * pl.roof.slope + 1.5 : 0) : h ? tp.y + pl.roof.h : topOf(pl, 'S').y + 1.3, t = Math.max(0, (roofY - y) / L.y), X = x + L.x * t, Z = z + L.z * t, sd = sideAt(pl, X, Z);
      if (!pl.sides[sd]) continue; const d = ringDist(pl, X, Z), rf = pl.roof.sides[sd]; if (rf && d > pl.roof.inn - (h ? .3 : 0) && (pl.lv > 2 || (h && d < topOf(pl, sd).d + 2))) return 0; if (!rf && !h && d > topOf(pl, sd).d) return 0; } return 1; };
  buildLights(cx); buildSky(cx); buildPitch(cx); buildStands(cx); buildCrowd(cx); buildBoards(cx); buildFlags(cx); buildSmoke(cx); buildGlow(cx);
  const nets = buildGoals(cx), drawScreen = buildScreens(cx); drawScreen(null, 0);
  // a câmera usada em cada quadro chega por onBeforeRender
  const v2 = new T.Vector2(); group.children.find(m => m.name === 'gramado').onBeforeRender = (r, s, cam) => {
    if (cam.isOrthographicCamera) return; r.getDrawingBufferSize(v2); cx.uH.value = v2.y; const p = cam.position; cx.uClip.value = ringDist(pl, p.x, p.z) > -.5 ? 13 : 0; };
  let ex = [0, 0], hold = [0, 0], tens = 0, flash = 0, flashT = 0, smokeT = pl.lv > 1 ? 14 : 0, wave = -99, waveAt = 60 + Math.random() * 60, tt = 0;
  const right = new T.Vector3(), up = new T.Vector3(), f = new T.Vector3();
  function focus(x, z) { // recentraliza a sombra alinhada ao texel (não cintila)
    const s = cx.sunLight; right.set(0, 1, 0).cross(L).normalize(); up.copy(L).cross(right); f.set(x, 0, z); const tx = 60 / (q.shadow || 1024), a = Math.round(f.dot(right) / tx) * tx, b = Math.round(f.dot(up) / tx) * tx, c = f.dot(L);
    f.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(L, c); s.target.position.copy(f); s.position.copy(f).addScaledVector(L, 130); s.target.updateMatrixWorld(); }
  focus(0, 0);
  return {
    group, info: cx.info,
    /* centro da sombra; opcional: a câmera pode pedir outro foco */
    setShadowFocus: focus,
    update(dt, m) {
      dt = Math.min(dt || 0, .1); tt += dt; cx.uT.value = tt; const b = m && m.ball;
      const att = b && m.phase === 'play' ? clamp((Math.abs(b.x) - 24) / 28, 0, 1) : 0; tens += (att - tens) * Math.min(1, dt * 1.5);
      for (let i = 0; i < 2; i++) { hold[i] -= dt; const side = b ? (i ? -1 : 1) * Math.sign(b.x) : 0, base = .015 + (side > 0 ? tens * .16 : 0), tgt = hold[i] > 0 ? ex[i] : base, cur = i ? cx.uEx.value.y : cx.uEx.value.x, k = cur + (tgt - cur) * Math.min(1, dt * (tgt > cur ? 6 : .7)); if (i) cx.uEx.value.y = k; else cx.uEx.value.x = k; }
      waveAt -= dt; if (waveAt < 0 && wave < -10 && pl.lv > 2) wave = 0; if (wave > -10) { wave += dt * .75; if (wave > 4 * PI) { wave = -99; waveAt = 120 + Math.random() * 120; } } cx.uWave.value = wave > -10 ? wave % (2 * PI) - PI : -99;
      smokeT -= dt; const sm = clamp(smokeT / 3, 0, 1); cx.uSmoke.value += (sm - cx.uSmoke.value) * Math.min(1, dt); cx.smoke.visible = cx.uSmoke.value > .02;
      flashT -= dt; if (flashT < 0) flash = 0; drawScreen(m, flash); for (const n of nets) n.update(dt, b);
      if (q.shadow && b) { const u = m.userPlayer && m.userPlayer.x !== undefined ? m.userPlayer : b; focus(clamp((b.x + u.x) / 2, -50, 50), clamp((b.z + u.z) / 2, -30, 30)); }
    },
    onEvent(e) {
      if (!e) return; const i = e.team === 1 ? 1 : 0;
      if (e.type === 'goal') { ex[i] = .97; hold[i] = 9; hold[1 - i] = 0; flash = i + 1; flashT = 6; if (!i && pl.lv > 1) smokeT = 16; const b = e.ball; nets[i ? 0 : 1].hit(b ? b.y : 1, b ? b.z : (Math.random() - .5) * 4, 7); }
      else if (e.type === 'shot' || e.type === 'save' || e.type === 'post' || e.type === 'chance') { ex[i] = Math.max(.4, hold[i] > 0 ? ex[i] : 0); hold[i] = Math.max(hold[i], 1.4); }
      else if (e.type === 'fulltime') { ex[0] = .6; hold[0] = 6; }
    },
    wave() { wave = 0; },
    dispose() { scene.remove(group); scene.environment = null; scene.fog = null; for (const x of owned) { if (x.userData && x.isTexture) x.userData.dead = true; x.dispose && x.dispose(); } if (cx.sunLight.shadow && cx.sunLight.shadow.map) cx.sunLight.shadow.map.dispose(); },
  };
}
return { build, preload };
})();
