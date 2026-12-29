/* Renderização 3D da partida (Three.js r128). Coordenadas do motor = metros:
 * X = comprimento (gols em ±52.5), Z = largura (±34), Y = altura. */
const Render = (() => {
'use strict';
const T = window.THREE;
const SKINS = [0xf1c27d, 0xd9a066, 0x8d5524, 0xffdbac, 0xc68642, 0x5c3a21];
const HAIRS = [0x1a1a1a, 0x4a2c17, 0xd4a017, 0x7a1f1f, 0x9e9e9e];
const BOOTS = [0x151515, 0xffffff, 0xe8c200, 0x2d7dff, 0xd62828];
const FX = 52.5, FZ = 34, GH = 3.66;

let renderer, scene, camera, glCanvas;
let models = [], ball = null, ballBlob = null, youRing = null, shadowMat = null;
let stadiumBuilt = false;
const camPos = new T.Vector3(), camLook = new T.Vector3();

function init(canvas) {
  glCanvas = canvas;
  renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(0x0b3d1c, 1);
  scene = new T.Scene();
  scene.fog = new T.Fog(0x0b3d1c, 60, 130);
  camera = new T.PerspectiveCamera(60, 1, 0.1, 400);
  scene.add(new T.HemisphereLight(0xeaffea, 0x1d4a22, 1.0));
  const sun = new T.DirectionalLight(0xffffff, 0.75);
  sun.position.set(20, 60, 30);
  scene.add(sun);
  shadowMat = new T.MeshBasicMaterial({ map: canvasTex(64, 64, radialGrad), transparent: true, depthWrite: false });
  buildStadium();
  resize();
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

function radialGrad(g, w, h) {
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}

// Campo em metros: 10 px por metro; canvas topo = Z negativo
function drawPitch(g) {
  const pxm = 10;
  g.setTransform(pxm, 0, 0, pxm, 0, 0);
  g.translate(FX, FZ);                       // (x, z) em metros com origem no canto
  g.fillStyle = '#0f4a22'; g.fillRect(-FX, -FZ, 2 * FX, 2 * FZ);
  const n = 12, sh = 2 * FZ / n;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#2e8b3e' : '#279336'; g.fillRect(-FX, -FZ + i * sh, 2 * FX, sh); }
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 0.12;
  g.strokeRect(-FX, -FZ, 2 * FX, 2 * FZ);
  g.beginPath(); g.moveTo(0, -FZ); g.lineTo(0, FZ); g.stroke();
  g.beginPath(); g.arc(0, 0, 9.15, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(0, 0, 0.25, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  for (const s of [-1, 1]) {
    g.strokeRect(s > 0 ? FX - 16.5 : -FX, -20.15, 16.5, 40.3);
    g.strokeRect(s > 0 ? FX - 5.5 : -FX, -9.15, 5.5, 18.3);
    g.beginPath(); g.arc(s * (FX - 11), 0, 0.25, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  }
}

function buildStadium() {
  if (stadiumBuilt) return;
  stadiumBuilt = true;
  const pitch = new T.Mesh(new T.PlaneGeometry(2 * FX, 2 * FZ),
    new T.MeshLambertMaterial({ map: canvasTex(1050, 680, drawPitch) }));
  pitch.rotation.x = -Math.PI / 2;
  scene.add(pitch);
  const ground = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshLambertMaterial({ color: 0x0b3d1c }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02;
  scene.add(ground);
  const crowd = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#2a2a33'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `hsl(${Math.random() * 360},55%,${30 + Math.random() * 35}%)`;
      g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
  });
  crowd.wrapS = crowd.wrapT = T.RepeatWrapping; crowd.repeat.set(10, 2);
  const standMat = new T.MeshLambertMaterial({ map: crowd });
  for (const [x, z, ry, len] of [[0, -44, 0, 120], [0, 44, Math.PI, 120], [-64, 0, Math.PI / 2, 90], [64, 0, -Math.PI / 2, 90]]) {
    const m = new T.Mesh(new T.PlaneGeometry(len, 14), standMat);
    m.position.set(x, 7, z); m.rotation.y = ry; scene.add(m);
  }
  buildGoal(-FX, -1);
  buildGoal(FX, 1);
  // bola
  const ballTex = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b';
    for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 4, 0, Math.PI * 2); g.fill(); }
  });
  ball = new T.Mesh(new T.SphereGeometry(0.22, 18, 12), new T.MeshLambertMaterial({ map: ballTex }));
  scene.add(ball);
  ballBlob = new T.Mesh(new T.PlaneGeometry(0.9, 0.9), shadowMat);
  ballBlob.rotation.x = -Math.PI / 2; ballBlob.position.y = 0.02; scene.add(ballBlob);
  youRing = new T.Mesh(new T.RingGeometry(0.75, 0.9, 32),
    new T.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.9, depthWrite: false }));
  youRing.rotation.x = -Math.PI / 2; youRing.position.y = 0.02; scene.add(youRing);
}

