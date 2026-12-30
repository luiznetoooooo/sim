from lib import *
e=Ed()
# ---- mureta, guarda-corpo e treliças
e.r("      strip(conc, 0, 0, 0, pl.tiers[0].y + .15, [0, 0, 3, .4], mul(pl.lv === 1 ? lin('#d9d6cc') : club, .8));","""      { // mureta: rodapé, concreto, faixa na cor do clube, capa e guarda-corpo
        const Hm = pl.tiers[0].y + .15, cm = pl.lv === 1 ? lin('#d9d6cc') : lin('#a9adb0'), p0 = m.at((t0 + t1) / 2, -.5), sm = cx.time === 'noite' ? .78 : .55 + .4 * cx.sunLit(p0[0], .8, p0[1]);
        strip(conc, -.06, 0, -.06, .22, [0, 0, 3, .1], mul(dark, 1.6)); strip(conc, -.06, .22, 0, .24, [0, 0, 3, .1], mul(cm, .5));
        strip(conc, 0, .22, 0, Hm - .34, [0, 0, 3, .3], [mul(cm, sm * .62), mul(cm, sm * .62), mul(cm, sm), mul(cm, sm)]); strip(conc, 0, Hm - .34, 0, Hm - .02, [0, 0, 3, .1], mul(club, sm * 1.05));
        strip(conc, -.05, Hm - .02, -.05, Hm + .06, [0, 0, 3, .1], mul(cm, sm * 1.1)); strip(conc, -.05, Hm + .06, .3, Hm + .06, [0, 0, 3, .1], mul(cm, sm * 1.25));
        const L = m.w(0) / S; strip(rail, .1, Hm + .05, .1, Hm + .95, [0, 0, Math.max(1, Math.round(L / 1.75)), 1], mul(lin('#d3d8dc'), sm));
        for (let j = 0; j < 4; j++) { const a = m.at(t1 + (t0 - t1) * (j + .5) / 4, -.07); conc.box(a[0], (Hm - .1) / 2, a[1], .16, Hm - .1, .16, mul(cm, sm * .8), Math.atan2(-a[2], -a[3])); }
      }""")
e.r("roof = new Geo(), lamps = new Geo();","roof = new Geo(), lamps = new Geo(), rail = new Geo();")
e.r("club = lin(cx.homeCols.c1);","club = lin(lum(cx.homeCols.c1) < .12 ? '#2b2f36' : cx.homeCols.c1);")
e.r("      // vomitórios\n","""      if (hasRoof && pl.lv > 2 && window.StadiumProps) for (const t of S > 1 ? [t1] : [0, .5]) { // treliças da cobertura
        const dO = tp.d + 1.6, dI = pl.roof.inn, yO = tp.y + pl.roof.h - .1, yI = yO + (dO - dI) * pl.roof.slope, nv = 6, h0 = 1.0, h1 = 2.6, br = StadiumProps.barra, cT = mul(lin('#c4cacf'), cx.time === 'noite' ? .42 : .6);
        const up = k => pt(t, dI + (dO - dI) * k, yI + (yO - yI) * k), lo = k => pt(t, dI + (dO - dI) * k, yI + (yO - yI) * k - h0 - (h1 - h0) * k);
        br(conc, up(0), up(1), .16, 0, cT); br(conc, lo(0), lo(1), .2, 0, cT);
        for (let j = 0; j < nv; j++) { br(conc, lo(j / nv), up((j + .5) / nv), .1, 0, cT); br(conc, up((j + .5) / nv), lo((j + 1) / nv), .1, 0, cT); } }
      // vomitórios
""")
# tira casamata e túnel antigos (agora em stadium-props.js)
e.entre("  for (const s of [-1, 1]) { const X = s * 13, zz = BZ + 2.2","  const mk = (G, map, extra)","")
e.r("  mk(fac, facadeTexture(cx),","""  { const m = mk(rail, null, { side: T.DoubleSide, transparent: true, depthWrite: false }); if (m) { m.material.map = cx.own(ctex(canvas(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(200,215,225,.16)'; g.fillRect(0, 26, w, h - 34); g.fillStyle = '#fff'; g.fillRect(0, 4, w, 11); g.fillRect(0, h - 14, w, 7); g.fillRect(0, h * .5, w, 4); g.fillRect(0, 0, 9, h); }), true, cx.maxAniso)); m.renderOrder = 4; m.name = 'guarda-corpo'; } }
  mk(fac, facadeTexture(cx),""")
