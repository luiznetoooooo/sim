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

function create(R, o) {
  const N = NIVEL[o.quality] || NIVEL.media, look = COR[o.look] ? o.look : 'dia', cor = COR[look], gl = R.getContext();
  const hdr = !!N.hdr && suporta(gl, R), st = { esc: 1, ao: N.ao || 0, foco: 0, forca: 0, rastro: 0, ms: N.ms || 0, w: 0, h: 0 };
  let alvo = null, half = null, dof = null, bl = [], mats = null, quad = null, cam = null, qs = null, pvp = new T.Matrix4(), pvpOk = false;
  const sz = new T.Vector2(), nf = { value: new T.Vector2(.3, 700) }, inv = new T.Matrix4(), tmp = new T.Matrix4();
  const rt = (w, h, x) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }, x));

  function monta() {
    solta(); R.getDrawingBufferSize(sz); if (!hdr) return;
    const k = Math.min(1, Math.sqrt(N.px / (sz.x * sz.y))) * st.esc, w = Math.round(sz.x * k), h = Math.round(sz.y * k); st.w = w; st.h = h;
    alvo = rt(w, h, { depthBuffer: true, samples: st.ms }); alvo.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    let bw = w >> 2, bh = h >> 2; for (let i = 0; i < N.bloom; i++) { bl.push(rt(bw, bh)); bw >>= 1; bh >>= 1; }
    if (N.ao) half = rt(w >> 1, h >> 1, { type: T.UnsignedByteType });
  }
  function solta() { for (const t of [alvo, half, dof, ...bl]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } alvo = half = dof = null; bl = []; }
  function prepara() {
    if (!tri) { tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); }
    qs = new T.Scene(); quad = new T.Mesh(tri, null); quad.frustumCulled = false; qs.add(quad); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const px = () => ({ value: new T.Vector2() });
    mats = {
      desce: passe(LUMA + `uniform sampler2D t; uniform vec2 p; uniform float lim; varying vec2 u;
        void main(){ vec3 a=texture2D(t,u+p*vec2(-1.,-1.)).rgb,b=texture2D(t,u+p*vec2(1.,-1.)).rgb,c=texture2D(t,u+p*vec2(-1.,1.)).rgb,d=texture2D(t,u+p).rgb;
          vec4 w=1./(1.+vec4(lu(a),lu(b),lu(c),lu(d))); vec3 r=(a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1.));   // peso contra vagalume
          if(lim>0.){ float l=lu(r); r*=min(1.,6./max(l,1e-4))*smoothstep(lim,lim*2.2,l); } gl_FragColor=vec4(min(r,vec3(12.)),1.); }`, { t: { value: null }, p: px(), lim: { value: 0 } }),
      sobe: passe(`uniform sampler2D t; uniform vec2 p; varying vec2 u;
        void main(){ vec3 r=texture2D(t,u).rgb*2.; r+=texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb; gl_FragColor=vec4(r/6.,1.); }`, { t: { value: null }, p: px() }, null, { blending: T.AdditiveBlending, transparent: true }),
      // a coordenada é presa ao centro do pixel: na divisa, cada aparelho arredonda para um lado e o gramado listra
      // oclusão em meia resolução: espiral no espaço da câmera, normal tirada da profundidade
      ao: passe(LINZ + `uniform sampler2D z; uniform vec2 p,f; varying vec2 u;
        vec3 pos(vec2 q){ q=(floor(q/p+.25)+.5)*p; float d=linZ(texture2D(z,q).x); return vec3((q*2.-1.)*f*d,-d); }
        void main(){ vec3 c=pos(u); float D=-c.z; if(D>60.){ gl_FragColor=vec4(1.); return; }
          vec3 r1=pos(u+vec2(p.x,0.))-c,r2=c-pos(u-vec2(p.x,0.)),t1=pos(u+vec2(0.,p.y))-c,t2=c-pos(u-vec2(0.,p.y));
          vec3 n=cross(abs(r1.z)<abs(r2.z)?r1:r2,abs(t1.z)<abs(t2.z)?t1:t2); n/=max(length(n),1e-9);
          float a=0.,rot=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),R=clamp(.32+D*.012,.32,.7);
          for(int i=0;i<AO_N;i++){ float k=(float(i)+.6)/float(AO_N),w=rot+float(i)*2.39996; vec2 q=u+vec2(cos(w),sin(w))*k*R/(f*D)*.5;
            vec3 v=pos(q)-c; float l=length(v); a+=max(0.,dot(v/max(l,1e-4),n)-.12-.002*D)*(1.-smoothstep(R*.5,R*1.4,l)); }
          a=1.-clamp(a*2.1/float(AO_N),0.,.85); gl_FragColor=vec4(mix(a,1.,smoothstep(30.,60.,D)),fract(D),0.,1.); }`, { z: { value: null }, p: px(), f: px(), nf }, { AO_N: N.ao || 1 }),
      dof: passe(LINZ + `uniform sampler2D t,z; uniform vec2 p; uniform vec3 c; varying vec2 u;
        float cc(vec2 q){ float d=linZ(texture2D(z,q).x); return clamp(c.y*(1./c.x-1./d),-c.z*.6,c.z); }
        void main(){ float k0=cc(u); vec3 s=texture2D(t,u).rgb; s=min(s,vec3(8.)); float w=1.,R=abs(k0),rot=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          if(R>.6) for(int i=0;i<24;i++){ float r=sqrt((float(i)+.5)/24.),a=rot+float(i)*2.39996; vec2 q=u+vec2(cos(a),sin(a))*r*R*p; float k=cc(q),g=k0>0.?smoothstep(.3,1.6,k):1.; s+=min(texture2D(t,q).rgb,vec3(8.))*g; w+=g; }
          gl_FragColor=vec4(s/w,1.); }`, { t: { value: null }, z: { value: null }, p: px(), c: { value: new T.Vector3(1, 0, 1) }, nf }),
      final: passe(LUMA + LINZ + window.Grade.CURVA + `
        uniform sampler2D t,b,oc,df,z; uniform vec2 p,po; uniform float ex,kb,sat,vin,nit,as,tm; uniform vec3 cs,cl,fc; uniform mat4 rp; uniform float ras; varying vec2 u;
        void main(){ vec2 q=u; vec3 c=texture2D(t,q).rgb;
          vec3 n1=texture2D(t,q+vec2(0.,p.y)).rgb,n2=texture2D(t,q-vec2(0.,p.y)).rgb,n3=texture2D(t,q+vec2(p.x,0.)).rgb,n4=texture2D(t,q-vec2(p.x,0.)).rgb;
          vec3 mn=min(c,min(min(n1,n2),min(n3,n4))),mx=max(c,max(max(n1,n2),max(n3,n4)));
          c=clamp(c+(c*4.-n1-n2-n3-n4)*nit,mn*.75,mx*1.18);
          #ifdef FUNDO
            float D=linZ(texture2D(z,q).x);
          #endif
          #ifdef RASTRO
            vec4 pv=rp*vec4(q*2.-1.,texture2D(z,q).x*2.-1.,1.); vec2 ve=(q-(pv.xy/pv.w*.5+.5))*ras*smoothstep(1.2,4.,abs(D-fc.x)); float vl=length(ve/p); if(vl>1.&&D<400.){ ve*=min(1.,16./vl); vec3 s=c; for(int i=1;i<6;i++) s+=texture2D(t,q-ve*(float(i)/5.-.5)).rgb; c=s/6.; }
          #endif
          #ifdef FOCO
            float k=abs(clamp(fc.y*(1./fc.x-1./D),-fc.z,fc.z)); vec2 e=po*1.1; vec3 d=(texture2D(df,q+e*vec2(-.5,-1.)).rgb+texture2D(df,q+e*vec2(1.,-.5)).rgb+texture2D(df,q+e*vec2(.5,1.)).rgb+texture2D(df,q+e*vec2(-1.,.5)).rgb)*.25; c=mix(c,d,smoothstep(.7,2.2,k));
          #endif
          #ifdef OCL
            float a=0.,w=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-.5:.5,(i==0||i==2)?-.5:.5)*1.5; vec4 s=texture2D(oc,q+o*po); float g=exp(-abs(s.y-fract(D))*18.)+.02; a+=s.x*g; w+=g; } a/=w; c*=mix(vec3(a),vec3(1.),.35*smoothstep(.2,1.2,lu(c)));
          #endif
          c+=texture2D(b,q).rgb*kb; c*=ex; vec2 v=q-.5; c*=1.-vin*smoothstep(.12,.62,dot(v,v)*1.35);
          c=gradeTom(c); float l=lu(c); c=mix(vec3(l),c,sat); c*=mix(cs,cl,smoothstep(.04,.6,l)); c=clamp(c,0.,1.);
          c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
          c+=(fract(52.9829*fract(dot(gl_FragCoord.xy+tm,vec2(.06711,.00584))))-.5)/255.; gl_FragColor=vec4(c,1.); }`,
        { t: { value: null }, b: { value: null }, oc: { value: null }, df: { value: null }, z: { value: null }, p: px(), po: px(), nf, ex: { value: 1 }, kb: { value: 0 }, sat: { value: cor.sat }, vin: { value: cor.vin }, nit: { value: .1 }, as: { value: 1 }, tm: { value: 0 }, cs: { value: new T.Vector3(...cor.s) }, cl: { value: new T.Vector3(...cor.l) }, fc: { value: new T.Vector3(1, 0, 1) }, rp: { value: new T.Matrix4() }, ras: { value: 0 } })
    };
  }
  function faz(m, t) { quad.material = m; R.setRenderTarget(t); R.render(qs, cam); }
  function def(m, k, on) { if (!!m.defines[k] !== !!on) { if (on) m.defines[k] = 1; else delete m.defines[k]; m.needsUpdate = true; } }

  if (hdr) prepara();
  let frame = 0; const EX = window.Grade.EXP;
  const api = {
    hdr, st, nivel: o.quality, look,
    ajusta() { monta(); },                                      // chamar ao mudar o tamanho da tela
    escala(e) { if (Math.abs(e - st.esc) < .01) return; st.esc = e; if (hdr) monta(); },
    limita(n) { if (n >= 1) st.ao = 0; if (n >= 2 && st.ms > 2) { st.ms = 2; if (hdr) monta(); } },   // corta efeitos sem trocar de nível
    /* foco: distância do assunto (m) e abertura; 0 desliga. Só nas qualidades com `cena`. */
    dof(d, f) { st.foco = d || 0; st.forca = N.cena ? f || 0 : 0; },
    rastro(k) { st.rastro = N.cena ? k : 0; }, corte() { pvpOk = false; },
    /* desenha a cena no alvo ou na tela; usado também para aquecer os shaders */
    render(scene, camera) {
      if (!hdr) { R.setRenderTarget(null); R.render(scene, camera); return; }
      R.getDrawingBufferSize(tmp.sz || (tmp.sz = new T.Vector2())); if (!alvo || tmp.sz.x !== sz.x || tmp.sz.y !== sz.y) monta();
      const tm0 = R.toneMapping, ac = R.autoClear, foco = st.forca > 0 && st.foco > 0, ras = st.rastro > 0 && pvpOk, prof = foco || ras || st.ao > 0;
      R.toneMapping = T.NoToneMapping; R.properties.get(alvo).__ignoreDepthValues = !prof;      // sem uso da profundidade, não paga a cópia
      R.setRenderTarget(alvo); R.render(scene, camera);
      const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.autoClear = false;
      nf.value.set(camera.near, camera.far); const m = mats, F = m.final.uniforms, w = alvo.width, h = alvo.height;
      if (st.ao > 0) { const a = m.ao.uniforms, th = Math.tan(camera.fov * Math.PI / 360); a.z.value = alvo.depthTexture; a.p.value.set(1 / w, 1 / h); a.f.value.set(th * camera.aspect, th); faz(m.ao, half); }
      for (let i = 0; i < bl.length; i++) { const s = i ? bl[i - 1] : alvo; m.desce.uniforms.t.value = s.texture; m.desce.uniforms.p.value.set((i ? .5 : 1) / s.width, (i ? .5 : 1) / s.height); m.desce.uniforms.lim.value = i ? 0 : 1.15 / (EX[look] || 1); faz(m.desce, bl[i]); }
      for (let i = bl.length - 1; i > 0; i--) { m.sobe.uniforms.t.value = bl[i].texture; m.sobe.uniforms.p.value.set(1 / bl[i].width, 1 / bl[i].height); faz(m.sobe, bl[i - 1]); }
      if (foco) {                                                // círculo de confusão em pixels: abertura de 2 cm, como uma teleobjetiva
        const fp = h / 2 / Math.tan(camera.fov * Math.PI / 360), c = m.dof.uniforms; if (!dof) dof = rt(w >> 1, h >> 1); F.fc.value.set(st.foco, .02 * st.forca * fp * .5, h * .016);
        c.t.value = alvo.texture; c.z.value = alvo.depthTexture; c.c.value.copy(F.fc.value); c.p.value.set(1 / w, 1 / h); faz(m.dof, dof); F.df.value = dof.texture;
      } else F.fc.value.x = st.foco || 1e3;
      tmp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (ras) { inv.copy(tmp).invert(); F.rp.value.multiplyMatrices(pvp, inv); F.ras.value = st.rastro; } pvp.copy(tmp); pvpOk = true;
      def(m.final, 'FOCO', foco); def(m.final, 'RASTRO', ras); def(m.final, 'OCL', st.ao > 0); def(m.final, 'FUNDO', prof);
      F.t.value = alvo.texture; F.z.value = alvo.depthTexture; F.b.value = bl[0].texture; F.oc.value = half && half.texture; F.p.value.set(1 / w, 1 / h); F.po.value.set(2 / w, 2 / h);
      F.ex.value = R.toneMappingExposure; F.kb.value = cor.bloom; F.nit.value = w < sz.x * .8 ? .16 : .10; F.tm.value = (frame = (frame + 1) % 64) * 5.6;
      faz(m.final, null); R.shadowMap.autoUpdate = sh; R.autoClear = ac; R.toneMapping = tm0;
    },
    /* compila os materiais e as variações da composição, sem mostrar */
    aquece(scene, camera) {
      if (!hdr) { R.compile(scene, camera); return; } if (!alvo) monta();
      const t0 = R.toneMapping, d = [st.foco, st.forca, st.rastro]; R.toneMapping = T.NoToneMapping; R.setRenderTarget(alvo); R.compile(scene, camera); R.setRenderTarget(null); R.toneMapping = t0;
      if (N.cena) { api.dof(5, 1); api.rastro(.3); pvpOk = true; api.render(scene, camera); } api.dof(0, 0); api.rastro(0); api.render(scene, camera); [st.foco, st.forca, st.rastro] = d; pvpOk = false;
    },
    passes: () => hdr ? 1 + (st.ao ? 1 : 0) + bl.length * 2 - 1 + (st.forca > 0 && st.foco > 0 ? 1 : 0) + 1 : 1,
    mb() { if (!hdr) return 0; const p = alvo.width * alvo.height; let b = p * (8 + 4) + (st.ms ? p * st.ms * 12 : 0); for (const t of [...bl, dof]) if (t) b += t.width * t.height * 8; if (half) b += half.width * half.height * 4; return Math.round(b / 1048576); },
    dispose() { solta(); if (mats) for (const k in mats) mats[k].dispose(); mats = null; }
  };
  return api;
}

