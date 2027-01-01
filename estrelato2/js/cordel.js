/* Cordel: o traço do jogo. Três partes:
 * 1) materiais entalhados: todo MeshStandard/Lambert/Phong do jogo vira cor chapada com riscos de goiva na sombra;
 * 2) cria(): corpo do jogador em tubos presos ao esqueleto de players3d.js (mesmas animações);
 * 3) figurantes(): gente parada (bancos, imprensa, segurança) numa malha só.
 * Carregar logo depois do three.min.js: os materiais precisam ser trocados antes de qualquer cenário. */
window.Cordel = (() => {
'use strict';
const T = window.THREE, TI = '#17120e', PAPEL = '#f4dfae', H = 0, SP = 2, CH = 3, HD = 5;
const PELE = ['#f3d3b8', '#e2b48f', '#c98f63', '#a56b42', '#7a4a2c', '#553322'];   // as mesmas do menu Aparência
const V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c).convertSRGBToLinear();
const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
const lum = c => { const k = new T.Color(c || '#fff'); return .3 * k.r + .59 * k.g + .11 * k.b; };
// O Safari do iPad tem um teto de memória para canvas e pode reiniciar a placa de vídeo a qualquer hora. Por isso nada fica
// guardado: o desenho é feito no instante em que a placa pede a imagem (getter em source.data), vale para qualquer placa e
// quantas vezes ela pedir, e o canvas é esvaziado logo depois do envio. Se vier vazio, tenta menor e agenda nova tentativa.
const FILA = new Set(), solta = c => { c.width = c.height = 0; }, SAUDE = { vazias: 0, refeitas: 0 };
let prova = null;
const pintou = c => { try { if (!prova) { prova = document.createElement('canvas'); prova.width = prova.height = 8; } const x = prova.getContext('2d', { willReadFrequently: true }); if (!x) return true; x.clearRect(0, 0, 8, 8); x.drawImage(c, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; for (let i = 3; i < 256; i += 4) if (d[i]) return true; return false; } catch (_) { return true; } };
function tela(w, h, f, e = 1) {
  const c = document.createElement('canvas'); let cheio = false, envios = 0, falhas = 0; solta(c);
  const pinta = () => { let q = e, ok = false; for (let k = 0; k < 4 && !ok; k++, q /= 2) {
    c.width = Math.max(1, Math.round(w * q)); c.height = Math.max(1, Math.round(h * q)); const x = c.getContext('2d');
    if (x) { x.setTransform(1, 0, 0, 1, 0, 0); x.scale(q, q); f(x, w, h); ok = pintou(c); } if (!ok) { SAUDE.vazias++; console.warn('canvas sem memória', w, h, q); }
  }
  cheio = true; if (!ok && falhas++ < 4) setTimeout(() => { if (t && !t.morta) t.needsUpdate = true; }, 900 * falhas); };
  const t = new T.CanvasTexture(c), d = t.dispose; Object.defineProperty(t.source, 'data', { configurable: true, get() { if (!cheio) pinta(); return c; }, set() { } });
  t.encoding = T.sRGBEncoding; t.anisotropy = 8; FILA.add(t); t.onUpdate = () => { FILA.delete(t); if (envios++) SAUDE.refeitas++; cheio = false; solta(c); }; t.refaz = () => { t.needsUpdate = true; };
  t.dispose = function () { t.morta = true; FILA.delete(t); d.call(t); cheio = false; solta(c); }; return t;
}
function sobe(R, fora) { for (const t of [...FILA]) { if (fora && fora.has(t)) continue; try { R.initTexture(t); } catch (e) { console.warn(e); } } }   // envia já, sem esperar aparecer na câmera

/* ---------- 1. materiais ---------- */
const NORMAL = s => s.vertexShader = 'varying vec3 cN,cW;varying vec2 cU;varying float cB;attribute float borda;\n' + s.vertexShader
  .replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1')
  .replace('#include <project_vertex>', '#include <project_vertex>\ncN=inverseTransformDirection(transformedNormal,viewMatrix);cU=uv;cB=borda;{vec4 cq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ncq=instanceMatrix*cq;\n#endif\ncW=(modelMatrix*cq).xyz;}');
// a posição da câmera sai de viewMatrix: o three não envia cameraPosition para material básico
const TALHO = `
 vec3 cn=cN; if(dot(cn,cn)<.01) cn=cross(dFdx(cW),dFdy(cW)); cn=normalize(cn); vec3 cv=normalize(-(viewMatrix[3].xyz*mat3(viewMatrix))-cW); if(dot(cn,cv)<0.) cn=-cn;
 float cc=smoothstep(.004,.03,length(fwidth(cn))); float cl=dot(vec3(cn.xy,abs(cn.z)),normalize(vec3(-.42,.74,.60))), cz=clamp(.36-cl,0.,1.), ck=cz*mix(.17,.52,cc); vec3 ca=abs(cn);
 float cq=ca.y>.6?cW.x+cW.z*.6:cW.y*1.1+(cW.x+cW.z)*.35; float cs=fwidth(cq)+1e-6; cq*=exp2(floor(log2(1./(cs*11.))));
 cq+=.16*sin(cW.x*9.+cW.y*7.+cW.z*8.); float cf=abs(fract(cq)-.5)*2., cr=fwidth(cq)*2.+.02;
 float ct=smoothstep(1.-ck-cr,1.-ck+cr,cf)*step(.04,ck);
 ct=max(ct,smoothstep(.34,.24,dot(cn,cv))*cc);
 if(cB>.5){vec2 cd=min(cU,1.-cU)/(fwidth(cU)+1e-6); float cm=min(cd.x,cd.y); float cg=max(fwidth(cU.x),fwidth(cU.y)); ct=max(ct,(1.-smoothstep(1.4,2.4,cm))*(1.-smoothstep(.12,.3,cg)));}
 outgoingLight=mix(diffuseColor.rgb*(1.-.45*cz*(1.-cc))+cEm*cEi,vec3(.0086,.0061,.0044),clamp(ct,0.,1.)*cInk);
#include <output_fragment>`;
const OK = new Set('color,map,alphaMap,alphaTest,transparent,opacity,side,vertexColors,depthWrite,depthTest,polygonOffset,polygonOffsetFactor,polygonOffsetUnits,toneMapped,fog,name,visible,blending,premultipliedAlpha'.split(','));
function entalhado() {
  return class extends T.MeshBasicMaterial {
    constructor(p) {
      const q = {}; for (const k in p || {}) if (OK.has(k) && p[k] !== undefined) q[k] = p[k]; super(q); p = p || {};
      this.emissive = new T.Color(p.emissive == null ? 0 : p.emissive); this.emissiveIntensity = p.emissiveIntensity == null ? 1 : p.emissiveIntensity; this.roughness = 1; this.metalness = 0; this.normalScale = new T.Vector2(1, 1); this.tinta = p.transparent && p.opacity < .9 ? .4 : 1;
      let extra = null; const m = this;
      const mine = function (s, r) { if (extra) extra.call(m, s, r); s.uniforms.cEm = { get value() { return m.emissive; } }; s.uniforms.cEi = { get value() { return m.emissiveIntensity; } }; s.uniforms.cInk = { get value() { return m.tinta; } }; NORMAL(s); s.fragmentShader = 'varying vec3 cN,cW;varying vec2 cU;varying float cB;uniform vec3 cEm;uniform float cEi,cInk;\n' + s.fragmentShader.replace('#include <output_fragment>', TALHO); };
      Object.defineProperty(this, 'onBeforeCompile', { get: () => mine, set: f => { extra = f; }, enumerable: false }); this.customProgramCacheKey = () => 'cdl' + (extra ? String(extra) : '');
    }
  };
}
T.ShaderLib.basic.uniforms.emissive = { value: new T.Color(0) };   // o renderizador preenche este campo em qualquer material com brilho próprio
for (const n of ['MeshStandardMaterial', 'MeshPhysicalMaterial', 'MeshLambertMaterial', 'MeshPhongMaterial', 'MeshToonMaterial']) T[n] = entalhado();
for (const n of ['BoxGeometry', 'BoxBufferGeometry']) { const B = T[n]; if (B) T[n] = class extends B { constructor(...a) { super(...a); this.setAttribute('borda', new T.BufferAttribute(new Float32Array(this.attributes.position.count).fill(1), 1)); } }; }

/* ---------- 2. corpo ---------- */
function malha() {
  const g = { p: [], c: [], u: [], s: [], w: [], i: [], t: [] };
  // anéis: [centro, raioX, raioZ, osso, osso2, peso2, cor]
  function tubo(R, op = {}) {
    const n = op.n || 12, o0 = g.p.length / 3, D = R[R.length - 1][0].clone().sub(R[0][0]).normalize(), Z0 = Math.abs(D.z) > .8 ? V(0, 1, 0) : V(0, 0, 1), X = V().crossVectors(D, Z0).normalize(), Z = V().crossVectors(X, D).negate(); if (Z.dot(Z0) < 0) Z.negate(); let L = 0;
    R.forEach((r, i) => {
      if (i) L += r[0].distanceTo(R[i - 1][0]); const k = C(r[6] || op.cor);
      for (let a = 0; a <= n; a++) { const t = (a / n + (op.giro || 0)) * Math.PI * 2, p = r[0].clone().addScaledVector(X, Math.sin(t) * r[1]).addScaledVector(Z, Math.cos(t) * r[2]); g.p.push(p.x, p.y, p.z); g.c.push(k.r, k.g, k.b); const uv = op.uv ? op.uv(a / n, i / (R.length - 1), p) : [.995, .995]; g.u.push(uv[0], uv[1]); const w = r[5] || 0; g.s.push(r[3], r[4] == null ? r[3] : r[4], 0, 0); g.w.push(1 - w, w, 0, 0); g.t.push(L + (op.h0 || 0), t, op.liso ? 0 : 1); }
    });
    const m = n + 1; for (let i = 0; i < R.length - 1; i++) for (let a = 0; a < n; a++) { const A = o0 + i * m + a, B = A + 1, c = A + m, d = c + 1; g.i.push(A, B, c, B, d, c); }
    for (const e of [0, R.length - 1]) { const q = o0 + e * m, ci = g.p.length / 3, r = R[e], k = C(r[6] || op.cor); g.p.push(r[0].x, r[0].y, r[0].z); g.c.push(k.r, k.g, k.b); g.u.push(.995, .995); g.s.push(r[3], 0, 0, 0); g.w.push(1, 0, 0, 0); g.t.push(0, 0, 0); for (let a = 0; a < n; a++) e ? g.i.push(q + a, q + a + 1, ci) : g.i.push(q + a + 1, q + a, ci); }
  }
  function fim(pele) { const G = new T.BufferGeometry(), at = (n, a, k, A) => G.setAttribute(n, new T.BufferAttribute(new A(a), k)); at('position', g.p, 3, Float32Array); at('color', g.c, 3, Float32Array); at('uv', g.u, 2, Float32Array); at('talho', g.t, 3, Float32Array); if (pele) { at('skinIndex', g.s, 4, Uint16Array); at('skinWeight', g.w, 4, Float32Array); } return G; }
  return { g, tubo, fim, n: () => g.p.length / 3 };
}
// normais sem emenda: o primeiro e o último vértice de cada anel ficam no mesmo lugar
function costura(G) {
  G.computeVertexNormals(); const p = G.attributes.position, n = G.attributes.normal, m = new Map();
  for (let i = 0; i < p.count; i++) { const k = (p.getX(i) * 1e5 | 0) + ',' + (p.getY(i) * 1e5 | 0) + ',' + (p.getZ(i) * 1e5 | 0), q = m.get(k); if (q) q.push(i); else m.set(k, [i]); }
  for (const q of m.values()) if (q.length > 1) { let x = 0, y = 0, z = 0; for (const i of q) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const l = Math.hypot(x, y, z); if (l > .3) for (const i of q) n.setXYZ(i, x / l, y / l, z / l); }
}
// riscos que acompanham o comprimento do membro
function gravura(m, f) {
  m.customProgramCacheKey = () => 'cdltubo'; m.onBeforeCompile = s => {
    s.uniforms.hF = { value: f || 30 }; NORMAL(s); s.vertexShader = 'attribute vec3 talho;varying vec3 cT;\n' + s.vertexShader.replace('cU=uv;', 'cU=uv;cT=talho;');
    s.fragmentShader = 'varying vec3 cN,cT,cW;uniform float hF;\n' + s.fragmentShader.replace('#include <output_fragment>', `vec3 nn=normalize(cN); float l=dot(vec3(nn.xy,abs(nn.z)),normalize(vec3(-.55,.62,.75))), k=min(clamp(.42-l,0.,1.)*.95,.4);
 float q=cT.x*hF+sin(cT.y*3.+cT.x*9.)*.35, fr=abs(fract(q)-.5)*2., ap=.75+.25*sin(floor(q)*7.3+cT.y*2.), aa=fwidth(q)*2.+.02, w=k*ap;
 float tk=cT.z*smoothstep(1.-w-aa,1.-w+aa,fr)*step(.03,k); outgoingLight=mix(diffuseColor.rgb,vec3(.0086,.0061,.0044),clamp(tk,0.,1.));
#include <output_fragment>`);
  }; return m;
}
const LINHA = () => { const L = new T.MeshBasicMaterial({ color: C(TI), side: T.BackSide }); L.customProgramCacheKey = () => 'cdllinha'; L.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*(.011+.004*sin(position.y*37.+position.x*51.))*clamp(length((modelViewMatrix*vec4(0.,1.,0.,1.)).xyz)/6.5,.55,3.2);'); }; return L; };

const NUCA = [[.012, .045, .024, -.058], [.026, .082, .048, -.063], [.062, .104, .06, -.07], [.11, .122, .078, -.067]], CAPA = [...NUCA, [.165, .14, .1, -.05], [.22, .147, .138, -.018], [.24, .145, .147, -.005], [.28, .138, .147, 0], [.312, .112, .124, 0], [.337, .05, .06, -.004]], RENTE = [[.02, .045, .022, -.056], [.034, .08, .046, -.06], [.07, .104, .058, -.069], [.115, .118, .076, -.064], [.17, .137, .098, -.05], [.222, .1385, .134, -.016], [.24, .139, .143, -.003], [.276, .131, .14, 0], [.306, .106, .117, 0], [.33, .042, .05, -.004]];
/* cabelos na mesma ordem de Players3D.HAIR_LABELS */
function cabelo(k, tubo, y0, ca, det) {
  const A = (y, z, x) => V(x || 0, y0 + y, z), capa = (L, n) => tubo(L.map(([y, x, z, d]) => [A(y, d), x, z, HD]), { cor: ca, n: n || 18 }), bola = (x, y, z, r) => tubo([[A(y - r * .8, z, x), r * .62, r * .62, HD], [A(y, z, x), r, r, HD], [A(y + r * .8, z, x), r * .5, r * .5, HD]], { cor: ca, n: 7 });
  const mecha = (P, r, n) => tubo(P.map((p, i) => [A(p[1], p[2], p[0]), r * (p[3] || 1), r * (p[3] || 1), HD]), { cor: ca, n: n || 7 });
  if (k === 0) return; if (k === 1) return capa(RENTE);
  if (k === 2) { capa(CAPA); for (let i = 0; i < 7; i++) { const x = -.108 + i * .036, c = Math.sqrt(1 - (x / .19) ** 2); mecha([[x * .8, .298, .0], [x * .92, .296, .075 * c, 1.15], [x, .262, .126 * c, 1.05], [x, .228 + (i % 2) * .008, .138 * c, .35]], .032); } return; }
  if (k === 3) { capa(CAPA); for (let i = 0; i < 5; i++) mecha([[-.095 + i * .046, .235, .1], [-.09 + i * .045, .285, .112, 1.15], [-.08 + i * .045, .34 + (i % 2) * .02, .125, 1.15], [-.06 + i * .045, .385 + (i % 2) * .02, .08, .35]], .031); return; }
  if (k === 4) { capa([...NUCA, [.14, .142, .1, -.066], [.2, .152, .142, -.03], [.28, .138, .145, -.02], [.335, .075, .1, -.03]]); for (let i = 0; i < 5; i++) mecha([[-.08 + i * .04, .27, .118], [-.082 + i * .041, .335, .03, 1.1], [-.085 + i * .042, .26, -.15, 1], [-.08 + i * .04, .13, -.165, .4]], .022); return; }
  if (k === 5) { capa(CAPA); for (let i = 0; i < 5; i++) mecha([[-.1 + i * .038, .3, .0], [-.085 + i * .04, .3, .07, 1.2], [-.055 + i * .04, .285, .128, 1.2], [-.01 + i * .036, .235 - i * .006, .142 - i * .01, .4]], .031); return; }
  if (k === 6) { capa([...NUCA, [.13, .15, .1, -.072], [.2, .205, .17, -.045], [.29, .215, .195, -.02], [.37, .17, .165, -.015], [.425, .07, .075, -.015]], 22); return; }
  if (k === 7) { capa(RENTE); for (let i = 0; i < 6; i++) { const x = -.1 + i * .04, c = Math.sqrt(1 - Math.min(.9, (x / .15) ** 2)); mecha([[x * .9, .235, .128 * c + .01], [x, .17 + .16 * c, .05], [x * 1.05, .165 + .155 * c, -.06], [x * 1.05, .12, -.15 * c - .01], [x, .04, -.15 * c - .01, .7]], .016); } return; }
  if (k === 8) { capa(CAPA); mecha([[0, .25, -.13, .8], [0, .27, -.185, 1.1], [0, .17, -.215, 1.2], [0, .05, -.2, .8], [0, -.02, -.19, .3]], .045, 10); return; }
  if (k === 9) { capa(CAPA); for (let i = 0; i < 7; i++) { const x = -.135 + i * .045, q = Math.abs(x) > .1 ? .04 : 0; mecha([[x * .8, .28, -.06], [x * 1.05, .17, -.12 + q], [x * 1.12, .05, -.14 + q, 1.1], [x * 1.05, -.05, -.13 + q, .6]], .036); } return; }
  if (k === 10) { capa(RENTE); for (let i = 0; i < 7; i++) { const a = 1.05 - i * .4, s = Math.sin(a), c = Math.cos(a); mecha([[0, .16 + c * .12, s * .12], [0, .16 + c * .21, s * .21], [0, .16 + c * .27, s * .27, .25]], .034, 8); } return; }
  if (k === 11) { capa(RENTE); tubo([[A(.255, -.01), .137, .137, HD], [A(.33, -.005), .15, .148, HD], [A(.415, 0), .152, .15, HD], [A(.42, 0), .1, .1, HD]], { cor: ca, n: 16 }); return; }
  if (k === 12) { capa(RENTE); for (let i = 0; i < 19; i++) { const a = i * 2.4, r = Math.sqrt(i / 19) * .115; bola(Math.sin(a) * r, .345 - r * r * 4.2 + (i % 3) * .012, Math.cos(a) * r + .012, .042); } return; }
  if (k === 13) { capa(CAPA); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = .02 + Math.sqrt(i / 20) * .12, sx = Math.sin(a), cz = Math.cos(a), y = .325 - r * r * 5; mecha([[sx * r, y, cz * r], [sx * r * 1.25, y + .045, cz * r * 1.25], [sx * r * 1.4, y + .08, cz * r * 1.4, .4]], .021, 6); } return; }
  if (k === 14) { capa(CAPA); for (let i = 0; i < 9; i++) { const x = -.13 + i * .0325, q = Math.abs(x) > .11 ? .05 : 0; tubo([[A(.27, -.08 + q, x), .02, .02, HD], [A(.12, -.15 + q, x * 1.12), .024, .024, HD], [A(0, -.165 + q, x * 1.2), .021, .021, HD], [A(-.06, -.16 + q, x * 1.22), .024, .024, HD, null, 0, det]], { cor: ca, n: 7 }); } return; }
  capa(CAPA); tubo([[A(.3, -.1), .035, .035, HD], [A(.35, -.12), .064, .064, HD], [A(.4, -.13), .03, .03, HD]], { cor: ca, n: 12 });
}
/* traços do rosto: [olho, afasta, nariz, boca, vinco] */
const TRACO = [[1, 0, 1, 1, 1], [.9, .003, 1.12, 1.1, 0], [1.08, -.002, .9, .9, 0], [.95, .002, 1.2, 1.05, 1], [1.05, 0, .95, 1.12, 0], [.86, -.002, 1.05, .95, 1], [1.12, .002, 1, 1, 0], [.94, 0, 1.15, .88, 1]];
function rostoTex(L, ca, pe, e) {
  const t0 = TRACO[L.variant % 8], tr = L.traco || {}, ol = tr.o || t0[0], dx = tr.d == null ? t0[1] : tr.d, bo = tr.b || t0[3], vin = tr.v == null ? t0[4] : tr.v, lab = tr.l || 1, sor = tr.q || 0, arco = tr.a || 0, iris = ['#3a2413', '#2f6b45', '#2b6ca8'][tr.i == null ? L.olho | 0 : tr.i] || TI, sb = tr.s || [.7, 1, 1.45, 1.1][L.brow | 0], cinza = L.skin > 3 ? '#0d0907' : TI;
  return tela(3200, 760, x => { for (let q = 0; q < 5; q++) { x.save(); x.translate(q * 640, 0); x.beginPath(); x.rect(0, 0, 640, 760); x.clip(); x.fillStyle = pe; x.fillRect(0, 0, 640, 760);
    const X = u => 320 + u * 2000, Y = y => 760 - (y + .04) / .38 * 760, poli = (p, c) => { x.fillStyle = c || TI; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))); x.fill(); };
    for (const s of [-1, 1]) {
      const cx = .05 + dx, a = (k, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(X(s * (cx - .032 * k)), Y(.158)); x.quadraticCurveTo(X(s * (cx + .002)), Y(.158 + .036 * k), X(s * (cx + .042 * k)), Y(.162)); x.quadraticCurveTo(X(s * (cx + .002)), Y(.158 - .024 * k), X(s * (cx - .032 * k)), Y(.158)); x.fill(); };
      if (q === 4) poli([[s * (cx - .036), .156], [s * cx, .146], [s * (cx + .046), .16], [s * cx, .154]]);
      else { a(1.35 * ol, TI); a((q === 3 ? .78 : .94) * ol, '#fbf3dc'); x.fillStyle = TI; x.beginPath(); x.arc(X(s * (cx - .002)), Y(.16), 25 * ol, 0, 7); x.fill(); x.fillStyle = iris; x.beginPath(); x.arc(X(s * (cx - .002)), Y(.16), 18 * ol, 0, 7); x.fill(); x.fillStyle = TI; x.beginPath(); x.arc(X(s * (cx - .002)), Y(.16), 10, 0, 7); x.fill(); x.fillStyle = '#fbf3dc'; x.beginPath(); x.arc(X(s * (cx - .002)) - 8, Y(.16) - 9, 6, 0, 7); x.fill(); }
      const u = q === 2 ? .014 : 0, i = q === 3 ? .012 : 0, g = .012 * sb, m = (L.brow === 1 && !L.traco ? -.012 : 0) + arco; poli([[s * .012, .197 + u + i], [s * .055, .217 + u + m], [s * .102, .203 + u - i], [s * .098, .203 + u - i - g * .9], [s * .055, .217 + u + m - g * 1.2], [s * .016, .197 + u + i - g]], sb > 1.3 ? cinza : TI);
      if (vin) for (let j = 0; j < 3; j++) poli([[s * (.09 + j * .004), .128 - j * .014], [s * .118, .136 - j * .014], [s * (.092 + j * .004), .123 - j * .014]]);
      if (q === 2) poli([[s * .066, .098], [s * .084, .07], [s * .079, .044], [s * .076, .07]]);
    }
    const b = L.beard | 0, bc = ca; if (b === 3 || b === 6) { x.fillStyle = bc; x.beginPath(); x.moveTo(X(-.15), Y(.14)); x.lineTo(X(-.1), Y(.1)); if (b === 3) { x.quadraticCurveTo(X(-.05), Y(.085), X(0), Y(.083)); x.quadraticCurveTo(X(.05), Y(.085), X(.1), Y(.1)); } else { x.quadraticCurveTo(X(-.09), Y(.02), X(0), Y(.004)); x.quadraticCurveTo(X(.09), Y(.02), X(.1), Y(.1)); } x.lineTo(X(.15), Y(.14)); x.lineTo(X(.15), Y(-.05)); x.lineTo(X(-.15), Y(-.05)); x.fill(); }
    if (b === 2 || b === 4) poli([[0, .079], [-.05, .068], [-.07, .05], [-.045, .058], [0, .066], [.045, .058], [.07, .05], [.05, .068]], bc);
    if (b === 2 || b === 5) poli([[-.036, .02], [.036, .02], [.03, -.03], [-.03, -.03]], bc); if (b === 2) for (const s of [-1, 1]) poli([[s * .07, .055], [s * .058, .058], [s * .034, .012], [s * .044, .008]], bc);
    if (b === 1) { const r = rnd(L.seed | 7); x.fillStyle = bc; for (let i = 0; i < 90; i++) { const a = (r() - .5) * .22, y = .068 - r() * .085; if (Math.abs(a) < .05 * bo && y > .026) continue; x.fillRect(X(a), Y(y), 4, 13); } }
    const W = bo; if (q === 1) { poli([[-.034 * W, .056], [0, .061], [.034 * W, .056], [.024 * W, .022], [0, .015], [-.024 * W, .022]]); poli([[-.024 * W, .053], [.024 * W, .053], [.02 * W, .045], [-.02 * W, .045]], '#fbf3dc'); poli([[-.016 * W, .028], [.016 * W, .028], [0, .02]], '#c23a28'); }
    else if (q === 2) { poli([[-.06 * W, .069], [0, .06], [.06 * W, .069], [.04 * W, .014], [0, .002], [-.04 * W, .014]]); poli([[-.05 * W, .063], [0, .055], [.05 * W, .063], [.043 * W, .047], [0, .041], [-.043 * W, .047]], '#fbf3dc'); poli([[-.026 * W, .022], [.026 * W, .022], [0, .008]], '#c23a28'); }
    else if (q === 3) { poli([[-.044 * W, .036], [0, .054], [.044 * W, .036], [.036 * W, .034], [0, .045], [-.036 * W, .034]]); }
    else {
      if (lab > 1.05) { const g = .011 * lab, lc = '#' + C(pe).multiply(C('#c98a7c')).convertLinearToSRGB().getHexString(); poli([[-.045 * W, .046 + sor], [-.02 * W, .046 + g * .8], [0, .043 + g * .45], [.02 * W, .046 + g * .8], [.045 * W, .047 + sor], [.026 * W, .04 - g], [0, .037 - g * 1.25], [-.026 * W, .04 - g]], lc); }
      poli([[-.047 * W, .05 + sor], [-.022 * W, .0445], [0, .043], [.022 * W, .0445], [.047 * W, .051 + sor], [.04 * W, .041 + sor * .7], [0, .0345], [-.04 * W, .041 + sor * .7]]); poli([[-.022, .026 - .008 * (lab - 1)], [0, .023 - .01 * (lab - 1)], [.022, .026 - .008 * (lab - 1)], [0, .019 - .01 * (lab - 1)]]);
      if (sor > .003) for (const s of [-1, 1]) poli([[s * .054 * W, .066], [s * .062 * W, .054], [s * .056 * W, .042], [s * .058 * W, .054]]);
    }
    x.restore(); } }, e);
}
/* roupas fora do uniforme: kit.traje = terno | blazer | jaqueta | sueter | agasalho | vestido. A frente fica em x = 502. */
function trajeTex(kit, pe, e) {
  const a = kit.shirt, b = kit.shirt2 || a, t = kit.traje, esc = (c, k) => '#' + C(c).multiplyScalar(k).convertLinearToSRGB().getHexString(), cla = (c, k) => '#' + C(c).lerp(new T.Color(1, 1, 1), k).convertLinearToSRGB().getHexString(), F = 502;
  return tela(1024, 512, (x, w, h) => {
    const pol = (p, c, l) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); if (c) { x.fillStyle = c; x.fill(); } if (l) { x.lineWidth = l; x.strokeStyle = TI; x.lineJoin = 'round'; x.stroke(); } }, bot = (X, y) => { x.fillStyle = TI; x.beginPath(); x.arc(X, y, 7, 0, 7); x.fill(); };
    x.fillStyle = a; x.fillRect(0, 0, w, h); const den = kit.dentro || '#fbf7ea';
    if (t === 'terno' || t === 'blazer') {
      const V = 330; pol([[F - 66, 0], [F + 66, 0], [F, V]], den);
      if (kit.gravata) { pol([[F - 15, 10], [F + 15, 10], [F + 10, 42], [F + 21, V - 84], [F, V - 34], [F - 21, V - 84], [F - 10, 42]], kit.gravata, 3); pol([[F - 15, 10], [F + 15, 10], [F + 10, 42], [F - 10, 42]], esc(kit.gravata, .72), 3); } else if (t === 'terno' && kit.laco) { pol([[F, 24], [F - 34, 6], [F - 34, 44]], TI); pol([[F, 24], [F + 34, 6], [F + 34, 44]], TI); }
      for (const s of [-1, 1]) pol([[F + s * 62, 0], [F + s * 124, 66], [F + s * 92, 104], [F + s * 116, 126], [F, V]], t === 'terno' ? cla(a, .09) : cla(a, .16), 5);
      x.fillStyle = TI; x.fillRect(F - 3, V, 6, h - V); bot(F + 16, V + 26); bot(F + 16, V + 84); pol([[F + 96, 176], [F + 150, 170], [F + 150, 180], [F + 96, 186]], TI); if (t === 'terno') pol([[F + 104, 174], [F + 112, 150], [F + 122, 164], [F + 132, 148], [F + 142, 170]], kit.lenco || '#fbf7ea'); for (const s of [-1, 1]) pol([[F + s * 90, 408], [F + s * 176, 400], [F + s * 176, 414], [F + s * 90, 422]], esc(a, .6));
    } else if (t === 'jaqueta') {
      pol([[F - 62, 0], [F + 62, 0], [F + 46, h], [F - 46, h]], den); for (const s of [-1, 1]) { pol([[F + s * 60, 0], [F + s * 124, 30], [F + s * 104, 96], [F + s * 54, 150]], cla(a, .12), 5); x.fillStyle = TI; for (let y = 130; y < h; y += 15) x.fillRect(F + s * (56 - y * .02) - 5, y, 10, 7); pol([[F + s * 110, 250], [F + s * 168, 234], [F + s * 170, 246], [F + s * 112, 262]], TI); } x.fillStyle = esc(a, .6); x.fillRect(0, h - 44, F - 50, 44); x.fillRect(F + 50, h - 44, w, 44);
    } else if (t === 'sueter') {
      pol([[F - 64, 0], [F + 64, 0], [F, 92]], den); pol([[F - 64, 0], [F, 92], [F - 30, 108], [F - 92, 0]], b, 4); pol([[F + 64, 0], [F, 92], [F + 30, 108], [F + 92, 0]], b, 4); x.fillStyle = b; x.fillRect(0, h - 34, w, 34); x.fillStyle = esc(a, .82); for (let i = 0; i < 40; i++) x.fillRect(i * 26, 120, 3, h - 160);
    } else if (t === 'agasalho') {
      x.fillStyle = b; x.fillRect(0, 0, w, 66); pol([[0, 66], [w, 66], [w, 88], [0, 88]], esc(a, .7)); x.fillStyle = TI; x.fillRect(F - 4, 0, 8, h); x.fillStyle = '#d9d4c4'; for (let y = 8; y < h; y += 13) x.fillRect(F - 2.5, y, 5, 6); for (const s of [-1, 1]) pol([[F + s * 120, 360], [F + s * 172, 300], [F + s * 180, 308], [F + s * 128, 370]], TI); x.fillStyle = b; x.fillRect(0, h - 26, w, 26);
      if (kit.escudo) { x.save(); x.translate(572, 190); pol([[-30, -34], [30, -34], [28, 10], [0, 40], [-28, 10]], PAPEL, 5); pol([[-20, -24], [20, -24], [18, 6], [0, 26], [-18, 6]], dif2(a, PAPEL) ? a : b); x.restore(); }
      x.save(); x.translate(w - 20, 210); x.restore(); x.font = '900 62px Anybody,Impact,sans-serif'; x.textAlign = 'center'; x.fillStyle = lum(a) > .45 ? TI : PAPEL; for (const c of [0, 1004]) x.fillText(kit.costas || '', c, 190);
    } else { // vestido: decote e cinto
      pol([[F - 74, 0], [F + 74, 0], [F + 40, 96], [F, 132], [F - 40, 96]], pe); pol([[F - 84, 0], [F - 74, 0], [F - 40, 96], [F, 132], [F + 40, 96], [F + 74, 0], [F + 84, 0], [F + 48, 104], [F, 146], [F - 48, 104]], cla(a, .35)); x.fillStyle = esc(a, .55); x.fillRect(0, 372, w, 34); x.fillStyle = esc(a, .8); for (let i = 0; i < 26; i++) x.fillRect(i * 40 + 8, 406, 3, h);
    }
    x.fillStyle = '#fff'; x.fillRect(w - 14, 0, 14, 14);
  }, e);
}
const dif2 = (a, b) => Math.abs(lum(a) - lum(b)) > .15;
function nuTex(pe, e) { // peito e costas riscados na pele; a frente fica em x = 502
  return tela(1024, 512, (x, w, h) => { x.fillStyle = pe; x.fillRect(0, 0, w, h); x.strokeStyle = TI; x.lineCap = 'round'; x.lineWidth = 5; const l = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); };
    for (const s of [-1, 1]) { l(502 + s * 12, 212, 502 + s * 62, 238, 502 + s * 112, 192); l(502 + s * 14, 84, 502 + s * 60, 76, 502 + s * 104, 90); l(502 + s * 52, 300, 502 + s * 60, 360, 502 + s * 46, 420); const c = s < 0 ? 0 : w; l(c - s * 50, 150, c - s * 96, 190, c - s * 60, 236); }
    l(502, 120, 499, 250, 502, 400); for (const y of [290, 336, 382]) l(476, y, 502, y + 7, 528, y); l(3, 90, 0, 250, 3, 430); l(w - 3, 90, w, 250, w - 3, 430); x.fillStyle = '#fff'; x.fillRect(w - 14, 0, 14, 14); }, e);
}
function camisaTex(kit, det, num, nome, corN, semi, e) {
  const a = kit.shirt || '#fff', b = kit.shirt2 || a, r = rnd(97), p = kit.pattern || 'solid'; if (kit.nu) return nuTex(kit.nu, e);
  return tela(1024, 512, (x, w, h) => {
    x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; const rec = (l, t, c, d, f) => { x.beginPath(); x.moveTo(l, t); x.lineTo(l + c, t); for (let i = 0; i <= 8; i++) x.lineTo(l + c + (r() - .5) * f, t + d * i / 8); for (let i = 8; i >= 0; i--) x.lineTo(l + (r() - .5) * f, t + d * i / 8); x.fill(); };
    if (p === 'stripes') for (let i = 0; i < 8; i++) rec(32 + i * 125.6, 0, 60, h, 7); if (p === 'hoops') for (let i = 0; i < 4; i++) x.fillRect(0, 70 + i * 118, w, 56); if (p === 'half') x.fillRect(502, 0, w - 502, h);
    if (p === 'sash') for (const c of [502, 0, 1004]) { x.beginPath(); x.moveTo(c - 170, 40); x.lineTo(c - 95, 40); x.lineTo(c + 175, 500); x.lineTo(c + 90, 500); x.fill(); }
    x.fillStyle = det; x.fillRect(0, h - 24, w, 24); x.fillStyle = TI; x.fillRect(0, h - 29, w, 5);
    const nu = (t, cx, cy, f, L) => { x.save(); x.translate(cx, cy); x.font = '900 ' + f + 'px Anybody,Impact,sans-serif'; const m = x.measureText(t).width; if (L && m > L) x.scale(L / m, 1); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'miter'; x.miterLimit = 3; x.lineWidth = f * (lum(corN) > .5 ? .2 : .1); x.strokeStyle = lum(corN) > .5 ? TI : lum(a) > .5 && p === 'solid' ? a : PAPEL; x.strokeText(t, 0, 0); x.fillStyle = corN; x.fillText(t, 0, 0); x.restore(); };
    if (num !== '' && num != null) for (const c of [0, 1004]) nu(String(num), c, 296, 190, 230); if (nome) for (const c of [0, 1004]) nu(nome, c, 150, 58, 330);
    if (num !== '' && num != null && !semi) nu(String(num), 452, 210, 54);
    if (!semi) { x.save(); x.translate(566, 196); if (Math.min(lum(kit.shirt || '#fff'), lum(kit.shirt2 || kit.shirt || '#fff')) < .22) { x.fillStyle = PAPEL; x.beginPath(); x.moveTo(-32, -36); x.lineTo(32, -36); x.lineTo(30, 11); x.lineTo(0, 42); x.lineTo(-30, 11); x.fill(); } x.fillStyle = TI; x.beginPath(); x.moveTo(-26, -30); x.lineTo(26, -30); x.lineTo(24, 8); x.lineTo(0, 34); x.lineTo(-24, 8); x.fill(); x.fillStyle = det; x.beginPath(); x.moveTo(-19, -23); x.lineTo(19, -23); x.lineTo(17, 5); x.lineTo(0, 24); x.lineTo(-17, 5); x.fill(); x.fillStyle = TI; for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.fillRect(-1.5, -11, 3, 7); } x.restore(); }
    x.fillStyle = '#fff'; x.fillRect(w - 14, 0, 14, 14);
  }, e);
}
/* o: {J, skel, body, L (look), kit, isGK, luva, nome, num, corCab, bota:[cor, sola], under, noName, grande} */
function cria(o) {
  const { J, kit } = o, tj = kit.traje || '', saia = tj === 'vestido', L = tj ? Object.assign({}, o.L, { longa: !saia && !kit.arregaca, under: 0, wrist: 0, band: 0 }) : o.L, m = malha(), tubo = m.tubo, j = k => V(...J[k]), A = (y, z = 0, x = 0) => V(x, y, z), pe = PELE[L.skin] || PELE[2], ca = lum(o.corCab) < .1 ? '#33271f' : o.corCab;
  const cam = kit.nu ? pe : kit.shirt || '#ffffff', c2 = tj === 'agasalho' ? kit.shirt2 || cam : tj && !saia ? kit.dentro || '#fbf7ea' : kit.shirt2 || cam, dif = (a, b) => Math.abs(lum(a) - lum(b)) > .12 || new T.Color(a).getHSL({}).h.toFixed(1) !== new T.Color(b).getHSL({}).h.toFixed(1), det = kit.nu ? pe : dif(c2, cam) ? c2 : kit.num && dif(kit.num, cam) ? kit.num : lum(cam) > .5 ? TI : PAPEL, cal = kit.shorts || '#ffffff', mei = kit.socks || '#ffffff', corN = kit.num || (lum(cam) > .5 ? TI : '#ffffff'), man = kit.pattern === 'sleeves' ? c2 : cam, dCal = dif(cam, cal) ? cam : det, dMei = dif(cam, mei) ? cam : det;
  const hy = j(H).y, cy = j(7).y, y0 = j(HD).y - .03, uvC = (a, v) => [a * .98, .02 + v * .94], ro = L.rosto ? L.rosto.a : [0, 0, 0, 0], lg = 1 + ro[0] * 1.1, cp = 1 + ro[1] * .8, qx = ro[2];
  tubo([[A(hy - .03), .222, .182, H], [A(hy + .04), .2, .16, H], [A(hy + .13), .178, .132, H, SP, .6], [A((hy + cy) / 2 + .04), .194, .138, SP, CH, .6], [A(cy - .09, -.005), .226, .148, CH], [A(cy, -.012), .216, .13, CH], [A(cy + .055, -.012), .148, .1, CH], [A(cy + .085, -.012), .085, .082, CH]], { cor: '#ffffff', uv: uvC, n: 20, giro: .5 }   // emenda nas costas, onde a estampa se repete
  );
  if (tj && !saia) tubo([[A(hy - (tj === 'terno' || tj === 'blazer' ? .13 : .06)), .232, .19, H], [A(hy - .02), .224, .184, H]], { cor: tj === 'agasalho' ? kit.shirt2 || cam : cam, liso: 1 });
  if (saia) tubo([[A(.1), .3, .27, H], [A(.34), .26, .23, H], [A(hy - .3), .235, .2, H], [A(hy - .1), .232, .19, H], [A(hy), .2, .165, H]], { cor: cam });
  tubo([[A(hy - .15), .18, .14, H], [A(hy - .05), .178, .142, H], [A(hy + .01), .15, .11, H]], { cor: cal });
  tubo([[A(cy + .07, -.012), .092, .09, CH], [A(cy + .098, -.01), .08, .08, CH]], { cor: det, liso: 1 });
  tubo([[A(cy + .03, -.01), .062, .062, CH], [A(y0 + .06), .056, .06, HD]], { cor: pe });
  const h0 = m.n(), cab = [[-.028, .03 + qx * .15, .035, .03], [-.012, .066 + qx * .3, .072, .022], [.03, .098 + qx * .2, .108, .014], [.085, .124, .13, .006], [.15, .135, .14, 0], [.215, .132, .138, -.004], [.27, .108, .115, -.006], [.305, .065, .07, -.006], [.318, .02, .02, -.006]];
  tubo(cab.map(([y, x, z, dz]) => [A(y0 + (y < .1 ? .1 + (y - .1) * cp : y), dz), x * lg, z, HD]), { cor: '#ffffff', n: 24, liso: 1, uv: (a, v, p) => p.z > -.03 ? [.5 + p.x / lg / .32, ((p.y - y0 < .1 ? .1 + (p.y - y0 - .1) / cp : p.y - y0) + .04) / .38] : [p.x > 0 ? .99 : .01, .99] }); const h1 = m.n();
  for (const s of [-1, 1]) tubo([[A(y0 + .088, 0, s * .126 * lg), .007, .012, HD], [A(y0 + .1, -.002, s * .134 * lg), .014, .023, HD], [A(y0 + .12, -.006, s * .14 * lg), .018, .031, HD], [A(y0 + .142, -.01, s * .143 * lg), .019, .034, HD], [A(y0 + .16, -.012, s * .142 * lg), .015, .028, HD], [A(y0 + .172, -.012, s * .138 * lg), .007, .014, HD]], { cor: pe, n: 16, liso: 1 });
  const rb = L.rosto ? L.rosto.b : [0, 0], nz = (L.traco && L.traco.n || TRACO[L.variant % 8][2]) * (1 + rb[1] * .9), nf = 1 + rb[0] * 45 + (L.traco && L.traco.f || 0); tubo([[A(y0 + .16, .132), .012, .014, HD], [A(y0 + .108, .142 + (nf - 1) * .012), .026 * nz, .034 * nf, HD], [A(y0 + .092, .136), .02 * nz, .018, HD]], { cor: pe, n: 8, liso: 1 });
  cabelo(L.hair, tubo, y0, ca, det);
  const ACC = ['', '#f6ead0', '#2a211b', cam]; if (L.band && !o.isGK) tubo([[A(y0 + .206, -.012), .152 * lg, .15, HD], [A(y0 + .236, -.012), .15 * lg, .146, HD]], { cor: ACC[L.band % 4], n: 20, liso: 1 });
  const longa = L.longa, und = L.under | 0, uc = o.under || '#f6ead0', calca = kit.calca || '', baixo = L.sock === 1 && !calca;
  for (const [c, e, h, l, q, f, s] of [[7, 8, 9, 14, 15, 16, 1], [11, 12, 13, 18, 19, 20, -1]]) {
    const a = j(c), b = j(e), M = j(h), P = t => a.clone().lerp(b, t), Q = t => b.clone().lerp(M, t), dm = M.clone().sub(b).normalize(), mm = t => M.clone().addScaledVector(dm, t), bra = longa ? man : und & 1 ? uc : pe;
    tubo([[P(-.12), .058, .068, CH, c, .6], [P(.1), .08, .087, c], [P(.45), .082, .088, c], [P(.62), longa ? .072 : .094, longa ? .076 : .1, c], [P(.66), longa ? .07 : .094, longa ? .074 : .1, c]], { cor: man }); if (!longa) tubo([[P(.6), .097, .103, c], [P(.68), .098, .104, c]], { cor: det, liso: 1 });
    const g = longa ? 1.25 : 1; tubo([[P(.55), .05 * g, .054 * g, c], [P(.88), .045 * g, .048 * g, c, e, .35], [Q(.08), .046 * g, .049 * g, c, e, .7], [Q(.35), .054 * g, .057 * g, e], [Q(.8), .04 * g, .043 * g, e], [Q(1), .036 * (longa ? 1.2 : 1), .042 * (longa ? 1.2 : 1), e, h, .5]], { cor: bra, h0: .2 }); if (longa) tubo([[Q(.9), .052, .056, e], [Q(1), .05, .054, e, h, .5]], { cor: det, liso: 1 });
    if (L.tattoo && s > 0 && !longa) for (const [t, u] of L.tattoo === 1 ? [[.72, .78]] : [[.7, .74], [.8, .9]]) tubo([[P(t), .0515, .0555, c], [P(u), .05, .054, c]], { cor: TI, liso: 1 }); if (L.tattoo === 2 && s > 0 && !longa) for (const t of [.2, .36, .52, .68]) tubo([[Q(t), .056, .059, e], [Q(t + .06), .055, .058, e]], { cor: TI, liso: 1 });
    if (L.wrist && !longa) tubo([[Q(.8), .046, .05, e], [Q(.97), .044, .049, e]], { cor: ACC[L.wrist % 4], liso: 1 });
    const mc = o.luva || pe, gr = o.luva ? 1.2 : 1; tubo([[mm(-.01), .034 * gr, .04 * gr, h], [mm(.04), .05 * gr, .058 * gr, h], [mm(.095), .05 * gr, .06 * gr, h], [mm(.135), .028 * gr, .036 * gr, h]], { cor: mc, n: 10 }); tubo([[mm(.03).add(V(0, 0, .04)), .018, .018, h], [mm(.075).add(V(-s * .01, 0, .078)), .019, .02, h], [mm(.1).add(V(-s * .015, 0, .085)), .01, .01, h]], { cor: mc, n: 7 });
    const X = j(l), N = j(q), F = j(f), U = t => X.clone().lerp(N, t), W = t => N.clone().lerp(F, t), S2 = (y, z) => V(F.x, y, F.z + z);
    if (saia) tubo([[W(.3), .06, .07, q], [W(.6), .052, .06, q], [W(1), .046, .052, f]], { cor: pe });      // sob o vestido só aparece a canela
    else if (calca) { tubo([[U(0), .07, .095, H, l, .7], [U(.2), .11, .122, l], [U(.6), .098, .104, l], [U(.92), .082, .088, l, q, .3], [W(.08), .08, .086, l, q, .7], [W(.5), .078, .084, q], [W(.95), .08, .09, q, f, .3]], { cor: calca }); }
    else {
      tubo([[U(0), .07, .095, H, l, .7], [U(.2), .112, .122, l], [U(.45), .122, .13, l], [U(.6), .132, .14, l], [U(.63), .132, .14, l]], { cor: cal }); tubo([[U(.57), .133, .141, l], [U(.645), .136, .144, l]], { cor: dCal, liso: 1 });
      tubo([[U(.5), .075, .082, l], [U(.85), .062, .068, l, q, .2], [W(0), .06, .066, l, q, .5], [W(.1), .058, .062, l, q, .85], [W(.26), .064, .074, q], [W(baixo ? .72 : .3), baixo ? .052 : .064, baixo ? .06 : .074, q]], { cor: und & 2 ? uc : pe, h0: .4 });
      tubo(baixo ? [[W(.62), .064, .072, q], [W(.9), .05, .057, q], [W(1), .05, .056, f]] : [[W(.2), .074, .082, q], [W(.36), .08, .092, q], [W(.6), .066, .074, q], [W(.9), .048, .055, q], [W(1), .05, .056, f]], { cor: mei, h0: .1 });
      if (!baixo) tubo([[W(.19), .08, .088, q], [W(.27), .082, .092, q]], { cor: dMei, liso: 1 }); if (L.sock === 2) for (const t of [.44, .8]) tubo([[W(t), t < .5 ? .08 : .058, t < .5 ? .09 : .066, q], [W(t + .06), t < .5 ? .077 : .055, t < .5 ? .086 : .062, q]], { cor: '#fbf3dc', liso: 1 });
    }
    tubo([[S2(.052, -.085), .03, .028, f], [S2(.062, -.06), .05, .056, f], [S2(.066, 0), .054, .062, f], [S2(.056, .08), .058, .05, f], [S2(.048, .15), .058, .04, f], [S2(.042, .2), .04, .029, f], [S2(.04, .218), .012, .012, f]], { cor: o.bota[0], n: 12 }); tubo([[S2(.008, -.08), .04, .01, f], [S2(.008, .06), .06, .01, f], [S2(.008, .195), .042, .01, f]], { cor: o.bota[1], n: 8, liso: 1 });
  }
  const G = m.fim(true), I = m.g.i, r1 = [], r2 = []; for (let i = 0; i < I.length; i += 3) (I[i] >= h0 && I[i] < h1 ? r2 : r1).push(I[i], I[i + 1], I[i + 2]); G.setIndex(r1.concat(r2)); G.addGroup(0, r1.length, 0); G.addGroup(r1.length, r2.length, 1); costura(G); const G2 = G.clone(); G2.clearGroups();
  const e = o.grande ? 1 : .625, tC = tj ? trajeTex(kit, pe, e) : camisaTex(kit.nu ? { nu: pe } : kit, det, o.num, o.nome, corN, o.noName, e), tR = rostoTex(L, ca, pe, o.grande ? .75 : .4); tR.repeat.set(.2, 1);
  const mats = [gravura(new T.MeshBasicMaterial({ map: tC, vertexColors: true, side: T.DoubleSide }), 30), gravura(new T.MeshBasicMaterial({ map: tR, vertexColors: true }), 36)], mL = LINHA(), meshes = [], add = (g, k) => { const x = new T.SkinnedMesh(g, k); x.bindMode = 'detached'; x.bind(o.skel, new T.Matrix4()); x.frustumCulled = false; o.body.add(x); meshes.push(x); }; add(G, mats); add(G2, mL);
  return { meshes, cara(n) { tR.offset.x = n * .2; }, kit(k) { const t = k.traje ? trajeTex(k, pe, e) : camisaTex(k, det, o.num, o.nome, k.num || corN, o.noName, e); mats[0].map.dispose(); mats[0].map = t; }, solta() { G.dispose(); G2.dispose(); mats[0].map.dispose(); tR.dispose(); mats.forEach(x => x.dispose()); mL.dispose(); } };
}

