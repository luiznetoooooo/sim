/* Grade — correção de cor da imagem 3D (partida, cenas e prévia do menu).
 * Curva de tom própria no lugar da ACES: preserva o matiz (camisa azul continua azul), dá contraste de transmissão
 * de TV e só comprime os brilhos. Roda dentro do material: sem passe extra e sem custo por quadro.
 * Uso: Grade.apply(renderer, 'dia'|'tarde'|'noite'|'estudio') depois de criar o renderer.
 * Um cenário novo que use Stadium3D já sai corrigido; cenário próprio chama Grade.apply e Grade.lights. */
window.Grade = (() => {
'use strict';
const T = window.THREE;
const CURVE = `vec3 CustomToneMapping(vec3 c){
  c=max(c*toneMappingExposure,0.);
  float l=dot(c,vec3(.2126,.7152,.0722));
  // contraste em torno do cinza médio, aplicado na luminância para não girar a cor
  float k=l>1e-5?pow(l/.18,.24):1.; c*=mix(1.,k,smoothstep(.0,.02,l)*(1.-smoothstep(.45,1.2,l)));
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.10); c=max(c,0.);
  // ombro: acima de .62 comprime o pico e abre o brilho para o branco
  float p=max(c.r,max(c.g,c.b)); const float s=.62;
  if(p>s){float d=1.-s,n=1.-d*d/(p+d-s); c*=n/p; float g=1.-1./(.13*(p-n)+1.); c=mix(c,vec3(n),g);}
  return clamp(c,0.,1.);
}`;
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', CURVE);
const EXP = { dia: .68, tarde: .70, noite: .74, estudio: .80 };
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
return { apply, lights, EXP };
})();