function buildGoal(xLine, dir) {
  const depth = 2.0 * dir, h = 2.44;
  const white = new T.MeshLambertMaterial({ color: 0xffffff });
  const netTex = canvasTex(64, 64, (g, w, hh) => {
    g.clearRect(0, 0, w, hh); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2;
    for (let i = 0; i <= 64; i += 8) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, hh); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
  });
  netTex.wrapS = netTex.wrapT = T.RepeatWrapping;
  const netMat = new T.MeshLambertMaterial({ map: netTex, transparent: true, side: T.DoubleSide, opacity: 0.85 });
  const add = m => { scene.add(m); return m; };
  for (const z of [-GH, GH]) add(new T.Mesh(new T.BoxGeometry(0.12, h, 0.12), white)).position.set(xLine, h / 2, z);
  add(new T.Mesh(new T.BoxGeometry(0.12, 0.12, 2 * GH + 0.12), white)).position.set(xLine, h, 0);
  const back = add(new T.Mesh(new T.PlaneGeometry(2 * GH, h), netMat));
  back.rotation.y = Math.PI / 2; back.position.set(xLine + depth, h / 2, 0);
  const top = add(new T.Mesh(new T.PlaneGeometry(Math.abs(depth), 2 * GH), netMat));
  top.rotation.x = -Math.PI / 2; top.position.set(xLine + depth / 2, h, 0);
  for (const z of [-GH, GH]) {
    const s = add(new T.Mesh(new T.PlaneGeometry(Math.abs(depth), h), netMat));
    s.rotation.y = 0; s.position.set(xLine + depth / 2, h / 2, z);
  }
}

// Jogador humanoide 3D articulado (1 unidade = 1 m; altura ~1.8 m)
function makeHuman(team, pos, num, app, kitColor, shortsColor, isGK) {
  const kit = kitColor;
  const shortsC = isGK ? 0x1b1b1b : shortsColor;
  const M = c => new T.MeshLambertMaterial({ color: c });
  const mKit = M(kit), mShorts = M(shortsC), mSock = M(isGK ? 0x1b1b1b : kit);
  const mBoot = M(BOOTS[app.boots % BOOTS.length]), mSkin = M(SKINS[app.skin % SKINS.length]);
  const mHair = M(HAIRS[app.hair % HAIRS.length]);
  const mHand = isGK ? M(0x111111) : mSkin;
  const root = new T.Group();
  const body = new T.Group(); root.add(body);
  const add = (parent, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  add(body, new T.CylinderGeometry(0.22, 0.19, 0.46, 14), mKit, 0, 0.78, 0);
  const tex = canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 84px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.6)';
    g.strokeText(String(num), w / 2, h / 2 + 4); g.fillText(String(num), w / 2, h / 2 + 4);
  });
  const numPlane = new T.Mesh(new T.PlaneGeometry(0.3, 0.3), new T.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false }));
  numPlane.position.set(0, 0.8, 0.228); body.add(numPlane);
  add(body, new T.SphereGeometry(0.16, 16, 12), mSkin, 0, 1.12, 0);
  const cap = add(body, new T.SphereGeometry(0.168, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mHair, 0, 1.13, 0);
  cap.rotation.x = -0.2;
  add(body, new T.CylinderGeometry(0.23, 0.23, 0.14, 14), mShorts, 0, 0.52, 0);
  const leg = x => {
    const pv = new T.Group(); pv.position.set(x, 0.5, 0); body.add(pv);
    add(pv, new T.CylinderGeometry(0.1, 0.09, 0.24, 10), mShorts, 0, -0.12, 0);
    add(pv, new T.CylinderGeometry(0.085, 0.075, 0.2, 10), mSock, 0, -0.34, 0);
    add(pv, new T.BoxGeometry(0.15, 0.1, 0.27), mBoot, 0, -0.48, 0.05);
    return pv;
  };
  const arm = (x, s) => {
    const pv = new T.Group(); pv.position.set(x, 0.92, 0); pv.rotation.z = s * 0.12; body.add(pv);
    add(pv, new T.CylinderGeometry(0.065, 0.06, 0.42, 10), mKit, 0, -0.21, 0);
    add(pv, new T.SphereGeometry(0.07, 10, 8), mHand, 0, -0.45, 0);
    return pv;
  };
  const legL = leg(-0.12), legR = leg(0.12), armL = arm(-0.31, -1), armR = arm(0.31, 1);
  root.scale.setScalar(1.38);
  return { root, body, legL, legR, armL, armR, ang: 0, phase: Math.random() * 6, blob: null };
}