/* ---------- 3. figurantes ---------- */
/* L: [{x, z, y, a (rumo), cor, tipo: 'pe'|'senta'|'camera'|'cruza'|'aponta', calca, chapeu}] -> Mesh com contorno */
function figurantes(L) {
  const m = malha(), r = rnd(31 + L.length); let ini = 0;
  L.forEach((q, i) => {
    const s = q.tipo === 'senta', b = s ? -.42 : 0, pe = PELE[(i * 5 + (q.x * 7 | 0) & 63) % 6], cal = q.calca || ['#2a211b', '#33415c', '#5a4632'][i % 3], cb = ['#33271f', '#5b3417', '#2a211b', '#8a8377'][i % 4], t = (P, c, n) => m.tubo(P.map(p => [V(p[0], p[1] + b, p[2]), p[3], p[4] || p[3], 0]), { cor: c, n: n || 9, liso: c === pe || c === TI });
    t([[0, .88, 0, .15, .12], [0, 1.1, 0, .16, .115], [0, 1.36, 0, .19, .12], [0, 1.46, 0, .1, .08]], q.cor, 12); t([[0, 1.44, 0, .05], [0, 1.54, 0, .05]], pe);
    t([[0, 1.5, .02, .05], [0, 1.55, .01, .1, .11], [0, 1.66, 0, .125, .13], [0, 1.77, 0, .1, .11], [0, 1.82, 0, .03]], pe, 12); t([[0, 1.67, .12, .015], [0, 1.625, .14, .025]], pe, 6); for (const e of [-1, 1]) t([[e * .045, 1.665, .112, .014], [e * .045, 1.69, .112, .014]], TI, 6); t([[-.035, 1.585, .115, .009], [.035, 1.585, .115, .009]], TI, 5);
    if (q.chapeu || r() < .3) { const c = q.chapeu || [q.cor, '#f2b21b', '#d3321f'][i % 3]; t([[0, 1.735, .01, .2, .21], [0, 1.755, .01, .2, .21]], c, 14); t([[0, 1.75, 0, .125, .13], [0, 1.86, 0, .1, .11]], c, 12); } else t([[0, 1.68, -.05, .13, .09], [0, 1.75, -.02, .135, .13], [0, 1.83, -.01, .06, .07]], cb, 12);
    for (const e of [-1, 1]) {
      if (s) { t([[e * .09, .9, 0, .085], [e * .1, .9, .42, .07]], cal); t([[e * .1, .92, .42, .065], [e * .1, .5, .44, .055]], cal); t([[e * .1, .46, .38, .045], [e * .1, .46, .56, .04]], TI); t([[e * .2, 1.38, 0, .06], [e * .24, 1.12, .08, .05]], q.cor); t([[e * .24, 1.12, .08, .042], [e * .12, 1.0, .32, .036]], q.cor); t([[e * .12, 1.0, .32, .04], [e * .1, .98, .4, .04]], pe); }
      else { t([[e * .085, .9, 0, .09], [e * .09, .5, 0, .07], [e * .095, .08, 0, .055]], cal); t([[e * .1, .04, -.05, .05], [e * .11, .04, .16, .045]], TI);
        const k = q.tipo, B = k === 'camera' ? [[e * .24, 1.2, .1], [e * .11, 1.5, .24]] : k === 'cruza' ? [[e * .25, 1.16, .06], [-e * .08, 1.2, .2]] : k === 'aponta' && e > 0 ? [[.32, 1.36, .22], [.4, 1.46, .5]] : [[e * .25, 1.13, -.01], [e * .24, .9, .08]];
        t([[e * .19, 1.39, 0, .06], [...B[0], .05]], q.cor); t([[...B[0], .045], [...B[1], .038]], q.cor); t([[...B[1], .042], [B[1][0], B[1][1] - .05, B[1][2] + .04, .035]], pe); }
    }
    if (q.tipo === 'camera') { t([[.02, 1.6, .1, .075, .08], [.02, 1.6, .36, .075, .08]], '#3a3129', 8); t([[.02, 1.6, .36, .05], [.02, 1.6, .47, .06]], TI, 10); }
    const c = Math.cos(q.a), n = Math.sin(q.a), P = m.g.p; for (; ini < P.length; ini += 3) { const x = P[ini], z = P[ini + 2]; P[ini] = q.x + x * c + z * n; P[ini + 1] += q.y || 0; P[ini + 2] = q.z - x * n + z * c; }
  });
  const G = m.fim(false); G.setIndex(m.g.i); costura(G); const M = new T.Mesh(G, gravura(new T.MeshBasicMaterial({ vertexColors: true }), 26)), l = new T.Mesh(G, LINHA()); M.add(l); M.solta = () => { G.dispose(); M.material.dispose(); l.material.dispose(); }; return M;
}
return { TI, PAPEL, PELE, C, rnd, lum, tela, sobe, SAUDE, espera: () => new Set(FILA), cria, figurantes };
})();