/* ---------- Sombras projetadas: cápsulas do corpo no gramado, uma chamada de desenho para todos ----------
 * À noite, quatro por jogador (torres de luz); de dia, sem mapa de sombra, a do sol. Sempre: contato nos pés. */
const JT = [0, 3, 5, 15, 19, 16, 20, 9, 13];                      // quadril, peito, cabeça, joelhos, pés, mãos
function sombras(scene) {
  const L = scene.userData.luz; if (!L) return null;
  const luz = L.mapa && L.look !== 'noite' ? [] : L.sombras, MAX = 34 * (luz.length + 1), g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const at = ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map(n => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }), al = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); al.setUsage(T.DynamicDrawUsage); g.setAttribute('aL', al);
  g.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    // a0: quadril+cabeça.x, a1: cabeça.yz+peito.xy ... empacotado: 9 pontos em 7 vec4 (27 números) + escala do raio
    vertexShader: `attribute vec4 a0,a1,a2,a3,a4,a5,a6,aL; varying vec2 w; varying vec4 v0,v1,v2,v3,v4; varying vec4 h0,h1; varying vec3 k;
      vec2 pj(vec3 q){ return aL.y>5.?q.xz:q.xz-aL.xz/aL.y*max(q.y,0.); }
      void main(){ vec3 P[9]; P[0]=a0.xyz; P[1]=vec3(a0.w,a1.xy); P[2]=vec3(a1.zw,a2.x); P[3]=a2.yzw; P[4]=a3.xyz; P[5]=vec3(a3.w,a4.xy); P[6]=vec3(a4.zw,a5.x); P[7]=a5.yzw; P[8]=a6.xyz;
        vec2 dir=aL.y>5.?vec2(1.,0.):normalize(aL.xz),pe=vec2(-dir.y,dir.x),lo=vec2(1e5),hi=vec2(-1e5);
        vec2 q[9]; for(int i=0;i<9;i++){ q[i]=pj(P[i]); if(aL.y>5.&&i<5) continue; vec2 s=vec2(dot(q[i],dir),dot(q[i],pe)); lo=min(lo,s); hi=max(hi,s); }
        float m=(aL.y>5.?.42:.34)*mix(.4,1.,step(.5,a6.w)); lo-=m; hi+=m; vec2 s=mix(lo,hi,position.xz*.5+.5); w=dir*s.x+pe*s.y;
        vec2 o=w; v0=vec4(q[0]-o,q[1]-o); v1=vec4(q[2]-o,q[3]-o); v2=vec4(q[4]-o,q[5]-o); v3=vec4(q[6]-o,q[7]-o); v4=vec4(q[8]-o,0.,0.);
        h0=vec4(P[0].y,P[1].y,P[2].y,P[3].y); h1=vec4(P[4].y,P[5].y,P[6].y,.5*(P[7].y+P[8].y)); k=vec3(aL.w,aL.y,a6.w); gl_Position=projectionMatrix*viewMatrix*vec4(w.x,.018,w.y,1.); }`,
    fragmentShader: `varying vec2 w; varying vec4 v0,v1,v2,v3,v4,h0,h1; varying vec3 k;
      float cap(vec2 a,vec2 b,float ra,float rb,float ha,float hb){ vec2 d=b-a; float t=clamp(-dot(a,d)/max(dot(d,d),1e-5),0.,1.),s=.012+.045*mix(ha,hb,t); return 1.-smoothstep(-s,s,length(a+d*t)-mix(ra,rb,t)); }
      void main(){ float a; if(k.y>5.){                      // contato: pés perto do chão, mais uma mancha larga e fraca
          float f=exp(-dot(v2.zw,v2.zw)*60.)*exp(-max(h1.y-.07,0.)*9.),g=exp(-dot(v3.xy,v3.xy)*60.)*exp(-max(h1.z-.07,0.)*9.); vec2 c=(v2.zw+v3.xy)*.5; a=1.-(1.-.62*f)*(1.-.62*g)*(1.-.22*exp(-dot(c,c)*7.)); if(k.z<.5) a=.8*exp(-dot(v0.xy,v0.xy)*90.)*exp(-h0.x*3.); }
        else if(k.z<.5) a=cap(v0.xy,v0.xy,.105,.105,h0.x,h0.x);
        else { a=cap(v0.xy,v0.zw,.135,.175,h0.x,h0.y); a=max(a,cap(v0.zw,v1.xy,.10,.10,h0.y,h0.z)); a=max(a,cap(v0.xy,v1.zw,.115,.07,h0.x,h0.w)); a=max(a,cap(v0.xy,v2.xy,.115,.07,h0.x,h1.x));
          a=max(a,cap(v1.zw,v2.zw,.07,.05,h0.w,h1.y)); a=max(a,cap(v2.xy,v3.xy,.07,.05,h1.x,h1.z)); a=max(a,cap(v0.zw,v3.zw,.10,.035,h0.y,h1.w)); a=max(a,cap(v0.zw,v4.xy,.10,.035,h0.y,h1.w)); }
        a*=k.x; if(a<.004) discard; gl_FragColor=vec4(0.,.004,.012,a); }` });
  const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'sombras'; scene.add(mesh);
  const v = new T.Vector3(), buf = new Float32Array(28); let n = 0;
  function poe(sol) { for (let i = 0; i <= luz.length; i++) { if (n >= MAX) return; const o = n * 4; for (let j = 0; j < 7; j++) for (let c = 0; c < 4; c++) at[j].array[o + c] = buf[j * 4 + c]; const l = luz[i]; if (l) { if (sol < .05) continue; al.array[o] = l[0]; al.array[o + 1] = l[1]; al.array[o + 2] = l[2]; al.array[o + 3] = l[3] * sol; } else { al.array[o] = 0; al.array[o + 1] = 9; al.array[o + 2] = 0; al.array[o + 3] = 1; } n++; } }
  return {
    mesh,
    update(bola) {
      n = 0; const dia = L.look !== 'noite';
      for (const p of window.Players3D.vivos) {
        let r = p.root; if (!r.visible) continue; while (r.parent) r = r.parent; if (r !== scene) continue; p.sombra(false);
        for (let i = 0; i < 9; i++) { p.joint(JT[i], v); buf[i * 3] = v.x; buf[i * 3 + 1] = v.y; buf[i * 3 + 2] = v.z; } buf[27] = 1; poe(dia && luz.length ? L.solEm(p.root.position.x, p.root.position.z) : 1);
      }
      if (bola) { const b = bola.position; for (let i = 0; i < 9; i++) { buf[i * 3] = b.x; buf[i * 3 + 1] = Math.max(0, b.y - .06); buf[i * 3 + 2] = b.z; } buf[27] = 0; poe(1); }
      g.instanceCount = n; for (const a of at) { a.needsUpdate = true; a.updateRange.count = n * 4; } al.needsUpdate = true; al.updateRange.count = n * 4;
    },
    dispose() { scene.remove(mesh); g.dispose(); mat.dispose(); }
  };
}

