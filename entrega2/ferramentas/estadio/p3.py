from lib import *
e=Ed()
e.r("texture2D(tMos,clamp(mu,vec2(.502,.003),vec2(.998,.622)),2.)","textureLod(tMos,clamp(mu,vec2(.502,.003),vec2(.998,.622)),2.)")
e.r("mix(vec3(1.),vec3(.90,1.02,1.12)+n3.b*vec3(.22,.0,-.26),.5*smoothstep(40.,5.,far))","mix(vec3(1.),vec3(.86,1.,1.02)+n3.b*vec3(.30,.02,-.22),.4*smoothstep(40.,5.,far))")
e.r("new T.Color(.085, .10, .115) : lin(tm.sky).multiplyScalar(cx.time === 'dia' ? .05 : .07)","new T.Color(.030, .036, .036) : lin(tm.sky).multiplyScalar(cx.time === 'dia' ? .018 : .025)")
e.r("vec3 cA=vec3(.052,.101,.022),cB=vec3(.034,.073,.0165);\n        vec3 gr","vec3 cA=vec3(.050,.106,.0175),cB=vec3(.031,.073,.0125);\n        vec3 gr")
# ---- clima: feixes, papel picado e sinalizadores
e.r("// ---------- placas LED ----------\n","""// ---------- clima do jogo ----------
function buildClima(cx) {
  const { pl, q } = cx, r = rngOf(44), k = cx.home.kits[0];
  if (q.fx > 1 && cx.time === 'noite') { // feixes dos refletores: leque voltado para a câmera, soma muito leve
    const P = [], D = [], V = [], I = []; const L = pl.towers ? cx.towers.map(t => [t[0], t[1] + 1.2, t[2], 9]) : [];
    if (pl.lv > 2) cx.mods.forEach((m, i) => { if (i % 2) return; const tp = topOf(pl, m.side), dI = pl.roof.inn, a = m.at(.5, dI); L.push([a[0], tp.y + pl.roof.h + (tp.d + 2 - dI) * pl.roof.slope - .5, a[1], 5]); });
    L.forEach(([x, y, z, w], i) => { const n = i * 4, tx = x * .28, tz = z * .28; for (const [t, s] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { P.push(x, y, z); D.push(tx - x, -y, tz - z); V.push(t, s, w); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); });
    const g = cx.own(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('d', new T.Float32BufferAttribute(D, 3)); g.setAttribute('v', new T.Float32BufferAttribute(V, 3)); g.setIndex(I);
    const m = new T.Mesh(g, cx.own(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: cx.uT, tN: { value: cx.noise } },
      vertexShader: 'attribute vec3 d,v;varying vec2 u;varying vec3 w;void main(){vec3 p=position+d*v.x*.8;vec3 s=normalize(cross(d,cameraPosition-p));p+=s*v.y*(1.+v.x*v.z);u=v.xy;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float uT;uniform sampler2D tN;varying vec2 u;varying vec3 w;void main(){float n=texture2D(tN,w.xy*.012+uT*.004).r;float a=exp(-u.y*u.y*5.)*(1.-u.x)*(1.-u.x)*smoothstep(0.,.03,u.x)*(.5+n)*.055;gl_FragColor=vec4(vec3(.80,.90,1.)*a,1.);}' })));
    m.frustumCulled = false; m.renderOrder = 7; m.name = 'feixes'; cx.add(m); }
  if (q.fx) { // papel picado: cai do alto da arquibancada para a beira do campo
    const n = q.fx > 1 ? 1500 : 600, O = new Float32Array(n * 4), C = new Float32Array(n * 3), cs = [lin(k.shirt), lin(k.shirt2 || '#ffffff'), lin('#f4f4f4')], g = cx.own(new T.InstancedBufferGeometry()), b = new T.PlaneGeometry(.10, .07);
    for (let i = 0; i < n; i++) { const a = r() * 2 * PI, e = 1 + (r() - .35) * .5; O.set([Math.cos(a) * (pl.A + 2) * e, 13 + r() * 5, Math.sin(a) * (pl.B + 2) * e, r()], i * 4); const c = cs[(r() * 3) | 0]; C.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('position', b.attributes.position); g.setIndex(b.index); g.setAttribute('o', new T.InstancedBufferAttribute(O, 4)); g.setAttribute('c', new T.InstancedBufferAttribute(C, 3)); g.instanceCount = n;
    const m = cx.papel = new T.Mesh(g, cx.own(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT: cx.uT, uP: cx.uPapel, uL: { value: new T.Color(...cx.tm.amb).add(lin(cx.tm.sunC).multiplyScalar(cx.tm.csun * .5)) } },
      vertexShader: `attribute vec4 o;attribute vec3 c;uniform float uT,uP;varying vec3 vC;uniform vec3 uL;void main(){float t=uT*(.055+.03*o.w)+o.w*7.,f=fract(t);vec3 p=o.xyz;p.y*=1.-f;p.x+=sin(uT*.9+o.w*40.)*.9;p.z+=cos(uT*.7+o.w*60.)*.9;
        float a=uT*(3.+o.w*5.)+o.w*30.,b=a*.7;vec3 q=position*step(o.w,uP);q=vec3(q.x*cos(a),q.y,q.x*sin(a));q=vec3(q.x,q.y*cos(b)-q.z*sin(b),q.y*sin(b)+q.z*cos(b));vC=c*uL*(.65+.5*abs(cos(a)));gl_Position=projectionMatrix*viewMatrix*vec4(p+q*1.3,1.);}`,
      fragmentShader: 'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);\\n#include <tonemapping_fragment>\\n#include <encodings_fragment>\\n}' }))); m.frustumCulled = false; m.visible = false; m.name = 'papel'; cx.add(m); }
  if (pl.lv > 1) { // sinalizadores na mão da organizada
    const P = [], K = [], t = pl.tiers[0], s = pl.sides.W ? -1 : 1; for (let i = 0; i < 9; i++) { const ro = 2 + (r() * 8 | 0); P.push(s * (pl.A + ro * t.dep), rowY(t, ro) + 2.15, -26 + i * 6.4 + r() * 3); K.push(r()); }
    const g = cx.own(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 1));
    const m = cx.sinal = new T.Points(g, cx.own(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: cx.uT, uH: cx.uH, uF: cx.uSinal }, vertexShader: 'attribute float k;uniform float uT,uH,uF;varying float a;void main(){a=uF*(.75+.25*sin(uT*31.+k*50.)*sin(uT*17.+k*9.));vec4 v=viewMatrix*vec4(position+vec3(0.,sin(uT*2.+k*9.)*.15,sin(uT*1.3+k*20.)*.3),1.);gl_Position=projectionMatrix*v;gl_PointSize=min(3.6*uH*projectionMatrix[1][1]*.5/max(-v.z,1.),uH*.4);}',
      fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord*2.-1.);float c=exp(-r*r*260.)*3.+exp(-r*r*14.)*.55*max(1.-r,0.);gl_FragColor=vec4((vec3(1.,.16,.07)*c+vec3(1.,.8,.6)*exp(-r*r*500.)*3.)*a,1.);}' }))); m.frustumCulled = false; m.visible = false; m.renderOrder = 8; m.name = 'sinalizadores'; cx.add(m); }
}

// ---------- placas LED ----------
""")
e.r("uFora: { value: 0 }, k: {","uFora: { value: 0 }, uPapel: { value: 0 }, uSinal: { value: 0 }, k: {")
e.r("buildSmoke(cx); buildGlow(cx);","buildSmoke(cx); buildClima(cx); buildGlow(cx);")
e.r("for (const side of pl.lv > 2 ? ['W', 'N'] : ['W'])","for (const side of pl.lv > 2 && !cx.decisao ? ['W', 'N'] : ['W'])")
# ---- estados
e.r("  const right = new T.Vector3(), up","""  // relógios do clima: bandeirão, mosaico, papel picado, sinalizadores, mãos na cabeça e torcida indo embora
  const dec = cx.decisao, ca = pl.lv > 1; let banT = ca ? (dec ? 40 : 26) : 0, mosT = dec && pl.lv > 2 ? 17 : 0, papT = dec ? 30 : 0, sinT = dec ? 45 : 0, banDe = 0, voltaT = 0; const quase = [0, 0];
  const vai = (u, alvo, v, dt) => { const d = alvo - u.value; u.value += Math.sign(d) * Math.min(Math.abs(d), v * dt); };
  function clima(dt, m) {
    banT -= dt; mosT -= dt; papT -= dt; sinT -= dt; banDe -= dt; voltaT += dt;
    if (dec && voltaT > 240 && banT < 0) { voltaT = 0; banT = 28; sinT = 30; }                  // em decisão a festa volta durante o jogo
    vai(cx.uBan, banT > 0 && banDe <= 0 ? 1.02 : 0, .32, dt); if (cx.ban) cx.ban.visible = cx.uBan.value > .02;
    vai(cx.uMos, mosT > 0 ? 1.05 : 0, .7, dt); vai(cx.uPapel, papT > 0 ? 1 : 0, .25, dt); if (cx.papel) cx.papel.visible = cx.uPapel.value > .01;
    vai(cx.uSinal, sinT > 0 ? 1 : 0, .5, dt); if (cx.sinal) cx.sinal.visible = cx.uSinal.value > .02;
    for (let i = 0; i < 2; i++) quase[i] -= dt; cx.uQ.value.set(clamp(quase[0], 0, .82), clamp(quase[1], 0, .82));
    // goleada em casa: a partir dos 65 min a torcida começa a sair
    const s = m && m.score, mi = m ? m.minute || 0 : 0, dif = s ? s[1] - s[0] : 0; vai(cx.uFora, dif >= 3 && mi > 65 ? clamp((mi - 65) / 25, 0, 1) * (dif > 3 ? .6 : .38) : 0, .02, dt);
  }
  const right = new T.Vector3(), up""")
