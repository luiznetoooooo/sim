/* Partida: cria a cena, roda o motor em passo fixo, interpola, dirige câmera/replay, áudio e HUD. */
const Match = (() => {
'use strict';

const DT = 1 / 60, FX = 52.5, FZ = 34;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const KICKS = new Set(['bicicleta', 'peixinho', 'pass', 'shoot', 'lob', 'header', 'throwin']);
let rootEl = null;

/* Converte coordenadas de janela em coordenadas locais do root, desfazendo rotação/escala por CSS.
 * O centro de um elemento sob transformação afim é o centro da sua caixa envolvente. */
function screenToLocal(cx, cy, node = rootEl) {
  if (!node) return { x: cx, y: cy };
  let a = 1, b = 0, c = 0, d = 1;
  for (let e = node; e && e.nodeType === 1; e = e.parentElement) {
    const t = getComputedStyle(e).transform;
    if (t && t !== 'none') {
      const k = new DOMMatrixReadOnly(t);                       // acumula: pai * filho
      [a, b, c, d] = [k.a * a + k.c * b, k.b * a + k.d * b, k.a * c + k.c * d, k.b * c + k.d * d];
    }
  }
  const r = node.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2), det = a * d - b * c || 1;
  return { x: (d * dx - c * dy) / det + node.clientWidth / 2, y: (a * dy - b * dx) / det + node.clientHeight / 2 };
}

/* ---------- Bola: icosaedro truncado pintado pixel a pixel ---------- */
function ballTextures(size) {
  const g = (1 + Math.sqrt(5)) / 2, V = [], faces = [];
  for (const s of [-1, 1]) for (const t of [-1, 1]) V.push([0, s, t * g], [s, t * g, 0], [t * g, 0, s]);
  const nrm = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
  V.forEach(v => faces.push([...nrm(v), 1.0252, 1]));                       // pentágonos
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (d(V[i], V[j]) < 2.1 && d(V[i], V[k]) < 2.1 && d(V[j], V[k]) < 2.1)
      faces.push([...nrm([0, 1, 2].map(a => V[i][a] + V[j][a] + V[k][a])), 1, 0]);
  }
  const W = size, H = size / 2, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const c1 = mk(), c2 = mk(), x1 = c1.getContext('2d'), x2 = c2.getContext('2d'), d1 = x1.createImageData(W, H), d2 = x2.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const th = Math.PI * (y + 0.5) / H, st = Math.sin(th), ny = Math.cos(th);
    for (let x = 0; x < W; x++) {
      const ph = Math.PI * 2 * (x + 0.5) / W, nx = -Math.cos(ph) * st, nz = Math.sin(ph) * st;
      let b0 = -1, b1 = -1, pent = 0;
      for (const f of faces) { const q = (nx * f[0] + ny * f[1] + nz * f[2]) * f[3]; if (q > b0) { b1 = b0; b0 = q; pent = f[4]; } else if (q > b1) b1 = q; }
      const e = b0 - b1, seam = clamp(e / 0.022, 0, 1), rim = clamp((e - 0.05) / 0.03, 0, 1), i = (y * W + x) * 4;
      let r = 246, gr = 245, bl = 240;
      if (pent) { r = lerp(214, 30, rim); gr = lerp(168, 27, rim); bl = lerp(50, 24, rim); }
      const k = 0.52 + 0.48 * seam;
      d1.data[i] = r * k; d1.data[i + 1] = gr * k; d1.data[i + 2] = bl * k; d1.data[i + 3] = 255;
      const h = 90 + 165 * Math.sqrt(seam); d2.data[i] = d2.data[i + 1] = d2.data[i + 2] = h; d2.data[i + 3] = 255;
    }
  }
  x1.putImageData(d1, 0, 0); x2.putImageData(d2, 0, 0);
  const map = new THREE.CanvasTexture(c1), bump = new THREE.CanvasTexture(c2);
  map.encoding = THREE.sRGBEncoding; map.anisotropy = 4;
  return { map, bump };
}

function createBall(scene, quality) {
  const C = window.Cordel, tx = C.tela(512, 256, (x, w, h) => { x.fillStyle = '#fbf3dc'; x.fillRect(0, 0, w, h); x.fillStyle = C.TI; for (let l = 0; l < 3; l++) for (let i = 0; i < 6; i++) { const a = (i + .5 * (l % 2)) * w / 6 + 20, b = 50 + l * 78; x.beginPath(); for (let k = 0; k < 5; k++) x.lineTo(a + Math.cos(k * 1.257) * 21, b + Math.sin(k * 1.257) * 21); x.fill(); x.fillRect(a, b - 39, 5, 78); } });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 28, 18), new THREE.MeshBasicMaterial({ map: tx }));
  mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 14), new THREE.MeshBasicMaterial({ color: C.C(C.TI), side: THREE.BackSide })));
  mesh.castShadow = true;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = 'rgba(10,20,12,.8)'; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.fill();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 3;
  scene.add(mesh, shadow);
  const q = new THREE.Quaternion(), axis = new THREE.Vector3();
  let lx = null, lz = 0, gira = 0;
  return {
    mesh,
    update(b, dt, camera, naMao) {
      const d = camera.position.distanceTo(mesh.position), k = b.y > 0.2 && (naMao || b.held) ? 1.04 : 1.27 + 0.45 * clamp((d - 20) / 40, 0, 1);   // só o desenho: 27% maior que a bola da física, na proporção dos personagens
      if (lx !== null) {
        const dx = b.x - lx, dz = b.z - lz, s = Math.hypot(dx, dz);
        if (b.y > 0.2 && (naMao || b.held)) gira = 0;                                    // na mão de alguém ela não rola
        else if (b.y > 0.2 && dt > 0) { gira *= Math.exp(-dt * 0.5); if (gira > 0.05) { q.setFromAxisAngle(axis, gira * dt); mesh.quaternion.premultiply(q); } }      // no ar, segue girando como saiu do chão
        else if (s > 1e-4 && s < 4) { axis.set(dz / s, 0, -dx / s); const g = Math.min(s / (0.11 * k), 2.6); q.setFromAxisAngle(axis, g); mesh.quaternion.premultiply(q); if (dt > 0) gira = Math.min(g / dt, 40); }
      }
      lx = b.x; lz = b.z;
      const y = Math.max(b.y, 0.11);
      mesh.scale.setScalar(k); mesh.position.set(b.x, y - 0.11 + 0.11 * k, b.z);
      const w = 0.36 * k * (1 + y * 0.22); shadow.scale.set(w, w, 1); shadow.position.set(b.x, 0.022, b.z);
      shadow.material.opacity = clamp(0.95 - y * 0.12, 0.25, 0.95);
    }
  };
}

/* Marcas no gramado: aro do jogador, cursor na cabeça e aro do companheiro alvo. */
function createMarks(scene) {
  const flat = (geo, color, op) => {
    const k = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }));      // pouco deslocamento: o aro passa por baixo da bola
    k.rotation.x = -Math.PI / 2; k.position.y = 0.03; k.renderOrder = 4; k.visible = false; scene.add(k); return k;
  };
  const me = flat(new THREE.RingGeometry(0.5, 0.6, 40), 0xf1c64a, 0.95);
  const dash = new THREE.BufferGeometry(), v = [], ix = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
    const a0 = (i + j / 4 * 0.6) / 8 * Math.PI * 2, a1 = (i + (j + 1) / 4 * 0.6) / 8 * Math.PI * 2, n = v.length / 3;
    for (const [r, a] of [[0.55, a0], [0.7, a0], [0.7, a1], [0.55, a1]]) v.push(Math.cos(a) * r, Math.sin(a) * r, 0);
    ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  dash.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); dash.setIndex(ix);
  const mate = flat(dash, 0xffffff, 0.95);
  const tri = new THREE.Shape(); tri.moveTo(-0.17, 0.2); tri.lineTo(0, 0.13); tri.lineTo(0.17, 0.2); tri.lineTo(0, -0.06); tri.closePath();
  const mat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, depthTest: false });
  const cur = new THREE.Group(), back = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(0x1d1710)), front = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(0xf1c64a));
  back.scale.setScalar(1.32); back.position.y = -0.024; back.renderOrder = 20; front.renderOrder = 21; cur.add(back, front); cur.visible = false; scene.add(cur);
  const tag = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(0xffffff)); tag.renderOrder = 19; tag.material.opacity = 0.9; tag.visible = false; scene.add(tag);
  let time = 0;
  return {
    update(u, target, camera, dt, show, b) {
      time += dt;
      // Bola longe: tique branco sobre ela (ou sobre quem conduz)
      const bd = b ? camera.position.distanceTo(tag.position.set(b.x, b.owner ? 2.35 : b.y + 0.75, b.z)) : 0;
      tag.visible = !!(show && b && bd > 20 && !(u && u.hasBall));
      if (tag.visible) { tag.scale.setScalar(clamp(bd / 26, 0.8, 2.2)); tag.quaternion.copy(camera.quaternion); }
      me.visible = cur.visible = !!(show && u && u.onPitch !== false);      // na falta, só a mira
      if (me.visible) {
        const d = camera.position.distanceTo(me.position), k = clamp(d / 15, 1, 2.4);
        me.position.x = u.x; me.position.z = u.z; me.scale.setScalar(clamp(k, 1, 1.5));
        cur.position.set(u.x, 1.0 * (u.ref.height || 180) / 100 + 0.22 + 0.1 * k, u.z); cur.scale.setScalar(k); cur.quaternion.copy(camera.quaternion);
      }
      mate.visible = !!(show && target);
      if (target) { mate.position.x = target.x; mate.position.z = target.z; mate.rotation.z = time * 1.4; }
    }
  };
}

