/* Clima e efeitos de campo: chuva em volta da câmera e tufos de grama (ou respingos) no carrinho e no chute forte.
 * Só visual: não mexe na física. Clima.chove(opts, st) -> bool ; Clima.cria(scene, {quality, chuva}) -> {update(dt, camera, m), dispose()} */
const Clima = (() => {
'use strict';
const GOTAS = { baixa: 900, media: 1800, alta: 3200, ultra: 4400 };
function chove(opts, st) {
  if (opts.drill || st.clima === 'seco') return false; if (st.clima === 'chuva') return true;
  let h = 0; for (const c of String(opts.fixtureId || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return !!opts.fixtureId && h % 100 < 18;
}
function cria(scene, o) {
  const T = THREE, lixo = [];
  let chuva = null;
  if (o.chuva) {                                            // riscos presos à câmera: a queda é calculada na placa de vídeo
    const n = GOTAS[o.quality] || 1100, pos = new Float32Array(n * 6), sem = new Float32Array(n * 6), ponta = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; sem.set(a, i * 6); sem.set(a, i * 6 + 3); ponta[i * 2 + 1] = 1; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('sem', new T.BufferAttribute(sem, 3)); g.setAttribute('ponta', new T.BufferAttribute(ponta, 1));
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new T.Vector3() } },
      vertexShader: 'attribute vec3 sem; attribute float ponta; uniform float t; uniform vec3 c; varying float a; void main(){ vec3 cx = vec3(34.0, 18.0, 34.0); vec3 p = mod(sem * cx + vec3(t * 1.6, -t * (17.0 + sem.x * 6.0), 0.0) - c + cx * 0.5, cx) + c - cx * 0.5; p += vec3(-0.06, 0.62, 0.0) * ponta; float d = distance(p, c); a = (1.0 - ponta * 0.8) * smoothstep(1.5, 4.0, d) * (1.0 - smoothstep(12.0, 20.0, d)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(0.78, 0.85, 0.93, a * 0.55); }' });
    chuva = new T.LineSegments(g, mat); chuva.frustumCulled = false; chuva.renderOrder = 9; scene.add(chuva); lixo.push(g, mat);
  }
  const N = 220, P = new Float32Array(N * 3).fill(-50), V = new Float32Array(N * 3), vida = new Float32Array(N);
  const gf = new T.BufferGeometry(); gf.setAttribute('position', new T.BufferAttribute(P, 3));
  const mf = new T.PointsMaterial({ color: o.chuva ? 0xcfe2ee : 0x5d8f2f, size: o.chuva ? .055 : .07, transparent: true, opacity: .9, depthWrite: false });
  const tufos = new T.Points(gf, mf); tufos.frustumCulled = false; scene.add(tufos); lixo.push(gf, mf);
  let prox = 0, vivos = 0, vel = 0, t = 0;
  function solta(x, z, dx, dz, n, f) {
    for (let k = 0; k < n; k++) { const i = prox++ % N, j = i * 3; P[j] = x + (Math.random() - .5) * .3; P[j + 1] = .03; P[j + 2] = z + (Math.random() - .5) * .3;
      V[j] = dx * f * Math.random() + (Math.random() - .5) * 1.6; V[j + 1] = 1 + Math.random() * 2.4; V[j + 2] = dz * f * Math.random() + (Math.random() - .5) * 1.6; vida[i] = .35 + Math.random() * .35; }
    vivos = .8;
  }
  function update(dt, camera, m) {
    if (!(dt > 0)) return; t += dt;
    if (chuva) { chuva.material.uniforms.t.value = t % 600; chuva.material.uniforms.c.value.copy(camera.position); }
    if (m) {
      for (const p of m.players) if (p.onPitch !== false && p.act && p.act.name === 'slide' && p.act.t < .55 && Math.hypot(p.vx, p.vz) > 1.5) solta(p.x + p.fx * .6, p.z + p.fz * .6, p.vx, p.vz, 3, .5);
      const b = m.ball, v = Math.hypot(b.vx, b.vz);
      if (b.y < .4 && v > 15 && v - vel > 7) solta(b.x, b.z, -b.vx / v, -b.vz / v, 18, 3);      // batida forte rente ao chão
      vel = v;
    }
    if (vivos <= 0) return; vivos -= dt;
    for (let i = 0, j = 0; i < N; i++, j += 3) { if (vida[i] <= 0) continue; vida[i] -= dt; V[j + 1] -= 9.8 * dt; P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt; if (vida[i] <= 0 || P[j + 1] < 0) { vida[i] = 0; P[j + 1] = -50; } }
    gf.attributes.position.needsUpdate = true;
  }
  return { update, dispose() { if (chuva) scene.remove(chuva); scene.remove(tufos); for (const x of lixo) x.dispose(); } };
}
return { chove, cria };
})();
if (typeof window !== 'undefined') window.Clima = Clima;
