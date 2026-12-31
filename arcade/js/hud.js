/* HUD da partida: placar de TV, radar, caixa do jogador, toque/teclado, tarjas e painéis.
 * Tudo em coordenadas LOCAIS do root (a página pode estar girada 90° por CSS). */
const HUD = (() => {
'use strict';

const FX = 52.5, FZ = 34;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const abbr = t => esc((t.short || t.name || '???').slice(0, 3).toUpperCase());
const surname = n => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 && String(n).length > 13 ? p[p.length - 1] : String(n || ''); };
const f1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

function lum(hex) {
  const h = String(hex || '#888').replace('#', ''), f = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '8');
  const n = parseInt(f.slice(0, 6), 16) || 0;
  return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
}
function kitColors(t) { const k = t.kit || {}; return [k.shirt || k.main || '#888', k.shirt2 || k.shorts || k.shirt || '#ccc']; }
function rgbDist(a, b) {
  const p = c => { const h = c.replace('#', ''), f = h.length === 3 ? h.split('').map(x => x + x).join('') : h; const n = parseInt(f.slice(0, 6), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

const S = (d, extra = '') => `<svg viewBox="0 0 32 32" aria-hidden="true" ${extra}>${d}</svg>`;
const ICON = {
  pass: S('<circle cx="8" cy="22" r="4.2"/><path d="M14 19 25 9m-8-1h9v9"/>'),
  through: S('<circle cx="6" cy="23" r="3.6"/><path d="M11 20c5-1 9-4 12-11m-7 0 7.5-1 1.5 8M5 11h7M9 6v10" stroke-dasharray="0"/>'),
  lob: S('<circle cx="6" cy="24" r="3.6"/><path d="M8 17C10 6 21 5 25 20m-6-3 6 4 3-7"/>'),
  shoot: S('<path d="M5 26V8h22v18M5 14h22M12 8v18M20 8v18" opacity=".55"/><circle cx="16" cy="19" r="5.4" class="fill"/>'),
  sprint: S('<path d="m6 8 8 8-8 8m9-16 8 8-8 8"/>'),
  press: S('<circle cx="16" cy="16" r="4"/><path d="M4 16h6m12 0h6M16 4v6m0 12v6"/>'),
  slide: S('<circle cx="25" cy="23" r="3.6"/><path d="M4 26h15M5 19l6-7 5 6 6 1M12 7.500a2 2 0 1 0 .1 0"/>'),
  call: S('<path d="M6 13v6h5l8 6V7l-8 6zM23 11c3 3 3 7 0 10m3-14c6 5 6 13 0 18"/>'),
  skill: S('<path d="M5 25c1-9 6-7 9-11s1-8 6-8m-4-3 5 3-4 4"/><circle cx="23" cy="22" r="4.6"/>'),
  placed: S('<path d="M6 27C6 13 13 7 25 7m-7-4 8 4-6 6"/><circle cx="8" cy="26" r="2.600" class="fill"/>'),
  low: S('<path d="M4 26h24M11 19h15m-5-5 6 5-6 5"/><circle cx="7" cy="19" r="3.4"/>'),
  cam: S('<path d="M4 11h16v12H4zM20 15l8-4v12l-8-4"/>'),
  camfree: S('<path d="M16 4v24M4 16h24M12 8l4-4 4 4M12 24l4 4 4-4M8 12l-4 4 4 4M24 12l4 4-4 4"/>'),
  pause: S('<path d="M11 7v18M21 7v18"/>'),
  ff: S('<path d="m5 8 9 8-9 8zm11 0 9 8-9 8z" class="fill"/>')
};

/* Botões por contexto; ação = campo do input. O chute fica sempre em b, o botão grande; 'solta' é a bola sem dono que o usuário pode alcançar */
const SETS = {
  mine: { a: ['pass', 'Passe'], b: ['shoot', 'Chute'], c: ['lob', 'Lançar'], d: ['through', 'Enfiada'], e: ['sprint', 'Corrida'], f: ['skill', 'Drible'] },
  solta: { a: ['pass', 'Passe'], b: ['shoot', 'Chute'], c: ['lob', 'Lançar'], d: ['slide', 'Carrinho'], e: ['sprint', 'Corrida'] },
  ours: { a: ['call', 'Pedir'], b: ['shoot', 'De primeira'], e: ['sprint', 'Corrida'] },
  theirs: { a: ['slide', 'Carrinho'], b: ['press', 'Pressão'], e: ['sprint', 'Corrida'] },
  // bola parada: só o que serve para a cobrança
  arcade: { b: ['shoot', 'Chute'], a: ['skill', 'Drible'], e: ['sprint', 'Corrida'] }, arcsolta: { b: ['shoot', 'Chute'], e: ['sprint', 'Corrida'] }, arcfoe: { b: ['press', 'Pressão'], a: ['slide', 'Carrinho'], e: ['sprint', 'Corrida'] },
  penalti: { b: ['shoot', 'Chute'] }, treino: { b: ['shoot', 'Chute'] },
  falta: { b: ['shoot', 'Chute'], a: ['pass', 'Passe'], c: ['lob', 'Cruzar'] },
  longe: { b: ['lob', 'Lançar'], a: ['pass', 'Passe'] },
  escanteio: { b: ['lob', 'Cruzar'], a: ['pass', 'Curto'] },
  lateral: { b: ['pass', 'Arremesso'] }
};
/* Centros a partir do canto inferior da mão que joga: [x, y, tamanho] em unidades de 390 px de altura */
// Corrida grande no canto, onde o polegar descansa; Chute logo acima, com as duas variações coladas nele; Passe ao lado
// Gestos: o dedo começa no botão e arrasta. baixo/lado/cima -> [golpe, nome]; voltar ao centro desfaz
const GESTO = {
  shoot: { baixo: ['placed', 'Colocado'], lado: ['low', 'Rasteiro'] },
  pass: { cima: ['lob', 'Lançar'], lado: ['cross', 'Cruzar'], baixo: ['through', 'Enfiada'] }
};
const LAYOUT = { a: [142, 46, 66], b: [62, 150, 86], c: [208, 150, 58], d: [212, 82, 58], e: [58, 54, 76], f: [142, 118, 60] };
const TIRO = { shoot: 'normal', placed: 'colocado', low: 'rasteiro' };            // os três chutes dividem a mesma força segurada
const KEYS = { KeyJ: 'pass', KeyK: 'shoot', KeyL: 'lob', KeyI: 'through', KeyU: 'slide', KeyH: 'skill', KeyO: 'placed', KeyN: 'low' };
const SHOOT_T = 0.85, FALTA_T = 1.25;                       // na falta a barra enche mais devagar, para acertar a faixa verde
const TAP_T = 0.18, PASS_T = 0.62;                 // passe: toque rápido é automático; segurar enche a barra em mais 0,62 s
const isPass = a => a === 'pass' || a === 'through' || a === 'lob';
const FLICK_T = 0.18;                              // gesto na Corrida: só um puxão rápido vira drible; o dedo escorregando devagar não

function mount(root, ctx) {
  const { home, away, settings } = ctx;
  const teams = [home, away];
  let m = ctx.m, u = 1, W = 844, H = 390, dead = false;
  const hud = el('hud');
  root.appendChild(hud);
  hud.classList.toggle('left', settings.side === 'esquerda'); hud.classList.toggle('noradar', settings.radar === false);

  /* ---------- Placar ---------- */
  const chip = t => { const [a, b] = kitColors(t); return `<i class="m-chip" style="--a:${a};--b:${b}"></i>`; };
  const score = el('m-score', `<div class="m-sc-row">${chip(home)}<b class="m-sc-n">${abbr(home)}</b><span class="m-sc-g"><b>0</b><b>0</b></span>` +
    `<b class="m-sc-n">${abbr(away)}</b>${chip(away)}<span class="m-sc-t"><b>00:00</b><em></em></span></div>`);
  hud.appendChild(score);
  const goalsEl = score.querySelectorAll('.m-sc-g b'), timeEl = score.querySelector('.m-sc-t b'), addEl = score.querySelector('.m-sc-t em');

  /* ---------- Caixa do jogador ---------- */
  const plate = el('m-plate', '<div class="m-pl-main"><span class="m-pl-num"></span><span class="m-pl-id"><b></b><i class="m-pl-en"><s></s></i></span></div><span class="m-pl-rate"><b>6,0</b></span>');
  hud.appendChild(plate);
  const plNum = plate.querySelector('.m-pl-num'), plName = plate.querySelector('.m-pl-id b'), plEn = plate.querySelector('.m-pl-en s'), plRate = plate.querySelector('.m-pl-rate b');
  const pauseBtn = el('m-pausebtn', ICON.pause, 'button'); pauseBtn.setAttribute('aria-label', 'Pausar');
  hud.appendChild(pauseBtn);
  pauseBtn.addEventListener('click', () => ctx.onPause && ctx.onPause());

  /* ---------- Câmera: presa na bola ou solta ---------- */
  const camBtn = el('m-cambtn', '', 'button'); hud.appendChild(camBtn);
  function drawCam() {
    const f = !!(ctx.getFree && ctx.getFree());
    camBtn.innerHTML = (f ? ICON.camfree : ICON.cam) + `<span>${f ? 'Solta' : 'Presa'}</span>`; camBtn.classList.toggle('on', f);
    camBtn.setAttribute('aria-label', f ? 'Prender a câmera de novo' : 'Soltar a câmera'); camBtn.setAttribute('aria-pressed', f);
  }
  let camHint = 0;
  function toggleCam() {
    if (!ctx.setFree) return;
    const f = !ctx.getFree(); ctx.setFree(f); drawCam();
    if (camHint < 2) { camHint++; float(f ? 'Arraste a tela para mover a câmera' : 'Câmera presa de novo'); }
  }
  camBtn.addEventListener('click', toggleCam);

  /* ---------- Radar ---------- */
  const radar = el('m-radar', '<canvas></canvas>'); hud.appendChild(radar);
  const rc = radar.firstChild, rg = rc.getContext('2d');
  let cA = kitColors(home)[0], cB = kitColors(away)[0];
  if (rgbDist(cA, cB) < 110) { const alt = kitColors(away)[1]; cB = rgbDist(cA, alt) > 110 ? alt : lum(cA) > 0.5 ? '#26221c' : '#ffffff'; }

  /* ---------- Marcas sobre o campo ---------- */
  const arrow = el('m-ballarrow', '<svg viewBox="0 0 40 40"><path d="M20 3 33 27 20 21 7 27z"/></svg><b></b>'); hud.appendChild(arrow);
  const power = el('m-power', '<i></i>'); hud.appendChild(power);
  const aimLine = el('m-aimline'), aimDot = el('m-aimdot'); hud.appendChild(aimLine); hud.appendChild(aimDot);
  const fkSvg = el('m-fkpath', '<svg aria-hidden="true"><polyline/><polyline/></svg>'); hud.appendChild(fkSvg);
  const fkBar = el('m-fkbar', '<span class="ef"><i></i><b>Efeito</b></span><span class="fo"><u></u><i></i></span><em>Força</em>'); hud.appendChild(fkBar);
  const floats = el('m-floats'); hud.appendChild(floats);
  const lower = el('m-lower'); hud.appendChild(lower);
  const toast = el('m-toast'); hud.appendChild(toast);
  const takeEl = el('m-take'); hud.appendChild(takeEl);
  const TAKE = { corner: 'Seu escanteio', freekick: 'Sua falta: mire e escolha', falta: 'Mire com o direcional. Segure Chute e arraste para dar efeito', penalty: 'Seu pênalti: mire e segure o chute', throwin: 'Seu lateral: mire e arremesse', goalkick: 'Seu tiro de meta' };
  const bench = el('m-bench', '<span></span>'); bench.hidden = true; hud.appendChild(bench);
  const ffBtn = el('m-ff', ICON.ff + '<span>Avançar</span>', 'button'); bench.appendChild(ffBtn);
  ffBtn.addEventListener('click', () => { if (ctx.onForward) ffBtn.classList.toggle('on', ctx.onForward()); });

  /* ---------- Toque ---------- */
  const pad = el('m-pad'); hud.insertBefore(pad, hud.firstChild);
  const stickEl = el('m-stick', '<i></i>'); pad.appendChild(stickEl);
  const knob = stickEl.firstChild;
  const btns = {};
  for (const k in LAYOUT) {
    const b = el('m-abtn m-ab-' + k, `<svg class="m-ab-p" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/></svg><span class="m-ab-i"></span><em></em>` + ['cima', 'baixo', 'esq', 'dir'].map(s => `<svg class="m-seta ${s}" viewBox="0 0 20 12" aria-hidden="true"><path d="M3 10 10 3l7 7"/></svg>`).join(''));
    pad.appendChild(b); btns[k] = { e: b, icon: b.querySelector('.m-ab-i'), lab: b.querySelector('em'), ring: b.querySelector('circle'), act: '', old: '', oldT: -9, x: 0, y: 0, r: 0 };
  }
  const held = {};                                   // ação -> nº de dedos/teclas
  const edge = {};                                   // ações disparadas desde a última leitura
  const pointers = new Map();
  const keys = new Set();
  const cam = { id: null, x: 0, y: 0, id2: null, x2: 0, y2: 0 };       // dedo(s) movendo a câmera
  const stick = { id: null, bx: 0, by: 0, x: 0, y: 0, mag: 0, ang: 0, sprint: false };
  let gest = '', skillA = null, passAct = '', passT0 = 0, passOut = null;      // passe sendo carregado e a última força solta
  let fk = null;                                      // falta com mira livre: { z, y } do ponto no gol e c = efeito
  let shootT = 0, shootRelease = null, tiro = '', context = '', ctxT = 0, clk = 0, touchUsed = false;
  const buzz = n => { try { if (navigator.vibrate && touchUsed) navigator.vibrate(n); } catch (e) { /* sem vibração */ } };

  function press(act) {
    held[act] = (held[act] || 0) + 1;
    if (TIRO[act]) { if (!tiro) { tiro = act; shootT = 0; gest = ''; if (fk) fk.c = 0; } }
    else if (isPass(act)) { if (held[act] === 1) { if (passAct) sendPass(); passAct = act; gest = ''; passT0 = performance.now(); } }
    else if (act !== 'sprint') edge[act] = true;
  }
  const passLoad = () => { const t = (performance.now() - passT0) / 1000; return t < TAP_T ? null : clamp((t - TAP_T) / PASS_T, 0, 1); };
  function sendPass() { if (gest === 'cross') edge.lob = edge.cross = true; else edge[passAct === 'pass' && gest || passAct] = true; passOut = { power: passLoad(), hold: (performance.now() - passT0) / 1000 }; passAct = ''; }
  function release(act, cancel) {
    if (!held[act]) return;
    held[act]--;
    if (act === passAct && !held[act]) { if (cancel) passAct = ''; else sendPass(); }
    if (act === tiro && !held[act]) { if (!cancel) shootRelease = { fk: fk ? { z: fk.z, y: fk.y, c: fk.c } : null, k: clamp(shootT / (fk ? FALTA_T : SHOOT_T), 0.12, 1), tipo: TIRO[gest] || TIRO[act] }; shootT = 0; tiro = ''; }
  }
  // Dedo arrastando a partir de um botão
  function arrasta(p, q) {
    const act = p.act, lim = 24 * u;
    if (act === 'sprint') {
      const now = performance.now() / 1000; if (context !== 'mine' && context !== 'arcade') { p.x0 = q.x; p.y0 = q.y; p.t0 = now; return; }
      if (now - p.t0 > FLICK_T) { p.x0 = p.lx; p.y0 = p.ly; p.t0 = now; }
      p.lx = q.x; p.ly = q.y; const dx = q.x - p.x0, dy = q.y - p.y0;
      if (Math.hypot(dx, dy) > lim && now > (p.cd || 0)) { skillA = Math.atan2(-dy, dx); edge.skill = true; p.cd = now + 0.1; p.x0 = q.x; p.y0 = q.y; p.t0 = now; buzz(12); }
      return;
    }
    if (fk && act === 'shoot') { const e = (q.x - p.x0) / (74 * u); fk.c = clamp(Math.sign(e) * Math.max(0, Math.abs(e) - 0.14) / 0.86, -1, 1); return; }      // falta: o dedo para o lado dá o efeito
    if (context === 'penalti' || context === 'treino') return;
    const G = GESTO[act]; if (!G || act !== (tiro || passAct) && act !== passAct) return;
    const dx = q.x - p.x0, dy = q.y - p.y0, d = Math.hypot(dx, dy), k = d < (gest ? lim * 0.75 : lim) ? '' : Math.abs(dx) > Math.abs(dy) ? 'lado' : dy > 0 ? 'baixo' : 'cima', g = G[k];
    const novo = g ? g[0] : ''; if (novo === gest) return;
    gest = novo; if (g) buzz(7); const b = p.btn; b.e.classList.toggle('gesto', !!g); b.e.dataset.dir = g ? (k === 'lado' ? (dx < 0 ? 'esq' : 'dir') : k) : '';
    b.icon.innerHTML = ICON[g ? g[0] : act]; b.lab.textContent = g ? g[1] : p.nome;
  }
  function desfaz(p) { const b = p.btn, k = Object.keys(btns).find(x => btns[x] === b), d = (SETS[context] || {})[k]; b.e.classList.remove('gesto'); b.e.dataset.dir = ''; if (d) { b.icon.innerHTML = ICON[d[0]]; b.lab.textContent = d[1]; } }
  function releaseAll() {
    if (cam.id !== null) { cam.id = cam.id2 = null; ctx.orbitEnd && ctx.orbitEnd(); }
    for (const k in held) held[k] = 0;
    for (const k in btns) btns[k].e.classList.remove('down', 'gesto');
    for (const p of pointers.values()) if (p.btn) desfaz(p); gest = ''; skillA = null;
    pointers.clear(); keys.clear(); shootT = 0; shootRelease = null; tiro = ''; passAct = ''; passOut = null; stick.id = null; stick.mag = 0; stick.sprint = false;
    for (const k in edge) delete edge[k];
    drawStick();
  }
  const leftHand = () => settings.side === 'esquerda';

  function layout() {
    W = root.clientWidth || 844; H = root.clientHeight || 390;
    u = clamp(Math.min(H / 390, W / 700), 0.72, 1.6);
    hud.style.setProperty('--u', u + 'px');
    const cs = getComputedStyle(hud);
    const sr = parseFloat(cs.getPropertyValue('padding-right')) || 0, sl = parseFloat(cs.getPropertyValue('padding-left')) || 0, sb = parseFloat(cs.getPropertyValue('padding-bottom')) || 0;
    for (const k in LAYOUT) {
      const big = settings.buttons === 'grande' ? 1.14 : 1, [x, y, d] = LAYOUT[k].map(v => v * big), b = btns[k];
      b.x = leftHand() ? sl + x * u : W - sr - x * u; b.y = H - sb - y * u; b.r = Math.max(22, d * u / 2);
      b.e.style.cssText = `left:${b.x - b.r}px;top:${b.y - b.r}px;width:${2 * b.r}px;height:${2 * b.r}px`;
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1), rw = 124 * u, rh = 81 * u;
    rc.width = rw * dpr; rc.height = rh * dpr; rc.style.width = rw + 'px'; rc.style.height = rh + 'px';
    drawStick();
  }

  function setContext(c) {
    if (c === context) return;
    context = c; if (c === 'ours' || c === 'theirs') passAct = '';           // perdeu a bola carregando o passe: esquece a força
    for (const k in btns) {
      const b = btns[k], d = SETS[c][k], a = d ? d[0] : '';
      if (a !== b.act) { b.old = b.act; b.oldT = clk; b.e.classList.remove('down'); }      // dedo que ficou no botão: solta a ação antiga ao levantar, sem disparar a nova
      b.e.classList.toggle('off', !d);
      b.act = a; b.e.dataset.setas = (c === 'mine' || c === 'arcade') && (GESTO[a] || a === 'sprint') ? a : c === 'solta' && GESTO[a] ? a : '';
      if (d) { b.icon.innerHTML = ICON[d[0]]; b.lab.textContent = d[1]; b.e.dataset.act = d[0]; }
    }
  }

  // O botão acabou de trocar sob o dedo: vale o que a pessoa via. Chute nunca vira pressão, nem carrinho ou pedido vira passe.
  function actOf(b) {
    if (clk - b.oldT < 0.2 && (b.old === 'shoot' && b.act === 'press' || b.act === 'pass' && (b.old === 'slide' || b.old === 'call'))) return b.old;
    return b.act;
  }

  function drawStick() {
    const R = 50 * u, home0 = stick.id === null;
    const x = home0 ? (leftHand() ? W - 104 * u : 104 * u) : stick.bx, y = home0 ? H - 92 * u : stick.by;
    stickEl.style.transform = `translate(${x - R}px,${y - R}px)`; stickEl.style.width = stickEl.style.height = 2 * R + 'px';
    const d = Math.min(1.25, home0 ? 0 : Math.hypot(stick.x - stick.bx, stick.y - stick.by) / R);
    const a = Math.atan2(stick.y - stick.by, stick.x - stick.bx);
    knob.style.transform = home0 ? '' : `translate(${Math.cos(a) * d * R * 0.8}px,${Math.sin(a) * d * R * 0.8}px)`;
    stickEl.classList.toggle('on', !home0); stickEl.classList.toggle('run', stick.sprint && !home0);
  }
  function moveStick(x, y) {
    const R = 50 * u; stick.x = x; stick.y = y;
    let dx = x - stick.bx, dy = y - stick.by, d = Math.hypot(dx, dy);
    if (d > R * 1.7) { const k = (d - R * 1.7) / d; stick.bx += dx * k; stick.by += dy * k; dx = x - stick.bx; dy = y - stick.by; d = R * 1.7; }
    const raw = d / R;
    stick.mag = raw < 0.16 ? 0 : clamp((raw - 0.16) / 0.72, 0.12, 1);
    stick.ang = Math.atan2(-dy, dx);
    stick.sprint = raw > (stick.sprint ? 1.15 : 1.32);         // empurrar além do aro = corrida
    drawStick();
  }

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault(); touchUsed = touchUsed || e.pointerType === 'touch';
    const p = ctx.toLocal(e.clientX, e.clientY), ce = btns.e;
    const livre = Math.hypot(p.x - ce.x, p.y - ce.y) < ce.r * 1.2 || (leftHand() ? p.x > W - 230 * u : p.x < 230 * u) && p.y > H - 210 * u;      // área do direcional e botão Corrida
    if (ctx.onTap && ctx.onTap(livre ? 'livre' : '')) return;
    let best = null, bd = 1e9;
    for (const k in btns) {
      const b = btns[k]; if (!b.act) continue;
      const d = Math.hypot(p.x - b.x, p.y - b.y) / b.r;
      if (d < 1.38 && d < bd) { bd = d; best = b; }
    }
    if (best) {
      const act = actOf(best); pointers.set(e.pointerId, { btn: best, act, nome: best.lab.textContent, x0: p.x, y0: p.y, lx: p.x, ly: p.y, t0: performance.now() / 1000 });
      best.e.classList.add('down'); press(act); buzz(act === 'sprint' ? 5 : 9);
    } else if (stick.id === null && (leftHand() ? p.x > W * 0.46 : p.x < W * 0.54) && p.y > H * (ctx.getFree && ctx.getFree() ? 0.45 : 0.2)) {      // câmera solta: a metade de cima inteira serve para girar e aproximar
      stick.id = e.pointerId; pointers.set(e.pointerId, { stick: true });
      const R = 50 * u;
      stick.bx = clamp(p.x, R * 0.9, W - R * 0.9); stick.by = clamp(p.y, R, H - R * 0.7); moveStick(p.x, p.y);
    } else if (ctx.orbit && cam.id === null) { cam.id = e.pointerId; cam.x = p.x; cam.y = p.y; pointers.set(e.pointerId, { cam: true }); }
    else if (ctx.orbit && cam.id2 === null) { cam.id2 = e.pointerId; cam.x2 = p.x; cam.y2 = p.y; pointers.set(e.pointerId, { cam: true }); }
    try { pad.setPointerCapture(e.pointerId); } catch (err) { /* toque sintético */ }
  }
  function onMove(e) {
    if (e.pointerId === stick.id) { const p = ctx.toLocal(e.clientX, e.clientY); moveStick(p.x, p.y); return; }
    const P = pointers.get(e.pointerId); if (P && P.btn) { arrasta(P, ctx.toLocal(e.clientX, e.clientY)); return; }
    if (e.pointerId !== cam.id && e.pointerId !== cam.id2) return;
    const p = ctx.toLocal(e.clientX, e.clientY), k = 3.4 / Math.max(H, W * 0.55);
    if (cam.id2 !== null && cam.id !== null) {                      // dois dedos: aproxima e afasta
      const d0 = Math.hypot(cam.x - cam.x2, cam.y - cam.y2);
      if (e.pointerId === cam.id) { cam.x = p.x; cam.y = p.y; } else { cam.x2 = p.x; cam.y2 = p.y; }
      ctx.orbit(0, 0, clamp(Math.hypot(cam.x - cam.x2, cam.y - cam.y2) / Math.max(20, d0), 0.8, 1.25)); return;
    }
    ctx.orbit((p.x - cam.x) * k, (p.y - cam.y) * k * 0.8, 0); cam.x = p.x; cam.y = p.y;
  }
  const onWheel = e => { if (!panelOpen && ctx.getFree && ctx.getFree()) { ctx.orbit(0, 0, e.deltaY < 0 ? 1.1 : 0.91); ctx.orbitEnd(); } };
  function onUp(e) {
    const p = pointers.get(e.pointerId); if (!p) return;
    pointers.delete(e.pointerId);
    if (p.cam) {
      if (e.pointerId === cam.id) { cam.id = cam.id2; cam.x = cam.x2; cam.y = cam.y2; } cam.id2 = null;
      if (cam.id === null && ctx.orbitEnd) ctx.orbitEnd();
    } else if (p.stick) { stick.id = null; stick.mag = 0; stick.sprint = false; drawStick(); }
    else { p.btn.e.classList.remove('down'); release(p.act, e.type === 'pointercancel'); if (GESTO[p.act]) desfaz(p); }
  }
  pad.addEventListener('pointerdown', onDown);
  const wins = [['wheel', onWheel], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['blur', releaseAll]];
  wins.forEach(([n, f]) => window.addEventListener(n, f));
  pad.addEventListener('lostpointercapture', onUp);
  const stop = e => e.preventDefault();
  hud.addEventListener('contextmenu', stop); pad.addEventListener('touchstart', stop, { passive: false });

  const keyAct = c => c === 'Space' ? (context === 'theirs' ? 'press' : 'call') : KEYS[c];
  const keyHeld = {};
  function onKey(e) {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat && ctx.onPause) { e.preventDefault(); ctx.onPause(); } return; }
    if (panelOpen) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (ctx.onTap && (e.code === 'Space' || e.code === 'Enter') && ctx.onTap()) return;
    if (e.code === 'KeyC') { toggleCam(); return; }
    keys.add(e.code);
    const a = keyAct(e.code); if (a) { keyHeld[e.code] = a; press(a); }
  }
  function onKeyUp(e) {
    keys.delete(e.code);
    if (keyHeld[e.code]) { release(keyHeld[e.code]); delete keyHeld[e.code]; }
  }
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp);

  /* Direção em espaço de TELA: sx direita, sy para a frente da câmera. */
  function input() {
    let sx = 0, sy = 0, mag = stick.mag;
    if (mag > 0) { sx = Math.cos(stick.ang) * mag; sy = Math.sin(stick.ang) * mag; }
    else {
      const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
      sx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); sy = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
      const n = Math.hypot(sx, sy); if (n > 1) { sx /= n; sy /= n; }
      mag = Math.min(1, n);
    }
    const out = {
      sx, sy, mag, ang: Math.atan2(sy, sx),
      sprint: !!held.sprint || stick.sprint || keys.has('ShiftLeft') || keys.has('ShiftRight'),
      pass: !!edge.pass, through: !!edge.through, lob: !!edge.lob, slide: !!edge.slide, call: !!edge.call, skill: !!edge.skill, skillA: edge.skill ? skillA : null, cross: !!edge.cross,
      tackle: !!held.press || !!edge.press, shootHeld: !!tiro, shootPower: shootRelease ? shootRelease.k : null, shootTipo: shootRelease ? shootRelease.tipo : null, fk: shootRelease ? shootRelease.fk : null, tipoAgora: tiro ? TIRO[gest] || TIRO[tiro] : null,
      passPower: passOut ? passOut.power : null, passHold: passOut ? passOut.hold : 0, passKind: passAct ? gest === 'cross' ? 'lob' : passAct === 'pass' && gest || passAct : null, passLoad: passAct ? passLoad() : null
    };
    for (const k in edge) delete edge[k];
    shootRelease = null; passOut = null; skillA = null;
    return out;
  }

  /* ---------- Atualização ---------- */
  const shown = { s0: -1, s1: -1, clock: '', add: '', name: '', rate: null, feed: null, en: -1, bench: null };
  let rateT = 0, cinema = false, radarT = 0, panelOpen = null;

  function clock() {
    const half = m.halfDur || 240, len = 45;
    const v = typeof m.minute === 'number' ? m.minute : (m.t / half) * len;
    const base = m.half === 2 ? 90 : 45;
    let mn = Math.floor(v), sc = Math.floor((v - mn) * 60);
    if (Number.isInteger(m.minute) && m.t) { const x = (m.t / half) * len; sc = Math.floor((x - Math.floor(x)) * 60); }
    const over = v >= base;
    const total = m.added != null ? (Array.isArray(m.added) ? m.added[m.half - 1] : m.added) : m.addedTime;
    return { text: String(Math.min(mn, 199)).padStart(2, '0') + ':' + String(clamp(sc, 0, 59)).padStart(2, '0'), add: over ? '+' + Math.max(1, Math.round(total || Math.ceil(v - base + 0.01))) : '' };
  }

  function update(view, dt) {
    if (dead) return;
    m = view; const p = m.userPlayer, on = p && p.onPitch !== false;
    if (m.score[0] !== shown.s0 || m.score[1] !== shown.s1) {
      [0, 1].forEach(i => { if (m.score[i] !== shown['s' + i]) { goalsEl[i].textContent = m.score[i]; if (shown['s' + i] >= 0) pop(goalsEl[i], 'bump'); shown['s' + i] = m.score[i]; } });
    }
    const c = clock();
    if (c.text !== shown.clock) timeEl.textContent = shown.clock = c.text;
    if (c.add !== shown.add) { addEl.textContent = shown.add = c.add; addEl.classList.toggle('on', !!c.add); }

    if (p) {
      const nm = surname(p.ref.name); if (nm !== shown.name) { plName.textContent = shown.name = nm; plNum.textContent = p.ref.num ?? ''; }
      const en = Math.round(p.energy ?? 100);
      if (en !== shown.en) { shown.en = en; plEn.style.transform = `scaleX(${clamp(en / 100, 0, 1)})`; plEn.className = en < 30 ? 'lo' : en < 55 ? 'med' : ''; }
      const rt = typeof m.userRating === 'number' ? m.userRating : null;
      if (rt !== null && (shown.rate === null || Math.abs(rt - shown.rate) >= 0.05)) {
        if (shown.rate !== null) pop(plRate, rt > shown.rate ? 'up' : 'down');
        shown.rate = rt; plRate.textContent = f1(rt); plRate.parentNode.dataset.q = rt >= 7.5 ? 'alta' : rt < 5.5 ? 'baixa' : '';
      }
      plate.classList.toggle('yellow', p.card === 'yellow' || p.card === 1);
    }
    feedback(m.userFeedback);
    plate.hidden = !p;
    const benchKey = !p ? 'ausente' : on ? '' : (p.played === true || p.minutesOut != null || p.subbedOut || m.userOut || p.card === 'red' || p.card === 2) ? 'fora' : 'banco';
    if (benchKey !== shown.bench) {
      shown.bench = benchKey; bench.hidden = !benchKey; pad.hidden = !on; hud.classList.toggle('benched', !!benchKey);
      bench.firstChild.innerHTML = benchKey === 'banco' ? `<b>Você está no banco</b>${ctx.userSubIn ? `O técnico pretende te colocar aos ${ctx.userSubIn}'` : 'Aguarde o chamado do técnico'}` : benchKey === 'ausente' ? '<b>Você está fora desta partida</b>Avance até o apito final' : '<b>Sua partida acabou</b>Avance até o apito final';
      if (!benchKey) ffBtn.classList.remove('on');
      if (!on) releaseAll();
    }

    // Contexto dos botões. Sem dono, manda quem chega primeiro (m.side) e não o último toque: rebote é ataque
    clk += dt;
    const ow = m.ball.owner, tm = p ? p.team : 0;
    const tg = m.ball.target, vem = p && !ow && !m.restart && tg && tg.ref === p.ref;       // passe a caminho dele
    const rs = m.restart, fv = p && ctx.falta ? ctx.falta() : null, meu = rs && p && rs.team === tm && (rs.userTakes ?? Math.hypot(p.x - m.ball.x, p.z - m.ball.z) < 2);
    mira(fv, dt);
    const want = ctx.arcade ? (p && p.hasBall ? 'arcade' : ow && p && ow.team !== p.team ? 'arcfoe' : 'arcsolta') : fv ? (rs && !ctx.treino ? 'falta' : 'treino') : meu ? { penalty: 'penalti', freekick: rs.danger && Math.hypot(52.5 - Math.abs(rs.x), rs.z) < 34 ? 'falta' : 'longe', corner: 'escanteio', throwin: 'lateral', goalkick: 'longe' }[rs.kind] || 'mine'
      : p && (p.hasBall || vem || (ow && ow.ref === p.ref)) ? 'mine'
      : m.restart ? (m.restart.team === tm ? ((m.restart.userTakes ?? (p && Math.hypot(p.x - m.ball.x, p.z - m.ball.z) < 2)) ? 'mine' : 'ours') : 'theirs')
      : ow ? (ow.team === tm ? 'ours' : 'theirs') : m.free ? 'solta' : ((m.side ?? m.poss ?? m.ball.lastTouchTeam) === tm ? 'ours' : 'theirs');
    if (want === context) ctxT = 0;
    else { // bola dele ou sobra: na hora, mesmo com o dedo em Pressão. Com o chute apertado, o botão não vira carrinho
      ctxT += dt; const wait = !context || want === 'mine' || want === 'arcade' || want === 'arcsolta' || want === 'solta' || meu || fv ? 0 : m.restart || p && ow && Math.hypot(ow.x - p.x, ow.z - p.z) < 18 ? 0.1 : 0.25;      // longe dele, espera firmar para não piscar
      if (ctxT >= wait && !(tiro && want === 'theirs')) { setContext(want); ctxT = 0; }
    }

    if (ctx.orbit && (keys.has('KeyQ') || keys.has('KeyE'))) { ctx.orbit((keys.has('KeyE') ? 1 : -1) * dt * 2, 0, 0); ctx.orbitEnd(); }
    // Força do chute
    if (tiro) shootT += dt;
    const pk = passAct && !tiro ? passLoad() || 0 : 0, k = tiro ? clamp(shootT / (fk ? FALTA_T : SHOOT_T), 0, 1) : pk;
    for (const n of ['c', 'd']) btns[n].ring.style.strokeDashoffset = 295 * (1 - (btns[n].act === passAct ? pk : 0));
    for (const n of ['b']) btns[n].ring.style.strokeDashoffset = 295 * (1 - (btns[n].act && btns[n].act === (tiro || passAct) ? k : 0));
    btns.a.ring.style.strokeDashoffset = 295 * (1 - (btns.a.act === 'call' ? clamp((m.callT || 0) / 2.6, 0, 1) : btns.a.act === passAct ? pk : 0));      // pedido de bola ainda valendo
    btns.e.ring.style.strokeDashoffset = p && p.stam != null && p.stam < 0.98 ? 295 * (1 - clamp(p.stam, 0, 1)) : 295;
    btns.e.e.classList.toggle('low', !!p && p.stam != null && p.stam < 0.25);
    const mineToTake = (m.restart && m.restart.userTakes && m.restart.ready || fv) && !(fv && (fv.bate || tiro)) ? (fv ? 'falta' : m.restart.kind) : '';
    if (mineToTake !== shown.take) { shown.take = mineToTake; takeEl.classList.toggle('on', !!mineToTake); if (mineToTake) takeEl.textContent = TAKE[mineToTake] || 'Sua cobrança'; }
    desenhaFalta(fv, tiro ? k : 0);
    power.classList.toggle('on', k > 0 && !cinema && !fk);
    if (k > 0 && p) {
      const q = ctx.project(p.x, -0.1, p.z);
      power.style.transform = `translate(${q.x}px,${q.y + 8 * u}px)`; power.firstChild.style.transform = `scaleX(${k})`; power.classList.toggle('hot', !pk && k > 0.82); power.classList.toggle('passe', pk > 0);
    }
    drawAim(m, p, cinema || fk && !pk ? 0 : k, pk);
    ballArrow(p, on);
    radarT -= dt; if (radarT <= 0) { radarT = 0.05; drawRadar(); }
  }

  /* Falta com mira livre: o direcional leva o ponto pelo gol */
  function mira(f, dt) {
    if (!f) { if (fk) { fk = null; hud.classList.remove('na-falta'); } return; }
    if (!fk || Math.hypot(fk.x0 - f.x, fk.z0 - f.z) > 1) { fk = { x0: f.x, z0: f.z, z: f.z > 0 ? -2.2 : 2.2, y: 1.7, c: 0 }; hud.classList.add('na-falta'); }
    if (f.bate) return;
    let sx = 0, sy = 0;
    if (stick.mag > 0) { sx = Math.cos(stick.ang) * stick.mag; sy = Math.sin(stick.ang) * stick.mag; }
    else { const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); sx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); sy = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); }
    const g = v => v * (0.35 + 0.65 * Math.abs(v));                                  // pouco dedo, ajuste fino
    fk.z = clamp(fk.z + g(sx) * f.d * 4.6 * dt, -4.3, 4.3); fk.y = clamp(fk.y + g(sy) * 2.7 * dt, 0.15, 2.9);
    if (tiro) fk.c = clamp(fk.c + ((keys.has('KeyX') ? 1 : 0) - (keys.has('KeyZ') ? 1 : 0)) * 2.2 * dt, -1, 1);
  }
  const fkL = fkSvg.querySelectorAll('polyline'), fkE = fkBar.querySelector('.ef i'), fkF = fkBar.querySelector('.fo i'), fkZ = fkBar.querySelector('.fo u');
  if (ctx.ideal) { fkZ.style.left = ctx.ideal[0] * 100 + '%'; fkZ.style.width = (ctx.ideal[1] - ctx.ideal[0]) * 100 + '%'; }
  function desenhaFalta(f, k) {
    const on = !!(f && fk && !f.bate && !cinema); fkSvg.classList.toggle('on', on); fkSvg.classList.toggle('carga', on && k > 0); fkBar.classList.toggle('on', on); if (!on) return;
    fkF.style.transform = `scaleX(${k})`; fkBar.classList.toggle('forte', !!ctx.ideal && k > ctx.ideal[1]); fkE.style.left = 50 + fk.c * 44 + '%';
    const L = ctx.faltaPath(k || 0.55, fk); if (!L) return; L[0][1] = 0.11;
    const n = Math.max(3, Math.round(L.length * (0.62 + 0.38 * (f.ajuda ?? 1)))), P = [];
    for (let i = 0; i < n && i < L.length; i++) { const q = ctx.project(L[i][0], L[i][1], L[i][2]); if (!q.behind) P.push(q.x.toFixed(1) + ',' + q.y.toFixed(1)); }
    fkL[0].setAttribute('points', P.join(' ')); fkL[1].setAttribute('points', P.join(' '));
    const g = ctx.project(f.d * 52.5, fk.y, fk.z); fkMira = g.behind ? null : g;
  }
  let fkMira = null;

  /* Mira do chute: traço no gramado na direção da bola e ponto no gol, só enquanto o botão está apertado */
  function drawAim(m, p, k, pk) {
    const a = k > 0 && p && ctx.aim ? (pk ? ctx.aimPass && ctx.aimPass(passAct === 'pass' && gest || passAct, pk) : ctx.aim(k, TIRO[gest] || TIRO[tiro])) : null;
    let line = false, dot = false;
    if (a) {
      const dx = a.x - a.bx, dz = a.z - a.bz, l = Math.hypot(dx, dz) || 1, at = d => ctx.project(a.bx + dx / l * d, 0.02, a.bz + dz / l * d);
      const q0 = at(0.9), q1 = at(Math.min(l, a.chao ? 9 : 4.6));
      if (!q0.behind && !q1.behind) {
        const vx = q1.x - q0.x, vy = q1.y - q0.y; line = true;
        aimLine.style.width = Math.hypot(vx, vy) + 'px'; aimLine.style.transform = `translate(${q0.x}px,${q0.y}px) rotate(${Math.atan2(vy, vx)}rad)`;
      }
      if (!a.free) { const g = ctx.project(a.x, a.y, a.z); if (!g.behind) { dot = true; aimDot.style.transform = `translate(${g.x}px,${g.y}px)`; } }
    }
    if (fk && fkMira && fkSvg.classList.contains('on') && !pk) { dot = true; aimDot.style.transform = `translate(${fkMira.x}px,${fkMira.y}px)`; }
    aimDot.classList.toggle('chao', !!(a && a.chao)); aimLine.classList.toggle('on', line); aimDot.classList.toggle('on', dot);
  }

  function pop(e, cls) { e.classList.remove('up', 'down', 'bump'); void e.offsetWidth; e.classList.add(cls); }

  function feedback(fb) {
    if (!fb) return;
    if (Array.isArray(fb)) { const t0 = shown.feedT ?? -1; for (const f of fb) if (f.t > t0) { shown.feedT = f.t; float(f); } return; }
    if (fb !== shown.feed) { shown.feed = fb; float(fb); }
  }
  function float(it) {
    const text = typeof it === 'string' ? it : it.text || it.label || '', d = typeof it === 'object' ? it.delta ?? it.value ?? 0 : 0;
    for (const c of [...floats.children]) if (c.dataset.k === text) c.remove();          // repetido: renova em vez de empilhar
    const e = el('m-fb ' + (d < 0 ? 'neg' : 'pos'), `${Math.abs(d) >= 0.05 ? `<b>${d > 0 ? '+' : '−'}${f1(Math.abs(d))}</b>` : ''}<span>${esc(text)}</span>`);
    e.dataset.k = text; floats.appendChild(e); while (floats.children.length > 3) floats.firstChild.remove();
    setTimeout(() => e.remove(), 2200);
  }

  function ballArrow(p, on) {
    const b = m.ball;
    if (cinema || !on || p.hasBall || fk) { arrow.classList.remove('on'); return; }
    const q = ctx.project(b.x, b.y, b.z), pd = 26 * u;
    const out = q.behind || q.x < pd || q.x > W - pd || q.y < pd || q.y > H - 12 * u;
    arrow.classList.toggle('on', out);
    if (!out) return;
    // Direção a partir do centro da tela, encostada numa moldura que não cobre placar nem polegares
    const cx = W / 2, cy = H * 0.5; let dx = q.x - cx, dy = q.y - cy;
    if (q.behind) { dx = -dx; dy = Math.abs(dy) + H * 0.4; }
    const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const k = Math.min((W / 2 - 40 * u) / Math.max(1e-3, Math.abs(dx)), (dy > 0 ? H * 0.5 - 124 * u : H * 0.5 - 118 * u) / Math.max(1e-3, Math.abs(dy)));
    arrow.style.transform = `translate(${cx + dx * k}px,${cy + dy * k}px)`;
    arrow.firstChild.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`;
    arrow.lastChild.textContent = Math.round(Math.hypot(b.x - p.x, b.z - p.z)) + ' m';
  }

  function drawRadar() {
    const w = rc.width, h = rc.height, pdx = w * 0.05, pdy = h * 0.07, sx = (w - 2 * pdx) / (2 * FX), sz = (h - 2 * pdy) / (2 * FZ);
    const X = x => pdx + (x + FX) * sx, Z = z => pdy + (z + FZ) * sz;
    rg.clearRect(0, 0, w, h);
    rg.lineWidth = Math.max(1, w / 260); rg.strokeStyle = 'rgba(255,255,255,.55)';
    rg.strokeRect(X(-FX), Z(-FZ), 2 * FX * sx, 2 * FZ * sz);
    rg.beginPath(); rg.moveTo(X(0), Z(-FZ)); rg.lineTo(X(0), Z(FZ)); rg.stroke();
    rg.beginPath(); rg.arc(X(0), Z(0), 9.15 * sx, 0, 7); rg.stroke();
    for (const s of [-1, 1]) rg.strokeRect(s < 0 ? X(-FX) : X(FX - 16.5), Z(-20.16), 16.5 * sx, 40.32 * sz);
    const r = w * 0.0185;
    const dot = (x, z, rad, fill, line) => { rg.beginPath(); rg.arc(X(x), Z(z), rad, 0, 7); rg.fillStyle = fill; rg.fill(); rg.lineWidth = Math.max(1, rad * 0.35); rg.strokeStyle = line; rg.stroke(); };
    let me = null;
    for (const p of m.players) {
      if (p.onPitch === false) continue;
      if (p.isUser) { me = p; continue; }
      const c = p.team === 0 ? cA : cB; dot(p.x, p.z, r, c, lum(c) > 0.5 ? 'rgba(20,16,10,.75)' : 'rgba(255,255,255,.8)');
    }
    if (me) {
      const a = Math.atan2(me.fz, me.fx), x = X(me.x), z = Z(me.z), q = r * 2.1;
      rg.beginPath(); rg.moveTo(x + Math.cos(a) * q, z + Math.sin(a) * q); rg.lineTo(x + Math.cos(a + 2.4) * q, z + Math.sin(a + 2.4) * q); rg.lineTo(x + Math.cos(a - 2.4) * q, z + Math.sin(a - 2.4) * q); rg.closePath();
      rg.fillStyle = '#f1c64a'; rg.fill(); rg.lineWidth = r * 0.45; rg.strokeStyle = '#1d1710'; rg.stroke();
    }
    dot(clamp(m.ball.x, -FX, FX), clamp(m.ball.z, -FZ, FZ), r * 0.8, '#fff', '#1d1710');
  }

  /* ---------- Tarjas ---------- */
  const queue = []; let lowerT = null;
  function lowerThird(cls, title, sub, team, ms = 3200) { queue.push({ cls, title, sub, team, ms }); if (!lowerT) nextLower(); }
  function nextLower() {
    const q = queue.shift(); if (!q || dead) { lowerT = null; return; }
    const [a, b] = q.team ? kitColors(q.team) : ['#d3a52b', '#1d1710'];
    lower.innerHTML = `<div class="m-lt ${q.cls}" style="--a:${a};--b:${b}"><i class="m-chip"></i><span class="m-lt-m"></span><span class="m-lt-x"><b>${esc(q.title)}</b><em>${esc(q.sub)}</em></span></div>`;
    lowerT = setTimeout(() => { if (dead) return; lower.firstChild && lower.firstChild.classList.add('out'); lowerT = setTimeout(nextLower, 260); }, q.ms);
  }
  function say(text) { toast.textContent = text; pop(toast, 'bump'); }

  function event(e) {
    const t = teams[e.team] || null, nm = e.name || e.by || '', mn = e.minute != null ? Math.floor(e.minute) + "'" : '';
    switch (e.type) {
      case 'goal': queue.length = 0; clearTimeout(lowerT); lowerT = null;
        lowerThird('gol', nm ? (e.own ? `Gol contra de ${nm}` : `Gol de ${nm}`) : 'Gol', [mn, t && t.name, e.assistName || (typeof e.assist === 'string' ? e.assist : '') ? `assistência de ${e.assistName || e.assist}` : ''].filter(Boolean).join('  ·  '), t, 4200); buzz([40, 60, 90]); break;
      case 'yellow': lowerThird('yel', nm, `Cartão amarelo  ·  ${mn}`, t); break;
      case 'red': lowerThird('red', nm, `Cartão vermelho  ·  ${mn}`, t); break;
      case 'offside': lowerThird('off', 'Impedimento', nm || (t && t.name) || '', t, 2000); break;
      case 'sub': lowerThird('sub', e.in || nm || e.text || 'Substituição', e.out ? `Entra no lugar de ${e.out}  ·  ${mn}` : `Substituição  ·  ${mn}`, t); break;
      case 'penalty': lowerThird('pen', 'Pênalti', t ? t.name : '', t, 2600); break;
      case 'foul': say('Falta'); break;
      case 'vantagem': say('Vantagem'); break;
      case 'corner': say('Escanteio'); break;
      case 'post': say('Na trave'); break;
      default: break;
    }
  }

  /* ---------- Painéis ---------- */
  const STAT = [['poss', 'Posse de bola', '%'], ['shots', 'Finalizações'], ['sot', 'No alvo'], ['passes', 'Passes'], ['tackles', 'Desarmes'], ['corners', 'Escanteios'], ['fouls', 'Faltas']];
  const statRows = st => STAT.filter(([k]) => st[0][k] != null).map(([k, lab, suf]) => {
    const a = Math.round(st[0][k]), b = Math.round(st[1][k]), s = a + b || 1;
    return `<div class="m-st"><b>${a}${suf || ''}</b><span>${lab}</span><b>${b}${suf || ''}</b><i><u style="width:${a / s * 100}%;background:${cA}"></u><u style="width:${b / s * 100}%;background:${cB}"></u></i></div>`;
  }).join('');
  const bigScore = () => `<div class="m-bigs">${chip(home)}<b>${esc(home.name)}</b><span>${m.score[0]}<i></i>${m.score[1]}</span><b>${esc(away.name)}</b>${chip(away)}</div>`;
  const goalList = (evs, team) => (evs || []).filter(e => e.type === 'goal' && e.team === team).map(e => `<li>${esc(surname(e.name || e.by))} <b>${Math.floor(e.minute ?? 0)}'</b></li>`).join('');

  function open(cls, html, auto) {
    if (panelOpen) panelOpen.close(null);
    releaseAll();
    const e = el('m-panel ' + cls, html); hud.appendChild(e);
    return new Promise(res => {
      let tm = null;
      const close = v => { if (panelOpen !== self) return; clearTimeout(tm); panelOpen = null; e.classList.add('out'); setTimeout(() => e.remove(), 180); window.removeEventListener('keydown', kd); res(v); };
      const kd = ev => { if (ev.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { const b = e.querySelector('[data-v].main'); if (b) { ev.preventDefault(); b.click(); } } };
      const self = { close, e }; panelOpen = self;
      e.addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b) close(b.dataset.v); });
      window.addEventListener('keydown', kd);
      if (auto) tm = setTimeout(() => close('auto'), auto);
    });
  }

  function lineupCol(t, right) {
    const rows = (t.lineup || []).map((p, i) => `<li class="${p.isUser ? 'me' : ''}"><i>${p.num ?? ''}</i><span>${esc(p.name)}</span><em>${esc(POS[(ctx.formSlot ? ctx.formSlot(t, i) : p.pos)] || p.pos || '')}</em></li>`).join('');
    return `<section class="${right ? 'r' : ''}"><header>${chip(t)}<b>${esc(t.name)}</b><span>${esc(t.formation || '')}</span></header><ol>${rows}</ol><footer>Técnico <b>${esc((t.coach && t.coach.name) || t.coach || 'não informado')}</b></footer></section>`;
  }
  const POS = { GK: 'GOL', CB: 'ZAG', LB: 'LE', RB: 'LD', CDM: 'VOL', CM: 'MC', CAM: 'MEI', LM: 'ME', RM: 'MD', LW: 'PE', RW: 'PD', ST: 'ATA', CF: 'ATA' };

  const panels = {
    intro(info) {
      const st = !m.userPlayer ? 'Você está fora desta partida' : m.userPlayer.onPitch !== false ? 'Você é titular' : 'Você começa no banco';
      const TM = window.Temas && Temas.de(ctx.competition), q = open('m-intro', `<div class="m-in-top">${TM ? Temas.emblema(TM) : ''}<b>${esc(ctx.competition || 'Amistoso')}</b><span>${esc(info.venue || '')}</span></div><div class="m-in-cols">${lineupCol(home)}${lineupCol(away, true)}</div>` +
        `<div class="m-in-bot"><span>${st}</span><button class="m-pbtn main" data-v="ok">Começar</button></div>`, info.auto);
      const el = document.querySelector('.m-intro'); if (TM && el) { const c = Temas.T[TM]; el.style.setProperty('--tc', c.c[0]); el.style.setProperty('--tn', c.pn); el.style.setProperty('--gold', c.o[1]); el.style.setProperty('--goldhi', c.o[0]); }
      return q;
    },
    halftime(stats) {
      return open('half', `<div class="m-card"><h2>Intervalo</h2>${bigScore()}<div class="m-two"><div class="sts">${statRows(stats)}</div>${mine()}</div><div class="m-row"><button class="m-pbtn main" data-v="ok">Segundo tempo</button></div></div>`);
    },
    fulltime(res) {
      const r = res.user;
      const line = r ? [['Gols', r.goals], ['Assistências', r.assists], ['Finalizações', r.shots], ['Passes certos', `${r.passOk ?? 0}/${r.passes ?? 0}`], ['Desarmes', r.tackles], ['Minutos', Math.round(r.minutes ?? 0)]].map(([a, b]) => `<li><span>${a}</span><b>${b ?? 0}</b></li>`).join('') : '';
      return open('full', `<div class="m-card"><h2>Fim de jogo</h2>${bigScore()}<div class="m-gl"><ul>${goalList(res.events, 0)}</ul><ul>${goalList(res.events, 1)}</ul></div>` +
        `<div class="m-two"><div class="sts">${statRows(res.stats)}</div><div class="m-me-box"><span class="m-me-r">${r && r.rating != null ? f1(r.rating) : 'sem nota'}</span><b>${esc(m.userPlayer ? m.userPlayer.ref.name : '')}</b><ul>${line || '<li><span>Você não entrou em campo</span></li>'}</ul></div></div>` +
        `<div class="m-row"><button class="m-pbtn main" data-v="ok">Continuar</button></div></div>`);
    },
    async pause() {
      let tab = 'camera';
      for (;;) {
        const side = {
          camera: `<h3>Câmera</h3><div class="m-opts">${ctx.cameras.map(c => `<button data-v="cam:${c.id}" aria-pressed="${c.id === ctx.getCamera()}">${esc(c.label)}</button>`).join('')}</div>`,
          controles: `<h3>Controles</h3><dl class="m-keys"><dt>Analógico / WASD</dt><dd>Mover. Empurre além do aro para correr.</dd><dt>Passe · J</dt><dd>Vai para o companheiro mais perto da sua mira, marcado com o aro branco.</dd><dt>Chute · K</dt><dd>O analógico escolhe a região: lado, canto daquele lado; para baixo, rasteiro reto; diagonal para baixo, rasteiro no canto. Segure para dar força e solte.</dd><dt>Falta perto da área</dt><dd>O direcional leva a mira pelo gol. Segure Chute e solte na faixa verde. Com o dedo no Chute, arraste para o lado para dar efeito (Z e X no teclado).</dd><dt>Chute arrastado · O e N</dt><dd>Segure e arraste para baixo: colocado. Para o lado: rasteiro. Volte ao centro para desfazer.</dd><dt>Passe arrastado</dt><dd>Para cima: lança. Para o lado: cruza na área. Para baixo: enfiada.</dd><dt>Corrida com puxão</dt><dd>Segure e dê um puxão rápido: dribla para esse lado.</dd><dt>Drible · H</dt><dd>Para o lado corta, para trás puxa, para a frente arranca, parado pedala. Use quando o marcador chegar a uns 2 metros. Gasta fôlego.</dd><dt>Lançar · L</dt><dd>Bola pelo alto.</dd><dt>Enfiada · I</dt><dd>Passe no espaço à frente.</dd><dt>Pedir ou pressão · Espaço</dt><dd>Sem a bola, pede o passe ou aperta a marcação.</dd><dt>Carrinho · U</dt><dd>Desarma longe, com risco de falta.</dd><dt>Câmera · C</dt><dd>Solta e prende. Solta: arraste a tela para girar e use dois dedos para aproximar.</dd></dl>`,
          sair: `<h3>Sair da partida?</h3><p>O resto do jogo é simulado e o resultado vale. Sua nota fica com o que você fez até aqui mais o que a simulação decidir.</p><div class="m-row l"><button class="m-pbtn danger" data-v="quit">Simular e sair</button></div>`
        }[tab];
        const v = await open('pause' + (panelsOnce ? ' still' : ''), `<div class="m-card wide"><nav><div class="m-ps">${abbr(home)} ${m.score[0]} <i></i> ${m.score[1]} ${abbr(away)}</div><em class="m-pst">${shown.clock}</em>` +
          `<button class="m-pbtn main" data-v="go">Continuar</button><button data-v="t:camera" aria-current="${tab === 'camera'}">Câmera</button><button data-v="t:controles" aria-current="${tab === 'controles'}">Controles</button>` +
          `<button data-v="snd">Som: ${ctx.getSound() ? 'ligado' : 'desligado'}</button><button data-v="t:sair" aria-current="${tab === 'sair'}">Sair</button></nav><div class="m-pside">${side}</div></div>`);
        panelsOnce = true;
        if (v === null || v === 'go') { panelsOnce = false; return 'go'; }
        if (v === 'quit') { panelsOnce = false; return 'quit'; }
        if (v === 'snd') ctx.setSound(!ctx.getSound());
        if (v.startsWith('t:')) tab = v.slice(2);
        if (v.startsWith('cam:')) ctx.setCamera(v.slice(4));
      }
    }
  };
  let panelsOnce = false;
  const mine = () => { const p = m.userPlayer; return p ? `<div class="m-me-box"><span class="m-me-r">${typeof m.userRating === 'number' && p.onPitch !== false ? f1(m.userRating) : 'no banco'}</span><b>${esc(p.ref.name)}</b><ul><li><span>Energia</span><b>${Math.round(p.energy ?? 100)}%</b></li></ul></div>` : ''; };

  function setCinema(kind) {
    cinema = !!kind; hud.classList.toggle('cine', cinema); hud.dataset.cine = kind || '';
    if (cinema) releaseAll();
  }
  const wipeEl = el('m-wipe', '<i></i><i></i><i></i>'); hud.appendChild(wipeEl);
  function wipe() { pop(wipeEl, 'bump'); }
  const loading = el('m-mload', '<b>Preparando o gramado</b><i></i>'); hud.appendChild(loading);

  layout(); setContext('theirs'); drawCam();
  return {
    update, event, input, layout, setCinema, wipe, releaseAll, say,
    ready() { loading.classList.add('out'); setTimeout(() => loading.remove(), 400); },
    panel: (k, d) => panels[k](d), closePanel() { if (panelOpen) panelOpen.close(null); }, get panelOpen() { return !!panelOpen; },
    get context() { return context; }, get buttons() { return btns; }, get unit() { return u; },
    destroy() {
      dead = true; clearTimeout(lowerT); if (panelOpen) panelOpen.close(null);
      wins.forEach(([n, f]) => window.removeEventListener(n, f));
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp);
      hud.remove();
    }
  };
}
return { mount, abbr };
})();
if (typeof window !== 'undefined') window.HUD = HUD;