/* ---------- Áudio sintetizado ---------- */
function createAudio(on) {
  let ac = null, master, crowd, crowdF, high, enabled = on, heat = 0, palmaT = 12, posseV = 0, noise, drumT = 0, beat = 0, drums = 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      ac = new A(); master = ac.createGain(); master.gain.value = enabled ? 0.8 : 0;
      const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
      const n = ac.sampleRate * 4; noise = ac.createBuffer(1, n, ac.sampleRate); const d = noise.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.03; b1 = 0.985 * b1 + w * 0.075; b2 = 0.95 * b2 + w * 0.12; d[i] = (b0 + b1 + b2 + w * 0.05) * 0.75; }
      for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
      const layer = (type, f, q, g, rate) => {
        const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.loopEnd = 4 - 4000 / ac.sampleRate; s.playbackRate.value = rate;
        const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
        const ga = ac.createGain(); ga.gain.value = g; s.connect(fl); fl.connect(ga); ga.connect(master); s.start(); return [ga, fl];
      };
      [crowd, crowdF] = layer('bandpass', 520, 0.55, 0.2, 1); [high] = layer('bandpass', 1250, 0.9, 0.03, 1.27);
    } catch (e) { ac = null; }
  }
  const burst = (dur, f0, f1, vol, type = 'bandpass', q = 1, at = 0) => {
    if (!ac || !enabled) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.12, dur * 0.12)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  };
  const tone = (f0, f1, dur, vol, at = 0, type = 'sine') => {
    if (!ac || !enabled) return; const t = ac.currentTime + at, os = ac.createOscillator(), g = ac.createGain(); os.type = type;
    os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); os.connect(g); g.connect(master); os.start(t); os.stop(t + dur + 0.02);
  };
  function whistle(pattern) {
    if (!ac || !enabled) return; let at = 0;
    for (const dur of pattern) {
      const t = ac.currentTime + at, g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.075, t + 0.02); g.gain.setValueAtTime(0.075, t + dur - 0.05); g.gain.linearRampToValueAtTime(0, t + dur);
      lfo.frequency.value = 34; lg.gain.value = 170; lfo.connect(lg);
      for (const f of [2720, 2980]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + dur + 0.02); }
      g.connect(master); lfo.start(t); lfo.stop(t + dur + 0.02); at += dur + 0.13;
    }
  }
  return {
    init, whistle, get on() { return enabled; },
    set(v) { enabled = v; if (v) init(); if (ac) master.gain.setTargetAtTime(v ? 0.8 : 0, ac.currentTime, 0.05); },
    kick(p) { tone(170 + p * 40, 55, 0.1, 0.25 + p * 0.45); burst(0.06, 1800, 700, 0.15 + p * 0.3); },
    passo(k, l) { tone(l ? 104 : 92, 46, .07, .1 + .2 * k); burst(.05, 900 + 300 * k, 420, .09 + .17 * k, 'bandpass', .8); },
    toque() { tone(330, 150, .06, .26, 0, 'triangle'); burst(.03, 2400, 1500, .12); },
    drible() { burst(.26, 500, 3600, .5, 'bandpass', 1.6); tone(190, 520, .16, .16, 0, 'triangle'); burst(.09, 1500, 500, .3, 'bandpass', .9, .12); },
    arranca() { burst(.42, 380, 1900, .38, 'bandpass', 1.1); tone(70, 130, .2, .24); },
    net() { burst(0.35, 5200, 2200, 0.35, 'highpass'); },
    post() { tone(620, 540, 0.5, 0.3, 0, 'triangle'); tone(1410, 1300, 0.3, 0.12); },
    roar(big) { heat = Math.max(heat, big ? 1.5 : 0.9); burst(big ? 5 : 1.8, big ? 520 : 700, big ? 900 : 380, big ? 0.9 : 0.42, 'bandpass', 0.6); if (big) burst(3.5, 1500, 1100, 0.3, 'bandpass', 0.8); },
    // torcida: lamento no quase gol, vaia e palmas ritmadas
    uuh() { heat = Math.max(heat, 1); for (const [f, v] of [[430, .5], [820, .2]]) burst(1.5, f, f * .62, v, 'bandpass', 3.2); },
    vaia(v = 1) { burst(2.4, 300, 235, .34 * v, 'bandpass', 5); burst(2.2, 620, 480, .12 * v, 'bandpass', 5, .1); },
    palmas() { [0, .5, 1, 1.25, 1.5, 2, 2.25, 2.5, 2.75, 3].forEach(t => burst(.07, 1500, 1100, .17, 'bandpass', 1.1, t)); },
    update(m, dt, paused) {
      if (!ac) return;
      if (!paused && m.phase === 'play') { // clima do jogo: fim apertado esquenta, time da casa atrás é empurrado e a posse longa do visitante é vaiada
        const dif = m.score[0] - m.score[1], fim = clamp((m.minute - 75) / 15, 0, 1); if (Math.abs(dif) < 2) heat = Math.max(heat, fim * .55);
        palmaT -= dt; if (palmaT <= 0) { palmaT = 14 + Math.random() * 12; if (dif <= 0 && dif > -3 && m.minute > 55 && m.poss === 0) this.palmas(); }
        posseV = m.poss === 1 ? posseV + dt : 0; if (posseV > 16) { posseV = 0; this.vaia(.6); }
      }
      const b = m.ball, near = (clamp((Math.abs(b.x) - 18) / 32, 0, 1) * (1 - 0.4 * Math.abs(b.z) / FZ)) || 0;
      heat = Math.max(near * 0.55, heat - dt * 0.28);
      const k = paused ? 0.4 : 1, t = ac.currentTime;
      crowd.gain.setTargetAtTime((0.17 + heat * 0.32) * k, t, 0.35); high.gain.setTargetAtTime((0.025 + heat * 0.13) * k, t, 0.35); crowdF.frequency.setTargetAtTime(480 + heat * 260, t, 0.4);
      // Bateria da torcida, ao longe, em ondas
      drumT -= dt; if (drumT <= 0 && enabled) {
        if (beat % 32 === 0) drums = Math.random() < 0.6 + heat ? 1 : 0;
        const st = beat % 8; if (drums && !paused) { if (st === 0 || st === 3 || st === 6) tone(st === 6 ? 92 : 78, 48, 0.2, 0.13 + heat * 0.09); if (st % 2) burst(0.05, 3200, 2600, 0.03, 'highpass'); }
        beat++; drumT += 0.235; if (drumT < -1) drumT = 0;
      }
    },
    close() { if (ac) { try { ac.close(); } catch (e) { /* já fechado */ } ac = null; } }
  };
}