/* ---------- Materiais dos jogadores ---------- */
const U = { suor: { value: .45 }, det: { value: null }, pan: { value: null } };
function rnd(s) { return () => (s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6D2B79F5 | 0, (s >>> 0) / 4294967296); }
/* poros: RG inclinação, B altura, A mancha larga; ladrilho de 256 */
function texPoros() {
  const S = 256, G = 42, r = rnd(77), px = [], H = new Float32Array(S * S), d = new Uint8Array(S * S * 4), low = []; for (let i = 0; i < G * G; i++) px.push([r(), r(), .5 + r() * .5]); for (let i = 0; i < 64; i++) low.push(r());
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * G, w = y / S * G, cx = u | 0, cy = w | 0; let a = 9, b = 9, am = 1; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = px[((cy + j + G) % G) * G + (cx + i + G) % G], dx = cx + i + q[0] - u, dy = cy + j + q[1] - w, D = dx * dx + dy * dy; if (D < a) { b = a; a = D; am = q[2]; } else if (D < b) b = D; } H[y * S + x] = Math.min(1, Math.sqrt(a) * 2.1) * am * .65 + Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * 2.2) * .35; }
  const lw = (x, y) => { const u = x / S * 8, w = y / S * 8, i = u | 0, j = w | 0, f = u - i, g = w - j, s = t => t * t * (3 - 2 * t), q = (a, b) => low[(b % 8) * 8 + a % 8]; return (q(i, j) * (1 - s(f)) + q(i + 1, j) * s(f)) * (1 - s(g)) + (q(i, j + 1) * (1 - s(f)) + q(i + 1, j + 1) * s(f)) * s(g); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const h = (a, b) => H[((b + S) % S) * S + (a + S) % S], o = (y * S + x) * 4; d[o] = clamp(128 + (h(x - 1, y) - h(x + 1, y)) * 150, 0, 255); d[o + 1] = clamp(128 + (h(x, y - 1) - h(x, y + 1)) * 150, 0, 255); d[o + 2] = h(x, y) * 255; d[o + 3] = lw(x, y) * 255; }
  return tiled(d, S);
}
/* malha esportiva: furinhos em quincôncio */
function texPano() {
  const S = 64, P = 16, H = (x, y) => { const row = Math.floor((y + S) / (P / 2)) % 2, u = ((x + S + row * P / 2) % P) / P - .5, v = ((y + S) % (P / 2)) / (P / 2) - .5, r = Math.hypot(u * 2, v); return Math.min(1, Math.max(0, (r - .16) * 3.2)); }, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; d[o] = clamp(128 + (H(x - 1, y) - H(x + 1, y)) * 110, 0, 255); d[o + 1] = clamp(128 + (H(x, y - 1) - H(x, y + 1)) * 110, 0, 255); d[o + 2] = H(x, y) * 255; d[o + 3] = 255; }
  return tiled(d, S);
}
function tiled(d, S) { const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
const TBN = `
  mat3 baseUv(vec3 N){ vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition); vec2 a=dFdx(vUv),b=dFdy(vUv); vec3 q=cross(p2,N),r=cross(N,p1); vec3 t=q*a.x+r*b.x,s=q*a.y+r*b.y; float m=max(dot(t,t),dot(s,s)); m=m==0.?0.:inversesqrt(m); return mat3(t*m,s*m,N); }`;
const PARS = '#include <lights_physical_pars_fragment>';
function troca(s, a, b) { if (s.fragmentShader.indexOf(a) < 0) console.warn('Imagem: trecho ausente', a); s.fragmentShader = s.fragmentShader.replace(a, b); }

/* pele: luz que atravessa (por canal), dois lóbulos de brilho, poros, lábio e olho úmidos. o = {fino, claro 0..1} */
function pele(m, o) {
  if (!m.isMeshStandardMaterial) return; U.det.value = U.det.value || texPoros(); const fino = !!o.fino, u = { tDet: U.det, uSuor: U.suor, uClaro: { value: o.claro }, uBarba: { value: o.barba ? 1 : 0 } };
  if (o.olho) { m.userData.cab = { tHead: { value: null }, uHead: { value: 0 }, tOlho: { value: o.olho } }; Object.assign(u, m.userData.cab); }
  m.roughness = .56; m.customProgramCacheKey = () => 'pele' + fino + !!o.olho;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    // rosto e couro cabeludo em alta definição, quando já pintados; olho sempre com a textura própria
    if (o.olho) { s.fragmentShader = 'uniform sampler2D tHead,tOlho; uniform float uHead;\n' + s.fragmentShader; troca(s, '#include <map_fragment>', `#include <map_fragment>
      { vec4 hC=texture2D(tHead,vec2(vUv.x/.546875,vUv.y)); vec4 oC=texture2D(tOlho,(vUv-vec2(.85547,.68945))/.14453);
        if(vUv.x<.546) diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*hC.rgb,uHead); else if(vUv.x>.8555&&vUv.y>.6895&&vUv.y<.834) diffuseColor.rgb=diffuse*oC.rgb; }`); }
    troca(s, PARS, PARS + TBN + `
      uniform sampler2D tDet; uniform float uSuor,uClaro,uBarba; vec3 pN; float pR2,pO2,pSs,pOl;
      void RE_Direct_Pele(const in IncidentLight L,const in GeometricContext g,const in PhysicalMaterial m,inout ReflectedLight r){
        float a=dot(pN,L.direction),b=dot(g.normal,L.direction); vec3 w=vec3(.25,.11,.07)*pSs,n=vec3(a,mix(a,b,.6),mix(a,b,.85));
        vec3 d=clamp((n+w)/(1.+w),0.,1.); d*=mix(vec3(1.),1./(1.+w*.6),.8); r.directDiffuse+=d*L.color*BRDF_Lambert(m.diffuseColor);
        vec3 i=saturate(b)*L.color; r.directSpecular+=i*(BRDF_GGX(L.direction,g.viewDir,g.normal,m.specularColor,1.,m.roughness)*.8+BRDF_GGX(L.direction,g.viewDir,mix(pN,g.normal,.5),m.specularColor,1.,pR2)*pO2); }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Pele`);
    troca(s, '#include <normal_fragment_maps>', `
      pN=normal; vec2 q=vUv; float cab=step(q.x,.56),olho=step(.855,q.x)*step(.69,q.y)*step(q.y,.838);
      float lab=cab*smoothstep(1.15,.75,length((q-vec2(.416,.5))/vec2(.026,.036)));
      // testa, nariz e maçãs brilham mais
      float zt=cab*(exp(-pow(length((q-vec2(.235,.5))/vec2(.05,.10)),2.))+exp(-pow(length((q-vec2(.352,.5))/vec2(.045,.022)),2.))*1.2+.6*exp(-pow(length((q-vec2(.355,.43))/vec2(.03,.03)),2.))+.6*exp(-pow(length((q-vec2(.355,.57))/vec2(.03,.03)),2.)));
      pOl=clamp(zt,0.,1.)*(1.-smoothstep(.375,.39,q.x)); float perto=1.-smoothstep(3.,9.,vViewPosition.z);
      vec4 dt=texture2D(tDet,q*9.); vec3 dn=vec3((dt.rg*2.-1.)*(.30+.12*pOl)*(1.-lab*.5),0.); mat3 B=baseUv(normal);
      #ifdef FINO
        { vec4 d2=texture2D(tDet,q*3.1+.4); float lm=dot(diffuseColor.rgb,vec3(.33)); dn.xy+=(d2.rg*2.-1.)*.10; dt.a=mix(dt.a,d2.a,.6);
          vec3 x1=dFdx(-vViewPosition),y1=dFdy(-vViewPosition),r1=cross(y1,normal),r2=cross(normal,x1); float dd=dot(x1,r1),e=dot(diffuseColor.rgb,vec3(.33));
          vec3 gr=sign(dd)*(dFdx(e)*r1+dFdy(e)*r2)*.0035/mix(.05,.45,uClaro)*${o.olho ? '(1.-.7*uHead)' : '1.'}; normal=normalize(mix(normal,normalize(abs(dd)*normal-clamp(gr,-abs(dd)*.35,abs(dd)*.35)),perto*(1.-olho))); }
      #endif
      normal=normalize(normal+(B[0]*dn.x+B[1]*dn.y)*perto*(1.-olho)*smoothstep(.05,.35,dot(pN,normalize(vViewPosition))));
      // tom irregular e poro mais escuro
      diffuseColor.rgb*=mix(vec3(1.),(vec3(.93,.90,.89)+vec3(.13,.17,.19)*dt.a)*(.93+.10*dt.b),(1.-olho)*max(perto,.25));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.02,.88,.88),lab*uClaro*.7);
      if(olho>.5){ vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.33)); c=mix(c*1.9,c*vec3(.80,.77,.75),smoothstep(.10,.32,l)); diffuseColor.rgb=c; }`);
    troca(s, '#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularColor=vec3(.030); float mo=uSuor*(.25+.75*smoothstep(.35,.75,dt.a))*(.35+.65*pOl);
      material.roughness=clamp(mix(.60,.47,pOl)-mo*.10+(dt.b-.5)*.10-lab*.06,.3,.8); pR2=clamp(.38-mo*.16,.18,.5); pO2=(.13+.42*mo+.10*lab)*(.6+.8*dt.b); pSs=1.; float ba=uBarba*cab*smoothstep(.355,.372,q.x)*(1.-smoothstep(.49,.53,q.x)); pO2*=1.-.85*ba; material.roughness+=.18*ba; material.specularColor*=1.-.5*max(ba,lab);      // pelo não brilha como pele
      if(olho>.5){ material.specularColor=vec3(.045); material.roughness=.10; pR2=.06; pO2=1.; pSs=.25; }`);
    // reflexo do ambiente some nas dobras escuras
    troca(s, '#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.indirectSpecular*=mix(.75,1.5,olho); if(olho<.5) reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(.55,.04,lab)));      // sem pontos brancos no contorno
      reflectedLight.indirectDiffuse*=mix(vec3(1.06,.99,.96),vec3(1.),olho);`);
    if (fino) s.fragmentShader = '#define FINO\n' + s.fragmentShader;
  };
}
/* cabelo: dois realces ao longo do fio (liso) ou fosco (crespo). suave: borda do fio pela cobertura do antisserrilhado, sem recorte duro */
function cabelo(m, liso, suave) {
  if (!m.isMeshStandardMaterial) return; m.customProgramCacheKey = () => 'cabelo' + liso + !!suave;
  if (suave) { m.alphaToCoverage = true; m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.ZeroFactor; m.blendEquationAlpha = T.MaxEquation; m.blendSrcAlpha = m.blendDstAlpha = T.OneFactor; }
  m.onBeforeCompile = s => {
    if (suave && !liso) { s.vertexShader = 'varying vec3 vCab;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCab = position;'); s.fragmentShader = 'varying vec3 vCab;\n' + s.fragmentShader; }
    if (suave) troca(s, '#include <alphatest_fragment>', 'diffuseColor.a=clamp((diffuseColor.a-alphaTest)/clamp(fwidth(diffuseColor.a)*1.4,.004,.5)+.5,0.,1.);' + (liso ? '' : ` { vec3 vN=normalize(vNormal); float rim=abs(dot(vN,normalize(vViewPosition))),pt=1.-smoothstep(5.,13.,vViewPosition.z); vec3 q=vCab+.0075*sin(vCab.yzx*330.+vec3(0.,1.7,3.1))+.0032*sin(vCab.zxy*810.+vec3(2.1,.4,4.)); float a=dot(q,vec3(620.,760.,540.)),fa=clamp(1.4-fwidth(a)*.42,0.,1.); float on=sin(a)*fa,g=sin(dot(vCab,vec3(83.,61.,97.))+2.*sin(vCab.y*70.))*.5+.5; diffuseColor.a*=mix(1.,smoothstep(-.25,.15,on*.55+rim*1.5-.62),pt); diffuseColor.rgb*=mix(1.,(.62+.62*on)*(.7+.6*g),pt)*mix(1.,smoothstep(-.1,.85,rim),.75); }`) + ' if(diffuseColor.a<.04) discard;');
    troca(s, PARS, PARS + TBN + `
      vec3 cT; float cR;
      float fio(vec3 t,vec3 h,float n){ float d=dot(t,h); return pow(max(1.-d*d,0.),n*.5)*smoothstep(-1.,0.,d); }
      void RE_Direct_Fio(const in IncidentLight L,const in GeometricContext g,const in PhysicalMaterial m,inout ReflectedLight r){
        float nl=dot(g.normal,L.direction); vec3 i=saturate(nl)*L.color; r.directDiffuse+=saturate((nl+.25)/1.25)*L.color*BRDF_Lambert(m.diffuseColor)*.9;
        ${liso ? `vec3 h=normalize(L.direction+g.viewDir); float k=saturate(nl*1.6+.2); r.directSpecular+=k*L.color*RECIPROCAL_PI*(vec3(.026)*fio(normalize(cT+g.normal*(.10+cR)),h,90.)+m.diffuseColor*.9*fio(normalize(cT-g.normal*(.12-cR)),h,22.));`
          : `r.directSpecular+=i*BRDF_GGX(L.direction,g.viewDir,g.normal,vec3(.018),.5,.62);`} }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Fio`);
    troca(s, '#include <normal_fragment_maps>', `cT=baseUv(normal)[1]; cR=(dot(diffuseColor.rgb,vec3(.33))/max(dot(diffuse,vec3(.33)),1e-3)-.5)*.35;`);
    troca(s, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor=vec3(.02); material.specularF90=.25; material.roughness=.7;');
  };
}
/* pano: penugem na borda, microtrama de perto; chuteira lisa. Encadeia com o shader do uniforme. */
function pano(m, fino) {
  if (!m.isMeshStandardMaterial) return; U.pan.value = U.pan.value || texPano(); const antes = m.onBeforeCompile, k0 = m.customProgramCacheKey();
  m.customProgramCacheKey = () => k0 + 'pano' + !!fino;
  m.onBeforeCompile = (s, r) => {
    antes.call(m, s, r); s.uniforms.tPan = U.pan;
    troca(s, PARS, PARS + TBN + 'uniform sampler2D tPan;');
    troca(s, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float chu=step(.703,vUv.x)*step(.744,vUv.y);
      ${fino ? `float pt=(1.-smoothstep(2.5,7.,vViewPosition.z))*(1.-chu); if(pt>.01){ vec3 tr=texture2D(tPan,vUv*62.).rgb; mat3 B=baseUv(normal); normal=normalize(normal+(B[0]*(tr.r*2.-1.)+B[1]*(tr.g*2.-1.))*.22*pt*smoothstep(.05,.35,dot(normal,normalize(vViewPosition)))); diffuseColor.rgb*=1.-(1.-tr.b)*.20*pt; }` : ''}`);
    troca(s, '#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.roughness=mix(material.roughness,.30,chu); material.specularColor=vec3(mix(.028,.05,chu));`);
    troca(s, '#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float f=pow(1.-saturate(dot(normal,geometry.viewDir)),3.)*(1.-chu); reflectedLight.directDiffuse*=1.+.35*f; reflectedLight.indirectDiffuse*=1.+.8*f; reflectedLight.indirectSpecular*=mix(.6,1.,chu); reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(.35,2.,chu))); }`);
  };
}

/* ---------- Ambiente de estúdio (menu, entrevista): caixas de luz borradas no mapa de reflexo ---------- */
function estudio(R, scene, k = 1) {
  const es = new T.Scene(), lx = (c, i, w, h, x, y, z) => { const b = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i * k), side: T.DoubleSide })); b.position.set(x, y, z); b.lookAt(0, 0, 0); es.add(b); };
  es.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(.13, .14, .15).multiplyScalar(k), side: T.BackSide }))); lx('#fff4e6', 9, 5, 5, 5, 6, 6); lx('#dfeaff', 3.5, 4, 7, -8, 2, 3); lx('#eaf2ff', 7, 9, 2, 0, 6, -8); lx('#6a7358', .5, 30, 30, 0, -4, 0);
  const pm = new T.PMREMGenerator(R), t0 = R.toneMapping; R.toneMapping = T.NoToneMapping; const rt = pm.fromScene(es, .04); R.toneMapping = t0; pm.dispose(); es.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); scene.environment = rt.texture; return rt;
}

/* reflexo simples por horário: refaz o ambiente se o aparelho descartar o contexto gráfico */
function ceu(R, scene, look) { return estudio(R, scene, look === 'noite' ? .45 : .8); }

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
return { create, NIVEL, hdrOk, passe, sombras, pele, cabelo, pano, estudio, ceu, nivel, mede, medida, guarda, dinamica, U };
})();
