/* ---------- Objetos de cena: placa de substituição, troféu, taça, painel e papel picado ---------- */
const PATROC = [['ZUMBRA', '#101014', '#d7ff1e'], ['LUMIVO', '#4b1fa8', '#ffffff'], ['VOAVIA', '#0b3f8f', '#ffd23c'], ['FIBRALUX', '#0a0f2c', '#38d6ff'], ['BRAVILHO', '#4a2412', '#ffe2b0'], ['PITANGUÁ', '#0c7a43', '#ffffff']];      // fictícios
function objetos(scene) {
  const lixo = [], feitos = {}, own = o => { lixo.push(o); return o; };
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = own(new THREE.CanvasTexture(c)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
  const std = (color, roughness, metalness, x = {}) => own(new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color).convertSRGBToLinear(), roughness, metalness }, x)));
  const malha = (geo, mat, y = 0, pai) => { const k = new THREE.Mesh(own(geo), mat); k.position.y = y; k.castShadow = true; if (pai) pai.add(k); return k; };
  const guarda = (id, f) => { if (!feitos[id]) { feitos[id] = f(); feitos[id].visible = false; scene.add(feitos[id]); } return feitos[id]; };
  const ouro = () => feitos.ouro || (feitos.ouro = std('#e3b04a', 0.26, 0.72, { emissive: new THREE.Color(0x2e1b04) })), torno = (P, n = 32) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[0], p[1])), n);
  return {
    /* Placa eletrônica: sai em vermelho, entra em verde; os números valem para os dois lados. */
    placa(sai, entra) {
      const g = guarda('placa', () => {
        const q = new THREE.Group(), cx = std('#14161a', 0.55, 0.1); malha(new THREE.BoxGeometry(0.66, 0.40, 0.035), cx, 0.01, q); malha(new THREE.BoxGeometry(0.70, 0.035, 0.05), cx, -0.19, q); malha(new THREE.BoxGeometry(0.70, 0.03, 0.045), cx, 0.215, q);
        const mat = own(new THREE.MeshBasicMaterial({ toneMapped: false })), pl = own(new THREE.PlaneGeometry(0.60, 0.33)); for (const s of [1, -1]) { const k = new THREE.Mesh(pl, mat); k.position.set(0, 0.012, 0.0185 * s); if (s < 0) k.rotation.y = Math.PI; q.add(k); } q.userData.mat = mat; return q;
      });
      const mat = g.userData.mat; if (mat.map) mat.map.dispose();
      mat.map = cv(512, 282, (x, w, h) => {
        x.fillStyle = '#07090b'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 214px "Arial Black",Arial,sans-serif';
        for (const [n, c, px] of [[sai, '#ff3b2e', 0.26], [entra, '#36f06a', 0.74]]) { x.fillStyle = c; x.shadowColor = c; x.shadowBlur = 16; x.fillText(String(n == null ? '' : n), w * px, h * 0.53, w * 0.44); } x.shadowBlur = 0;
        x.fillStyle = 'rgba(0,0,0,.42)'; for (let i = 0; i < w; i += 9) x.fillRect(i, 0, 2.4, h); for (let i = 0; i < h; i += 9) x.fillRect(0, i, w, 2.4); x.fillStyle = '#2a2e34'; x.fillRect(w / 2 - 2, 26, 4, h - 52);
      }); mat.needsUpdate = true; return g;
    },
    trofeu: () => guarda('trofeu', () => {
      const q = new THREE.Group(), pr = std('#15161a', 0.35, 0.2); malha(new THREE.CylinderGeometry(0.056, 0.062, 0.075, 28), pr, 0.0375, q); malha(torno([[0.0, 0.075], [0.046, 0.075], [0.04, 0.088], [0.016, 0.105], [0.013, 0.15], [0.02, 0.17], [0.05, 0.195], [0.0, 0.2]]), ouro(), 0, q);
      malha(new THREE.IcosahedronGeometry(0.058, 1), ouro(), 0.245, q); const pl = malha(new THREE.PlaneGeometry(0.05, 0.03), std('#e9c874', 0.4, 0.5), 0.038, q); pl.position.z = 0.0605; return q;
    }),
    taca: () => guarda('taca', () => {
      const q = new THREE.Group(); malha(new THREE.CylinderGeometry(0.095, 0.105, 0.09, 32), std('#12201a', 0.4, 0.15), 0.045, q); malha(torno([[0, 0.09], [0.085, 0.09], [0.075, 0.11], [0.028, 0.14], [0.02, 0.2], [0.034, 0.225], [0.024, 0.245], [0.06, 0.28], [0.105, 0.34], [0.122, 0.42], [0.118, 0.5], [0.13, 0.515], [0.122, 0.518], [0.108, 0.5], [0.1, 0.42], [0.06, 0.32], [0, 0.3]], 40), ouro(), 0, q);
      for (const s of [1, -1]) { const a = malha(new THREE.TorusGeometry(0.075, 0.011, 10, 24, Math.PI * 1.15), ouro(), 0.405, q); a.position.x = 0.115 * s; a.rotation.z = s > 0 ? -Math.PI * 0.575 : Math.PI * 0.425; } return q;
    }),
    painel: () => guarda('painel', () => {
      const q = new THREE.Group(), t = cv(1280, 640, (x, w, h) => { x.fillStyle = '#eef1ee'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const cw = w / 5, ch = h / 6; for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const p = PATROC[(c + r * 2) % 6]; x.fillStyle = p[1]; x.beginPath(); x.rect(c * cw + 12, r * ch + 12, cw - 24, ch - 24); x.fill(); x.fillStyle = p[2]; x.font = '900 40px "Arial Black",Arial,sans-serif'; x.fillText(p[0], (c + 0.5) * cw, (r + 0.53) * ch, cw - 48); } });
      const p = malha(new THREE.BoxGeometry(5, 2.5, 0.06), std('#23282c', 0.8, 0), 1.33, q); p.castShadow = false; const k = malha(new THREE.PlaneGeometry(4.92, 2.42), own(new THREE.MeshLambertMaterial({ map: t })), 1.33, q); k.position.z = 0.032; k.castShadow = false; k.receiveShadow = true;
      for (const s of [-2.2, 2.2]) { const f = malha(new THREE.BoxGeometry(0.06, 0.1, 0.9), std('#23282c', 0.8, 0), 0.05, q); f.position.x = s; } return q;
    }),
    /* Papel picado caindo em volta de (x, z). Chamar o retorno a cada quadro com dt. */
    papel(cores, x, z, raio = 7, n = 240) {
      const geo = own(new THREE.PlaneGeometry(0.055, 0.035)), k = new THREE.InstancedMesh(geo, own(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = [], um = V(1, 1, 1), c = new THREE.Color();
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * raio; P.push([x + Math.cos(a) * r, 1 + Math.random() * 7, z + Math.sin(a) * r, Math.random() * 6, 0.8 + Math.random() * 0.7, 2 + Math.random() * 5]); k.setColorAt(i, c.set(cores[i % cores.length]).convertSRGBToLinear()); }
      k.frustumCulled = false; scene.add(k); let t = 0; const f = dt => { t += dt; P.forEach((p, i) => { p[1] -= p[4] * dt; if (p[1] < 0.02) p[1] = 6 + Math.random() * 2; E.set(p[3] + t * p[5], p[3] * 2 + t * p[5] * 0.7, t * 1.3); M.compose(V(p[0] + Math.sin(t * 1.4 + p[3]) * 0.35, p[1], p[2] + Math.cos(t * 1.1 + p[3]) * 0.35), Q.setFromEuler(E), um); k.setMatrixAt(i, M); }); k.instanceMatrix.needsUpdate = true; };
      f(0); f.fim = () => { scene.remove(k); k.dispose(); }; return f;
    },
    some() { for (const k in feitos) if (feitos[k].isObject3D) feitos[k].visible = false; },
    dispose() { for (const k in feitos) if (feitos[k].isObject3D) scene.remove(feitos[k]); lixo.forEach(o => o.dispose()); }
  };
}