/* O placar final dá o título ao time do usuário? opts.decide = {nome, vantagem, empate} vem da carreira. */
function tituloDe(opts, team, s) { const d = opts.decide; if (!d) return null; const g = s[team] - s[1 - team] + (d.vantagem || 0); return g > 0 || !g && d.empate ? d.nome : null; }

/* ---------- Partida ---------- */
async function start(opts) {
  const st = Object.assign({ matchMinutes: 8, difficulty: 1, camera: 'bola', quality: 'media', sound: true, side: 'direita' }, opts.settings);
  const { home, away } = opts, userTeam = opts.userTeam ?? 0, venue = opts.venue || {};
  const host = document.getElementById('stage') || document.body;
  const root = document.createElement('div'); root.className = 'match'; host.appendChild(root); rootEl = root;
  const canvas = document.createElement('canvas'); root.appendChild(canvas);
  const audio = createAudio(!!st.sound); audio.init();
  const wake = () => audio.init(); root.addEventListener('pointerdown', wake);

  const m = Engine.createMatch(home, away, { halfDur: opts.highlights ? 300 : st.matchMinutes * 30, userTeam, difficulty: st.difficulty, live: true, subs: true, userSubIn: opts.userSubIn ?? null }); m.semFesta = !!opts.semFesta;
  if (opts.drill) opts.drill.setup(m);                              // treino jogável (js/training.js)
  const camera = new THREE.PerspectiveCamera(40, 2, 0.3, 700);
  const rig = CameraRig.create(camera); rig.setMode(st.camera);
  const size = { w: 1, h: 1 }, tmp = new THREE.Vector3();
  let im = null, sombras = null, semTela = false;
  let paused = false, forward = false, over = false, resolveEnd, raf = 0, ro = null, renderer = null, stadium = null, referee = null;
  let togglePause = () => {}, skipCinema = () => false;              // definidas quando a cena estiver pronta
  const ended = new Promise(r => { resolveEnd = r; });

  /* Visão interpolada: o render nunca lê o motor direto. */
  const views = new Map(), models = new Map();
  const vb = Object.create(m.ball), vm = Object.create(m);
  vm.ball = vb; vm.players = []; vm.userPlayer = null;
  const prev = { bx: m.ball.x, by: m.ball.y, bz: m.ball.z };

  const project = (x, y, z) => {
    tmp.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const behind = tmp.z > -0.3;
    tmp.applyMatrix4(camera.projectionMatrix);
    return { x: (tmp.x + 1) / 2 * size.w, y: (1 - tmp.y) / 2 * size.h, behind };
  };
  const hud = HUD.mount(root, {
    m: vm, home, away, competition: [opts.competition, opts.label].filter(Boolean).join(', '), settings: st, userSubIn: opts.userSubIn, userOut: !!opts.userOut,
    toLocal: (x, y) => screenToLocal(x, y, root),
    project,
    aim: (k, tipo) => Engine.shotPreview(m, k, tipo), treino: !!opts.drill, aimPass: (kind, k) => Engine.passPreview(m, kind, k), falta: () => m.fkv || null, faltaPath: (k, a) => Engine.faltaPath(m, k, a), ideal: Engine.FK_IDEAL,
    formSlot: (t, i) => { const f = Engine.FORMS && Engine.FORMS[t.formation]; return f && f[i] ? f[i][0] : null; },
    cameras: CameraRig.MODES, getCamera: () => rig.mode, getFree: () => rig.free, setFree: v => rig.setFree(v), orbit: (dx, dy, zoom) => rig.orbit(dx, dy, zoom), orbitEnd: () => rig.orbitEnd(), setCamera: id => { rig.setMode(id); st.camera = id; if (opts.settings) opts.settings.camera = id; },
    getSound: () => audio.on, setSound: v => { audio.set(v); st.sound = v; if (opts.settings) opts.settings.sound = v; },
    onPause: () => togglePause(), onTap: z => skipCinema(z),
    onForward: () => (forward = !forward)
  });

  let clima = null;
  function cleanup() {
    over = true; cancelAnimationFrame(raf); if (ro) ro.disconnect();
    document.removeEventListener('visibilitychange', onHide);
    if (dbg.cenas) dbg.cenas.dispose();
    hud.destroy(); audio.close();
    for (const k of models.values()) { try { k.dispose(); } catch (e) { console.warn(e); } }
    try { clima && clima.dispose(); } catch (e) { console.warn(e); }
    try { stadium && stadium.dispose(); referee && referee.dispose && referee.dispose(); } catch (e) { console.warn(e); }
    if (sombras) sombras.dispose(); if (im) im.dispose();
    if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
    root.remove(); if (rootEl === root) rootEl = null;
    if (api._cur === dbg) api._cur = null;
  }
  const onHide = () => { if (document.hidden && !paused && (director.kind === 'jogo' || director.kind === 'avanco')) togglePause(); };

  const dbg = { m, vm, rig, hud, camera, audio, st, models };
  api._cur = dbg;
  const director = { kind: 'espera', t: 0 };
  dbg.director = director;

  try {
    st.quality = Imagem.nivel(st.quality); dbg.nivel = st.quality; const NV = Imagem.NIVEL[st.quality];      // 'auto' vira um nível medido no aparelho
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !(NV.hdr && Imagem.hdrOk()), powerPreference: 'high-performance' });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); semTela = true; });
    canvas.addEventListener('webglcontextrestored', () => { semTela = false; if (over) return; for (const k of Players3D.vivos) if (k.refaz) k.refaz(); Imagem.ceu(renderer, scene, venue.time || 'noite'); im.ajusta(); if (director.kind === 'jogo') togglePause(); });
    const alheias = window.Cordel ? Cordel.espera() : null;      // texturas de outras telas (o boneco do menu) não são desta placa
    // Tom, exposição, sombras, névoa e reflexos são definidos por Stadium3D.build
    dbg.renderer = renderer;
    const scene = new THREE.Scene(); dbg.scene = scene;
    await new Promise(r => setTimeout(r, 30));                       // deixa a tela de carregamento aparecer
    // Texturas do estádio: se demorarem ou falharem, a partida começa assim mesmo
    const ready = p => { let t = 0; return Promise.race([Promise.resolve().then(p).catch(e => { console.warn(e); return false; }), new Promise(r => { t = setTimeout(r, 6000, false); })]).finally(() => clearTimeout(t)); };
    let prazo = 0;                                                   // limpo depois: o temporizador pendente prendia a partida na memória
    await Promise.all([Players3D.load ? Promise.race([Players3D.load(), new Promise((_, no) => { prazo = setTimeout(() => no(new Error('Os jogadores 3D não carregaram')), 30000); })]) : null, Stadium3D.preload ? ready(() => Stadium3D.preload()) : null]);
    clearTimeout(prazo);
    const chove = !!(window.Clima && Clima.chove(opts, st)); const hora = chove && venue.time === 'tarde' ? 'dia' : venue.time || 'noite';      // sem pôr do sol na chuva
    stadium = Stadium3D.build(scene, renderer, { home, away, quality: st.quality, chuva: chove, time: hora, capacity: venue.capacity || 30000, venue, competition: opts.competition, label: opts.label, classico: opts.classico });
    dbg.stadium = stadium; if (window.Cordel) Cordel.sobe(renderer, alheias);
    im = dbg.im = Imagem.create(renderer, { look: hora, quality: st.quality }); sombras = Imagem.sombras(scene);
    if (stadium.limit) Object.assign(rig.limit, stadium.limit);
    // Redes: somem só quando a câmera do jogador está atrás delas (a rede tapava a visão do goleiro)
    const nets = [];
    scene.traverse(o => { if (o.isMesh && o.renderOrder === 5 && o.material.transparent) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.min.x > 52 || b.max.x < -52) nets.push({ o, s: Math.sign(b.min.x) }); } });
    const ball = createBall(scene, st.quality), marks = createMarks(scene);
    if (window.Clima) clima = Clima.cria(scene, { quality: st.quality, chuva: chove });
    if (Players3D.createReferee && !opts.drill) { referee = Players3D.createReferee({ quality: st.quality, kit: opts.refKit }); if (referee) scene.add(referee.root); }
    const refP = { ref: { id: 'arb', name: 'Árbitro', height: 182 }, x: 4, z: 9, vx: 0, vz: 0, fx: -1, fz: 0, onPitch: true, act: null, energy: 100, team: -1 };

    const kitOf = p => { const t = p.team === 0 ? home : away; return p.pos === 'GK' && p.slot === 0 || p.ref.pos === 'GK' ? (t.gkKit || t.kit) : t.kit; };
    const ensureView = p => {
      let v = views.get(p);
      if (!v) { v = Object.create(p); v.src = p; v.px = p.x; v.pz = p.z; v.pfx = p.fx; v.pfz = p.fz; v.x = p.x; v.z = p.z; v.fx = p.fx; v.fz = p.fz; v.vx = p.vx; v.vz = p.vz; v.act = null; v.onPitch = p.onPitch; views.set(p, v); }
      return v;
    };
    // Aparência gerada pela carreira pode vir com índices negativos: normaliza sem alterar o original
    const APP = { skin: 6, hair: 16, hairColor: 10, beard: 7, boots: 12 };
    const cleanRef = ref => {
      if (!ref.app) return ref;
      const app = { ...ref.app }; for (const k in APP) if (typeof app[k] === 'number') app[k] = ((Math.round(app[k]) % APP[k]) + APP[k]) % APP[k];
      return { ...ref, app };
    };
    // aparência com defeito não pode impedir a partida: cai no rosto padrão
    const ensureModel = v => {
      let k = models.get(v);
      if (!k && v.onPitch !== false) { const cria = ref => Players3D.create({ ref, kit: kitOf(v), isGK: v.ref.pos === 'GK', quality: st.quality, team: v.team }); try { k = cria(cleanRef(v.ref)); } catch (e) { console.warn('aparência', v.ref.name, e); k = cria({ ...v.ref, app: undefined }); } models.set(v, k); scene.add(k.root); if (window.Cordel) Cordel.sobe(renderer, alheias); }
      return k;
    };
    m.players.forEach(p => ensureModel(ensureView(p)));

    /* ---------- Tamanho e qualidade adaptativa ---------- */
    const ratio0 = Math.min(window.devicePixelRatio || 1, NV.tela);
    const resize = () => {
      size.w = root.clientWidth || 844; size.h = root.clientHeight || 390;
      let r = Math.min(window.devicePixelRatio || 1, { baixa: 1.2, media: 1.6 }[st.quality] || 2) * perf.esc;      // com a etapa de imagem, só o alvo interno encolhe
      renderer.setPixelRatio(r); renderer.setSize(size.w, size.h, false); im.ajusta();
      camera.aspect = size.w / size.h; camera.updateProjectionMatrix(); hud.layout();
    };
    let meiaSombra = false, impar = false;
    const perf = dbg.perf = Imagem.dinamica(im, {
      escala: e => { if (im.hdr) im.escala(e); else resize(); },
      corta: n => { im.limita(n); if (n === 3) { meiaSombra = true; } },
      rebaixa: () => { if ((opts.settings || {}).quality === 'auto') Imagem.guarda(st.quality === 'alta' ? 'media' : 'baixa'); }      // vale da próxima partida em diante
    });
    resize(); ro = new ResizeObserver(resize); ro.observe(root);
    /* foco automático: o jogador mais perto do centro da imagem; só em cenas e replay */
    const eixo = new THREE.Vector3(); let foco = 0;
    function mira(ativo) {
      if (!NV.cena || !ativo) { im.dof(0, 0); im.rastro(0); foco = 0; return; }
      camera.getWorldDirection(eixo); let d = 0, b = 0.3;
      for (const k of Players3D.vivos) { if (!k.root.visible || !k.root.parent) continue; const p = k.root.position; tmp.set(p.x, 1.5, p.z).sub(camera.position); const q = tmp.dot(eixo); if (q < 0.6 || q > 40) continue; const s = Math.sqrt(Math.max(0, tmp.lengthSq() - q * q)) / q + q * 0.006; if (s < b) { b = s; d = q; } }
      if (!d) { im.dof(0, 0); im.rastro(0); foco = 0; return; }
      if (!foco || Math.abs(d - foco) > 2.5) { foco = d; im.corte(); } else foco += (d - foco) * 0.2;
      im.dof(foco, 1); im.rastro(director.kind === 'replay' ? 0.5 : 0.3);
    }
    function desenha() {
      if (semTela) return; if (meiaSombra) { renderer.shadowMap.autoUpdate = false; impar = !impar; renderer.shadowMap.needsUpdate = impar; }
      im.render(scene, camera);
    }

    /* ---------- Gravação para o replay ---------- */
    const REC = 1 / 30, tape = []; let simT = 0, recT = 0, lastShotT = -9;
    function record() {
      if (simT - recT < REC) return; recT = simT;
      const f = { t: simT, b: [m.ball.x, m.ball.y, m.ball.z], p: new Map() };
      for (const p of m.players) if (p.onPitch !== false) f.p.set(p, [p.x, p.z, p.fx, p.fz, p.vx, p.vz, p.act ? p.act.name : null, p.act ? p.act.t : 0, p.act ? p.act.dur : 1, p.act ? p.act.k : null]);
      tape.push(f); while (tape.length > 200) tape.shift();
    }
    function showTape(t) {
      let i = tape.findIndex(f => f.t > t); if (i < 0) i = tape.length - 1; i = Math.max(1, i);
      const a = tape[i - 1], b = tape[i]; if (!b) return;
      const k = clamp((t - a.t) / Math.max(1e-4, b.t - a.t), 0, 1), jump = Math.hypot(b.b[0] - a.b[0], b.b[2] - a.b[2]) > 6;
      const kb = jump ? 1 : k; vb.x = lerp(a.b[0], b.b[0], kb); vb.y = lerp(a.b[1], b.b[1], kb); vb.z = lerp(a.b[2], b.b[2], kb);
      for (const v of vm.players) {
        const q = b.p.get(v.src), p = a.p.get(v.src) || q; v.onPitch = !!q; v.gph = null; if (!q) continue;
        v.x = lerp(p[0], q[0], k); v.z = lerp(p[1], q[1], k); v.fx = lerp(p[2], q[2], k); v.fz = lerp(p[3], q[3], k); v.vx = q[4]; v.vz = q[5];
        if (q[6]) { if (!v.act || v.act.name !== q[6] || q[7] < v.act.t - 0.05) v.act = { name: q[6], t: q[7], dur: q[8], k: q[9] }; v.act.t = p[6] === q[6] ? lerp(p[7], q[7], k) : q[7]; } else v.act = null;
      }
    }

    /* ---------- Gols que viram memória (js/marcas.js): cópia compacta do lance, 15 quadros por segundo ---------- */
    const B64 = { de: u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, para: s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; } };
    function copiaLance(e) {
      const g = director.goalT, Q = tape.filter(f => f.t >= g - 2.8), F = Q.filter((f, i) => i % 2 === 0 || i === Q.length - 1); if (F.length < 12) return null;
      const P = m.players.filter(p => F[F.length - 1].p.has(p)).sort((a, b) => a.team - b.team || (b.ref.pos === 'GK') - (a.ref.pos === 'GK')), n = P.length, buf = new ArrayBuffer(F.length * (8 + n * 9)), v = new DataView(buf), A = [], ix = {}; let o = 0;
      for (const f of F) {
        v.setUint16(o, Math.round((f.t - g + 10) * 1000)); f.b.forEach((q, i) => v.setInt16(o + 2 + i * 2, Math.round(q * 400))); o += 8;
        for (const p of P) {
          const q = f.p.get(p); if (!q) { v.setUint8(o + 7, 255); o += 9; continue; } let a = 0, k = '';
          if (q[6]) { try { k = JSON.stringify(q[9]) || ''; } catch (x) { k = ''; } const id = q[6] + '|' + Math.round(q[8] * 100) + '|' + k; a = ix[id]; if (!a && A.length < 250) { A.push([q[6], Math.round(q[8] * 100) / 100, k ? JSON.parse(k) : null]); a = ix[id] = A.length; } a = a || 0; }
          v.setInt16(o, Math.round(q[0] * 400)); v.setInt16(o + 2, Math.round(q[1] * 400)); v.setUint8(o + 4, Math.round((Math.atan2(q[3], q[2]) / 6.28319 + 1) * 256) & 255); v.setInt8(o + 5, clamp(Math.round(q[4] * 10), -127, 127)); v.setInt8(o + 6, clamp(Math.round(q[5] * 10), -127, 127)); v.setUint8(o + 7, a); v.setUint8(o + 8, a ? clamp(Math.round(q[7] / Math.max(.05, q[8]) * 200), 0, 255) : 0); o += 9;
        }
      }
      const ref = p => { const r = p.ref, a = { ...(r.app || {}) }; return { id: r.id, name: r.name, num: r.num, pos: r.pos, height: r.height, foot: r.foot, app: a, u: p === m.userPlayer ? 1 : 0 }; }, lado = (t, T) => ({ name: T.name, short: T.short, clubId: T.clubId, kit: T.kit, gkKit: T.gkKit, L: P.filter(p => p.team === t).map(ref) });
      const s = lastShotT > g - 2.6 ? Math.round((lastShotT - g) * 100) / 100 : -1;
      return { f: B64.de(new Uint8Array(buf)), n, A, T: [lado(0, home), lado(1, away)], venue: { stadium: venue.stadium, capacity: venue.capacity, time: venue.time }, comp: opts.competition || '', fase: opts.label || '', placar: m.score.slice(), min: Math.max(1, Math.round(m.minute)), t: e.team, acro: e.acro || '', lado: director.side, chute: s };
    }
    const guardaLance = e => { if (!opts.onGol || opts.drill || e.own || !m.userPlayer || e.id !== m.userPlayer.ref.id) return; try { const d = copiaLance(e); if (d) opts.onGol(d); } catch (x) { console.error(x); } };
    /* toca um lance guardado: o motor fica parado, só a fita anda. Resolve no fim ou no toque. */
    dbg.lance = d => new Promise(ok => {
      const u = B64.para(d.f), v = new DataView(u.buffer), h = d.T[0].L.length, P = Array.from({ length: d.n }, (_, i) => m.players.filter(p => p.team === (i < h ? 0 : 1))[i < h ? i : i - h]), tam = 8 + d.n * 9; tape.length = 0;
      for (let o = 0; o + tam <= u.length; o += tam) {
        const f = { t: v.getUint16(o) / 1000, b: [0, 1, 2].map(i => v.getInt16(o + 2 + i * 2) / 400), p: new Map() };
        for (let i = 0; i < d.n && P[i]; i++) { const q = o + 8 + i * 9, a = v.getUint8(q + 7); if (a === 255) continue; const g = v.getUint8(q + 4) / 256 * 6.28319, A = a ? d.A[a - 1] : null; f.p.set(P[i], [v.getInt16(q) / 400, v.getInt16(q + 2) / 400, Math.cos(g), Math.sin(g), v.getInt8(q + 5) / 10, v.getInt8(q + 6) / 10, A && A[0], A ? v.getUint8(q + 8) / 200 * A[1] : 0, A ? A[1] : 1, A && A[2]]); }
        tape.push(f);
      }
      m.score = d.placar.slice(); m.minute = d.min; m.clock = d.min + "'"; const f0 = tape.find(q => q.t >= 10 + d.chute) || tape[0];
      director.mem = ok; Object.assign(director, { kind: 'replay', t: 0, goalT: 10, tt: Math.max(tape[0].t, 7.5), pass: 0, swap: 0, side: d.lado, wait: 0.05 }); director.shot = { kind: 'replay', cam: 0, side: d.lado, x0: f0.b[0], z0: f0.b[2], team: d.t };
      showTape(director.tt); hud.setCinema('memoria');
    });

    /* ---------- Direção ---------- */
    let logI = m.log.length, cutN = m.cut;
    // Melhores momentos (js/moments.js): entre um lance e outro a partida corre na tela de narração
    // Marcas do lance no gramado: uma malha só, refeita enquanto o cartão está na tela
    let chaoM = null;
    const chao = T => {
      if (!T || !T.length) { if (chaoM) chaoM.visible = false; return; }
      if (!chaoM) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4500), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(6000), 4));
        chaoM = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); chaoM.frustumCulled = false; chaoM.renderOrder = 2; scene.add(chaoM);
      }
      const P = chaoM.geometry.attributes.position, C = chaoM.geometry.attributes.color, n = Math.min(1500, T.length / 4), cor = [[1, .8, .06], [1, 1, 1], [1, .2, .12]];
      for (let i = 0; i < n; i++) { const c = cor[T[i * 4 + 2]]; P.setXYZ(i, T[i * 4], .035, T[i * 4 + 1]); C.setXYZW(i, c[0], c[1], c[2], T[i * 4 + 3]); }
      P.needsUpdate = C.needsUpdate = true; chaoM.geometry.setDrawRange(0, n); chaoM.visible = true;
    };
    const mom = opts.highlights && window.Moments ? Moments.mount(root, { m, home, away, fase: opts.fase, project, chao, speed: st.momentSpeed, onSpeed: v => { st.momentSpeed = v; if (opts.settings) opts.settings.momentSpeed = v; },
      onPause: () => togglePause(), onFinish: () => { if (director.kind === 'avanco') { mom.hide(); fulltime(true); } }, onGoal: () => { audio.net(); audio.roar(true); } }) : null;
    m.semGolEu = !!mom || !!opts.primeiro; m.primeiro = !!opts.primeiro;      // fora da tela (narração, simular o resto) o seu jogador passa a bola: gol seu é sempre jogado
    dbg.mom = mom;
    const snap = () => { for (const p of m.players) { const v = ensureView(p); v.px = p.x; v.pz = p.z; v.pfx = p.fx; v.pfz = p.fz; v.pgph = p.gph; } prev.bx = m.ball.x; prev.by = m.ball.y; prev.bz = m.ball.z; };
    function toFeed() { if (mom.live) { mom.leave(); hud.wipe(); } director.kind = 'avanco'; director.t = 0; rig.cinema(null); hud.setCinema('momentos'); mom.show(); }
    function feed(real) {
      const s = mom.advance(real, () => { Engine.step(m, DT); simT += DT; }); logI = m.log.length;
      if (m.phase === 'halftime' && !director.passedHalf) { mom.hide(); snap(); sync(1); halftime(); return; }
      if (m.finished || m.phase === 'fulltime') { mom.hide(); snap(); sync(1); fulltime(false); return; }
      if (s) mom.call(s, () => {
        tape.length = 0; cutN = m.cut; acc = 0; m.userFeedback.length = 0; snap(); sync(1); hud.wipe(); mom.hide();
        director.kind = 'jogo'; director.t = 0; director.hold = 0.25; hud.setCinema(null); rig.cinema(null); rig.cut(); hud.releaseAll();
      });
    }
    function toPlay() { if (director.mem) { const f = director.mem; director.mem = null; director.kind = 'mem'; f(); return; } if (mom && (!mom.live || m.phase === 'goal' || mom.core.done(0))) { toFeed(); return; } director.kind = 'jogo'; director.t = 0; hud.setCinema(null); rig.cinema(null); hud.releaseAll(); }
    function startReplay() {
      const e = director.ev, g = director.goalT, side = director.side;
      if (tape.length < 20 || forward || st.replay === false) { toPlay(); return; }
      const f = tape.find(q => q.t >= (g - lastShotT < 2.2 ? lastShotT : g - 1)) || tape[0];
      director.kind = 'replay'; director.t = 0; director.tt = g - 2.4; director.pass = 0; director.swap = 0;
      director.shot = { kind: 'replay', cam: 0, side, x0: f.b[0], z0: f.b[2], team: e.team };
      hud.wipe(); hud.setCinema('replay'); director.wait = 0.28;
    }
    skipCinema = z => {
      if (mom && mom.prep && director.kind === 'jogo') return z !== 'livre';        // a contagem nunca é pulada: só o direcional e a Corrida respondem
      if (director.kind === 'replay' && director.t > 0.35) { hud.wipe(); toPlay(); return true; }
      if (director.kind === 'gol' && director.t > 1.2) { startReplay(); return true; }
      return director.kind === 'replay' || (director.kind === 'gol' && director.cut);
    };
    let quaseT = null;
    // gol que vale mais: virada, empate ou vitória no fim ganham festa e legenda próprias
    function drama(e) {
      const s = m.score, t = e.team, d = s[t] - s[1 - t], tarde = m.minute >= 85; let txt = '';
      const atras = m.log.filter(x => x.type === 'goal').slice(0, -1).reduce((a, x) => { a.p[x.team]++; a.v = a.v || a.p[1 - t] > a.p[t]; return a; }, { p: [0, 0], v: false }).v;
      if (d === 1 && atras) txt = tarde ? 'Virada no fim!' : 'Virou o jogo!'; else if (d === 1 && tarde) txt = 'Gol da vitória no fim!'; else if (!d && tarde) txt = 'Empate no fim!';
      if (e.acro) { txt = e.acro === 'bicicleta' ? 'De bicicleta!' : 'De peixinho!'; hud.say && hud.say(txt); if (t === 0 && stadium.festa) stadium.festa({ papel: 10 }); return; }
      if (m.semFesta && m.userPlayer && e.id === m.userPlayer.ref.id && !e.own) { hud.say && hud.say('Gol, sem comemorar'); return; }
      if (!txt) return; hud.say && hud.say(txt); if (t === 0 && stadium.festa) stadium.festa({ papel: 10, sinalizador: 14, bandeirao: 14 });
    }
    /* Reações durante o jogo, só no visual: quem perde o gol leva as mãos à cabeça, quem faz a falta reclama. Some se a bola voltar para perto. */
    const reac = new Map(); let chutou = null;
    const reage = (id, nome, dur, espera = 0) => { const p = m.players.find(q => q.ref.id === id && q.onPitch !== false); if (p && p.ref.pos !== 'GK') reac.set(p, { t0: simT + espera, dur, act: { name: nome, t: 0, dur, ph0: 0.08 } }); };
    function reacao(p) {
      const r = reac.get(p); if (!r) return null; const t = simT - r.t0; if (t < 0) return null;
      if (t > r.dur || p.act || p.hasBall || p.kick || m.phase === 'goal' || m.phase === 'play' && Math.hypot(p.x - m.ball.x, p.z - m.ball.z) < 5) { reac.delete(p); return null; }
      r.act.t = t; return r.act;
    }
    function events() {
      if (quaseT && m.phase !== 'goal' && simT - quaseT.t > 0.5) { const b = m.ball; if (simT - quaseT.t > 2.2) quaseT = null; else if (Math.abs(b.x) > FX && Math.abs(b.z) < 6.5 && b.y < 4.4) { quaseT = null; audio.uuh(); reage(chutou, 're_cabeca', 2.7, 0.1); } }      // passou raspando
      for (; logI < m.log.length; logI++) {
        const e = m.log[logI];
        if (cenas) cenas.event(e);
        hud.event(e); if (stadium.onEvent) stadium.onEvent({ ...e, ball: { x: m.ball.x, y: m.ball.y, z: m.ball.z } });
        switch (e.type) {
          case 'shot': chutou = e.id; lastShotT = simT; quaseT = { t: simT, team: e.team }; break;
          case 'goal':
            quaseT = null; audio.net(); if (e.team === 1) audio.vaia(.8); else audio.roar(true); audio.whistle([0.5]); drama(e);
            if (!forward) Object.assign(director, { kind: 'gol', t: 0, ev: e, goalT: simT, cut: false, side: Math.sign(m.ball.x) || 1 });
            break;
          case 'save': reage(chutou, Math.random() < 0.6 ? 're_cabeca' : 're_irrita', 2.5, 0.5); quaseT = null; audio.roar(false); if (e.team === 1) audio.uuh(); break;
          case 'chance': audio.roar(false); break;
          case 'post': reage(chutou, 're_cabeca', 2.8, 0.3); quaseT = null; audio.post(); audio.uuh(); break;
          case 'foul': reage(e.id, ['re_calma', 're_bravo', 're_irrita'][Math.floor(Math.random() * 3)], 2.8, 0.9); if (e.team === 1) audio.vaia(); audio.whistle([0.32]); break;
          case 'penalty': case 'offside': if (e.type === 'offside') reage(e.id, 're_irrita', 2.6, 0.4); audio.whistle([0.32]); break;
          case 'yellow': case 'red': audio.whistle([0.2, 0.3]); break;
          case 'halftime': audio.whistle([0.35, 0.6]); break;
          case 'fulltime': audio.whistle([0.3, 0.3, 0.8]); break;
          default: break;
        }
      }
    }
    const nearestOf = team => vm.players.filter(v => v.team === team && v.onPitch !== false).sort((a, b) => Math.hypot(a.x - vb.x, a.z - vb.z) - Math.hypot(b.x - vb.x, b.z - vb.z))[0];
    async function halftime() {
      director.kind = 'intervalo'; hud.setCinema('ambiente'); rig.cinema({ kind: 'ambiente' });
      const s = Engine.result ? Engine.result(m).stats : m.stats;
      if (!forward) await hud.panel('halftime', s);
      if (over) return; hud.wipe(); await new Promise(r => setTimeout(r, 260)); director.passedHalf = true; toPlay(); audio.whistle([0.45]);
    }
    async function fulltime(quit) {
      director.kind = 'fim'; hud.setCinema('ambiente'); rig.cinema({ kind: 'ambiente' });
      if (quit) { try { Engine.simulateToEnd(m); } catch (e) { console.error(e); } logI = m.log.length; }
      const result = Engine.result(m); if (cenas && cenas.result()) result.penAsk = cenas.result(); sync(1, 0);
      if (cenas && cenas.fim && !quit && !forward && !opts.drill) { try { await cenas.fim(result); } catch (e) { console.error(e); } if (over) return; director.kind = 'fim'; hud.setCinema('ambiente'); rig.cinema({ kind: 'ambiente' }); }
      await hud.panel('fulltime', result);
      resolveEnd({ result, aborted: false });                  // sair simula o resto: o resultado é completo e vale
    }
    togglePause = async () => {
      if (paused) { hud.closePanel(); return; }
      if (director.kind !== 'jogo' && director.kind !== 'gol' && (director.kind !== 'avanco' || mom.calling)) return;
      paused = true; const v = await (opts.drill ? opts.drill.pause() : hud.panel('pause')); if (over) return;
      paused = false; last = performance.now();
      if (v === 'quit' && !opts.drill) { if (mom) mom.hide(); fulltime(true); }
    };

    /* ---------- Entrada ---------- */
    let target = null;
    const pending = { pass: false, through: false, lob: false, slide: false, call: false, skill: false, shootPower: null, shootTipo: null, fk: null, passPower: null, passHold: 0 };
    function readInput() {
      const i = hud.input(); rig.stick(i.mag, i.ang);
      for (const k of ['pass', 'through', 'lob', 'slide', 'call', 'skill']) if (i[k]) pending[k] = true;
      if (i.shootPower !== null) { pending.shootPower = i.shootPower; pending.shootTipo = i.shootTipo; pending.fk = i.fk; }
      if (i.cross) pending.cross = true; if (i.skill && i.skillA != null) { const B = rig.basis(), c = Math.cos(i.skillA), s = Math.sin(i.skillA); pending.skillDir = { x: B.right.x * c + B.fwd.x * s, z: B.right.z * c + B.fwd.z * s }; }      // gesto na tela vira direção no campo
      if (i.pass || i.through || i.lob) { pending.passPower = i.passPower; pending.passHold = i.passHold; }
      const b = rig.basis();
      return { mx: b.right.x * i.sx + b.fwd.x * i.sy, mz: b.right.z * i.sx + b.fwd.z * i.sy, sprint: i.sprint, shootHeld: i.shootHeld, tackle: i.tackle, passKind: i.passKind, passLoad: i.passLoad, cam: b.fwd };
    }
    const flush = () => { pending.cross = false; pending.skillDir = null; pending.pass = pending.through = pending.lob = pending.slide = pending.call = pending.skill = false; pending.shootPower = pending.passPower = pending.fk = null; pending.passHold = 0; };
    function pickTarget(i) {
      const u = vm.userPlayer; if (!u || !u.hasBall) return null;
      if ('passHint' in m) return m.passHint ? ensureView(m.passHint) : null;            // o motor já diz quem recebe
      const n = Math.hypot(i.mx, i.mz), dx = n > 0.2 ? i.mx / n : u.fx, dz = n > 0.2 ? i.mz / n : u.fz; let best = null, bs = 0.25;
      for (const v of vm.players) {
        if (v.team !== u.team || v === u || v.onPitch === false) continue;
        const x = v.x - u.x, z = v.z - u.z, d = Math.hypot(x, z); if (d < 2 || d > 45) continue;
        const c = (x * dx + z * dz) / d; if (c < 0.7) continue;
        const s = c * 2 - 1 - d / 90 + (v === target ? 0.12 : 0); if (s > bs) { bs = s; best = v; }
      }
      return best;
    }

    /* ---------- Sincronização motor -> visão ---------- */
    const embaixa = { name: 'embaixa', t: 0, dur: 99, ph0: 0, rt: 1 };                      // antes da bola rolar, seu jogador aquece com a bola
    function sync(alpha) {
      vm.players.length = 0;
      for (const p of m.players) {
        const v = ensureView(p), dx = p.x - v.px, dz = p.z - v.pz, k = dx * dx + dz * dz > 4 ? 1 : alpha;
        v.x = lerp(v.px, p.x, k); v.z = lerp(v.pz, p.z, k); v.fx = lerp(v.pfx, p.fx, k); v.fz = lerp(v.pfz, p.fz, k);
        v.vx = p.vx; v.vz = p.vz; v.act = p.act || reacao(p); v.onPitch = p.onPitch; vm.players.push(v);
        const gd = v.pgph == null ? 0 : p.gph - v.pgph; v.gph = p.gph - (gd - Math.round(gd)) * (1 - k);                       // fase da passada no mesmo instante da bola
      }
      vm.userPlayer = m.userPlayer ? ensureView(m.userPlayer) : null;
      const b = m.ball, far = Math.hypot(b.x - prev.bx, b.z - prev.bz) > 3 ? 1 : alpha;
      vb.x = lerp(prev.bx, b.x, far); vb.y = lerp(prev.by, b.y, far); vb.z = lerp(prev.bz, b.z, far);
    }
    // Cutscenes (js/scenes.js): param o motor, tomam a câmera e devolvem o lance
    const cenas0 = window.Scenes && opts.scenes !== false && st.scenes !== false, ctxCenas = cenas0 && { m, quer: () => !['gols', 'nenhuma'].includes(st.scenes), modo: { gols: 'gols', nenhuma: 'nenhuma' }[st.scenes] || 'todas', momentos: !!mom || !!opts.drill, quality: st.quality, pontos: () => stadium.pontos, esconde: (q, sim) => stadium.esconde && stadium.esconde(q, sim), festa: q => stadium.festa && stadium.festa(q), ruge: () => audio.roar(true), primeiro: opts.primeiro ? { feito: false } : null, titulo: s => tituloDe(opts, userTeam, s), perdeu: s => !!(opts.decide && opts.decide.penaltis) && !tituloDe(opts, userTeam, s), memoria: opts.memoria, minha: opts.minha || null, fala: t => hud.say && hud.say(t), classico: !!opts.classico, vm, scene, camera, host: root, hud, rig, director, ensureView, ensureModel, rel: opts.rel, toPlay,
      cap: venue.capacity || 30000, userName: m.userPlayer ? m.userPlayer.ref.name : '', ball: { set(x, y, z) { vb.x = x; vb.y = y; vb.z = z; } },
      resync() { for (const p of m.players) { const v = ensureView(p); v.px = p.x; v.pz = p.z; v.pfx = p.fx; v.pfz = p.fz; } prev.bx = m.ball.x; prev.by = m.ball.y; prev.bz = m.ball.z; acc = 0; sync(1); }, juiz: referee ? { view: refP, model: referee } : null, kit: kitOf, limpo: cleanRef, torcida: t => stadium.onEvent && stadium.onEvent({ type: 'chance', team: t }), grande: /final|decis|cl[aá]ssico/i.test([opts.competition, opts.label].join(' ')), som: k => { if (k === 'apito') audio.whistle([0.5]); else audio.roar(true); } };
    let cenas = cenas0 ? Scenes.forMatch(ctxCenas) : null; if (cenas && window.Scenes2 && !opts.drill) cenas = Scenes2.junta(cenas, ctxCenas);      // confusão, cartão e camisa (js/scenes2.js)
    if (cenas && window.Scenes3 && !opts.drill) cenas = Scenes3.junta(cenas, ctxCenas);      // gols que valem a carreira e a taça no palco (js/scenes3.js)
    dbg.cenas = cenas;
    let lastOwnerSpeed = 0, exag = null;
    function stepEngine(inp) {
      for (const p of m.players) { const v = ensureView(p); v.px = p.x; v.pz = p.z; v.pfx = p.fx; v.pfz = p.fz; v.pgph = p.gph; }
      prev.bx = m.ball.x; prev.by = m.ball.y; prev.bz = m.ball.z;
      Engine.setInput(m, { ...inp, ...pending });
      Engine.step(m, DT); if (opts.drill) opts.drill.step(DT); flush(); simT += DT; record();
      const s = Math.hypot(m.ball.vx, m.ball.vy, m.ball.vz), dv = s - lastOwnerSpeed; lastOwnerSpeed = s;
      if (dv > 3.2 && m.phase === 'play') audio.kick(clamp((s - 6) / 24, 0, 1));
      if (m.cut !== cutN) {                                              // reposicionamento em bloco: corte seco
        cutN = m.cut; if (director.kind === 'jogo') rig.cut();
        for (const p of m.players) { const v = ensureView(p); v.px = p.x; v.pz = p.z; v.pfx = p.fx; v.pfz = p.fz; }
        prev.bx = m.ball.x; prev.by = m.ball.y; prev.bz = m.ball.z;
      }
      if (!opts.drill) events();
    }
    function moveReferee(dt) {
      const b = vm.ball, u = vm.userPlayer; let gx = clamp(b.x * 0.86 - 7, -44, 44), gz = clamp(b.z + (b.z > 0 ? -10 : 10), -28, 28);
      if (u && u.onPitch !== false) {                                   // sai do caminho do usuário e da câmera
        for (const [x, z, r] of [[u.x, u.z, 7], [camera.position.x, camera.position.z, 8]]) { const ox = refP.x - x, oz = refP.z - z, q = Math.hypot(ox, oz) || 1; if (q < r) { gx = refP.x + ox / q * 9; gz = refP.z + oz / q * 9; } }
      }
      const dx = gx - refP.x, dz = gz - refP.z, d = Math.hypot(dx, dz), w = d < 2 ? 0 : Math.min(6.4, d * 0.55);
      const k = 1 - Math.exp(-dt * 3); refP.vx += (dx / (d || 1) * w - refP.vx) * k; refP.vz += (dz / (d || 1) * w - refP.vz) * k;
      refP.x += refP.vx * dt; refP.z += refP.vz * dt;
      const fx = b.x - refP.x, fz = b.z - refP.z, n = Math.hypot(fx, fz) || 1; refP.fx = fx / n; refP.fz = fz / n;
    }

    /* ---------- Laço ---------- */
    let last = performance.now(), acc = 0, fpsEl = null, fN = 0, fT = 0, fP = 0;
    if (opts.settings && opts.settings.fps) { fpsEl = document.createElement('div'); fpsEl.className = 'm-fps'; root.appendChild(fpsEl); }
    function frame(now) {
      if (over) return;
      raf = requestAnimationFrame(frame);
      const ms = now - last; last = now; if (ms <= 0) return;
      const real = Math.min(ms / 1000, 0.1); if (opts.adaptive !== false && director.kind !== 'avanco' && director.t > 1) perf.passo(ms, real);
      if (fpsEl) { fN++; fT += ms; if (ms > fP) fP = ms; if (fT > 500) { fpsEl.textContent = Math.round(fN * 1000 / fT) + ' fps, pior ' + Math.round(fP) + ' ms, ' + st.quality; fN = fT = fP = 0; } }
      tick(real);
      if (director.kind !== 'avanco') desenha();
    }
    function tick(real) {
      if (director.kind === 'avanco') { if (!paused) feed(real); audio.update(m, real, paused); return; }
      const RITMO = 0.87; let viewDt = paused ? 0 : director.kind === 'jogo' ? real * RITMO : real;      // ritmo com a bola rolando: jogadores, bola e animações juntos
      const k = director.kind; director.t += viewDt;
      if (!paused && (k === 'jogo' || k === 'gol')) {
        const inp = k === 'jogo' ? readInput() : { mx: 0, mz: 0, sprint: false };
        if (forward && m.userPlayer && m.userPlayer.onPitch !== false) forward = false;
        if (mom && mom.prep) { acc = 0; if (!mom.conta(real)) flush(); }
        else if (director.hold > 0) { director.hold -= real; acc = 0; } else acc += real * (forward ? 14 : RITMO);          // melhores momentos: um respiro para se situar
        const t0 = performance.now(), cap = forward ? 90 : 6; let n = 0;
        while (acc >= DT && n < cap && director.kind === k) {
          stepEngine(inp); acc -= DT; n++;
          if (cenas && cenas.check(forward)) break;
          if (mom && mom.live && k === 'jogo' && mom.tick(DT) && m.phase !== 'halftime' && !m.finished) { toFeed(); return; }
          if (m.phase === 'halftime' && !director.passedHalf) { halftime(); break; }
          if (m.finished || m.phase === 'fulltime') { fulltime(false); break; }
          if (forward && performance.now() - t0 > 14) break;
        }
        if (acc > DT * 2) acc = DT * 0.999;                                       // aparelho lento: câmera lenta em vez de travar
        if (director.kind !== 'cena') sync(clamp(acc / DT, 0, 1)); if (k === 'jogo') target = pickTarget(inp);
        if (forward) viewDt = real * 2;
      }
      if (director.kind === 'gol') {
        const u = director.ev;
        if (!director.cut && director.t > (u.acro ? 2.2 : 1.0)) {      // bicicleta e peixinho: espera ele se levantar
          director.cut = true; guardaLance(u); const who = u.own ? nearestOf(u.team) : vm.players.find(v => v.ref.id === u.id) || vm.players.find(v => v.ref.name === (u.name || u.by));
          if (who && !(m.semFesta && who === m.userPlayer) && cenas && cenas.goal(who, startReplay)) { cenas.update(0); return; }
          if (who) { director.who = who; hud.setCinema('gol'); rig.cinema({ kind: 'gol', target: who }); }
        }
        if (director.t > 4.05 || m.phase !== 'goal' && director.t > 0.3) startReplay();
      } else if (director.kind === 'replay' && !paused) replay(real);
      rig.update(viewDt, vm);
      if (director.kind === 'cena' && cenas) cenas.update(viewDt);
      if (director.kind === 'replay') viewDt *= director.rate || 0.5;
      camera.updateMatrixWorld();
      const play = director.kind === 'jogo';
      for (const n of nets) n.o.visible = !(play && camera.position.x * n.s > 53.5 && camera.position.y < 7 && Math.abs(camera.position.z) < 9);
      const star = director.kind === 'gol' && director.cut && rig.inCinema ? camera.position.distanceTo(tmp.set(director.who.x, 1, director.who.z)) : 0;
      const brinca = director.kind === 'abertura' && vm.userPlayer && vm.userPlayer.line !== 'G' && vm.userPlayer.onPitch !== false; if (brinca) vm.userPlayer.act = embaixa;
      for (const v of vm.players) {
        if (director.kind === 'cena' && cenas && cenas.owns(v)) continue;
        const q = ensureModel(v); if (!q) continue;
        q.root.visible = v.onPitch !== false && !(play && v !== vm.userPlayer && Math.hypot(v.x - camera.position.x, v.z - camera.position.z) < 1.7 && camera.position.y < 4.5)
          && !(star && v !== director.who && Math.hypot(v.x - camera.position.x, v.z - camera.position.z) < star * 0.8);
        if (q.root.visible) q.update(v, vm, viewDt, camera);
      }
      if (referee && !(director.kind === 'cena' && cenas && cenas.juiz)) { referee.root.visible = director.kind !== 'replay' && director.kind !== 'cena' && !(play && Math.hypot(refP.x - camera.position.x, refP.z - camera.position.z) < 3.5); if (referee.root.visible && !paused) { moveReferee(viewDt); referee.update(refP, vm, viewDt, camera); } }
      if (brinca && models.get(vm.userPlayer)) Players3D.bolaNoPe(models.get(vm.userPlayer), vm.userPlayer, vb);
      ball.update(vb, viewDt, camera, director.kind === 'cena');
      marks.update(vm.userPlayer, play && target, camera, real, play && !(m.fkv), vb);
      (exag = exag || Exagero.cria(scene, { passo: audio.passo, toque: audio.toque, drible: audio.drible, arranca: audio.arranca }))(vm, models, vb, viewDt, director.kind === 'jogo' && !paused, m.t);
      if (clima) clima.update(viewDt, camera, director.kind === 'jogo' ? m : null);
      if (stadium.update) stadium.update(viewDt, vm); mira(director.kind === 'cena' || director.kind === 'replay' || director.kind === 'gol' && director.cut);
      if (stadium.setShadowFocus && cenas && cenas.foco && renderer.shadowMap.enabled) stadium.setShadowFocus(clamp(cenas.foco.x, -50, 50), clamp(cenas.foco.z, -30, 30), foco ? (foco < 6 ? 7 : foco < 14 ? 14 : 30) : 30);
      if (sombras) sombras.update(ball.mesh);
      if (mom && !paused && play) mom.guia(real);
      hud.update(vm, viewDt); audio.update(m, real, paused || director.kind === 'fim');
    }
    function replay(real) {
      if (director.wait > 0) { director.wait -= real; if (director.wait <= 0) rig.cinema(director.shot); return; }
      const g = director.goalT, slow = director.pass === 0 ? (director.tt > g - 0.7 ? 0.5 : 0.8) : 0.42;
      director.rate = slow; director.tt += real * slow; showTape(director.tt);
      const end = director.pass === 0 ? g + 0.25 : g + 0.75;
      if (director.tt >= end) {
        if (director.pass === 0) { director.pass = 1; director.tt = g - 1.15; showTape(director.tt); director.alt = (director.alt || 0) % 3 + 1; rig.cinema({ ...director.shot, cam: director.alt }); }      // o segundo ângulo varia a cada gol
        else { hud.wipe(); toPlay(); }
      }
    }
    dbg.tick = tick; dbg.render = desenha; dbg.toPlay = toPlay; dbg.stop = () => { cancelAnimationFrame(raf); };

    sync(1); rig.update(0, vm);
    rig.cinema({ kind: 'abertura', dur: 8, quem: !opts.drill && !mom && m.userPlayer && m.userPlayer.onPitch !== false && m.userPlayer.line !== 'G' && window.ASSETS.playerPack ? m.userPlayer : null }); director.kind = 'abertura'; hud.setCinema('abertura');
    hud.update(vm, 0); 
    { const amostra = [...models.values()].slice(0, 2); amostra.forEach(k => k._setLod(0)); im.aquece(scene, camera); }      // compila tudo antes da bola rolar
    { const fila = [...models.values()]; const vai = () => { if (over || !fila.length) return; fila.shift().aquece(); setTimeout(vai, 60); }; setTimeout(vai, 400); }
    document.addEventListener('visibilitychange', onHide);
    raf = requestAnimationFrame(t => { last = t - 16; hud.ready(); frame(t); });
    if (opts.adm) { await new Promise(r => setTimeout(r, 300)); toPlay(); await opts.adm(dbg); cleanup(); return { aborted: true }; }      // Menu ADM: toca uma cena e sai
    if (opts.drill) await opts.drill.intro(dbg, resolveEnd);
    if (!opts.skipIntro) await hud.panel('intro', { venue: venue.stadium, auto: 14000 });
    hud.wipe(); await new Promise(r => setTimeout(r, 260)); if (cenas && !opts.skipIntro) await cenas.entrance(); toPlay(); audio.whistle([0.55]); acc = 0;
    const out = await ended; cleanup(); return out;
  } catch (err) { cleanup(); throw err; }
}

const api = { start, screenToLocal, _cur: null };
return api;
})();
if (typeof window !== 'undefined') window.Match = Match;
