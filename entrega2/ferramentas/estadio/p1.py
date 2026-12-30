from lib import *
e=Ed()
e.entre("const QUAL = {","// Anunciantes FICT","""const QUAL = { // povo: detalhe das pessoas 3D; tufos: grama em volume perto da câmera; fx: feixes e papel picado
  baixa: { crowd: 12000, seg: 2, flags: 14, tex: .5, shadow: 0, aniso: 2, net: 10, povo: 0, tufos: 0, fx: 0 },
  media: { crowd: 20000, seg: 2, flags: 34, tex: .5, shadow: 0, aniso: 4, net: 14, povo: 1, tufos: 70, fx: 1 },
  alta:  { crowd: 36000, seg: 4, flags: 60, tex: 1, shadow: 2048, aniso: 8, net: 20, povo: 1, tufos: 120, fx: 2 },
  ultra: { crowd: 48000, seg: 5, flags: 80, tex: 1, shadow: 2048, aniso: 16, net: 24, povo: 2, tufos: 170, fx: 2 },
};
""")
e.r("['crowdColor', 'crowdMask', 'grass']","['gente0', 'mask0', 'gente1', 'mask1', 'grass']")
# ---- gramado
e.entre("    Object.assign(s.uniforms, { tGrass:","  const g = cx.own(new T.PlaneGeometry(220, 180));","""    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vWp;uniform sampler2D tGrass,tBake;uniform vec3 uWet;' + PISO)
      .replace('#include <map_fragment>', `
      vec2 p=vWp.xz,q=abs(p),w=fwidth(p);vec3 Vd=vWp-cameraPosition;float far=length(Vd);Vd/=far;
      vec4 n1=texture2D(tNoise,p/83.),n2=texture2D(tNoise,p.yx/19.+.37),n3=texture2D(tNoise,p/5.3);
      const vec3 gm=vec3(.0265,.0705,.0160);vec2 pg=p;
      ${q.tufos ? `// paralaxe curta: a ponta da folha cobre a base
      float hg=dot(texture2D(tGrass,p/1.35).rgb,vec3(3.,7.,3.));pg-=Vd.xz/max(-Vd.y,.22)*(clamp(hg,0.,1.6)-.8)*.022*smoothstep(16.,4.,far);` : ''}
      vec3 g1=texture2D(tGrass,pg/1.35).rgb,g2=texture2D(tGrass,mat2(.8,.6,-.6,.8)*p/4.1).rgb,g3=texture2D(tGrass,mat2(.6,-.8,.8,.6)*p/11.7).rgb;
      vec3 det=mix(g1/gm,mix(g2,g3,.45)/gm,smoothstep(8.,45.,far)*.65+.12);det=mix(vec3(dot(det,vec3(.3,.6,.1))),det,.45);det=mix(vec3(1.),det,mix(1.05,.5,smoothstep(6.,60.,far)));
      float we;vec3 gr=piso(p,Vd.xz,w,n1,n2,n3,we);gr*=max(det,.12);
      gr*=mix(vec3(1.),vec3(.90,1.02,1.12)+n3.b*vec3(.22,.0,-.26),.5*smoothstep(40.,5.,far));              // microcor
      // fora do campo: canaleta, pista e pátio
      float ox=max(q.x-59.6,q.y-40.4),fora=clamp(ox/max(max(w.x,w.y),.05)+.5,0.,1.);
      vec3 trk=mix(vec3(.105,.11,.115),vec3(.20,.13,.08),uPlain)*(.75+.5*n2.g)*(.88+.24*n3.b);trk*=1.-.55*seg(ox,.10,.34,max(w.x,w.y))*(1.-uPlain);
      trk*=mix(1.,.55,smoothstep(1.1,2.4,ox)*step(ox,3.));float pat=smoothstep(.52,.56,n1.r+.12*n2.r);trk=mix(trk,mix(vec3(.085,.088,.092),vec3(.040,.062,.022),pat)*(.8+.4*n2.g),smoothstep(24.,30.,ox));gr=mix(gr,trk,fora);
      // tinta: borda irregular e leve transbordo na grama
      float L=lines(p,w),falha=smoothstep(.18,.42,n3.b*.6+n3.g*.4+det.g*.12),hal=clamp(lines(p+(n3.rb-.5)*.07,w+.10),0.,1.)*smoothstep(30.,6.,far);
      gr=mix(gr,gr*.6+vec3(.20,.21,.19),hal*.32*(1.-L));gr=mix(gr,vec3(.80,.82,.78)*mix(.70,1.02,clamp(det.g*.6+.3,0.,1.)),L*mix(.62,.93,falha)*(1.-.25*uPlain));
      diffuseColor.rgb=gr;`)
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, geometry, directLight );',
        'getDirectionalLightInfo( directionalLight, geometry, directLight ); directLight.color*=texture2D(tBake,vWp.xz/vec2(132.,92.)+.5).r;'))
      // orvalho: brilho rasante só na grama
      .replace('#include <output_fragment>', 'outgoingLight+=uWet*pow(1.-clamp(-Vd.y,0.,1.),5.)*(.35+.65*n2.g)*(.55+.45*det.g)*(1.-fora)*(1.-we);\\n#include <output_fragment>');
  };
""")
e.r("const g = cx.own(new T.PlaneGeometry(220, 180)); g.rotateX(-PI / 2);","const g = cx.own(new T.PlaneGeometry(420, 400)); g.rotateX(-PI / 2);")
e.r("m.name = 'gramado'; cx.add(m);\n}","m.name = 'gramado'; cx.add(m);\n  if (q.tufos) buildTufts(cx, U, mat.color);\n}")
e.r("  mat.onBeforeCompile = s => {\n    Object.assign(s.uniforms, U);","""  const U = { tGrass: { value: grass }, tNoise: { value: cx.noise }, tBake: { value: bake }, uPlain: { value: pl.lv === 1 ? 1 : 0 }, uCruz: { value: pl.lv > 2 ? 1 : 0 },
    uWet: { value: cx.time === 'noite' ? new T.Color(.085, .10, .115) : lin(tm.sky).multiplyScalar(cx.time === 'dia' ? .05 : .07) } };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);""")
