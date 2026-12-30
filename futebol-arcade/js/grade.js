/* Grade — correção de cor da imagem 3D (partida, cenas e prévia do menu).
 * Curva de tom própria: meio-tom reto (a cor do uniforme não muda), pé curto com contraste e ombro longo nos brilhos.
 * Sem a etapa de imagem (js/imagem.js) roda dentro do material, sem passe extra; com ela, a mesma curva roda na composição.
 * Uso: Grade.apply(renderer, 'dia'|'tarde'|'noite'|'estudio') depois de criar o renderer.
 * Um cenário novo que use Stadium3D já sai corrigido; cenário próprio chama Grade.apply e Grade.lights. */
window.Grade = (() => {
'use strict';
const T = window.THREE;
const CURVA = `vec3 curvaTom(vec3 x){                // por canal: pé, reta e ombro
  const float m=.20,a=1.06,l=.34,c=1.22; float l0=(1.-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a/(1.-S1);
  vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(S0),x),w1=1.-w0-w2;
  return m*pow(max(x,0.)/m,vec3(c))*w0+(m+a*(x-m))*w1+(1.-(1.-S1)*exp(-C2*(x-S0)))*w2; }
vec3 gradeTom(vec3 c){
  c=max(c,0.); vec3 f=curvaTom(c); float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-5);
  vec3 h=c*(curvaTom(vec3(l)).x/l);                     // preserva o matiz; só o brilho forte abre para o branco
  return clamp(mix(f,min(h,vec3(1.)),.45*(1.-smoothstep(.5,1.6,l))),0.,1.); }`;
const CURVE = CURVA + ` vec3 CustomToneMapping(vec3 c){ return gradeTom(c*toneMappingExposure); }`;
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', CURVE);
const EXP = { dia: .72, tarde: .90, noite: .72, estudio: .74 };
const lin = c => new T.Color(c).convertSRGBToLinear();
function apply(renderer, look) {
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.CustomToneMapping;
  renderer.toneMappingExposure = EXP[look] || (typeof look === 'number' ? look : 1);
}
/* luz de estúdio de três pontos: principal quente, preenchimento neutro e contraluz fria */
function lights(target) {
  const add = (c, i, x, y, z) => { const d = new T.DirectionalLight(lin(c), i); d.position.set(x, y, z); target.add(d); return d; };
  const h = new T.HemisphereLight(lin('#eef4ff'), lin('#6d7a5c'), .55); target.add(h);
  return [h, add('#fff7ee', 2.1, 2.4, 3.4, 3.2), add('#eef3ff', .45, -3.2, 1.4, 2.8), add('#dbe8ff', 1.5, -2.6, 3, -3)];
}
return { apply, lights, EXP, CURVA };
})();

/* Memória: o renderer do Three.js fica preso (com canvas e texturas) pelos ouvintes 'dispose' que pôs em malhas e texturas
 * compartilhadas entre partidas. Aqui cada renderer anota os seus e os retira ao ser descartado. */
(() => {
  const T = window.THREE, Base = T.WebGLRenderer, P = T.EventDispatcher.prototype, add = P.addEventListener, rem = P.removeEventListener; let atual = null;
  P.addEventListener = function (tipo, fn) { if (tipo === 'dispose' && atual) { let s = atual.get(fn); if (!s) atual.set(fn, s = new Set()); s.add(this); fn._de = atual; } return add.call(this, tipo, fn); };
  P.removeEventListener = function (tipo, fn) { if (tipo === 'dispose' && fn && fn._de) { const s = fn._de.get(fn); if (s) s.delete(this); } return rem.call(this, tipo, fn); };
  T.WebGLRenderer = function (o) {
    const r = new Base(o), meus = new Map(), fim = r.dispose;
    for (const k of ['render', 'compile', 'initTexture', 'setRenderTarget', 'copyTextureToTexture']) { const f = r[k]; if (f) r[k] = function () { const antes = atual; atual = meus; try { return f.apply(r, arguments); } finally { atual = antes; } }; }
    // chama os ouvintes como se cada peça fosse descartada, só para este renderer: libera também os buffers na placa
    r.dispose = function () { for (const [fn, s] of meus) for (const x of [...s]) { const extra = [];   // o Three.js esquece os buffers dos morphs (rostos): entram como atributos só para saírem junto
        if (x.morphAttributes && x.attributes) for (const k in x.morphAttributes) x.morphAttributes[k].forEach((m, i) => { const n = '_m' + k + i; x.attributes[n] = m; extra.push(n); });
        try { fn.call(x, { type: 'dispose', target: x }); } catch (e) { console.warn(e); }
        for (const n of extra) delete x.attributes[n]; rem.call(x, 'dispose', fn); } meus.clear(); fim.call(r); };
    return r;
  };
  T.WebGLRenderer.prototype = Base.prototype;
})();