function clearMatch() {
  for (const m of models) { scene.remove(m.root); scene.remove(m.blob); }
  models = [];
}

// Monta os modelos para uma partida (aparência do usuário e cores dos clubes)
function setupMatch(m, specs) {
  clearMatch();
  for (const p of m.players) {
    const spec = specs[p.team];
    const isGK = p.line === 'G';
    const kit = (p.team === 0 ? spec.kit.main : spec.kit.main);
    const app = p.ref.app || { skin: 0, hair: 0, boots: 0 };
    const model = makeHuman(p.team, p.pos, p.ref.num || 0, app, kit, spec.kit.shorts, isGK);
    model.ang = Math.atan2(p.fx, p.fz);
    scene.add(model.root);
    model.blob = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), shadowMat);
    model.blob.rotation.x = -Math.PI / 2; model.blob.position.y = 0.02;
    scene.add(model.blob);
    model.p = p;
    model.root.visible = p.onPitch;
    model.blob.visible = p.onPitch;
    models.push(model);
  }
}

function animate(model, p, dt) {
  const root = model.root;
  if (!p.onPitch) { root.visible = false; model.blob.visible = false; return; }
  root.visible = true; model.blob.visible = true;
  root.position.set(p.x, 0, p.z);
  const target = Math.atan2(p.fx, p.fz);
  let d = target - model.ang;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  model.ang += d * Math.min(1, dt * 12);
  root.rotation.y = model.ang;
  const sp = Math.hypot(p.vx, p.vz);
  model.phase += sp * dt * 0.9;
  const amp = Math.min(1, sp / 7) * 0.75;
  model.legL.rotation.x = Math.sin(model.phase) * amp;
  model.legR.rotation.x = -Math.sin(model.phase) * amp;
  model.armL.rotation.x = -Math.sin(model.phase) * amp * 0.8;
  model.armR.rotation.x = Math.sin(model.phase) * amp * 0.8;
  model.body.position.y = Math.abs(Math.sin(model.phase)) * amp * 0.05;
  if (p.kickAnim > 0) {
    const k = 1 - Math.max(0, p.kickAnim) / 0.3;
    model.legR.rotation.x = -1.3 * Math.sin(k * Math.PI);
    model.armR.rotation.x = 0.6 * Math.sin(k * Math.PI);
  }
  if (p.tackleAnim > 0) {
    const k = 1 - p.tackleAnim / 0.4;
    model.legL.rotation.x = -1.4 * Math.sin(k * Math.PI);
    model.body.rotation.x = 0.25 * Math.sin(k * Math.PI);
  } else model.body.rotation.x = 0;
  model.blob.position.set(p.x, 0.02, p.z);
}

// Sincroniza a cena com o estado do motor e posiciona a câmera atrás do jogador controlado
function sync(m, dt, userTeam) {
  for (const model of models) animate(model, model.p, dt);
  const b = m.ball;
  ball.position.set(b.x, Math.max(0.22, b.y), b.z);
  ballBlob.position.set(b.x, 0.02, b.z);
  const up = m.userPlayer;
  if (up) youRing.position.set(up.x, 0.02, up.z);
  youRing.visible = !!up && up.onPitch;
  const dir = userTeam === 1 ? -1 : 1;
  const tx = up ? up.x : b.x, tz = up ? up.z : b.z;
  // câmera: atrás do jogador na direção do ataque, olha para frente
  const desired = new T.Vector3(tx - dir * 13, 8.5, tz * 0.6);
  camPos.lerp(desired, 1 - Math.exp(-dt * 4));
  camLook.set(tx + dir * 14, 0.6, tz * 0.4);
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  renderer.render(scene, camera);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const tanH = 0.42;
  camera.fov = Math.max(50, Math.min(85, 2 * Math.atan(tanH / camera.aspect) * 180 / Math.PI));
  camera.updateProjectionMatrix();
}

return { init, setupMatch, sync, resize, clearMatch };
})();