e.r("// ---------- gramado ----------\n","""// ---------- gramado ----------
/* cor do piso e linhas: mesmo código no gramado e nos tufos, para a emenda não aparecer */
const PISO = `
      uniform sampler2D tNoise;uniform float uPlain,uCruz;
      // cobertura analítica de uma faixa de meia-largura h (sem serrilhado a qualquer distância)
      float cov(float d,float h,float a){a=max(a,.004);return clamp((min(d+a*.5,h)-max(d-a*.5,-h))/a,0.,1.);}
      float seg(float v,float a,float b,float w){w=max(w,.004);return clamp((v-a)/w+.5,0.,1.)*clamp((b-v)/w+.5,0.,1.);}
      float lines(vec2 p,vec2 w){
        vec2 q=abs(p);const float h=.06;float l=0.,fr=length(w)*.7;
        l=max(l,cov(q.y-34.,h,w.y)*seg(q.x,-1.,52.56,w.x));
        l=max(l,cov(q.x-52.5,h,w.x)*seg(q.y,-1.,34.06,w.y));
        l=max(l,cov(p.x,h,w.x)*seg(q.y,-1.,34.,w.y));
        l=max(l,cov(q.x-36.,h,w.x)*seg(q.y,-1.,20.22,w.y));
        l=max(l,cov(q.y-20.16,h,w.y)*seg(q.x,35.94,52.5,w.x));
        l=max(l,cov(q.x-47.,h,w.x)*seg(q.y,-1.,9.22,w.y));
        l=max(l,cov(q.y-9.16,h,w.y)*seg(q.x,46.94,52.5,w.x));
        float r=length(p);vec2 u=q/max(length(q),.01);l=max(l,cov(r-9.15,h,dot(u,w)));l=max(l,cov(r,.15,max(w.x,w.y)));
        vec2 s=q-vec2(41.5,0.);r=length(s);u=abs(s)/max(r,.01);
        l=max(l,cov(r,.13,max(w.x,w.y)));l=max(l,cov(r-9.15,h,dot(u,w))*seg(q.x,0.,36.,w.x));
        s=q-vec2(52.5,34.);r=length(s);l=max(l,cov(r-1.,h,fr)*step(s.x,0.)*step(s.y,0.));
        // áreas técnicas (tracejado) em frente aos bancos
        float dx=abs(q.x-13.2);l=max(l,cov(p.y-35.05,.04,w.y)*seg(dx,-1.,6.54,w.x)*step(.45,fract(p.x*.9)));l=max(l,cov(dx-6.5,.04,w.x)*seg(p.y,35.,38.5,w.y)*step(.45,fract(p.y*.9)));
        return l;
      }
      vec3 piso(vec2 p,vec2 vd,vec2 w,vec4 n1,vec4 n2,vec4 n3,out float we){
        vec2 q=abs(p);float wd=max(w.x/10.5,.012),wz=max(w.y/11.334,.012);
        // corte: faixas de 5,25 m; o tom depende de para onde a folha deita em relação à câmera
        float mow=clamp((abs(fract(p.x/10.5)-.5)*2.-.5)/(wd*2.)+.5,0.,1.)*2.-1.,mz=clamp((abs(fract(p.y/11.334+.25)-.5)*2.-.5)/(wz*2.)+.5,0.,1.)*2.-1.;
        float inF=step(q.x,56.5)*step(q.y,37.5),k=mow*(.60+.40*abs(vd.y)+.16*vd.y)+uCruz*mz*(.16+.34*abs(vd.x));
        vec3 cA=vec3(.052,.101,.022),cB=vec3(.034,.073,.0165);
        vec3 gr=mix(cB,cA,.5+.5*clamp(k,-1.25,1.25)*mix(.82,.34,uPlain)*mix(.35,1.,inF));
        gr*=.82+.38*n1.r;gr*=.90+.2*n2.g;gr=mix(gr,gr*vec3(1.24,1.05,.8),smoothstep(.42,.75,n1.g)*.35+uPlain*.45*n2.r);
        // desgaste só na boca do gol, na marca do pênalti e na corrida do bandeirinha
        we=exp(-pow(length((q-vec2(51.1,0.))/vec2(1.5,3.3)),2.))*.95+exp(-dot(q-vec2(41.5,0.),q-vec2(41.5,0.))/.35)*.45+exp(-pow((q.y-35.1)/.42,2.))*.24*step(q.x,50.)+uPlain*.30*smoothstep(.5,.72,n1.r);
        we=clamp(we*smoothstep(.30,.66,n3.g*.55+n2.b*.45)*1.1,0.,.62);gr=mix(gr,mix(vec3(.105,.105,.036),vec3(.150,.118,.058),smoothstep(.25,.6,we)),we);
        return gr;
      }`;
/* tufos instanciados: malha de grama que acompanha a câmera; some com a distância e com a câmera alta */
function buildTufts(cx, U, cor) {
  const n = cx.q.tufos, L = n * .078, r = rngOf(15), P = [], K = [], g = cx.own(new T.InstancedBufferGeometry()), O = new Float32Array(n * n * 3);
  for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = .012 + r() * .028, x = Math.cos(a) * d, z = Math.sin(a) * d, b = r() * 6.28, w = .0042 + r() * .002, c = Math.cos(b) * w, s = Math.sin(b) * w, k = r();
    P.push(x - c, 0, z - s, x + c, 0, z + s, x + (r() - .5) * .03, 1, z + (r() - .5) * .03); K.push(k, k, k); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) O.set([(i + r()) * .078, (j + r()) * .078, r()], (j * n + i) * 3);
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 1)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('iO', new T.InstancedBufferAttribute(O, 3)); g.instanceCount = 0;
  const uF = { value: new T.Vector2() }, mat = cx.own(new T.MeshLambertMaterial({ side: T.DoubleSide })); mat.color = cor;
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uF, uT: cx.uT });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nattribute vec3 iO;attribute float aK;uniform vec2 uF;uniform float uT;varying vec3 vCor;varying vec3 vWp;' + PISO)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `const float L=${L.toFixed(3)};vec2 o=iO.xy+floor((uF-iO.xy)/L+.5)*L,q0=abs(o);
        vec3 vd=vec3(o.x,0.,o.y)-cameraPosition;float dc=length(vd);vd/=dc;vec4 n1=texture2D(tNoise,o/83.),n2=texture2D(tNoise,o.yx/19.+.37),n3=texture2D(tNoise,o/5.3);float we;
        vCor=piso(o,vd.xz,vec2(.02),n1,n2,n3,we);float li=lines(o,vec2(.03));vCor=mix(vCor,vec3(.66,.69,.62),li*.8);
        float e=(1.-smoothstep(L*.34,L*.49,max(abs(o.x-uF.x),abs(o.y-uF.y))))*(1.-smoothstep(${(L * .55).toFixed(2)},${(L * .92).toFixed(2)},dc))*(1.-we*1.3)*step(q0.x,59.4)*step(q0.y,40.2);
        float hh=(.026+.022*fract(iO.z*7.+aK))*e,cs=cos(iO.z*6.28),sn=sin(iO.z*6.28);float mw=step(.5,abs(fract(o.x/10.5)-.5)*2.)*2.-1.;
        vec3 transformed=vec3(position.x*cs-position.z*sn,position.y*hh,position.x*sn+position.z*cs);transformed.xz*=step(.05,e)*(1.+.6*smoothstep(2.,7.,dc));transformed.z+=position.y*hh*mw*.45;transformed.x+=position.y*hh*sin(uT*1.7+o.x*1.3+o.y)*.18;
        transformed.xz+=o;vCor*=mix(.62,1.42+.35*(aK-.5),position.y);vWp=transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vCor,vWp;uniform sampler2D tBake;').replace('#include <map_fragment>', 'diffuseColor.rgb*=vCor;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, geometry, directLight );', 'getDirectionalLightInfo( directionalLight, geometry, directLight ); directLight.color*=texture2D(tBake,vWp.xz/vec2(132.,92.)+.5).r;')); };
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = .5; m.name = 'tufos'; cx.add(m);
  const f = new T.Vector3();
  cx.tufos = cam => { const y = cam.position.y; f.set(0, 0, -1).applyQuaternion(cam.quaternion); const h = Math.hypot(f.x, f.z) || 1, alvo = f.y < -.05 ? Math.min(y / -f.y * h, L * .42) : L * .42; uF.value.set(cam.position.x + f.x / h * alvo, cam.position.z + f.z / h * alvo); g.instanceCount = y < L * .62 && cam.fov ? n * n : 0; };
}
""")
e.r("const p = cam.position; cx.uClip.value","if (cx.tufos) cx.tufos(cam); const p = cam.position; cx.uClip.value")
e.ok()