e.r("      smokeT -= dt; const sm","      clima(dt, m); smokeT -= dt; const sm")
e.r("if (!i && pl.lv > 1) smokeT = 16;","if (!i && ca) { smokeT = 16; sinT = Math.max(sinT, dec ? 30 : 14); if (dec) papT = 16; banDe = 5; banT = Math.max(banT, 24); } quase[i] = 0; quase[1 - i] = 3.2;")
e.r("      else if (e.type === 'fulltime') { ex[0] = .6; hold[0] = 6; }","""      if (e.type === 'post') quase[i] = 2.8;                                                    // na trave: mãos na cabeça
      if (e.type === 'save') { quase[1 - i] = 2.2; hold[1 - i] = 0; }                           // quem chutou lamenta, o lado do goleiro vibra
      if (e.type === 'fulltime') { const s = e.score || [0, 0], w = s[0] === s[1] ? -1 : s[0] > s[1] ? 0 : 1; if (w >= 0) { ex[w] = .85; hold[w] = 12; if (!w && ca) { banT = 30; sinT = 25; if (dec) papT = 40; } } else { ex[0] = ex[1] = .25; hold[0] = hold[1] = 5; } }""")
e.r("    wave() { wave = 0; },","""    wave() { wave = 0; },
    /* pontos de encenação (docs/CONTRATO.md) e figuras estáticas que uma cena pode esconder */
    pontos: cx.pontos || {}, esconde: cx.esconde || (() => {}),
    /* festa sob encomenda: {bandeirao, mosaico, papel, sinalizador, fumaca} em segundos */
    festa(o) { o = o || {}; if (o.bandeirao && ca) { banT = o.bandeirao; banDe = 0; } if (o.mosaico) mosT = o.mosaico; if (o.papel) papT = o.papel; if (o.sinalizador) sinT = o.sinalizador; if (o.fumaca && ca) smokeT = o.fumaca; },""")
e.ok()
