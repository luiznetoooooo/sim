/* Imagem — etapa final da imagem 3D: alvo HDR com MSAA, brilho dos refletores, oclusão, foco de câmera e composição;
 * sombras projetadas dos jogadores, materiais (pele, cabelo, pano), escolha de nível e resolução dinâmica.
 * Uso: const im = Imagem.create(renderer, {look, quality, scene, camera}); a cada quadro im.render(scene, camera).
 * Na qualidade baixa, ou sem WebGL2/meia precisão, im.render desenha direto na tela com a mesma curva de tom. */
window.Imagem = (() => {
'use strict';
const T = window.THREE, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* px: teto de pixels do alvo; ms: amostras; ao: amostras de oclusão; cena: foco e rastro de câmera em cenas */
const NIVEL = {
  baixa: { px: 1.1e6, tela: 1 },
  media: { px: 1.7e6, tela: 1.5, hdr: 1, ms: 4, bloom: 3 },
  alta:  { px: 2.6e6, tela: 2, hdr: 1, ms: 4, bloom: 4, ao: 7, cena: 1 },
  ultra: { px: 3.4e6, tela: 2, hdr: 1, ms: 4, bloom: 4, ao: 12, cena: 1 }
};
// cor por horário: [sombra, luz] multiplicam, sat, contraste, brilho dos refletores, vinheta
const COR = {
  dia:     { s: [.97, 1.0, 1.05], l: [1.03, 1.01, .97], sat: 1.06, bloom: .035, vin: .10 },
  tarde:   { s: [.96, .99, 1.07], l: [1.06, 1.0, .92], sat: 1.07, bloom: .055, vin: .14 },
  noite:   { s: [.95, .99, 1.07], l: [1.02, 1.0, 1.0], sat: 1.04, bloom: .085, vin: .30 },
  estudio: { s: [1, 1, 1.02], l: [1.02, 1, .98], sat: 1.03, bloom: .03, vin: .12 }
};
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const LUMA = 'float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}\n';
const LINZ = 'uniform vec2 nf; float linZ(float d){ return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); }\n';

let tri = null;
function passe(fs, uniforms, defines, extra) {
  return new T.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: fs, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false }, extra));
}
let sup = null;
function suporta(gl, renderer) { return !!(renderer.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))); }
/* teste único, num contexto descartado: decide se a tela precisa de MSAA próprio */
function hdrOk() {
  if (sup !== null) return sup;
  try { const g = document.createElement('canvas').getContext('webgl2'); sup = !!(g && (g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'))); const e = g && g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (e) { sup = false; }
  return sup;
}

/* ---------- Nível automático e resolução dinâmica ---------- */
const CHAVE = 'imagem-nivel'; let medido = null;
function guarda(n) { medido = n; try { localStorage.setItem(CHAVE, n); } catch (e) { /* sem armazenamento */ } }
/* mede um passe pesado num contexto descartado (~0,1 s); a resposta fica guardada */
function mede() {
  if (medido) return medido; try { const g = localStorage.getItem(CHAVE); if (NIVEL[g]) return (medido = g); } catch (e) { /* segue */ }
  let n = 'media'; try {
    const c = document.createElement('canvas'); c.width = c.height = 512; const R = new T.WebGLRenderer({ canvas: c, powerPreference: 'high-performance' }), gl = R.getContext(), q = new T.Mesh(new T.PlaneGeometry(2, 2), passe('varying vec2 u; uniform float s; void main(){ vec3 p=vec3(u*3.,s); for(int i=0;i<48;i++) p=abs(p)/dot(p,p)-vec3(.7,.6,.5); gl_FragColor=vec4(p,1.); }', { s: { value: 0 } })), S = new T.Scene(), C = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), b = new Uint8Array(4), t = new T.WebGLRenderTarget(1024, 1024); q.frustumCulled = false; S.add(q);
    const vai = k => { R.setRenderTarget(t); const t0 = performance.now(); for (let i = 0; i < k; i++) { q.material.uniforms.s.value = i * .1; R.render(S, C); } R.readRenderTargetPixels(t, 0, 0, 1, 1, b); return performance.now() - t0; };
    vai(1); let ms = vai(1); if (ms < 60) ms = vai(8) / 8; const hw = navigator.hardwareConcurrency || 4;
    n = ms > 45 || !hdrOk() ? 'baixa' : ms > 7 || hw < 4 ? 'media' : 'alta'; medida.ms = ms;            // ultra só por escolha
    t.dispose(); q.geometry.dispose(); q.material.dispose(); R.dispose(); R.forceContextLoss(); void gl;
  } catch (e) { console.warn(e); }
  guarda(n); return n;
}
const medida = { ms: 0 };
const nivel = q => NIVEL[q] ? q : mede();

/* Resolução dinâmica: escala do alvo por degraus, com histerese; se baixar não ajuda, o gargalo é outro e a escala volta. */
function dinamica(im, o) {
  const D = [1, .88, .77, .67, .58, .5], S = { i: 0, ema: 16.7, lento: 0, folga: 0, corte: 0, espera: 0, antes: 0, veto: 12, vt: 0, ms: 0 }; Object.defineProperty(S, 'esc', { get: () => D[S.i] });
  return Object.assign(S, {
    passo(ms, dt) {
      if (ms > 250) return; S.ms = ms; S.ema += (ms - S.ema) * .06; S.vt -= dt; if (S.espera > 0) { S.espera -= dt; if (S.espera <= 0 && S.antes) { if (S.ema > S.antes * .95 && S.ema < 40) { S.i = Math.max(0, S.i - 1); S.vt = 20; o.escala(D[S.i]); } S.antes = 0; } return; }
      S.lento = S.ema > 20.5 ? S.lento + dt : 0; S.folga = S.ema < 17.6 ? S.folga + dt : 0;
      if (S.lento > 1.2 && S.vt <= 0) {
        S.lento = 0; const fim = S.ema > 34 ? D.length - 1 : 3;                       // acima de 30 quadros, para em 0,67 e corta efeito
        if (S.i < fim) { S.antes = S.ema; S.i++; S.espera = 1.2; S.veto = Math.min(120, S.veto * 1.6); o.escala(D[S.i]); }
        else if (S.corte < 3) { S.corte++; S.espera = 1.5; o.corta(S.corte); if (S.corte === 3 && o.rebaixa) o.rebaixa(); }
        else S.vt = 10;
      } else if (S.folga > S.veto && S.i > 0) { S.folga = 0; S.i--; S.espera = 1; S.antes = 0; o.escala(D[S.i]); }
    }
  });
}
/* cordel: sem luz, sombra projetada nem etapa de imagem; o traço já vem no material (js/cordel.js) */
const nada = () => {};
function criaCordel(R) { return { hdr: false, render: (s, c) => R.render(s, c), dof: nada, rastro: nada, corte: nada, ajusta: nada, limita: nada, escala: nada, dispose: nada, aquece: (s, c) => R.compile(s, c) }; }
return { create: criaCordel, NIVEL, hdrOk: () => false, sombras: () => null, estudio: () => ({ dispose: nada }), ceu: nada, nivel, mede, medida, guarda, dinamica };
})();