# ---- torcida
e.entre("        if (r() < p) seats.push(","      }\n    }\n  }));","        const ban = (cx.bans[mi] && cx.bans[mi].ti === ti && ro >= cx.bans[mi].r0 - 1 && ro <= cx.bans[mi].r1) ? .1 + .9 * clamp((ro - cx.bans[mi].r0) / (cx.bans[mi].r1 - cx.bans[mi].r0), 0, 1) : 0;\n        if (r() < p) seats.push({ x: x + (r() - .5) * .16, y, z: z + (r() - .5) * .16, l: cx.sunLit(x, y + 1.2, z), occ, side: away ? 128 : ultra ? 64 : 0, pr, ban });\n")
e.entre("  // reservas, comissão, fotógrafos","  const quad = [[], [], [], []];","")
e.entre("  const map = cx.own(assetTex('crowdColor'","  const base = new T.PlaneGeometry(1, 1); base.translate(0, .5, 0);",r"""  const tx = n => cx.own(assetTex(n, q.tex, !n.startsWith('mask'), { anisotropy: 2 }));
  // mosaico: a arquibancada de frente para a TV levanta cartões e forma o bandeirão do clube
  const tM = pl.tiers[pl.tiers.length > 2 ? 0 : pl.tiers.length - 1], mosY = [rowY(tM, 1), rowY(tM, tM.rows - 1)];
  const mat = cx.own(new T.ShaderMaterial({
    side: T.DoubleSide, alphaToCoverage: true,
    uniforms: { mapA: { value: tx('gente0') }, mapB: { value: tx('gente1') }, maskA: { value: tx('mask0') }, maskB: { value: tx('mask1') }, tMos: { value: cx.panoTex || cx.noise }, uMosY: { value: new T.Vector3(mosY[0], mosY[1], pl.A - pl.R) }, uMos: cx.uMos, uBan: cx.uBan, uQ: cx.uQ, uFora: cx.uFora, uNoite: { value: cx.time === 'noite' ? 1 : 0 },
      uT: cx.uT, uEx: cx.uEx, uWave: cx.uWave, uClip: cx.uClip, uAmb: { value: new T.Color(...cx.tm.amb) }, uSun: { value: lin(cx.tm.sunC).multiplyScalar(cx.tm.csun) }, uFog: { value: lin(cx.tm.fog) }, uFd: { value: cx.tm.fogD } },
    vertexShader: `attribute vec4 iPos;attribute vec4 iA,iC1,iC2;uniform sampler2D tMos;uniform vec3 uMosY;uniform float uT,uWave,uClip,uMos,uBan,uFora,uNoite;uniform vec2 uEx,uQ;varying vec2 vUv,vL;varying vec3 vC1,vC2,vP;varying vec4 vCard;varying float vPt,vH,vD,vB,vTom;
      float h(float x){return fract(sin(x*91.17)*4371.31);}
      vec3 s2l(vec3 c){return pow(c,vec3(2.2));}
      void main(){
        float pr=floor(iA.x*255.+.5),s=iA.y+pr*.013+fract(iPos.x*.37+iPos.z*.73),sd=floor(iC1.a*255.+.5);
        bool away=sd>100.,ultra=sd>50.;
        float ex=away?uEx.y:uEx.x,quase=away?uQ.y:uQ.x,ang=atan(iPos.z,iPos.x);
        float wv=uWave>-10.?smoothstep(.34,.0,abs(mod(ang-uWave+9.4248,6.2832)-3.1416)):0.;
        float slot=floor(uT*(.16+.12*h(s))+h(s+3.)*9.),k=h(slot+s*17.),row=0.,jump=0.,b1=step(.5,fract(uT*(1.9+.5*h(s+5.))+h(s)));
        if(h(s+9.)<quase){row=k<.62?9.:k<.8?13.:10.;if(!ultra&&h(s+6.)<.3)row=8.;}
        else if(h(s+1.)<ex||wv>.3){row=k<.34?5.:k<.5?12.:k<.66?6.:k<.76?7.:k<.88?15.:13.;if(h(s+8.)<.22)row=3.+b1;jump=max(ex*abs(sin(uT*(5.6+1.6*h(s+2.))+s*9.))*.34,wv*.12);}
        else if(ultra){row=k<.27?3.+b1:k<.44?5.:k<.60?6.:k<.70?15.:k<.80?12.:k<.88?7.:k<.94?10.:2.;jump=abs(sin(uT*4.6+iPos.y*.35+ang*2.))*.16*step(.35,h(s+4.));}
        else{float emPe=.70-.45*smoothstep(.02,.16,ex);row=h(s+6.)<emPe?(k<.55?0.:k<.95?1.:8.):(k<.42?2.:k<.62?11.:k<.76?3.+b1:k<.84?7.:k<.92?15.:10.);}
        float tomb=0.,sai=away?0.:(uFora-h(s+13.))*9.;if(sai>0.){row=14.;jump=0.;tomb=step(1.,sai);}
        // cartões do mosaico
        vCard=vec4(0.);float mo=iPos.z<0.&&abs(iPos.x)<uMosY.z&&iPos.y>uMosY.x-.2&&iPos.y<uMosY.y+.2&&!away?step(h(s+21.)*.6+(iPos.x/uMosY.z*.5+.5)*.4,uMos):0.;
        if(mo>.5){row=5.;jump=0.;vec2 mu=vec2(.5+.5*(iPos.x/uMosY.z*.5+.5),.625*(iPos.y-uMosY.x)/(uMosY.y-uMosY.x));vCard=vec4(texture2D(tMos,clamp(mu,vec2(.502,.003),vec2(.998,.622)),2.).rgb,1.);}
        vec3 toC=cameraPosition-iPos.xyz;float dist=length(toC);vec2 f=normalize(toC.xz);vec3 rt=vec3(f.y,0.,-f.x);
        float sc=(.93+.14*h(s+7.));if(uClip>0.&&dist<uClip+3.)sc=0.;if(iPos.w>.05&&iPos.w<=uBan*1.05||tomb>.5)sc=0.;
        // quem está de pé joga o peso: o tronco inclina a partir da cintura, o corpo encolhe e estica
        float alt=max(position.y-.42,0.),ritmo=uT*(.8+h(s)*.9)+s*20.,sway=sin(ritmo)*(.05+.10*ex)*alt+sin(ritmo*.43+2.)*.03*alt,comp=1.-.035*(.5+.5*sin(ritmo*2.3))*(.4+ex);
        vec3 p=iPos.xyz+rt*((position.x*.8925*(1.+.05*sin(ritmo*.7))+sway*2.)*sc)+vec3(0.,(position.y*2.38*comp-.04)*sc+jump,0.);
        float cu=position.x+.5;if(h(s+11.)>.5)cu=1.-cu;
        vB=step(7.5,row);vUv=vec2((pr+.012+cu*.976)*96./2048.,1.-(mod(row,8.)+1.-(.004+position.y*.992))/8.);
        vP=vec3(position.x,position.y,uNoite*step(h(s+31.),.05+.05*step(6.5,row)*step(row,7.5))*step(.3,h(floor(uT*.11+h(s)*7.)+s)));
        if(uNoite>.5&&h(s+31.)>.985)vP.z=2.*step(.992,h(floor(uT*3.)+s*3.));                       // flash de foto
        vC1=s2l(iC1.rgb);vC2=s2l(iC2.rgb);vPt=iC2.a*255.;vL=iA.zw;vH=position.y;vD=dist;vTom=.80+.36*h(s+17.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `uniform sampler2D mapA,mapB,maskA,maskB;uniform vec3 uAmb,uSun,uFog;uniform float uFd;varying vec2 vUv,vL;varying vec3 vC1,vC2,vP;varying vec4 vCard;varying float vPt,vH,vD,vB,vTom;
      void main(){
        vec2 gx=dFdx(vUv),gy=dFdy(vUv);vec4 c;vec3 m;if(vB>.5){c=textureGrad(mapB,vUv,gx,gy);m=textureGrad(maskB,vUv,gx,gy).rgb;}else{c=textureGrad(mapA,vUv,gx,gy);m=textureGrad(maskA,vUv,gx,gy).rgb;}
        vec2 px=(abs(gx)+abs(gy))*vec2(${2048 * q.tex}.);float lod=log2(max(max(px.x,px.y),1.));
        float a=c.a*(1.+lod*.28);vec2 ce=vec2(vP.x*.8925,vP.y*2.38-1.32);float cel=vP.z>.5?1.-smoothstep(.0,.05+vD*.0012,length(ce)-.03):0.;
        float card=vCard.a>.5?step(abs(vP.x),.44)*step(abs(vP.y-.80),.13):0.;
        a=max(a,max(card,step(.35,cel)));if(a<.4)discard;
        float sel=vPt<.5?0.:vPt<1.5?smoothstep(.35,.65,m.g):vPt<2.5?smoothstep(.35,.65,m.b):smoothstep(.45,.55,fract(vUv.x*2048./96.));
        vec3 pele=c.rgb*mix(vTom,1.,.35);vec3 sh=mix(vC1,vC2,sel)*c.rgb*1.95+c.rgb*.012;
        vec3 o=mix(pele,sh,smoothstep(.15,.7,m.r));
        o=mix(vec3(dot(o,vec3(.3,.6,.1))),o,.90);o=mix(o,vCard.rgb*.62,card);
        // luz: sol/refletor + ambiente, com sombra da fileira da frente nas pernas
        o*=(uAmb+uSun*vL.x)*vL.y*mix(.26,1.04,smoothstep(.02,.52,vH));
        o+=cel*(vP.z>1.5?vec3(6.):vec3(1.5,1.65,1.9));
        o=mix(uFog,o,exp(-vD*vD*uFd*uFd));
        gl_FragColor=vec4(o,clamp((a-.4)*3.+.4,0.,1.));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
""")
e.r("  const base = new T.PlaneGeometry(1, 1); base.translate(0, .5, 0);","  const base = new T.PlaneGeometry(1, 1, 1, 2); base.translate(0, .5, 0);")
e.r("const P = new Float32Array(n * 3), a = new Uint8Array","const P = new Float32Array(n * 4), a = new Uint8Array")
e.r("P.set([s.x, s.y, s.z], i * 3); a.set([(r() * 16) | 0,","P.set([s.x, s.y, s.z, s.ban], i * 4); a.set([(r() * 21) | 0,")
e.r("new T.InstancedBufferAttribute(P, 3)); g.setAttribute('iA'","new T.InstancedBufferAttribute(P, 4)); g.setAttribute('iA'")
e.r("const bx = new T.Box3().setFromArray(P)","const bx = new T.Box3().setFromArray(L.flatMap(s => [s.x, s.y, s.z]))")
# ---- bandeirão
e.entre("  if (pl.lv > 1 && q.crowd > 9000) for (const side of ['W'","  const g = cx.own(new T.InstancedBufferGeometry()), pg","")
e.r("// ---------- fumaça ----------\n","""// ---------- bandeirão ----------
/* onde o bandeirão cobre a torcida: módulos vizinhos de um lado reto (quem está embaixo não é desenhado) */
function planBans(cx) {
  const { pl, mods } = cx; cx.bans = {}; cx.panos = []; if (pl.lv < 2) return;
  for (const side of pl.lv > 2 ? ['W', 'N'] : ['W']) { const L = mods.map((m, i) => [m, i]).filter(o => o[0].side === side), n = Math.min(L.length, side === 'N' ? 3 : 2), i0 = side === 'N' ? 0 : Math.max(0, (L.length - n) >> 1), rows = rowsOf(pl, 0, side), r0 = 5, r1 = Math.min(rows - 3, 17);
    const S = L.slice(i0, i0 + n); if (!S.length) continue; for (const [, i] of S) cx.bans[i] = { ti: 0, r0, r1 }; cx.panos.push({ a: S[0][0], b: S[n - 1][0], r0, r1 }); }
}
function buildBan(cx) {
  if (!cx.panos.length || !cx.panoTex) return; const t = cx.pl.tiers[0], P = [], U = [], I = [], nx = cx.q.fx > 1 ? 44 : 24, ny = cx.q.fx > 1 ? 18 : 10;
  for (const b of cx.panos) { const o = P.length / 3, d0 = t.d + (b.r0 - .4) * t.dep, d1 = t.d + (b.r1 + 1.1) * t.dep, y0 = rowY(t, b.r0) + 2.35, y1 = rowY(t, b.r1 + 1) + 2.5, A = b.b.at(.97, d0), B = b.a.at(.03, d0), C = b.b.at(.97, d1), D = b.a.at(.03, d1);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, l = (p, q, k) => p + (q - p) * k; P.push(l(l(A[0], B[0], u), l(C[0], D[0], u), v), l(y0, y1, v), l(l(A[1], B[1], u), l(C[1], D[1], u), v)); U.push(1 - u, v); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = o + j * (nx + 1) + i; I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); } }
  const g = cx.own(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const mat = cx.own(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: cx.panoTex }, uT: cx.uT, uBan: cx.uBan, uClip: cx.uClip, uL: { value: new T.Color(...cx.tm.amb).add(lin(cx.tm.sunC).multiplyScalar(cx.tm.csun * .62)) }, uFog: { value: lin(cx.tm.fog) }, uFd: { value: cx.tm.fogD } },
    vertexShader: `uniform float uT,uBan;varying vec2 vU;varying float vS,vD;
      float on(vec2 u){return sin(u.x*17.+uT*2.3+u.y*3.)*.5+sin(u.y*8.-uT*1.9+u.x*6.)*.4+sin(u.x*41.-uT*3.7+u.y*11.)*.16;}
      void main(){vec2 u=uv;float v=min(u.y,uBan);u.y=v;vec3 p=position;float a=on(u),b=on(u+vec2(.012,0.)),c=on(u+vec2(0.,.03));
        p.y+=a*.17+.10*sin(u.x*3.14159);if(uv.y>uBan)p.y-=.0;vS=clamp(.93+(b-a)*2.6+(c-a)*1.3,.55,1.35);vU=uv;vD=distance(p,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform vec3 uL,uFog;uniform float uFd,uBan,uClip;varying vec2 vU;varying float vS,vD;
      void main(){if(vU.y>uBan||uClip>0.&&vD<uClip)discard;vec3 c=texture2D(map,vec2(.501+vU.x*.498,.002+vU.y*.621)).rgb;float bo=step(.985,vU.y/max(uBan,.01));c*=uL*vS*(1.-.45*bo);c=mix(uFog,c,exp(-vD*vD*uFd*uFd));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` }));
  const m = cx.ban = new T.Mesh(g, mat); m.name = 'bandeirao'; m.frustumCulled = false; cx.add(m);
}

// ---------- fumaça ----------
""")
# ---- placas: abertura em frente aos bancos
e.r("run(BX - 3, BZ, -BX + 3, BZ);","if (cx.pontos) { run(BX - 3, BZ, 28, BZ); run(-28, BZ, -BX + 3, BZ); } else run(BX - 3, BZ, -BX + 3, BZ);")
# ---- montagem
e.r("uH: { value: 720 },","uH: { value: 720 }, uBan: { value: 0 }, uMos: { value: 0 }, uQ: { value: new T.Vector2() }, uFora: { value: 0 }, k: { Geo, lin, clamp, rngOf, canvas, ctex, mixHex, clipNear, lum },")
e.r("buildLights(cx); buildSky(cx); buildPitch(cx); buildStands(cx); buildCrowd(cx);","cx.decisao = !!o.decisive || /\\bfinal\\b|semifinal|decis|cl[aá]ssico/i.test([o.competition, o.label].filter(Boolean).join(' '));\n  planBans(cx); buildLights(cx); buildSky(cx); buildPitch(cx); if (window.StadiumProps) StadiumProps.build(cx); buildStands(cx); buildCrowd(cx); buildBan(cx);")
e.ok()
