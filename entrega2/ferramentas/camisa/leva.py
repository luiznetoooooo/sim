# leva a camisa para outra cópia: python3 leva.py <pasta do jogo> (copia também o asset)
import sys
R=sys.argv[1].rstrip('/'); A=R+'/js/players3d.js'; t=open(A).read()
def E(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
E("  function hideArm(P, I, J, ps, w) {","""  // ---------- caimento por pose: js/assets/player-cloth.js guarda a camisa simulada como pano em 10 poses de braço e 6 de coxa ----------
  // Cada forma é um deslocamento por vértice; o shader soma as formas com os pesos que vão nos ossos 60 e 61 da textura de ossos (62: balanço).
  var CB = NX + 30, SL = 22, panoC = {}, panoV = { value: null };
  function panoTex(nm, lod, V, T, n) {
    var K = window.ASSETS.playerCloth; if (!K || panoC[nm + lod]) return; if (!D.pano) D.pano = b64(K.b64);
    var m = K.man.m[nm][lod], X = new Float32Array(SL * T.n * 3), q = K.man.q / 32767, s, i, k, d, a = K.man.arm.length;
    [[m.a, 0, a], [m.l, a, SL - a]].forEach(function (g) { var c = g[0][0], ix = new Uint16Array(D.pano, g[0][1], c), v = new Int16Array(D.pano, g[0][2], g[2] * c * 3); for (s = 0; s < g[2]; s++) for (i = 0; i < c; i++) for (d = 0; d < 3; d++) X[((g[1] + s) * T.n + T.id[ix[i]]) * 3 + d] = v[(s * c + i) * 3 + d] * q; });
    function nor(P) { var Q = new Float32Array(T.n * 3), ti = T.i; for (var i = 0; i < ti.length; i += 3) { var a = T.id[ti[i]] * 3, b = T.id[ti[i + 1]] * 3, c = T.id[ti[i + 2]] * 3, ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[c] - P[a], by = P[c + 1] - P[a + 1], bz = P[c + 2] - P[a + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; Q[a] += x; Q[a + 1] += y; Q[a + 2] += z; Q[b] += x; Q[b + 1] += y; Q[b + 2] += z; Q[c] += x; Q[c + 1] += y; Q[c + 2] += z; }
      smooth(T, Q, 3, lod ? 1 : 2); for (i = 0; i < Q.length; i += 3) { var l = 1 / Math.max(1e-12, Math.hypot(Q[i], Q[i + 1], Q[i + 2])); Q[i] *= l; Q[i + 1] *= l; Q[i + 2] *= l; } return Q; }
    var h = Math.ceil(n * SL * 2 / 1024), F = new Float32Array(1024 * h * 4), N0 = nor(V), A = new Float32Array(T.n * 3);
    for (s = 0; s < SL; s++) { for (i = 0; i < A.length; i++) A[i] = V[i] + X[s * A.length + i]; var N1 = nor(A); for (i = 0; i < n; i++) for (k = T.id[i] * 3, d = 0; d < 3; d++) { F[(i * SL + s) * 8 + d] = X[s * A.length + k + d]; F[(i * SL + s) * 8 + 4 + d] = N1[k + d] - N0[k + d]; } }
    var x = new THREE.DataTexture(F, 1024, h, THREE.RGBAFormat, THREE.FloatType); x.needsUpdate = true; panoC[nm + lod] = { tex: x, n: n };
  }
  var PANO_GL = 'uniform highp sampler2D pTex; uniform int pN; vec3 pDn;\\nvec3 pano() { vec3 d = vec3(0.); pDn = vec3(0.); if (gl_VertexID >= pN) return d; mat4 a = getBoneMatrix(60.), b = getBoneMatrix(61.);\\n for (int s = 0; s < 22; s++) { int j = s < 10 ? (position.x > 0. ? s : s + 10) : s + 10; float w = j < 16 ? a[j / 4][j % 4] : b[(j - 16) / 4][j % 4]; if (w < .004) continue; int t = (gl_VertexID * 22 + s) * 2; ivec2 c = ivec2(t % 1024, t / 1024); d += w * texelFetch(pTex, c, 0).xyz; pDn += w * texelFetch(pTex, c + ivec2(1, 0), 0).xyz; }\\n mat4 e = getBoneMatrix(62.); if (uv.x > .782 && uv.y < .488) { vec3 r = vec3(abs(position.x), position.yz) - vec3(.175, 1.455, .02); d += e[position.x > 0. ? 0 : 1].xyz * smoothstep(.07, .2, dot(r, vec3(.66, -.75, 0.))) * step(abs(r.x), .22); } else d += e[2].xyz * smoothstep(1.2, .87, position.y); return d; }\\n';
  function panoGL(s, u, depth) { // só em WebGL2 (gl_VertexID)
    s.uniforms.pTex = u.pTex; s.uniforms.pN = u.pN; s.vertexShader = s.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\\n' + (depth ? 'attribute vec2 uv;\\n' : '') + PANO_GL).replace('#include <begin_vertex>', '#include <begin_vertex>\\n transformed += ' + (depth ? 'pano()' : 'pDv') + ';');
    if (!depth) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\\n vec3 pDv = pano(); objectNormal += pDn;');
  }
  // pesos das formas: direção do braço no tronco e da coxa no quadril, contra as poses-chave (somam 1 com a de repouso)
  var pg = new Float32Array(12);
  function panoPesos(M, J) {
    var K = window.ASSETS.playerCloth; if (!K || M.length < (CB + 3) * 16) return; K = K.man;
    for (var g = 0; g < 4; g++) {
      var arm = g < 2, sg = g % 2 ? -1 : 1, p = arm ? 48 : 0, b = (arm ? 7 + 4 * (g % 2) : 14 + 4 * (g % 2)) * 16, keys = arm ? K.arm : K.leg, k = arm ? 18 : 30, o = CB * 16 + (arm ? g * 10 : 20 + (g - 2) * 6), x = 0, y = -1, z = 0, r = [0, -1, 0];
      if (arm) { x = Math.abs(J[8][0]) - Math.abs(J[7][0]); y = J[8][1] - J[7][1]; z = J[8][2] - J[7][2]; var l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; r = [x, y, z]; x *= sg; }
      var wx = M[b] * x + M[b + 4] * y + M[b + 8] * z, wy = M[b + 1] * x + M[b + 5] * y + M[b + 9] * z, wz = M[b + 2] * x + M[b + 6] * y + M[b + 10] * z;
      x = (M[p] * wx + M[p + 1] * wy + M[p + 2] * wz) * sg; y = M[p + 4] * wx + M[p + 5] * wy + M[p + 6] * wz; z = M[p + 8] * wx + M[p + 9] * wy + M[p + 10] * wz;
      var t = Math.exp(k * (x * r[0] + y * r[1] + z * r[2] - 1)), i; for (i = 0; i < keys.length; i++) t += pg[i] = Math.exp(k * (x * keys[i][0] + y * keys[i][1] + z * keys[i][2] - 1));
      for (i = 0; i < keys.length; i++) M[o + i] = pg[i] / t;
    }
  }
  // o pano chega um pouco depois do corpo: pesos com atraso, manga e barra com mola
  function panoMola(M, st, dt) {
    if (M.length < (CB + 3) * 16) return; var o = CB * 16, i, j, k = 1 - Math.exp(-dt * 22), b = o + 32; if (!st.w) { st.w = M.slice(o, o + 32); st.p = new Float32Array(9); st.v = new Float32Array(9); st.a = new Float32Array(9); st.ok = false; }
    for (i = 0; i < 32; i++) M[o + i] = st.w[i] += (M[o + i] - st.w[i]) * k;
    for (j = 0; j < 3; j++) { var h = [8, 12, 0][j], q = [112, 176, 0][j], c = [0, 0, 0]; for (i = 0; i < 3; i++) c[i] = GP[h * 3 + i] - (j < 2 ? GP[9 + i] : 0);
      var d = [0, 0, 0]; if (st.ok && dt > 0 && dt < 0.06) for (i = 0; i < 3; i++) d[i] = clamp(-(c[i] - st.a[j * 3 + i]) / dt * (j < 2 ? 0.006 : 0.012), -0.014, 0.014);
      for (i = 0; i < 3; i++) { st.a[j * 3 + i] = c[i]; var n = j * 3 + i, s = Math.min(dt, 0.033); st.v[n] += ((d[i] - st.p[n]) * 260 - st.v[n] * 17) * s; st.p[n] = clamp(st.p[n] + st.v[n] * s, -0.018, 0.018); }
      for (i = 0; i < 3; i++) M[b + j * 4 + i] = M[q + i * 4] * st.p[j * 3] + M[q + i * 4 + 1] * st.p[j * 3 + 1] + M[q + i * 4 + 2] * st.p[j * 3 + 2]; }
    st.ok = true;
  }
  function hideArm(P, I, J, ps, w) {""")
E("    // calção escondido por baixo da camisa sai da malha\n","    panoTex(nm, lod, V, T, n);\n    // calção escondido por baixo da camisa sai da malha\n")
E(" cT: { value: new THREE.Color(trimOf(kit)).convertSRGBToLinear() } };\n"," cT: { value: new THREE.Color(trimOf(kit)).convertSRGBToLinear() } }, pn = mat.userData.pano = window.ASSETS.playerCloth ? { pTex: { value: null }, pN: { value: 0 } } : null;\n")
E("      Object.keys(u).forEach(function (k) { s.uniforms[k] = u[k]; });\n","      Object.keys(u).forEach(function (k) { s.uniforms[k] = u[k]; }); if (pn) panoGL(s, pn);\n")
E("for (var i = 0; i < NX + FB; i++) bones.push","for (var i = 0; i < NX + FB + 4; i++) bones.push")
E("    if (mats.length >= (NX + FB) * 16) hemBones(mats);\n","    if (mats.length >= (NX + FB) * 16) hemBones(mats);\n    panoPesos(mats, J);\n")
E("computeBones(P, J, skel.boneMatrices, 1); if (!isGK && S.lod < 2)","computeBones(P, J, skel.boneMatrices, 1); panoMola(skel.boneMatrices, mola, dt); if (!isGK && S.lod < 2)")
E("sm(skinNames, mSkin); sm(kitNames, mKit);","sm(skinNames, mSkin); var mola = {}, pn = mKit.userData.pano, mk0 = sm(kitNames, mKit); if (pn && q.shadow) { var mDep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); mDep.customProgramCacheKey = function () { return 'pano'; }; mDep.onBeforeCompile = function (s) { panoGL(s, pn, true); }; mk0.customDepthMaterial = mDep; mats.push(mDep); }")
E("meshes[i].geometry = geometry(meshes[i].userData.names, l, V);","meshes[i].geometry = geometry(meshes[i].userData.names, l, V); if (pn) { var pc = panoC[kitNames[0] + l]; pn.pTex.value = pc.tex; pn.pN.value = pc.n; }")
E("polygonOffsetFactor: -1.5, polygonOffsetUnits: -6 }; // roupa à frente da pele","polygonOffsetFactor: 0, polygonOffsetUnits: -40 }; // roupa à frente da pele (sem fator: com ele o avesso furava a frente na silhueta)")
E("< CUFF - 0.01) I[t + 1] = I[t + 2] = I[t];","< (window.ASSETS.playerCloth ? 0.05 : CUFF - 0.01)) I[t + 1] = I[t + 2] = I[t];")
E("cy = A.y + A.dy * a; P[i * 3] = s * (cx + (P[i * 3] * s - cx) * 0.72); P[i * 3 + 1] = cy + (P[i * 3 + 1] - cy) * 0.72; P[i * 3 + 2] = A.z + (P[i * 3 + 2] - A.z) * 0.72; }","cy = A.y + A.dy * a, f = window.ASSETS.playerCloth ? 0.93 - 0.1 * sm01((0.17 - a) / 0.1) : 0.72; P[i * 3] = s * (cx + (P[i * 3] * s - cx) * f); P[i * 3 + 1] = cy + (P[i * 3 + 1] - cy) * f; P[i * 3 + 2] = A.z + (P[i * 3 + 2] - A.z) * f; }")
t=t.replace(", panoV = { value: null }","")
E("'#include <skinning_pars_vertex>\\n' + (depth ? 'attribute vec2 uv;\\n' : '') + PANO_GL","'#include <skinning_pars_vertex>\\n' + PANO_GL")
E("polygonOffsetFactor: 0, polygonOffsetUnits: -40 }; // roupa à frente da pele (sem fator: com ele o avesso furava a frente na silhueta)","polygonOffsetFactor: 0, polygonOffsetUnits: -6 }; // roupa à frente da pele (o fator vai na pele: no pano, de dois lados, o avesso furava a frente na silhueta)")
E("mk({ map: st.tex, roughness: 0.58, metalness: 0 });","mk({ map: st.tex, roughness: 0.58, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 6 });")
E("0.05 : CUFF - 0.01","0.1 : CUFF - 0.01")
E("0.93 - 0.1 * sm01((0.17 - a) / 0.1) : 0.72","0.96 - 0.3 * sm01((CUFF - a) / 0.07) : 0.72")
E("1 - 0.12 * sm01((y - 0.54) / 0.08) - 0.48 * sm01((y - 0.655) / 0.06)","1 - 0.22 * sm01((y - 0.555) / 0.06) - 0.4 * sm01((y - 0.63) / 0.05)")
E("if (y > 0.64) P[i * 3 + 1] = 0.675 + (y - 0.64) * 0.02;","if (y > 0.63) P[i * 3 + 1] = 0.645 + (y - 0.63) * 0.02;")
E("b = getBoneMatrix(61.);\\n","b = getBoneMatrix(61.); float qL = dot(b[1], vec4(1.)) + b[2].x + b[2].y, qR = b[2].z + b[2].w + dot(b[3], vec4(1.)), qs = smoothstep(-.05, .05, position.x); qL = 1. - qR * (1. - qs); qR = 1. - dot(b[1], vec4(1.)) * qs - (b[2].x + b[2].y) * qs;\\n")
E("if (w < .004) continue; int t","if (s > 9) w *= s < 16 ? qL : qR; if (w < .004) continue; int t")
a="varying float vCuff, vTop;\\n' + s.fragmentShader.replace("
E(a,a[:-len(".replace(")]+".replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]*;/, 'float faceDirection = gl_FrontFacing || dot(normalize(vNormal), normalize(vViewPosition)) > -.3 ? 1. : -1.;'))"+".replace(")
E("var y = P[i * 3 + 1], x = P[i * 3]; if (y > 0.54 && y < 1.2) {","var y = P[i * 3 + 1], x = P[i * 3]; if (y > 1.2 && y < 1.47) { var b = 1 - 0.24 * sm01((1.47 - y) / 0.045); P[i * 3] *= b; P[i * 3 + 2] *= b; } /* peito: para dentro da gola */ if (y > 0.54 && y < 1.2) {")
open(A,'w').write(t)
h=R+'/index.html'; s=open(h).read(); l=[x for x in s.split('\n') if 'player-face.js' in x][0]
if 'player-cloth' not in s: s=s.replace(l,l+'\n'+l.replace('player-face','player-cloth')); open(h,'w').write(s)

import shutil; shutil.copy('/tmp/claude-0/s/508990973152/scratchpad/r6/camisa/player-cloth.js',R+'/js/assets/player-cloth.js')
