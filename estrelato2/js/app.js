/* Menus do Rumo ao Estrelato: abertura, criação, hub, pré e pós-jogo.
 * Conversa só com Career, Players3D, CameraRig, Match, Social e Save; nenhum estado de carreira mora aqui. */
const App = (() => {
'use strict';

/* ================= utilidades ================= */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const G = n => (typeof window[n] !== 'undefined' ? window[n] : undefined);
const mod = {                       // globais podem ser `const` de script clássico (não viram window.X)
  get Career() { try { return Career; } catch (e) { return G('Career'); } },
  get Players3D() { try { return Players3D; } catch (e) { return G('Players3D'); } },
  get CameraRig() { try { return CameraRig; } catch (e) { return G('CameraRig'); } },
  get Match() { try { return Match; } catch (e) { return G('Match'); } },
  get Engine() { try { return Engine; } catch (e) { return G('Engine'); } },
  get Social() { try { return Social; } catch (e) { return G('Social'); } }
};
const errors = [];
function safe(fn, fallback, tag) {
  try { const v = fn(); return v == null ? fallback : v; }
  catch (e) { errors.push((tag || '') + ' ' + (e && e.message)); if (window.console) console.warn('[menu]', tag || '', e); return fallback; }
}
const pick = (o, keys, d) => { for (const k of keys) if (o && o[k] != null) return o[k]; return d; };

const POS = { GK: 'GOL', CB: 'ZAG', LB: 'LE', RB: 'LD', CDM: 'VOL', CM: 'MC', CAM: 'MEI', LM: 'ME', RM: 'MD', LW: 'PE', RW: 'PD', ST: 'CA' };
const POSN = { GK: 'Goleiro', CB: 'Zagueiro', LB: 'Lateral-esquerdo', RB: 'Lateral-direito', CDM: 'Volante', CM: 'Meia central', CAM: 'Meia-atacante', LM: 'Meia-esquerda', RM: 'Meia-direita', LW: 'Ponta-esquerda', RW: 'Ponta-direita', ST: 'Centroavante' };
const ATTR = [['pace', 'Velocidade'], ['shoot', 'Finalização'], ['pass', 'Passe'], ['dribble', 'Drible'], ['defend', 'Marcação'], ['physical', 'Físico']];
const ATTRN = Object.fromEntries(ATTR);
const DIVN = { A: 'Série A', B: 'Série B', C: 'Série C', D: 'Série D', LIB: 'Libertadores', SUL: 'Sul-Americana', CUP: 'Copa do Brasil', UF: 'Estadual', ING: 'Premier League', ING2: 'Championship', ESP: 'La Liga', ESP2: 'LaLiga 2', ITA: 'Serie A da Itália', GER: 'Bundesliga', FRA: 'Ligue 1', POR: 'Liga Portugal', ITA2: 'Serie B da Itália', GER2: '2. Bundesliga', FRA2: 'Ligue 2', POR2: 'Liga Portugal 2', NED: 'Eredivisie', NED2: 'Eerste Divisie', ARG: 'Liga Argentina', ARG2: 'Primera Nacional', UCL: 'Liga dos Campeões', UEL: 'Europa League', UECL: 'Conference League', SEL: 'Seleção', CDM: 'Copa do Mundo' };
if (window.Career) Object.keys(Career.DIV_NAME || {}).forEach(k => { if (!DIVN[k] && (Career.COPAS[k] || Career.SUPERS[k])) DIVN[k] = Career.DIV_NAME[k]; });
const LIGAS = [['BR', 'Brasil', ['A', 'B', 'C', 'D']], ['EN', 'Inglaterra', ['ING', 'ING2']], ['ES', 'Espanha', ['ESP', 'ESP2']], ['IT', 'Itália', ['ITA', 'ITA2']], ['GE', 'Alemanha', ['GER', 'GER2']], ['FR', 'França', ['FRA', 'FRA2']], ['PT', 'Portugal', ['POR', 'POR2']], ['NL', 'Holanda', ['NED', 'NED2']], ['AR', 'Argentina', ['ARG', 'ARG2']]];
const SKIN = ['#f3d3b8', '#e2b48f', '#c98f63', '#a56b42', '#7a4a2c', '#4d2e1c'];
const HAIR = ['#17120f', '#2e2019', '#54371f', '#8d6233', '#a98750', '#8f8a84', '#e9e2cf', '#a3281c', '#2352c9', '#d8579f'];   // mesma ordem de players3d.js
const BOOTS = ['#f4f5f7', '#14161a', '#e8372c', '#d8f13a', '#2f7df0', '#ff6a1f', '#f25fa8', '#21d3b8', '#d9b04a', '#7a3ff2', '#0b0c0e', '#0d7a4a', 'linear-gradient(135deg,#fff 55%,#c9a24a 0)', 'linear-gradient(135deg,#0b1e4f 55%,#5ad1ff 0)', 'linear-gradient(135deg,#e6b422 55%,#fff6d0 0)', 'linear-gradient(135deg,#101014 55%,#ffcf3a 0)'];
const LOOKN = { hair: 16, beard: 7, brow: 4 }, BROWS = ['Fina', 'Reta', 'Grossa', 'Marcada'], BEARDS = ['Sem barba', 'Por fazer', 'Cavanhaque', 'Cheia', 'Bigode', 'Só no queixo', 'Contorno'];
const DIFF = ['Iniciante', 'Amador', 'Profissional', 'Craque', 'Lenda'];
const DEFAULTS = { matchMinutes: 8, difficulty: 1, camera: '', camV: 2, quality: 'auto', sound: true, side: 'direita', buttons: 'normal', radar: true, fps: false, replay: true, scenes: 'todas', clima: 'auto' };

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
function parseDate(d) {
  if (!d) return null;
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d);
  const x = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(d);
  return isNaN(x) ? null : x;
}
const fmtDate = d => { const x = parseDate(d); return x ? x.getDate() + ' ' + MES[x.getMonth()] : esc(d || ''); };
const fmtDay = d => { const x = parseDate(d); return x ? SEM[x.getDay()] + ', ' + x.getDate() + ' de ' + MES[x.getMonth()] : ''; };
function money(v) {
  v = +v || 0; const a = Math.abs(v), s = v < 0 ? '−' : '';
  if (a >= 1e6) return s + 'R$ ' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace('.', ',') + ' mi';
  if (a >= 1e3) return s + 'R$ ' + Math.round(a / 1e3) + ' mil';
  return s + 'R$ ' + Math.round(a);
}
const rat = r => (r == null || isNaN(r) ? '–' : (+r).toFixed(1).replace('.', ','));
const TX = '<span class="tx">×</span>';
const plus = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v * 10) / 10).toString().replace('.', ',');

/* ================= sinais: só os que apontam ou acionam ================= */
const I = (() => {
  const w = p => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" aria-hidden="true">${p}</svg>`;
  return { next: w('<path d="M8 3l9 9-9 9"/>'), back: w('<path d="M16 3l-9 9 9 9"/>'), plus: w('<path d="M12 4v16M4 12h16"/>'), minus: w('<path d="M4 12h16"/>'), pen: w('<path d="M4 20l1-5L16 4l4 4L9 19z" stroke-width="2"/>') };
})();

/* ================= cal, tinta e grama =================
 * Texturas pequenas desenhadas uma vez e entregues ao CSS como variáveis (style.css). Sem canvas 2D, ficam as cores lisas de lá. */
function pintura() {
  let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, root = document.documentElement.style;
  const tile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c.toDataURL('image/png'); };
  // borda falhada: a tinta some em mordidas de altura irregular
  const chalk = (g, w, h) => { for (let x = 0; x < w; x += 2) { const a = 1 + rnd() * 3, b = 1 + rnd() * 3; g.fillStyle = `rgba(246,248,240,${.82 + rnd() * .18})`; g.fillRect(x, a, 2, h - a - b); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w / 3; i++) { g.globalAlpha = .3 + rnd() * .7; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 2); } };
  const roll = col => tile(320, 96, (g, w, h) => {
    g.fillStyle = col; let e = 3; const step = () => (e = clamp(e + (rnd() - .5) * 3, 0, 6));
    for (let x = 4; x < w - 4; x += 3) { const a = step(), b = clamp(6 - e + rnd() * 2, 0, 6); g.fillRect(x, a, 3.2, h - a - b); }
    for (let y = 5; y < h - 5; y += 2) { const a = rnd() * 7, b = rnd() * 7; g.fillRect(a, y, 12, 2.2); g.fillRect(w - 12 - b, y, 12, 2.2); }
  });
  try {
    root.setProperty('--cal', `url(${tile(480, 12, chalk)})`);
    root.setProperty('--calv', `url(${tile(12, 480, (g, w, h) => { g.translate(w, 0); g.rotate(Math.PI / 2); chalk(g, h, w); })})`);
    root.setProperty('--tinta', `url(${roll('#ffd21f')})`);
    root.setProperty('--mato', `url(${tile(200, 200, (g, w, h) => { for (let i = 0; i < 2600; i++) { g.strokeStyle = rnd() < .55 ? `rgba(2,40,18,${.05 + rnd() * .13})` : `rgba(190,240,150,${.03 + rnd() * .07})`; g.lineWidth = 1; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 3, y - 3 - rnd() * 5); g.stroke(); } })})`);
    const spray = tile(128, 128, (g, w, h) => { g.fillStyle = '#f6f8f0'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.globalAlpha = .25 + rnd() * .75; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 3); } });
    // traço dos desenhos de campo; cada escala de viewBox pede o seu ladrilho
    const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = `<svg width="0" height="0" aria-hidden="true">${[['cal', 14], ['cal2', 40]].map(([id, k]) => `<pattern id="${id}" width="${k}" height="${k}" patternUnits="userSpaceOnUse"><image href="${spray}" width="${k}" height="${k}"/></pattern>`).join('')}</svg>`;
    document.body.appendChild(d);
  } catch (e) { errors.push('pintura ' + e.message); }
}

/* ================= camisa desenhada (identidade do clube, sem escudo) ================= */
let uid = 0;
function kitSVG(kit, num) {
  kit = kit || {};
  const a = kit.shirt || '#dfe6d8', b = kit.shirt2 || a, id = 'k' + (++uid);
  const body = 'M16 7l6-3c2 3 14 3 16 0l6 3 12 9-7 11-6-4v31H17V23l-6 4L4 16z';
  let p = '';
  switch (kit.pattern) {
    case 'stripes': p = [19, 29, 39].map(x => `<path d="M${x - 1} 0h5v60h-5z"/>`).join('') + '<path d="M9 0h5v60H9zM49 0h5v60h-5z"/>'; break;
    case 'hoops': p = [13, 26, 39, 52].map(y => `<path d="M0 ${y}h60v6.500H0z"/>`).join(''); break;
    case 'half': p = '<path d="M30 0h30v60H30z"/>'; break;
    case 'sash': p = '<path d="M12 4l9-4 28 48v12h-6z"/>'; break;
    case 'sleeves': p = '<path d="M0 0h17v60H0zM43 0h17v60H43z"/>'; break;
    default: p = '<path d="M22 3c2 4 14 4 16 0l3 1c-3 7-19 7-22 0z"/>';
  }
  const n = num != null ? `<text x="30" y="43" text-anchor="middle" font-size="22" font-weight="850" style="font-family:var(--font);font-stretch:75%" fill="${esc(kit.num || '#fff')}" stroke="${esc(a)}" stroke-width="3" paint-order="stroke">${esc(num)}</text>` : '';
  return `<svg class="kit" viewBox="0 0 60 58" aria-hidden="true"><clipPath id="${id}"><path d="${body}"/></clipPath><g clip-path="url(#${id})"><path d="M0 0h60v60H0z" fill="${esc(a)}"/><g fill="${esc(b)}">${p}</g></g><path d="${body}" fill="none" stroke="#021409" stroke-opacity=".6" stroke-width="1.400"/>${n}</svg>`;
}
const kitOf = club => (club && club.kits && club.kits[0]) || (club && club.kit) || {};

const DRAFT_KIT = { shirt: '#ffd21f', shirt2: '#0e7039', pattern: 'solid', shorts: '#1f4fc4', socks: '#f4f7ee', num: '#0b6131' };

// campo deitado, em metros, com folga em volta: a tela é o gramado
const L1 = 'stroke="url(#cal) #f6f8f0"';
const FIELD = `<svg class="lines" viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true"><path ${L1} d="M2 2h101v64H2zM52.500 2v64M2 14h16v40H2M103 14H87v40h16M2 25h5.500v18H2M103 25h-5.500v18h5.500M18 27.500q5 6.500 0 13M87 27.500q-5 6.500 0 13"/><ellipse ${L1} cx="52.500" cy="34" rx="9" ry="9"/></svg>`;
// campo em pé, em metros (68 x 105) com 3 m de sobra; o gol atacado fica em cima
const VFIELD = `<svg class="lines" viewBox="-3 0 74 105" aria-hidden="true"><path ${L1} d="M0 2h68v101H0zM0 52.500h68M13.800 2v16.500h40.400V2M24.800 2v5.500h18.400V2M13.800 103V86.500h40.400V103M24.800 103v-5.500h18.400v5.500M26.700 18.500a9.150 9.150 0 0 0 14.600 0M26.700 86.500a9.150 9.150 0 0 1 14.600 0M30.300 2V.500h7.400V2"/><circle ${L1} cx="34" cy="52.500" r="9.150"/></svg>`;
// a área vista de cima, atrás do jogador; a linha de fundo separa a coluna da direita
const AREA = `<svg class="chao" viewBox="0 0 230 470" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="url(#cal2) #f6f8f0" stroke-width="4" d="M226 0V470M226 44H30V426H226M226 140H150V330H226M30 165Q-14 235 30 305"/></svg>`;

/* ================= números que contam, barras que enchem, figurinha e forma ================= */
const still = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const memo = { n: {}, b: {} };         // último valor mostrado de cada número e barra: o próximo desenho parte dele
const nfmt = (v, d) => (d ? v.toFixed(d).replace('.', ',') : String(Math.round(v)));
const cnt = (v, k, d) => `<span data-n="${+v || 0}" data-m="${k}" data-d="${d || 0}">${nfmt(+v || 0, d)}</span>`;
const bar = (v, k, cls) => `<div class="bar"><i class="${cls || ''}" data-b="${k}" style="--v:${clamp(v, 0, 1)}"></i></div>`;
function animate(root, fresh) {
  $$('[data-b]', root).forEach(i => {
    const k = i.dataset.b, to = i.style.getPropertyValue('--v'), from = fresh || memo.b[k] == null ? 0 : memo.b[k]; memo.b[k] = to;
    if (String(from) === to || still()) return;
    i.style.transition = 'none'; i.style.setProperty('--v', from); void i.offsetWidth; i.style.transition = ''; i.style.setProperty('--v', to);
  });
  $$('[data-n]', root).forEach(e => {
    const k = e.dataset.m, to = +e.dataset.n, d = +e.dataset.d, from = fresh || memo.n[k] == null ? 0 : memo.n[k]; memo.n[k] = to;
    if (from === to || still()) return;
    const t0 = performance.now(), dur = fresh ? 750 : 420;
    const f = t => { if (!e.isConnected) return; const x = Math.min(1, Math.max(0, (t - t0) / dur)); e.textContent = nfmt(from + (to - from) * (1 - Math.pow(1 - x, 3)), d); if (x < 1) requestAnimationFrame(f); };
    e.textContent = nfmt(from, d); requestAnimationFrame(f);
  });
}
const RES = { V: 'Vitória', E: 'Empate', D: 'Derrota' };
const formOf = l => (l && l.length ? `<span class="fm" role="img" aria-label="Últimos jogos: ${l.map(x => RES[x]).join(', ')}">${l.map(x => `<i class="${x}">${x}</i>`).join('')}</span>` : '');

/* ================= palco: tamanho, escala e giro ================= */
const stage = () => document.getElementById('stage');
const app = () => document.getElementById('app');
const STAGE = window.STAGE = { rot: false, w: 0, h: 0, u: 1, toLocal: (x, y) => (STAGE.rot ? { x: y, y: STAGE.vw - x } : { x, y }) };
let inMatch = false;
function layout() {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;    // teclado aberto não muda o palco
  const W = window.innerWidth, H = window.innerHeight;
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  STAGE.rot = H > W && (coarse || W <= 620);
  STAGE.vw = W; STAGE.w = STAGE.rot ? H : W; STAGE.h = STAGE.rot ? W : H;
  STAGE.u = clamp(Math.min(STAGE.w / 844, STAGE.h / 390), .84, 2.4);
  const s = stage().style;
  s.width = STAGE.w + 'px'; s.height = STAGE.h + 'px';
  s.transform = STAGE.rot ? `translateX(${W}px) rotate(90deg)` : 'none';
  document.documentElement.style.fontSize = inMatch ? '' : 10 * STAGE.u + 'px';
  stage().classList.toggle('baixo', STAGE.h / STAGE.u < 455);
  s.setProperty('--sh', STAGE.h / STAGE.u / 10 + 'rem');      // altura do palco em rem: medida fixa para o campinho (altura em % com aspect-ratio não é confiável no Safari)
  window.dispatchEvent(new CustomEvent('stageresize', { detail: STAGE }));
}

/* ================= jogador 3D (um só canvas, reaproveitado entre telas) ================= */
const hero = {
  canvas: null, pv: null, state: 'off', key: '',
  mount(ref, kit) {
    const holder = $('.hero3d', app());
    if (!holder) { this.pause(); return; }
    const P = mod.Players3D;
    const fb = () => { holder.innerHTML = `<div class="fallback">${kitSVG(kit, ref.num)}</div>`; };
    if (!P || !P.createPreview || this.state === 'fail') return fb();
    if (!this.canvas) { this.canvas = document.createElement('canvas'); this.canvas.setAttribute('aria-hidden', 'true'); }
    holder.innerHTML = ''; this.canvas.style.visibility = ''; holder.appendChild(this.canvas);      // a transição esconde o desenho da tela que sai, e ele é o mesmo da que entra
    const key = JSON.stringify([ref.app, ref.height, ref.num, ref.name, kit]);
    this.want = { ref: Object.assign({}, ref), kit };
    if (this.pv) { if (key !== this.key) { this.key = key; safe(() => this.pv.set(this.want), 0, 'preview.set'); } return; }
    this.key = key;
    if (this.state === 'loading') return;
    this.state = 'loading';
    Promise.resolve(P.load ? P.load() : null).then(() => {
      if (this.state !== 'loading' || !this.canvas || !this.canvas.isConnected) { this.state = 'off'; return; }
      this.pv = P.createPreview(this.canvas, this.want); this.state = 'on';
    }).catch(e => { errors.push('preview ' + e.message); this.state = 'fail'; this.canvas = null; const h = $('.hero3d', app()); if (h) fb(); });
  },
  pause() { if (this.pv) this.drop(); },
  drop() {
    if (this.pv) {
      safe(() => this.pv.dispose(), 0, 'preview.dispose');
      // o navegador limita contextos WebGL vivos: devolve este na hora, antes de a partida pedir o dela
      const cv = this.canvas, gl = cv && (cv.getContext('webgl2') || cv.getContext('webgl')), x = gl && gl.getExtension('WEBGL_lose_context');
      if (x && !gl.isContextLost()) x.loseContext();
    }
    this.pv = null; this.canvas = null; this.state = this.state === 'fail' ? 'fail' : 'off'; this.key = '';
  }
};

/* ================= estado e desenho ================= */
const S = { C: null, view: 'open', tab: 'home', sub: {}, make: null, step: 0, saved: null };
const act = {};                       // ações chamadas por data-a
let kb = false;

// competição que veste a tela: a da tabela aberta, a do jogo encerrado ou a do próximo jogo
function temaDe(v) {
  if (v === 'copa') return 'CDM';
  if (!S.C) return null;
  if (v === 'post') return S.post && S.post.f.raw.comp;
  if (v === 'pre') return S.fix && S.fix.raw.comp;
  if (!v.startsWith('hub-')) return null;
  if (S.tab === 'comp' && S.sub.comp !== 'cal') return S.sub.comp === 'ko' ? (S.C.comps[S.kdiv] ? S.kdiv : 'CUP') : S.C.comps[S.div] ? S.div : divOf();
  const f = safe(() => proxJogo(S.C), null, 'tema'); return f ? f.comp : divOf();
}
const emb = (k, c) => window.Temas ? Temas.emblema(k, c) : '';
/* Transições: a tela que sai vira uma cópia por cima e se retira, enquanto a nova entra por baixo.
 * aba > aba: o corpo desliza para o lado da aba; dentro da aba: sobe ou desce; troca de tela: varrida diagonal com as faixas do gramado. */
const trans = { de: '', el: null, ord: v => TABS.findIndex(t => v.startsWith('hub-' + t[0] + '-')) };
function passa(el, velha, de, para, fundo) {
  if (!velha || still() || !velha.animate || el.classList.contains('off')) return;
  const EZ = 'cubic-bezier(.2,.75,.2,1)', hub2 = de.startsWith('hub-') && para.startsWith('hub-'), cor = velha.closest ? velha.querySelector('.body') : null, novo = $('.body', el);
  $$('[data-a]', velha).forEach(n => n.removeAttribute('data-a')); $$('[id]', velha).forEach(n => { if (n.tagName !== 'pattern' && !n.closest('svg')) n.removeAttribute('id'); });
  const g = document.createElement('div'); g.className = 'vai'; g.setAttribute('aria-hidden', 'true'); g.inert = true; trans.el = g;
  const fim = () => { g.remove(); if (trans.el === g) trans.el = null; };
  if (hub2 && cor && novo) {
    const a = trans.ord(de), b = trans.ord(para), lado = a !== b, s = lado ? Math.sign(b - a) : 1, e = lado ? 'X' : 'Y', d = lado ? 7 : 3, alvo = lado ? novo : ($('.rail', novo) ? [...novo.children].filter(n => !n.classList.contains('rail')) : novo);
    g.style.cssText = `top:${novo.offsetTop}px;height:${novo.offsetHeight}px;bottom:auto`; const tr = $('.rail', cor); if (!lado && tr) tr.style.visibility = 'hidden';
    g.appendChild(cor); el.appendChild(g);
    g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate${e}(${-s * d}%)` }], { duration: 170, easing: 'ease-in', fill: 'both' }).onfinish = fim;
    [].concat(alvo).forEach(n => n.animate([{ opacity: 0, transform: `translate${e}(${s * d}%)` }, { opacity: 1, transform: 'none' }], { duration: 330, delay: 70, easing: EZ, fill: 'backwards' }));
  } else {
    const volta = /^(open|modos)$/.test(para), P = volta ? ['polygon(0 0,130% 0,100% 100%,-30% 100%)', 'polygon(0 0,0 0,-30% 100%,-30% 100%)'] : ['polygon(0 0,130% 0,130% 100%,-30% 100%)', 'polygon(130% 0,130% 0,130% 100%,100% 100%)'];
    $$('canvas', velha).forEach(n => { n.style.visibility = 'hidden'; }); g.appendChild(velha); el.appendChild(g); Object.assign(g.style, fundo);
    g.animate([{ clipPath: P[0] }, { clipPath: P[1] }], { duration: 460, easing: 'cubic-bezier(.6,.05,.25,1)', fill: 'both' }).onfinish = fim;
    const f = document.createElement('i'); f.className = 'faixa'; el.appendChild(f);
    f.animate([{ transform: `translateX(${volta ? 130 : -60}%) skewX(-24deg)` }, { transform: `translateX(${volta ? -60 : 130}%) skewX(-24deg)` }], { duration: 460, easing: 'cubic-bezier(.6,.05,.25,1)', fill: 'both' }).onfinish = () => f.remove();
    const n = $('.screen', el); if (n) n.animate([{ transform: `translateX(${volta ? -3 : 3}%)` }, { transform: 'none' }], { duration: 520, easing: EZ });
  }
  setTimeout(fim, 700);
}
/* Cortina de faixas do gramado: fecha, chama meio() com a tela coberta e abre. */
async function cortina(meio) {
  if (still() || !document.body.animate) return meio();
  const c = document.createElement('div'); c.className = 'cortina'; c.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>'; stage().appendChild(c);
  const L = $$('i', c), roda = (de, ate) => Promise.race([Promise.all(L.map((n, i) => n.animate([{ transform: de }, { transform: ate }], { duration: 260, delay: i * 38, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' }).finished)), new Promise(r => setTimeout(r, 700))]);
  await roda('translateY(102%)', 'none'); let r; try { r = meio(); } finally { abre(); } return r;
  // só abre com a partida pronta e a tela fluindo: antes, o carregamento congelava as faixas no meio do caminho
  async function abre() {
    const dorme = t => new Promise(k => setTimeout(k, t)), t0 = Date.now(); let viu = false;
    while (Date.now() - t0 < 40000) {
      const l = $('.m-mload', document); viu = viu || !!l; if (viu ? !l || l.classList.contains('out') : Date.now() - t0 > 3000) break; if (!inMatch) break;
      if (Date.now() - t0 > 450 && !c.dataset.txt) { c.dataset.txt = 1; const b = document.createElement('b'); b.textContent = 'Entrando em campo'; c.appendChild(b); }
      await dorme(60);
    }
    let bons = 0, ant = performance.now(); for (const t1 = Date.now(); Date.now() - t1 < 1500 && bons < 4;) { await Promise.race([new Promise(requestAnimationFrame), dorme(200)]); const n = performance.now(); bons = n - ant < 60 ? bons + 1 : 0; ant = n; }
    const b = $('b', c); if (b) b.remove(); await roda('none', 'translateY(-102%)'); c.remove();
  }
}
function draw(html, cls) {
  const el = app(), saiu = el.dataset.view || '', troca = saiu && saiu !== cls && !(saiu === 'edit' && cls === 'edit'); if (trans.el) { trans.el.remove(); trans.el = null; } $$('.faixa', el).forEach(n => n.remove());
  const f = document.activeElement, mark = f && el.contains(f) && f.dataset.a ? [f.dataset.a, f.dataset.v] : null;
  const tops = $$('.scroll[data-k]', el).map(s => [s.dataset.k, s.scrollTop]);
  const changed = el.dataset.view !== cls, fd0 = getComputedStyle(el), fundoDe = { backgroundColor: fd0.backgroundColor, backgroundImage: fd0.backgroundImage, backgroundSize: fd0.backgroundSize, backgroundPosition: fd0.backgroundPosition, backgroundRepeat: fd0.backgroundRepeat }; el.classList.toggle('still', !changed);
  el.dataset.view = cls; if (window.Temas) Temas.aplica(el, temaDe(cls || ''));
  const velha = troca ? $('.screen', el) : null, rol = velha ? $$('.scroll', velha).map(s => [s, s.scrollTop]) : []; if (velha) velha.remove();
  el.innerHTML = html;
  tops.forEach(([k, t]) => { const s = $(`.scroll[data-k="${k}"]`, el); if (s) s.scrollTop = t; });
  if (changed) $$('.scroll .me', el).forEach(m => { const s = m.closest('.scroll'); s.scrollTop = Math.max(0, m.offsetTop - s.clientHeight / 2); });
  fitNames(el); scrollHints(el); animate(el, changed);
  if (velha) { safe(() => passa(el, velha, saiu, cls || '', fundoDe), 0, 'transicao'); rol.forEach(([s, t]) => { s.scrollTop = t; }); }
  if (kb) {
    const t = (mark && $$('[data-a]', el).find(n => n.dataset.a === mark[0] && n.dataset.v === mark[1] && !n.disabled)) || $('.btn.main:not(:disabled)', el) || $('[aria-selected=true]', el) || $('button:not(:disabled)', el);
    if (t) t.focus({ preventScroll: true });
  }
}
// nome em letra grande: encolhe só o necessário para caber na largura
function fitNames(root) {
  $$('.fit', root || app()).forEach(e => { e.style.fontSize = ''; const w = e.clientWidth, k = w / Math.max(1, e.scrollWidth); if (k < 1) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * k * .985 + 'px'; });
}
// lista que continua abaixo da borda some aos poucos, até chegar ao fim
function scrollHints(root) {
  $$('.scroll', root || app()).forEach(e => { if (e.closest('.sn')) return; const f = () => e.classList.toggle('rola', e.scrollTop + e.clientHeight < e.scrollHeight - 6); f(); e.onscroll = f; });
}
function toast(html) {
  $$('.note').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'note'; t.setAttribute('role', 'status'); t.innerHTML = html;
  stage().appendChild(t); setTimeout(() => t.remove(), 3200);
}
let onEsc = null;
function sheet(html, esc2) {
  closeSheet();
  const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  app().appendChild(v); onEsc = esc2 || closeSheet;
  if (kb) { const b = $('button', v); if (b) b.focus(); }
}
function closeSheet() { $$('.veil').forEach(v => { if (still() || !v.animate) return v.remove(); v.className = 'veil sai'; $$('[data-a]', v).forEach(n => n.removeAttribute('data-a')); v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'both' }).onfinish = () => v.remove(); setTimeout(() => v.remove(), 260); }); onEsc = null; }
function ask(title, text, yes, fn, danger) {
  act._yes = () => { closeSheet(); fn(); };
  sheet(`<h2 class="d2">${title}</h2><p class="quote">${text}</p><div class="acts"><button class="btn quiet" data-a="close">Cancelar</button><button class="btn ${danger ? 'danger' : 'main'}" data-a="_yes">${yes}</button></div>`);
}
act.close = closeSheet;
/* carreira começada com os elencos de 2025: oferece os atuais uma vez; depois fica em Opções */
const TXT_EL = 'Os clubes de fora do Brasil passam a ter os jogadores de dezembro de 2026. Seu jogador, a tabela e os clubes de cada liga continuam iguais.';
act.elencos = () => ask('Atualizar elencos?', TXT_EL, 'Atualizar', () => { const r = safe(() => mod.Career.novosElencos(S.C), null, 'elencos'); if (!r) return toast('Não deu para atualizar. Nada mudou.'); save(); hub(); toast('Elencos atualizados.'); });
const avisaElencos = () => { const C = S.C; if (!C || C.el26 || C.elv || C.modo) return; C.elv = 1; save(); ask('Elencos novos disponíveis', TXT_EL + ' Se preferir depois, está em Opções.', 'Atualizar', () => { const r = safe(() => mod.Career.novosElencos(S.C), null, 'elencos'); if (r) { save(); hub(); toast('Elencos atualizados.'); } }); };

const save = () => { if (S.teste) return; const s = G('Save'); if (s && S.C) safe(() => s.save(S.C), 0, 'save'); };
const settings = () => Object.assign({}, DEFAULTS, S.C && S.C.settings);
// carreiras salvas antes da câmera presa na bola passam a usá-la uma vez; depois vale o que a pessoa escolher
function upgrade(C) {
  const s = C && C.settings; if (!s) return C;
  if (s.camV !== 2) { if (!s.camera || s.camera === 'jogador') s.camera = 'bola'; s.camV = 2; }
  if (s.imgV !== 1) { if (!s.quality || s.quality === 'media') s.quality = 'auto'; s.imgV = 1; }      // o antigo padrão passa a ser medido no aparelho
  return C;
}

/* ---------- leitura tolerante dos objetos da carreira ---------- */
const club = id => (id && typeof id === 'object' ? id : safe(() => mod.Career.clubById(S.C, id), null, 'club')) || rawClub(id) || { id, name: 'Clube', short: 'Clube' };
function rawClub(id) { const D = window.BR_DATA || {}; for (const k in D) { const c = (D[k].clubs || []).find(x => x.id === id); if (c) return c; } return id && mod.Career && mod.Career.clubById ? mod.Career.clubById(null, id) : null; }
function fx(f) {
  if (!f) return null;
  const h = pick(f, ['homeId', 'home', 'h']), a = pick(f, ['awayId', 'away', 'a']);
  const score = pick(f, ['score', 'result'], null), sc = Array.isArray(score) ? score : score && Array.isArray(score.score) ? score.score : null;
  return { raw: f, h: h && h.id ? h.id : h, a: a && a.id ? a.id : a, date: f.date, round: pick(f, ['round', 'week', 'r']), comp: pick(f, ['stageName', 'phaseName', 'competition', 'comp', 'label']), score: sc, pens: f.pens, played: f.played != null ? !!f.played : !!sc };
}
const isMe = id => id === S.C.clubId || id === mod.Career.natId(S.C);
// a seleção passa na frente do clube quando há convocação
const proxJogo = C => safe(() => mod.Career.selFixture(C), null, 'selFixture') || mod.Career.nextFixture(C);
const roundName = f => f.raw.label || 'Rodada ' + f.round;
const compName = f => (f.raw.competition || '').replace(/^Brasileirão /, '');
const fullRound = f => [compName(f), roundName(f)].filter(Boolean).join(', ');

/* ================= abertura ================= */
const DRIPS = `<svg class="drips" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M46 0v34M128 0v18M246 0v46M338 0v26"/><path class="w" d="M182 0v12"/></svg>`;
function vOpen() {
  S.C = null; const cp = copaInfo(); const s = S.saved, u = s && s.user, c = s && safe(() => mod.Career.clubById(s, s.clubId), null, 'saved');
  draw(`<section class="screen open"><div class="muro"></div><div class="hero3d"></div>
    <h1 class="open-title">Rumo ao<b>Estrelato</b>${DRIPS}</h1>
    <div class="modos"><button class="modo est" data-a="${s ? 'cont' : 'new'}"><b>Modo Estrelato</b><span class="ell">${s ? `${esc(u.name)}, ${esc(c ? c.name : '')}` : 'Crie seu jogador e faça carreira'}</span><em>${s ? 'Continuar' : 'Começar'}</em>${NAVI.player}</button>
      ${window.TecnicoUI ? (tk => `<button class="modo tcn" data-a="tecnico"><b>Modo Técnico</b><span class="ell">${tk ? esc(tk.nome) + ', ' + esc(tk.clube) : 'Escale, mande no banco e faça história'}</span><em>${tk ? 'Continuar' : 'Começar'}</em>${NAVI.club || NAVI.team || NAVI.comp}</button>`)(safe(() => TecnicoUI.info(), null, 'tecnico')) : ''}
      <button class="modo copa" data-a="copa"><b>Copa do Mundo</b><span class="ell">${cp ? 'Você joga pelo time: ' + esc(cp.nome) : 'Escolha a seleção e o craque'}</span><em>${cp ? 'Continuar' : 'Jogar'}</em>${NAVI.comp}</button>
      <button class="modo pen" data-a="pens"><b>Pênaltis</b><span class="ell">Escolha dois times e dispute</span><em>Jogar</em>${NAVI.pens}</button>
      <button class="modo edi" data-a="editar"><b>Editar</b><span class="ell">Jogadores, nomes e uniformes</span><em>Abrir</em>${NAVI.opts}</button></div>
    <div class="modo-pe">${s ? '<button class="modo-novo" data-a="new">Começar nova carreira</button><button class="modo-novo" data-a="vagas">Minhas carreiras</button>' : ''}<button class="modo-novo" data-a="adm" data-v="open">Menu ADM</button></div>
  </section>`, 'open');
  hero.mount(u || { name: '', num: 10, height: 180, app: { skin: 3, hair: 2, hairColor: 0, beard: 1, boots: 1, sleeves: 'curta' } }, c ? kitOf(c) : DRAFT_KIT);
}
act.cont = () => { S.C = upgrade(S.saved); S.tab = 'home'; historia(() => { hub(); avisaElencos(); }); };
act.new = () => {
  const go = () => { S.make = { name: '', country: 'BRA', pos: 'ST', foot: 'R', height: 178, division: 'D', app: { skin: 2, hair: [3, 5, 12, 13][Math.floor(Math.random() * 4)], hairColor: 0, beard: 0, boots: 1, sleeves: 'curta' } }; S.step = 0; vMake(); };
  if (!S.saved) return go();
  livreVaga().then(i => i ? ask('Começar nova carreira?', `A carreira de ${esc(S.saved.user.name)} vai para Minhas carreiras quando você assinar o novo contrato.`, 'Criar novo jogador', go) : ask('Seus espaços estão cheios', `Você já tem três carreiras guardadas. Se assinar um novo contrato, a de ${esc(S.saved.user.name)} é substituída. Para manter todas, apague uma em Minhas carreiras.`, 'Substituir', go, true));
};
/* espaços de carreira */
const infoVaga = C => ({ nome: C.user.name, clube: safe(() => mod.Career.clubById(C, C.clubId).name, ''), kit: C.clubId, ano: C.season, ovr: C.user.ovr });
const livreVaga = async () => { const sv = G('Save'); if (!sv || !sv.vaga) return 0; for (let i = 1; i <= 3; i++) if (!await sv.vaga(i)) return i; return 0; };
act.vagas = async () => {
  const sv = G('Save'); if (!sv || !sv.vaga) return; const V = await Promise.all([1, 2, 3].map(i => sv.vaga(i))), at = S.saved && infoVaga(S.saved); if (S.view !== 'open') return;
  const lin = (o, i) => `<li>${kitSVG(kitOf(club(o.kit)))}<div><p class="d3">${esc(o.nome)}</p><p class="cap">${esc(o.clube)}, ${o.ano}. Geral ${o.ovr}</p></div>${i ? `<button class="btn quiet" data-a="vagadel" data-v="${i}">Apagar</button><button class="btn" data-a="vagair" data-v="${i}">Jogar</button>` : '<span class="cap">Carreira atual</span>'}</li>`;
  sheet(`<h2 class="d2">Minhas carreiras</h2><div class="scroll leg"><ul class="ids">${at ? lin(at, 0) : ''}${V.map((o, i) => o ? lin(o.info, i + 1) : '').join('')}</ul></div><p class="dim">${V.filter(Boolean).length} de 3 espaços usados. Ao trocar, a carreira atual fica guardada no lugar da outra.</p><div class="acts"><button class="btn quiet" data-a="close">Fechar</button></div>`);
};
act.vagair = async i => { // abre a guardada, guarda a atual no mesmo lugar e só então troca
  if (S.trocando) return; S.trocando = true; const sv = G('Save');
  try { const C = mod.Career.migrate(await sv.abreVaga(i)); if (!C) throw new Error('vazia'); if (S.saved && !await sv.guardaVaga(i, S.saved, infoVaga(S.saved))) throw new Error('espaço'); if (!S.saved) sv.limpaVaga(i); S.saved = C; await sv.save(C); closeSheet(); vOpen(); toast(`Carreira de ${C.user.name} pronta para continuar.`); } catch (e) { errors.push('vaga ' + e.message); toast('Não deu para trocar. Nenhuma carreira foi alterada.'); }
  S.trocando = false;
};
act.vagadel = async i => { const o = await G('Save').vaga(i); if (o) ask('Apagar carreira?', `Tudo de ${esc(o.info.nome)} será perdido. Não há como desfazer.`, 'Apagar', () => { G('Save').limpaVaga(i); closeSheet(); setTimeout(act.vagas, 50); }, true); };

/* ================= criação do jogador ================= */

const draftRef = m => ({ id: 'user', name: m.name || 'Jogador', num: m.num || 10, pos: m.pos, foot: m.foot, height: m.height, app: m.app });
const seg = (a, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-a="${a}" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join('')}</div>`;
const stepper = (a, txt, lo, hi) => `<div class="step"><button data-a="${a}" data-v="-1" aria-label="Diminuir" ${lo ? 'disabled' : ''}>${I.minus}</button><output>${txt}</output><button data-a="${a}" data-v="1" aria-label="Aumentar" ${hi ? 'disabled' : ''}>${I.plus}</button></div>`;

function lookRows(A) {
  const lk = S.C && S.view !== 'make' ? safe(() => mod.Career.bootsLocked(S.C), [], 'boots') : [12, 13, 14, 15];
  const sw = (k, cols) => `<div class="swatches">${cols.map((c, i) => k === 'boots' && lk.includes(i) ? `<button class="sw trava" disabled aria-label="Chuteira bloqueada: veja História"><i style="background:${c}"></i></button>` : `<button class="sw" data-a="look" data-v="${k}:${i}" aria-pressed="${A[k] === i}" aria-label="${k} ${i + 1}"><i style="background:${c}"></i></button>`).join('')}</div>`;
  const st = (k, n, names) => stepper('look-' + k, names ? names[A[k] | 0] : ((A[k] | 0) + 1) + ' de ' + n);
  const op = (k, names) => `<div class="seg wrap">${names.map((n, i) => `<button data-a="look" data-v="${k}:${i}" aria-pressed="${(A[k] | 0) === i}">${n}</button>`).join('')}</div>`;
  return `<div class="look">
    <div><label>Pele</label>${sw('skin', SKIN)}</div>
    ${S.view === 'make' ? '' : `<div><label>Cabelo</label><button class="btn quiet" data-a="barb">${((mod.Players3D && mod.Players3D.HAIR_LABELS) || [])[A.hair | 0] || ''}: ir ao barbeiro</button></div>`}
    <div><label>Cor do cabelo</label>${sw('hairColor', HAIR)}</div>
    <div><label>Barba</label>${st('beard', LOOKN.beard, BEARDS)}</div>
    <div><label>Sobrancelha</label>${st('brow', LOOKN.brow, BROWS)}</div>
    <div><label>Tatuagem</label>${op('tattoo', ['Sem', 'Bracelete', 'Braço fechado'])}</div>
    <div><label>Faixa na cabeça</label>${op('band', ['Sem', 'Branca', 'Preta', 'Do time'])}</div>
    <div><label>Munhequeira</label>${op('wrist', ['Sem', 'Branca', 'Preta', 'Do time'])}</div>
    <div><label>Segunda pele</label>${op('under', ['Sem', 'Braços', 'Pernas', 'Completa'])}</div>
    <div><label>Meião</label>${op('sock', ['Alto', 'Baixo', 'Esparadrapo'])}</div>
    <div><label>Chuteira</label>${sw('boots', BOOTS)}</div>
    <div><label>Manga</label>${seg('sleeve', [['curta', 'Curta'], ['longa', 'Longa']], A.sleeves)}</div></div>`;
}
const curApp = () => (S.view === 'make' ? S.make.app : S.C.user.app);
function lookChanged() {
  if (S.view === 'make') vMake(); else { save(); hub(); }
}
act.look = v => { const [k, i] = v.split(':'); curApp()[k] = +i; lookChanged(); };
act['look-beard'] = v => { const A = curApp(); A.beard = (A.beard + +v + LOOKN.beard) % LOOKN.beard; lookChanged(); };
act['look-brow'] = v => { const A = curApp(); A.brow = ((A.brow | 0) + +v + LOOKN.brow) % LOOKN.brow; lookChanged(); };
act.sleeve = v => { curApp().sleeves = v; lookChanged(); };

const nomeCosta = n => { const t = (n || '').trim().toUpperCase(); return `<text x="30" y="15.500" text-anchor="middle" font-size="5.500" font-weight="800"${t.length > 7 ? ' textLength="23" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(t)}</text>`; };
const costas = n => `<svg class="costas" viewBox="2 3 56 38" aria-hidden="true"><path d="M16 7l6-3q8 2.500 16 0l6 3 12 9-7 11-6-4v31H17V23l-6 4L4 16z" fill="#ffd21f"/><path d="M22 4q8 2.500 16 0l1.500.8q-9.500 3.200-19 0zM4 16l7 11 1.200-.8L5.200 15.200zM56 16l-7 11-1.200-.8 7-11z" fill="#0b5b2d"/><g fill="#0b5b2d" style="font-family:var(--font);font-stretch:62%"><g id="nc">${nomeCosta(n)}</g><text x="30" y="37" text-anchor="middle" font-size="24" font-weight="900">10</text></g></svg>`;
const POSXY = { ST: [50, 12], LW: [18, 21], RW: [82, 21], CAM: [50, 30], LM: [16, 47], CM: [50, 48], RM: [84, 47], CDM: [50, 66], LB: [18, 79], CB: [50, 84], RB: [82, 79] };

const paises = () => mod.Career.selecoes().sort((a, b) => (b.pais === 'BRA') - (a.pais === 'BRA') || a.name.localeCompare(b.name, 'pt'));
function vMake() {
  S.view = 'make';
  const m = S.make, n = S.step;
  const head = t => `<header class="mk-top"><button class="back" data-a="mk-back" aria-label="Voltar">${I.back}</button><h1 class="d2">${t}</h1><div class="prog">${n + 1} de 5</div></header>`;
  const foot = (l, ok) => `<div class="mk-foot"><button class="btn main" data-a="mk-next" ${ok === false ? 'disabled' : ''}>${l}</button></div>`;
  let b = '';
  if (n === 0) b = head('Quem é você?') + `<div class="mk" style="grid-template-columns:1.35fr 1fr">
      <div class="box"><label class="cap" for="nm">Nome na camisa</label>
        <input class="name-in" id="nm" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Seu nome" value="${esc(m.name)}" ${STAGE.rot ? 'readonly' : ''}>
${costas(m.name)}${foot('Continuar', !!m.name.trim())}</div>
      <div class="box paises"><p class="cap">Seu país, que é também a sua seleção</p><div class="scroll" data-k="pais" style="flex:1"><div class="pais-g">${paises().map(k => `<button class="pais" data-a="country" data-v="${k.pais}" aria-pressed="${m.country === k.pais}">${kitSVG(k.kit)}<span class="ell">${esc(k.name)}</span></button>`).join('')}</div></div></div></div>`;
  if (n === 1) b = head('Posição e corpo') + `<div class="mk posgrid">
      <div><div class="vfield">${VFIELD}${Object.keys(POSXY).map(p => `<button data-a="pos" data-v="${p}" aria-label="${POSN[p]}" aria-pressed="${m.pos === p}" style="left:${POSXY[p][0]}%;top:${POSXY[p][1]}%">${POS[p]}</button>`).join('')}</div></div>
      <div class="box"><h2 class="d1">${POSN[m.pos]}</h2><p class="quote" style="margin:1rem 0 1.4rem;font-size:1.5rem">${POSD[m.pos]}</p>
        <div class="look"><div><label>Pé bom</label>${seg('foot', [['L', 'Esquerdo'], ['R', 'Direito']], m.foot)}</div>
        <div><label>Altura</label>${stepper('height', (m.height / 100).toFixed(2).replace('.', ',') + ' m', m.height <= 162, m.height >= 200)}</div></div>${foot('Continuar')}</div>
      <div class="hero3d"></div></div>`;
  if (n === 2) b = head('Aparência') + `<div class="mk" style="grid-template-columns:1fr 1.9fr"><div class="hero3d"></div><div class="lookstep box"><div class="scroll" data-k="look" style="flex:1">${lookRows(m.app)}</div>${foot('Continuar')}</div></div>`;
  if (n === 3) {
    const T = TESTES(m.pos), P = m.prova || (m.prova = {}), feitos = T.filter(t => P[t] != null), pronto = feitos.length === T.length, nota = pronto ? notaPeneira(m) : null;
    b = head('A peneira') + `<div class="mk pn"><div class="box"><p class="quote pn-q">${pronto ? falaNota(nota) : feitos.length ? 'O técnico anota alguma coisa na prancheta e chama o próximo teste.' : 'Trezentos garotos, três testes e um técnico com a prancheta na mão. A nota dele decide qual clube vai ligar para você.'}</p>
        <p class="cap">${feitos.length ? 'Você tenta a sorte aqui' : 'Onde você vai tentar'}</p>${feitos.length ? `<p class="d2">${esc(ligaDe(m.division)[1])}</p>` : seg('liga', LIGAS.map(l => [l[0], l[1]]), ligaDe(m.division)[0])}
        <p class="dim pn-d">${ligaDe(m.division)[0] === 'BR' ? 'Aqui há espaço da Série D à Série A. Quanto melhor a nota, maior o clube.' : ligaDe(m.division)[2].length > 1 ? 'Fora do Brasil a régua é mais alta. Nota baixa leva para a segunda divisão.' : 'Fora do Brasil a régua é mais alta. Nota baixa leva para um clube menor da primeira divisão.'}</p>${pronto ? `<div class="pn-n"><b>${nota.toFixed(1).replace('.', ',')}</b><span>nota do técnico</span></div>` : ''}</div>
      <div class="box"><ol class="pn-l">${T.map(t => { const v = P[t], vez = v == null && T.find(k => P[k] == null) === t; return `<li class="${v != null ? 'ok' : vez ? 'vez' : ''}"><div class="pn-p">${Training.art(t, true)}</div><div><h2 class="d3">${esc(Training.INFO[t].name)}</h2><p class="dim">${esc(DICA[t])}</p></div>${v != null ? `<b class="pn-v">${(v * 10).toFixed(1).replace('.', ',')}</b>` : `<button class="btn ${vez ? 'main' : 'quiet'}" data-a="mk-prova" data-v="${t}">Fazer</button>`}</li>`; }).join('')}</ol>
        <div class="mk-foot">${pronto ? '<button class="btn main" data-a="mk-fala">Ouvir o técnico</button>' : '<button class="btn quiet" data-a="mk-auto">Pular os testes</button>'}</div></div></div>`;
  }
  if (n === 4) {
    const c = rawClub(m.clubId) || {}, o = m.offer || {};
    b = head('Contrato') + `<div class="mk" style="grid-template-columns:1fr 2fr"><div class="hero3d"></div><div><div class="contract">
      <div style="display:flex;gap:1.6rem;align-items:center">${kitSVG(kitOf(c)).replace('class="kit"', 'class="kit" style="width:5.6rem;height:5.6rem"')}<div><h2 class="d1">${esc(c.name)}</h2><p class="cap">${DIVN[m.division]}, ${esc(place(c))}</p></div></div>
      <dl class="facts" style="margin-top:1rem">${[['Posição', POSN[m.pos]], ['Salário', o.wage || o.salary ? money(o.wage || o.salary) + ' por ' + (o.wagePer || 'mês') : null], ['Duração', o.years ? o.years + (o.years > 1 ? ' temporadas' : ' temporada') : null], ['Técnico', c.coach], ['Papel', o.roleText], ['Camisa', o.num]].filter(x => x[1]).map(x => `<div style="min-height:3.2rem"><dt>${x[0]}</dt><dd class="ell">${esc(x[1])}</dd></div>`).join('')}</dl>
      ${STAGE.h / STAGE.u > 460 ? `<p class="clause">${esc(m.name)} passa a defender as cores do ${esc(c.name)} e se compromete a treinar, jogar e honrar a camisa ${esc(o.num || '')} até o fim deste contrato.</p>` : ''}${signLine(m.name)}</div>
      <div class="mk-foot"><button class="btn main" data-a="sign">Assinar contrato</button></div></div></div>`;
  }
  draw(`<section class="screen">${b}</section>`, 'make' + n);
  if (n === 0) bindName();
  if (n === 1 || n === 2) hero.mount(draftRef(m), DRAFT_KIT);
  else if (n === 4) hero.mount(draftRef(m), kitOf(rawClub(m.clubId)));
  else hero.pause();
}
/* peneira: três exercícios do treino, conforme a posição; a nota do técnico escolhe o clube */
const TESTES = p => ['CB', 'LB', 'RB', 'CDM'].includes(p) ? ['desarme', 'passe', 'arranque'] : p === 'ST' ? ['chute', 'drible', 'passe'] : p === 'CM' ? ['passe', 'desarme', 'drible'] : ['drible', 'passe', 'chute'];
const DICA = { chute: 'Cinco chutes contra o goleiro. Canto vale mais.', passe: 'Ache o companheiro livre, rápido.', drible: 'Conduza entre os cones contra o relógio.', arranque: 'Velocidade com a bola no pé.', desarme: 'Pare o atacante no mano a mano.' };
const notaPeneira = m => { const T = TESTES(m.pos), w = [.45, .3, .25]; return Math.round(clamp(T.reduce((n, t, i) => n + (m.prova[t] || 0) * w[i], 0) * 10, 0, 10) * 10) / 10; };
const falaNota = n => n >= 8.5 ? '“Trinta anos nisso e eu lembro de dois assim. Hoje eu ligo para gente grande.”' : n >= 6.6 ? '“Você tem bola. Conheço um clube que precisa de alguém desse jeito.”' : n >= 4.6 ? '“Gostei de umas coisas. De outras, não. Mas dá para trabalhar.”' : '“Não foi o seu dia. Mesmo assim, você não parou de correr, e isso eu não ensino.”';
act['mk-prova'] = async t => {
  const m = S.make; if (playing || !m.prova || m.prova[t] != null) return; playing = true; let out = null, args = null;
  try {
    const d = ligaDe(m.division)[2].slice(-1)[0], L = mod.Career.clubsIn(d), C = S.tmp && S.tmp.k === m.pos + d ? S.tmp.C : mod.Career.newCareer({ name: m.name, pos: m.pos, foot: m.foot, height: m.height, app: m.app, country: m.country, nat: m.country, division: d, clubId: L[L.length >> 1].id }); S.tmp = { k: m.pos + d, C };
    args = Training.spec(C, t); args.home = Object.assign({}, args.home, { name: 'Peneira', short: 'Peneira', kit: { shirt: '#f3f1ea', shirt2: '#d8d3c4', pattern: 'solid', shorts: '#2a4f8f', socks: '#f3f1ea', num: '#2a4f8f' } }); args.settings = Object.assign({}, DEFAULTS, S.saved && S.saved.settings, { camera: camDefault() });
  } catch (e) { playing = false; errors.push('peneira ' + e.message); m.prova[t] = .5; vMake(); return toast('Este teste não abriu. O técnico deu nota 5.'); }
  await cortina(() => { hero.drop(); app().classList.add('off'); inMatch = true; layout(); });
  try { out = await mod.Match.start(args); } catch (e) { errors.push('peneira ' + (e && e.message)); if (window.console) console.error(e); }
  playing = false; inMatch = false; app().classList.remove('off'); app().dataset.view = ''; layout();
  if (!out) { m.prova[t] = .5; toast('O teste não abriu neste aparelho. O técnico deu nota 5.'); } else if (out.started) m.prova[t] = Math.round(clamp(out.score, 0, 1) * 100) / 100;
  vMake();
};
act['mk-auto'] = () => ask('Pular os testes?', 'O técnico avalia você só pelo que viu no aquecimento. A nota dos testes que faltam fica perto de 5.', 'Pular', () => { const m = S.make; TESTES(m.pos).forEach(t => { if (m.prova[t] == null) m.prova[t] = Math.round((.38 + Math.random() * .24) * 100) / 100; }); vMake(); });
act['mk-fala'] = () => {
  const m = S.make, n = notaPeneira(m), o = safe(() => mod.Career.avalia({ nota: n, liga: ligaDe(m.division)[0] === 'BR' ? 'BR' : ligaDe(m.division)[2][0], pos: m.pos, nome: m.name }), null, 'avalia'); if (!o) return toast('A avaliação falhou. Tente de novo.');
  m.offer = o; m.num = o.num; m.clubId = o.clubId; m.nota = n; m.ligaOrig = m.division; m.division = o.division;
  const C = safe(() => mod.Career.newCareer({ name: m.name, pos: m.pos, foot: m.foot, height: m.height, app: m.app, country: m.country, nat: m.country, division: o.division, clubId: o.clubId, nota: n, settings: Object.assign({}, DEFAULTS, { camera: camDefault(), side: 'direita' }) }), null, 'newCareer'); if (!C) return toast('Não foi possível criar a carreira. Tente de novo.');
  o.num = m.num = C.user.num; o.salary = C.user.salary;   // o contrato mostra a camisa e o salário de verdade
  S.tmp = null; S.rasc = C; C.nota0 = n; C.hist = {}; C.cab = { b: 0, d: C.date, auto: 1, novo: 1 }; S.teste = true; S.C = C;
  historia(() => { S.teste = false; S.C = null; C.hist.peneira = 1; S.step = 4; vMake(); }, 'peneira', { nota: n, divisao: DIVN[o.division] });
};
const ligaDe = d => LIGAS.find(l => l[2].includes(d)) || LIGAS[0];
act.liga = v => { act.div(LIGAS.find(l => l[0] === v)[2].slice(-1)[0]); };
const signLine = n => `<div class="sign" id="sign"><span class="x">Assinatura do jogador</span><span class="ink">${esc(n)}</span><span class="nib">${I.pen}</span></div>`;
function writeName(done) {
  const s = $('#sign'), k = $('.ink', s);
  // nomes longos encolhem para caber na linha; a caneta acompanha a largura real
  const fit = Math.min(1, (s.clientWidth - 20) / Math.max(1, k.offsetWidth)); if (fit < 1) k.style.fontSize = parseFloat(getComputedStyle(k).fontSize) * fit + 'px';
  s.style.setProperty('--w', Math.min(k.offsetWidth, s.clientWidth) - 20 + 'px');
  s.classList.add('done'); setTimeout(done, still() ? 500 : 2300);
}
const POSD = {
  CB: 'Ganha a dividida, limpa a área e sai jogando.', LB: 'Marca o ponta e apoia pelo lado esquerdo.', RB: 'Marca o ponta e apoia pelo lado direito.',
  CDM: 'Rouba a bola e dá a saída limpa.', CM: 'Vai de uma área à outra e manda no ritmo.', CAM: 'É o camisa 10: acha o passe que ninguém viu.',
  LM: 'Faz o lado esquerdo inteiro, na ida e na volta.', RM: 'Faz o lado direito inteiro, na ida e na volta.', LW: 'Parte para cima pela esquerda.', RW: 'Parte para cima pela direita.', ST: 'Vive de gol. Apareceu, tem que guardar.'
};
const place = c => [c.city && c.city + (c.uf ? ' (' + c.uf + ')' : ''), c.stadium].filter(Boolean).join(', ');
function offerRow(o, a, v) {
  const c = club(o.clubId || o.club), wage = pick(o, ['wage', 'salary']);
  const role = pick(o, ['roleText', 'role', 'status']), chance = pick(o, ['chance', 'playChance']);
  return `<button class="offer" data-a="${a}" data-v="${v}">${kitSVG(kitOf(c))}<div><p class="t ell">${esc(c.name)}</p><p class="s ell">${esc(o.pitch || o.text || o.reason || place(c))}</p></div>
    <span class="s c"><b>${role ? esc(role) : chance != null ? Math.round(chance <= 1 ? chance * 100 : chance) + '%' : 'Força ' + (c.rep || '–')}</b>${role ? 'força ' + (c.rep || o.rep || '–') : chance != null ? 'chance de jogar' : 'do elenco'}</span>
    <span class="s c">${wage ? `<b>${money(wage)}</b>por ${esc(o.wagePer || 'mês')}` : ''}</span>${I.next}</button>`;
}
act.country = v => { S.make.country = v; vMake(); };
// troca só o que muda: o campinho e o jogador 3D não são recriados no meio do toque
act.pos = v => {
  S.make.pos = v; S.make.prova = null; S.offers = null;
  $$('.vfield button', app()).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  const h = $('.posgrid .d1', app()), q = $('.posgrid .quote', app()); if (h && q) { h.textContent = POSN[v]; q.textContent = POSD[v]; } else vMake();
};
// toque no gramado, fora dos botões: vale a posição mais próxima do dedo
function nearPos(x, y) {
  let best = null, bd = 1e9;
  $$('.vfield button', app()).forEach(b => { const r = b.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); if (d < bd) { bd = d; best = b; } });
  if (best) act.pos(best.dataset.v);
}
act.foot = v => { S.make.foot = v; vMake(); };
act.height = v => { S.make.height = clamp(S.make.height + 2 * v, 162, 200); vMake(); };
act.div = v => { S.make.division = v; S.offers = null; vMake(); };
act['mk-next'] = () => { if (S.step === 0) { S.make.name = S.make.name.trim().replace(/\s+/g, ' '); if (!S.make.name) return; } S.step++; vMake(); };
act['mk-back'] = () => { if (S.signing) return; if (S.step === 0) { S.view = 'open'; vOpen(); } else { if (S.step === 4) { S.rasc = null; S.make.division = S.make.ligaOrig || S.make.division; } if (S.step === 3 && Object.keys(S.make.prova || {}).length) return ask('Sair da peneira?', 'Os testes que você já fez serão perdidos.', 'Sair', () => { S.make.prova = null; S.step--; vMake(); }); S.step--; vMake(); } };
act.sign = () => {
  if (S.signing) return; S.signing = true;
  const velha = S.rasc && S.saved;
  if (velha && !S.guardou) { S.signing = true; return livreVaga().then(i => i ? G('Save').guardaVaga(i, velha, infoVaga(velha)) : true).then(ok => { S.signing = false; if (ok) { S.guardou = 1; act.sign(); S.guardou = 0; } else ask('Sem espaço para guardar', `Não deu para guardar a carreira de ${esc(velha.user.name)} neste aparelho. Se continuar, ela é substituída.`, 'Continuar', () => { S.guardou = 1; act.sign(); S.guardou = 0; }, true); }); }
  writeName(() => {
    S.signing = false;
    const C = S.rasc; if (!C) return toast('Não foi possível criar a carreira. Volte e faça a peneira de novo.'); S.rasc = null;
    C.settings = Object.assign({}, DEFAULTS, { camera: camDefault() }, C.settings);
    S.C = S.saved = C; S.tab = 'home'; S.offers = null; if (window.Rival) safe(() => Rival.cuida(C), 0, 'rival'); if (window.Celular) safe(() => Celular.evento(C, 'inicio'), 0, 'celular'); save(); historia(hub);
  });
};
function bindName() {
  const i = $('#nm'); if (!i) return;
  const sync = v => { S.make.name = v; const c = $('#nc'); if (c) c.innerHTML = nomeCosta(v); const b = $('[data-a="mk-next"]'); if (b) b.disabled = !v.trim(); };
  i.addEventListener('input', () => sync(i.value));
  i.addEventListener('keydown', e => { if (e.key === 'Enter' && i.value.trim()) { i.blur(); act['mk-next'](); } });
  if (STAGE.rot) i.addEventListener('click', () => typeUpright(i, sync));
}
// Com o aparelho em pé, o teclado do celular abre em pé: o campo é mostrado em pé também.
function typeUpright(src, sync) {
  const d = document.createElement('form');
  d.id = 'up'; d.style.cssText = 'position:fixed;inset:0;z-index:99;padding:32px 24px;display:flex;flex-direction:column;gap:20px;font-size:18px';
  d.innerHTML = `<label for="nm2">Nome na camisa</label><input id="nm2" class="name-in" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="done"><button>Pronto</button>`;
  document.body.appendChild(d);
  const n = $('input', d); n.value = src.value; n.focus();
  d.addEventListener('submit', e => { e.preventDefault(); src.value = n.value; sync(n.value); n.blur(); d.remove(); window.scrollTo(0, 0); setTimeout(layout, 300); });
}
const camDefault = () => { const C = mod.CameraRig; return (C && C.MODES && C.MODES[0] && C.MODES[0].id) || 'jogador'; };

/* ================= hub ================= */
const TABS = [['home', 'Início'], ['train', 'Treino'], ['player', 'Jogador'], ['team', 'Equipe'], ['comp', 'Competição'], ['career', 'Carreira'], ['opts', 'Opções']];
function hub() {
  S.view = 'hub';
  const C = S.C, me = club(C.clubId);
  document.documentElement.style.setProperty('--club', kitOf(me).shirt || '#0e7039');
  const offs = safe(() => mod.Career.offers(C), [], 'offers');
  const dots = { player: false, career: offs.length > 0, home: safe(() => mod.Career.challenges(C).list.some(x => x.done && !x.paid), false, 'desafios') };
  const body = { home: tHome, train: tTrain, player: tPlayer, team: tTeam, comp: tComp, career: tCareer, opts: tOpts }[S.tab];
  const inner = safe(body, null, 'aba ' + S.tab) || '<p class="empty">Esta seção não pôde ser aberta agora.</p>';
  draw(`<section class="screen${S.tab === 'home' || (S.tab === 'team' && (S.sub.team || 'xi') === 'xi') ? '' : ' liso'}" style="animation:none"><nav class="top"><div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" data-a="tab" data-v="${k}" data-l="${l}" aria-selected="${S.tab === k}">${NAVI[k]}<span>${l}</span>${dots[k] ? '<span class="dot"></span>' : ''}</button>`).join('')}</div></nav><div class="body">${inner}</div></section>`, 'hub-' + S.tab + '-' + (S.sub[S.tab] || ''));
  if ($('.sq-star', app())) starMount(); else if ($('.hero3d', app())) { hero.mount(S.barb != null && $('.barb', app()) ? Object.assign({}, C.user, { app: Object.assign({}, C.user.app, { hair: S.barb }) }) : C.user, kitOf(me)); if (window.Marcas) Marcas.previa(C, hero, !!$('.festa-ed', app())); } else hero.pause();
  scrollHints();
}
act.tab = v => { S.tab = v; hub(); };
act.sub = v => { S.sub[S.tab] = v; hub(); };
/* muitas competições: um seletor de país e só os emblemas daquele grupo, grandes o bastante para o dedo */
const GRUPOS = () => [['Torneios', ['LIB', 'SUL', 'REC', 'UCL', 'UEL', 'UECL', 'SUE', 'CDM']], ['Copas', ['CUP', 'UF', 'SBR']]].concat(LIGAS.map(l => [l[1], l[2].concat(Object.keys(Career.COPAS).filter(k => Career.COPAS[k][1] === l[2][0]), Object.keys(Career.SUPERS).filter(k => k !== 'SBR' && Career.SUPERS[k][1] === l[2][0]))]));
const embG = (a, ks, cur) => { const G = GRUPOS().map(g => [g[0], g[1].filter(k => ks.includes(k))]).filter(g => g[1].length), i = Math.max(0, G.findIndex(g => g[1].includes(cur))), v = n => G[(i + n + G.length) % G.length]; if (ks.length < 7 || G.length < 2) return embs(a, ks, cur);
  return `<div class="embp"><div class="step"><button data-a="${a}" data-v="${v(-1)[1][0]}" aria-label="${v(-1)[0]}">${I.back}</button><output>${G[i][0]}</output><button data-a="${a}" data-v="${v(1)[1][0]}" aria-label="${v(1)[0]}">${I.next}</button></div>${embs(a, G[i][1], cur)}</div>`; };
const embs = (a, ks, cur) => `<div class="embs${ks.length > 9 ? ' e4' : ''}" role="group" aria-label="Campeonato">${ks.map(k => `<button data-a="${a}" data-v="${k}" aria-pressed="${k === cur}" aria-label="${DIVN[k]}">${emb(k)}</button>`).join('')}</div>`;
const rail = (items, cur, pe) => `<nav class="rail" role="tablist">${items.map(([k, l, n]) => `<button role="tab" data-a="sub" data-v="${k}" aria-selected="${k === cur}">${l}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}${pe || ''}</nav>`;

/* ---------- início ---------- */
const mood = (v, k) => {
  const i = v < 20 ? 0 : v < 40 ? 1 : v < 60 ? 2 : v < 80 ? 3 : 4;
  return { coach: ['sem confiança', 'com dúvidas', 'observando', 'confia', 'conta com você'], fans: ['vaia', 'desconfia', 'neutra', 'apoia', 'grita seu nome'], mates: ['isolado', 'distantes', 'cordiais', 'unidos', 'jogam por você'] }[k][i];
};
const REL = [['coach', 'Técnico', 'whistle'], ['fans', 'Torcida', 'crowd'], ['mates', 'Companheiros', 'mates']];
const relWord = (v, k) => { const L = safe(() => mod.Career.relLabels && mod.Career.relLabels(S.C)[k], '', 'rel'); return L ? L.toLowerCase() : mood(v, k); };
const STATUS = { titular: 'Você é titular', banco: 'Você começa no banco', fora: 'Você está fora da lista' };
const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);

function tHome() {
  const C = S.C, u = C.user, nf = fx(safe(() => proxJogo(C), null, 'nextFixture')), me = club(C.clubId), cel = window.Celular;
  const des = safe(() => mod.Career.challenges(C), null, 'desafios'), pega = des ? des.list.filter(x => x.done && !x.paid).length + (des.bonus.done && !des.bonus.paid ? 1 : 0) : 0, offs = safe(() => mod.Career.offers(C), [], 'offers');
  const msgs = (cel ? cel.naoLidas(C) : 0) + safe(() => mod.Career.pendingTalks(C), [], 'talks').filter(t => t.role !== 'imprensa').length;
  // semana: hoje e os seis dias seguintes, com jogo e treino marcados
  const hj = parseDate(C.date), DD = 864e5, meus = [...safe(() => mod.Career.fixtures(C, { clubId: C.clubId }), [], 'semana').map(fx), nf].filter(f => f && !f.played), treino = [2, 4];
  const dias = hj ? Array.from({ length: 7 }, (_, i) => { const d = new Date(+hj + i * DD), k = isoDia(d), f = meus.find(x => x.date === k); return `<li class="${i ? '' : 'hj'}${f ? ' jg' : ''}"><span>${SEM[d.getDay()].slice(0, 3)}</span><b>${d.getDate()}</b><i>${f ? (f.raw && f.raw.comp ? emb(f.raw.comp) : 'jogo') : treino.includes(d.getDay()) ? NAVI.train : ''}</i></li>`; }).join('') : '';
  let jogo = '<div class="ini-go vago"><b class="ini-t">Sem jogo</b><p>O calendário acabou por enquanto.</p></div>';
  if (nf) {
    const sel = selection(nf), home = isMe(nf.h), foe = club(home ? nf.a : nf.h), st = club(nf.h), day = parseDate(nf.date), falta = day && hj ? Math.round((day - hj) / DD) : 0;
    jogo = `<button class="ini-go" data-a="pre" aria-label="Jogar contra ${esc(foe.name)}"><span class="ini-j"><b class="ini-t">Próximo jogo</b><em class="ell">${falta > 1 ? `Em ${falta} dias, ` : falta === 1 ? 'Amanhã, ' : 'Hoje, '}${home ? 'em casa' : 'fora'}</em><em class="ell ini-c">${emb(nf.raw.comp)}<span class="ell">${esc(fullRound(nf))}</span></em><strong class="ell">${{ titular: 'Você é titular', banco: 'No banco', fora: 'Fora da lista' }[sel.status] || ''}${sel.status === 'banco' && sel.subInMinute ? `, entra aos ${sel.subInMinute}` : ''}</strong></span>
      <span class="ini-v">${[nf.h, nf.a].map(c => { const x = club(c); return `<span class="ini-k">${kitSVG(kitOf(x))}<b class="ell">${esc(x.short || x.name)}</b></span>`; }).join('<i>x</i>')}</span><span class="ini-play">Jogar</span></button>`;
  }
  const rows = tableRows(divOf()), pos = rows.findIndex(r => (r.clubId || r.id) === C.clubId), a = clamp(pos - 1, 0, Math.max(0, rows.length - 3));
  const tab = `<button class="ini-b" data-a="tab" data-v="comp"><span class="ini-h"><b>Tabela</b><em class="ell">${esc(DIVN[divOf()] || '')}</em></span>${rows.slice(a, a + 3).map((r, i) => `<span class="ini-r${a + i === pos ? ' eu' : ''}"><i>${a + i + 1}</i><span class="ell">${esc(r.name)}</span><em>${r.p}</em><b>${r.pts}</b></span>`).join('')}</button>`;
  const n0 = (C.news || [])[0], nots = `<button class="ini-b ini-n" data-a="go" data-v="career:news"><span class="ini-h"><b>Notícias</b></span>${n0 ? `<strong>${esc(n0.title)}</strong><em>${fmtDate(n0.date)}</em>` : '<em>Nada por enquanto.</em>'}</button>`;
  const evo = `<button class="ini-b ini-e" data-a="go" data-v="player:attrs"><span class="ini-h"><b>Evolução</b></span><span class="ini-3"><span><em>Pos.</em><b>${POSS[u.pos] || esc(u.pos)}</b></span><span><em>Geral</em><b class="g">${cnt(u.ovr, 'ovr')}</b></span><span><em>Idade</em><b>${u.age}</b></span></span><i class="ini-xp" style="--p:${maisPerto(u)}"></i></button>`;
  const atalho = (go, t, sub, n, on) => `<button class="ini-s${on ? ' av' : ''}" data-a="go" data-v="${go}"><span class="ell"><b>${t}</b><em class="ell">${sub}</em></span>${n ? `<u>${n}</u>` : ''}</button>`;
  return `<div class="ini"><div class="ini-num" aria-hidden="true">${u.num}</div><div class="hero3d"></div>
    <header class="ini-top">${kitSVG(kitOf(me))}<div><h1 class="ell">${esc(me.name)}</h1><p>${fmtDate(C.date)} de ${esc(C.season)}</p></div></header>
    <div class="ini-nome"><b>${esc(u.name)}</b><span><i>${u.ovr}</i>${POSN[u.pos]}</span><em>${money(u.money)}</em></div>
    <div class="ini-g"><ol class="ini-w">${dias}</ol><div class="ini-l1">${jogo}<div class="ini-2"><button class="ini-b ini-tr" data-a="tab" data-v="train"><b class="ini-t">Treinar</b><em>${C.trainingLeft > 0 ? `${C.trainingLeft} ${C.trainingLeft > 1 ? 'treinos' : 'treino'} antes do jogo` : 'Treinos da semana feitos'}</em>${NAVI.train}</button>${window.Cidade ? `<button class="ini-cid" data-a="cidade" aria-label="Andar pela cidade"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 21V11l5-4 5 4v10M13 21V5l4-3 4 3v16M1.500 21h21M7 21v-4h2v4M16.500 8h1M16.500 12h1M16.500 16h1"/></svg><span><b>Cidade</b><em>Casa, carro e lojas</em></span></button>` : ''}</div></div>
      <div class="ini-l2">${tab}${nots}${evo}<div class="ini-q">${atalho('career:des', 'Desafios', pega ? 'Prêmio para pegar' : des ? `${des.list.filter(x => x.done).length} de 3 feitos` : '', pega, pega)}${offs.length ? atalho('career:offers', 'Propostas', 'Clubes querem você', offs.length, 1) : atalho('career:obj', 'Objetivos', 'Metas da temporada', 0)}<button class="ini-cel" data-a="cel" data-v="${msgs ? 'msgs' : 'home'}" aria-label="Abrir celular${msgs ? `, ${msgs} mensagens` : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.500"/><path d="M10.500 18.500h3"/></svg>Celular${msgs ? `<u>${msgs}</u>` : ''}</button></div></div></div></div>`;
}
const isoDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const POSS = { GK: 'GOL', CB: 'ZAG', LB: 'LE', RB: 'LD', CDM: 'VOL', CM: 'MC', CAM: 'MEI', LM: 'ME', RM: 'MD', LW: 'PE', RW: 'PD', CF: 'SA', ST: 'ATA' };
/* celular: aparelho por cima da tela atual (js/celular.js) */
act.cidade = async () => {      // mundo aberto: a saída diz para onde o menu vai
  let r = null; const C = S.C;
  try { await emPartida(async () => { r = await window.Cidade.abre(C, { salva: save }); }); } catch (e) { errors.push('cidade ' + e.message); console.error(e); toast('A cidade não abriu neste aparelho. Tente de novo.'); const x = document.querySelector('.cid'); if (x) x.remove(); }
  save(); if (r === 'barb' && act.barb) { S.tab = 'player'; S.sub.player = 'look'; return act.barb(); }
  const [t, s] = (r || 'home').split(':'); S.tab = t; if (s) S.sub[t] = s; hub();
};
act.cel = v => {
  const C = S.C, cel = window.Celular; if (!cel) return; const nf = fx(safe(() => proxJogo(C), null, 'nextFixture')), T = safe(() => mod.Career.pendingTalks(C), [], 'talks').filter(t => t.role !== 'imprensa'), des = safe(() => mod.Career.challenges(C), null, 'desafios'), d = new Date();
  if (window.Rival) safe(() => Rival.cuida(C), 0, 'rival'); const h = { rival: window.Rival ? safe(() => Rival.info(C), null, 'rival') : null, clube: id => club(id).name, talks: T, premios: des ? des.list.filter(x => x.done && !x.paid).length : 0, ofertas: safe(() => mod.Career.offers(C), [], 'offers').length, data: fmtDate, hora: `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, seg: safe(() => Math.round(mod.Social.followers(C)).toLocaleString('pt-BR'), '0', 'seg'),
    jogo: nf ? `<span>${kitSVG(kitOf(club(nf.h)))}<i>x</i>${kitSVG(kitOf(club(nf.a)))}</span><span class="ell"><em>Próximo jogo</em><b class="ell">${esc(club(isMe(nf.h) ? nf.a : nf.h).name)}</b></span>` : '' };
  let velho = $('.veil.cv'), novo = !velho; if (novo) { closeSheet(); velho = document.createElement('div'); velho.className = 'veil cv'; app().appendChild(velho); onEsc = act['cel-x']; velho.addEventListener('click', e => { if (e.target === velho) act['cel-x'](); }); }
  velho.innerHTML = cel.html(C, v, h); const c = $('.cel-c', velho); if (c) { c.scrollTop = 1e5; save(); }
  const p = $('.cel', velho); if (novo && !still() && p.animate) p.animate([{ transform: 'translateY(60%) rotate(5deg)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 330, easing: 'cubic-bezier(.2,.9,.3,1)' });
};
act['cel-x'] = () => { closeSheet(); if (S.view === 'hub' && S.tab === 'home') hub(); };
act['cel-go'] = v => { closeSheet(); const [t, s] = v.split(':'); S.tab = t; if (s) S.sub[t] = s; hub(); };
act['cel-t'] = id => { closeSheet(); act.talk(id); };
act['cel-r'] = v => { const [k, i] = v.split(':'), r = Celular.responde(S.C, k, +i); save(); act.cel('chat:' + k); if (r) toast(r); };
const premioTxt = x => `+${x.xp} XP${x.money ? ` e ${money(x.money)}` : ''}`;
function pHistoria(C) {
  const L = mod.Career.chapters(C), ok = L.filter(c => c.done).length;
  return `<div class="pane-h"><h2 class="d2">História</h2><p class="dim">${ok} de ${L.length} capítulos</p></div><ol class="caps scroll" data-k="hist">${L.map((c, i) => `<li class="${c.done ? 'ok' : c.now ? 'now' : ''}"><b class="num">${i + 1}</b><div><p class="d3">${esc(c.name)}</p><p class="cap">${esc(c.text)}</p>${c.now && c.target > 1 ? bar(c.value / c.target, 'cp-' + c.id, 'pt') : ''}</div><span>${c.done ? 'Feito' : `+${c.xp} XP`}${c.boots ? `<small><i style="background:${BOOTS[c.boots]}"></i>chuteira</small>` : ''}</span></li>`).join('')}</ol>`;
}
function pDesafios(C) {
  const des = mod.Career.challenges(C), feito = des.list.every(x => x.paid);
  return `<div class="pane-h"><h2 class="d2">Desafios</h2><p class="dim">${des.left > 1 ? `Trocam em ${des.left} rodadas` : 'Trocam na próxima rodada'}</p></div><ul class="des scroll" data-k="ds">${des.list.map(x => `<li class="hm-d${x.done && !x.paid ? ' pega' : x.paid ? ' pago' : ''}"><span>${esc(x.text)}<small>${premioTxt(x)}</small></span>${x.done && !x.paid ? `<button class="btn" data-a="premio" data-v="${x.k}">Pegar</button>` : `<b>${x.paid ? 'Feito' : `${x.value}/${x.target}`}</b>`}<i style="--p:${x.value / x.target}"></i></li>`).join('')}
    <li class="hm-d${des.bonus.done && !des.bonus.paid ? ' pega' : des.bonus.paid ? ' pago' : ''}"><span>Completar os três<small>+${des.bonus.xp} XP</small></span>${des.bonus.done && !des.bonus.paid ? '<button class="btn" data-a="premio" data-v="bonus">Pegar</button>' : `<b>${des.bonus.paid ? 'Feito' : des.list.filter(x => x.done).length + '/3'}</b>`}</li></ul>`;
}
function pObjetivos(C) {
  const objs = mod.Career.objectives(C), g = (t, l) => l.length ? `<h3 class="hm-tt">${t}</h3><ul>${l.map(objRow).join('')}</ul>` : '';
  return `<div class="obp scroll" data-k="ob"><div>${g('Próximo jogo', objs.filter(o => o.scope === 'jogo'))}${g('Temporada', objs.filter(o => o.scope !== 'jogo'))}</div><div><h3 class="hm-tt">Sua relação com</h3>${REL.map(r => `<div class="hm-d"><span>${r[1]}<small>${esc(cap1(relWord(C.rel[r[0]], r[0])))}</small></span><b>${cnt(C.rel[r[0]], 'rel-' + r[0])}</b><i style="--p:${clamp(C.rel[r[0]] / 100, 0, 1)}"></i></div>`).join('')}</div></div>`;
}
act.premio = k => {
  const r = safe(() => mod.Career.claimChallenge(S.C, k), {}, 'premio'); if (!r.ok) return hub(); save(); hub();
  toast([r.xp && `<b>+${r.xp} XP</b>`, r.money && `<b>+${money(r.money)}</b>`, r.gains && gainsTxt(r.gains)].filter(Boolean).join(', '));
};
// ícones da barra de baixo e dos modos
const NAVI = (() => { const w = p => `<svg class="ni" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${p}</svg>`; return {
  home: w('<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>'), train: w('<path d="M9 4h6l4 16H5zM7.600 10h8.800M6.300 15h11.400M2 20h20"/>'), player: w('<path d="M8 3l4 2 4-2 6 4-3 5-2-1v10H7V11l-2 1-3-5z"/>'),
  team: w('<rect x="3" y="3" width="18" height="18"/><path d="M3 12h18M8 3v4h8V3M8 21v-4h8v4"/><circle cx="12" cy="12" r="2.500"/>'), pens: w('<path d="M2 18V5h20v13M2 9h20M2 13h20M7 5v10M12 5v10M17 5v10"/><circle cx="12" cy="19.500" r="2.300"/>'),
  comp: w('<path d="M7 3h10v7a5 5 0 01-10 0zM7 5H3c0 4 1.500 6 4 6M17 5h4c0 4-1.500 6-4 6M12 15v4M7 21h10"/>'), career: w('<path d="M3 21V13h4v8M10 21V8h4v13M17 21V3h4v18z"/>'), opts: w('<path d="M3 6h9M18 6h3M3 12h3M12 12h9M3 18h9M18 18h3"/><circle cx="15" cy="6" r="2.500"/><circle cx="9" cy="12" r="2.500"/><circle cx="15" cy="18" r="2.500"/>') }; })();
const objRow = o => { if (o.scope === 'jogo') return `<li class="obj"><span>${esc(o.text)}</span><b class="dim">hoje</b></li>`; const done = pick(o, ['done', 'ok', 'completed'], false), p = pick(o, ['progress', 'cur', 'value']), t = pick(o, ['target', 'goal', 'max']);
  if (o.key === 'pos') return `<li class="obj"><span>${esc(o.text)}</span><b class="${done ? 'good' : ''}">${p}º</b></li>`;
  return `<li class="obj"><span>${esc(o.text || o.name || o.label)}</span><b class="${done ? 'good' : o.failed ? 'bad' : ''}">${done ? 'Feito' : o.failed ? 'Falhou' : t != null && p != null ? `${p}/${t}` : ''}</b></li>`; };
const coachName = () => club(S.C.clubId).coach || 'Técnico';
function selection(f) { return safe(() => mod.Career.selection(S.C, f.raw), { status: 'banco', reason: '', competition: [], lineup: [], bench: [] }, 'selection'); }
function tableRows(div) {
  const t = safe(() => mod.Career.table(S.C, div), [], 'table');
  return Array.isArray(t) ? t : t.rows || [];
}
// últimos resultados do clube em qualquer competição, do mais antigo ao mais novo
function myForm(id) {
  return safe(() => mod.Career.fixtures(S.C, { clubId: id }), [], 'forma').map(fx).filter(f => f.played && f.score).slice(-5)
    .map(f => { const d = (f.score[0] - f.score[1]) * (f.h === id ? 1 : -1); return d > 0 ? 'V' : d < 0 ? 'D' : 'E'; });
}
// fase de -1 (só derrotas) a 1 (só vitórias) nos últimos cinco jogos; pesa nos melhores momentos
const faseDe = id => { const l = myForm(id); return l.length < 2 ? 0 : l.reduce((a, r) => a + (r === 'V' ? 1 : r === 'D' ? -1 : 0), 0) / l.length; };
function tablePos(id) { const i = tableRows(S.C.division || (club(S.C.clubId).division)).findIndex(r => (r.clubId || r.id) === id); return i < 0 ? 0 : i + 1; }
act.go = v => { const [t, s] = v.split(':'); S.tab = t; S.sub[t] = s; hub(); };
/* entrevista em cena (js/interview.js): responde todas as perguntas de imprensa pendentes e depois segue o fluxo */
const pressTalks = () => safe(() => mod.Career.pendingTalks(S.C), [], 'talks').filter(t => t.role === 'imprensa');
let onAir = false;
async function interview(next) {
  const qs = pressTalks(); if (!window.Interview || !qs.length || onAir) return false;
  onAir = true; closeSheet(); hero.pause(); const us = S.C.reps = S.C.reps || [], pode = Array.from({ length: 10 }, (_, i) => i).filter(i => !us.includes(i)), who = pode[Math.floor(Math.random() * pode.length)]; us.push(who); while (us.length > 7) us.shift();
  try { await window.Interview.play({ root: stage(), who, palco: qs[0].palco, clube: club(S.C.clubId).name, ref: S.C.user, kit: kitOf(club(S.C.clubId)), questions: qs, low: settings().quality === 'baixa', say: id => { const r = safe(() => mod.Career.talk(S.C, id), {}, 'talk'); save(); return r; } }); }
  catch (e) { errors.push('entrevista ' + e.message); }
  onAir = false; next(); return true;
}
/* cenas de história (js/historia.js): a que estiver pendente passa antes do Início */
async function historia(next, id, ext) {
  const H = window.Historia, C = S.C; id = id || (H && safe(() => H.proxima(C), null, 'historia.proxima')); if (!id || onAir || settings().scenes === 'nenhuma') return next();
  onAir = true; closeSheet(); hero.pause(); const c = club(C.clubId), sel = safe(() => mod.Career.natId(C), null, 'nat'), n = sel && club(sel), lista = id === 'convocacao' && sel ? safe(() => mod.Career.elencoSel(sel).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 11).map(p => p.name).concat(C.user.name), [], 'lista') : [];
  try { await H.play(Object.assign({ id, root: stage(), C, kit: kitOf(c), club: { name: c.name, stadium: c.stadium, coach: coachName() }, riv: window.Rival && Rival.info(C), rivClube: window.Rival && Rival.info(C) ? club(Rival.info(C).clubId).name : '', rivKit: window.Rival && Rival.info(C) ? kitOf(club(Rival.info(C).clubId)) : null, nat: n && n.name, natKit: n && kitOf(n), lista, fase: S.fix && S.fix.raw && S.fix.raw.label, rivalNome: S.fix && S.fix.raw ? (S.fix.raw.home === C.clubId ? S.fix.raw.awayName : S.fix.raw.homeName) : '', volta: C.user.injury ? fmtDate(C.user.injury.until) : '', low: settings().quality === 'baixa' }, ext)); } catch (e) { errors.push('historia ' + e.message); safe(() => H.marca(C, id), 0, 'marca'); }
  onAir = false; save(); const outra = safe(() => H.proxima(C), null, 'historia.proxima'); if (outra && outra !== id && !S.teste) return historia(next, outra); next();
}
act.talk = id => {
  const t = safe(() => mod.Career.pendingTalks(S.C), [], 'talks').find(x => x.id === id); if (!t) return;
  if (t.role === 'imprensa' && window.Interview) { interview(hub); return; }
  sheet(`<div><h2 class="d2">${esc(t.who)}</h2><p class="cap">${{ tecnico: 'Técnico', imprensa: 'Imprensa', torcida: 'Torcida', companheiros: 'Companheiro de time', agente: 'Seu agente' }[t.role] || ''}</p></div><p class="quote" style="font-size:1.6rem">“${esc(t.text)}”</p><div class="choices">${t.choices.map(c => `<button data-a="say" data-v="${esc(c.id)}">${esc(c.text)}${I.next}</button>`).join('')}</div>`);
};
act.say = v => {
  const r = safe(() => mod.Career.talk(S.C, v), {}, 'talk');
  save(); closeSheet(); hub();
  toast([r.msg && esc(r.msg), relTxt(r.relDelta)].filter(Boolean).join(' '));
};

const relTxt = d => REL.map(([k, l]) => [l, d && d[k]]).filter(x => Math.abs(x[1] || 0) >= .1).map(([l, n]) => `${l} <b>${plus(n)}</b>`).join(', ');

/* ---------- treino ---------- */
const tTrain = () => Training.tab({ C: S.C, bar, attr: ATTRN });
act.tsel = v => { Training.pick(v); hub(); };
act.plan = v => { safe(() => mod.Career.setTraining(S.C, v), 0, 'setTraining'); save(); hub(); };
act.drill = v => { const r = safe(() => mod.Career.train(S.C, v), { msg: 'Treino indisponível.' }, 'train'); save(); hub(); toast(esc(r.msg) + gainsTxt(r.gains)); };
// disputa de pênaltis: modo da abertura, sem ligação com a carreira
function vPens() {
  S.view = 'pens'; hero.pause(); S.C = null;
  draw(`<section class="screen liso pens"><header class="mk-top"><button class="back" data-a="modos" aria-label="Voltar">${I.back}</button><h1 class="d2">Pênaltis</h1></header>${Penaltis.tab({ club, kitSVG, kitOf })}</section>`, 'pens'); scrollHints();
}
act.pens = () => { Penaltis.abre(S.saved && S.saved.clubId); vPens(); }; act.modos = () => { S.view = 'open'; vOpen(); };
act.psel = v => { Penaltis.pick(v); vPens(); };
act.pplay = async () => {
  if (playing) return; playing = true; let out = null, args = null; const sv = S.saved;
  try { args = Object.assign(Penaltis.spec(sv && sv.user), { settings: Object.assign({}, DEFAULTS, sv && sv.settings), scenes: false }); } catch (e) { playing = false; errors.push('penaltis ' + e.message); return toast('A disputa não abriu agora. Tente de novo.'); }
  await cortina(() => { hero.drop(); app().classList.add('off'); inMatch = true; layout(); });
  try { out = await mod.Match.start(args); } catch (e) { errors.push('penaltis ' + (e && e.message)); if (window.console) console.error(e); }
  playing = false; inMatch = false; app().classList.remove('off'); app().dataset.view = ''; layout();
  if (out && out.fim) Penaltis.conta(out.venceu);
  vPens(); if (!out) toast('A disputa não abriu neste aparelho.'); else if (out.denovo) act.pplay();
};
act.tplay = async id => {                 // exercício jogado no campo: o desempenho define a evolução
  if (playing || !Training.playable(id) || S.C.trainingLeft <= 0 || S.C.user.injury || S.C.user.energy < 25) return; playing = true;
  let out = null, args = null;
  try { args = Object.assign(Training.spec(S.C, id), { settings: settings() }); } catch (e) { playing = false; errors.push('treino ' + e.message); return toast('Este exercício não abriu agora. Use o treino rápido.'); }
  await cortina(() => { hero.drop(); app().classList.add('off'); inMatch = true; layout(); });
  try { out = await mod.Match.start(args); } catch (e) { errors.push('treino ' + (e && e.message)); if (window.console) console.error(e); }
  playing = false; inMatch = false; app().classList.remove('off'); app().dataset.view = ''; layout();
  if (!out || !out.started) { hub(); if (!out) toast('O treino não abriu neste aparelho. Use o treino rápido.'); return; }
  const r = safe(() => mod.Career.train(S.C, id, out.score), { ok: false, msg: 'Treino indisponível.' }, 'train'); save(); hub();
  if (!r.ok) return toast(esc(r.msg));
  sheet(Training.resultHTML(r, out, ATTRN[r.attr]));
};
/* ================= modo Copa do Mundo ================= */
const K = { C: null, sel: 'n-bra', quem: null, tab: 'grupo', msg: null };
const copaInfo = () => K.C && !K.C.comps.CDM.done ? { nome: mod.Career.clubById(K.C, mod.Career.natId(K.C)).name } : null;
if (window.TecnicoUI) TecnicoUI.liga({ act, draw, esc, kitSVG, kitOf, emb, I, seg, bar, toast, sheet, ask, closeSheet, errors, fmtDate, POS, POSN, FIELD, scrollHints, $, $$, stage, low: () => settings().quality === 'baixa', cenas: () => settings().scenes !== 'nenhuma', solta: () => { hero.pause(); S.C = null; S.view = 'tecnico'; } });
const guardaCopa = () => { const sv = G('Save'); if (sv) sv.extra('copa', K.C || { nada: 1 }); };
const titulares = id => mod.Career.elencoSel(id).filter(p => p.pos !== 'GK' && !p.fictional).sort((a, b) => b.ovr - a.ovr);
act.copa = () => { hero.pause(); S.C = null; if (K.C) vCopa(); else vCopaNova(); };
function vCopaNova() {
  S.view = 'copa'; const u = S.saved && S.saved.user, L = titulares(K.sel), meu = u && u.pos !== 'GK'; if (!K.quem || (K.quem !== '*' && !L.some(p => p.name === K.quem))) K.quem = L[0] && L[0].name;
  const t = club(K.sel);
  draw(`<section class="screen liso copa"><header class="mk-top"><button class="back" data-a="modos" aria-label="Voltar">${I.back}</button>${emb('CDM', 'g')}<h1 class="d2">Copa do Mundo</h1></header>
    <div class="cp2"><div class="cp-l"><p class="tr-n">Escolha a seleção</p><div class="scroll" data-k="cps" style="flex:1"><div class="pais-g">${mod.Career.selecoes().filter(k => window.COPA26.flat().includes(k.pais)).sort((a, b) => b.rep - a.rep).map(k => `<button class="pais" data-a="csel" data-v="${k.id}" aria-pressed="${K.sel === k.id}">${kitSVG(k.kit)}<span class="ell">${esc(k.name)}</span><b>${k.rep}</b></button>`).join('')}</div></div></div>
    <div class="cp-r"><p class="tr-n">Quem você controla em <b>${esc(t.name)}</b></p><div class="scroll" data-k="cpq${K.sel}" style="flex:1">${meu ? `<button class="cj" data-a="cquem" data-v="*" aria-pressed="${K.quem === '*'}"><i>${POS[u.pos]}</i><span class="ell">${esc(u.name)}, o seu jogador</span><b></b></button>` : ''}${L.map(p => `<button class="cj" data-a="cquem" data-v="${esc(p.name)}" aria-pressed="${K.quem === p.name}"><i>${POS[p.pos]}</i><span class="ell">${esc(nomeEd(p.name))}</span><b>${p.ovr}</b></button>`).join('')}</div>
      <button class="btn main" data-a="cstart">Começar a Copa</button></div></div></section>`, 'copa'); scrollHints();
}
const nomeEd = n => { const e = window.Editar && Editar.de(n); return (e && e.nome) || n; };
act.csel = v => { K.sel = v; K.quem = null; vCopaNova(); }; act.cquem = v => { K.quem = v; vCopaNova(); };
act.cstart = () => { K.C = safe(() => mod.Career.novaCopa({ sel: K.sel, nome: K.quem === '*' ? null : K.quem, user: K.quem === '*' ? S.saved.user : null }), null, 'novaCopa'); if (!K.C) return toast('A Copa não abriu agora. Tente de novo.'); safe(() => mod.Career.andaCopa(K.C), 0, 'andaCopa'); K.tab = 'grupo'; K.msg = null; guardaCopa(); vCopa(); };
act.cnova = () => ask('Começar outra Copa?', 'O torneio atual será descartado.', 'Começar outra', () => { K.C = null; guardaCopa(); vCopaNova(); });
act.ctab = v => { K.tab = v; vCopa(); }; act.cgrp = v => { K.grp = +v; vCopa(); };
function vCopa() {
  S.view = 'copa'; const C = K.C, R = mod.Career, eu = R.natId(C), cd = C.comps.CDM, f = cd.done ? null : R.nextFixture(C), gs = R.groups(C, 'CDM'), mg = gs.findIndex(g => g.rows.some(r => r.clubId === eu)), gi = K.grp == null ? mg : K.grp, T = club(eu), ks = R.knockouts(C, 'CDM'), fora = !f && !cd.done;
  if (fora) { safe(() => R.andaCopa(C), 0, 'andaCopa'); }
  const camp = cd.done && cd.champ === eu;
  const lado = f ? `<p class="cap">${esc(f.label)}, ${fmtDate(f.date)}</p><div class="cp-x"><div>${kitSVG(kitOf(club(f.home)))}<b class="ell">${esc(f.homeName)}</b></div><em>x</em><div>${kitSVG(kitOf(club(f.away)))}<b class="ell">${esc(f.awayName)}</b></div></div>
      <div class="cp-b"><button class="btn main" data-a="cplay">Jogar a partida</button><button class="btn" data-a="cmom">Melhores momentos</button><button class="btn quiet" data-a="csim">Pular para o resultado</button></div>`
    : `<p class="cap">Fim da Copa</p><h2 class="d1">${camp ? 'Campeões do mundo!' : esc(club(cd.champ || eu).name) + ' é campeã'}</h2><p style="margin:.8rem 0 1.2rem">${camp ? `${esc(C.user.name)} levanta a taça.` : `${esc(T.name)} ficou pelo caminho.`}</p><div class="cp-b"><button class="btn main" data-a="cnova2">Jogar outra Copa</button></div>`;
  const G1 = gs[gi], pane = K.tab === 'grupo' ? `<div class="pane-h"><h2 class="d2">${G1.label}</h2><div class="step"><button data-a="cgrp" data-v="${(gi + 11) % 12}" aria-label="Grupo anterior">${I.back}</button><output>${gi + 1} de 12</output><button data-a="cgrp" data-v="${(gi + 1) % 12}" aria-label="Próximo grupo">${I.next}</button></div></div><div class="scroll" data-k="cg" style="flex:1"><table><thead><tr><th></th><th></th><th class="l">Seleção</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr></thead><tbody>${G1.rows.map((r, i) => `<tr class="${r.clubId === eu ? 'me' : ''}"><td class="l num zone" style="--z:${i < 2 ? 'var(--gold)' : i === 2 ? '#f6f8f0' : 'transparent'}">${i + 1}</td><td>${kitSVG(kitOf(club(r.clubId)))}</td><td class="l nm">${esc(r.name)}</td><td class="pt">${r.pts}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${plus(r.gd) || 0}</td></tr>`).join('')}</tbody></table><ul class="res">${R.fixtures(C, { division: 'CDM' }).filter(x => x.phase === 'grupos' && G1.rows.some(r => r.clubId === x.home)).map(x => `<li class="${x.isUser ? 'me' : ''}"><span class="ell">${esc(x.homeName)}</span><b>${x.score ? x.score[0] + TX + x.score[1] : 'x'}</b><span class="ell">${esc(x.awayName)}</span></li>`).join('')}</ul></div>`
    : K.tab === 'ko' ? `<div class="pane-h"><h2 class="d2">Mata-mata</h2></div><div class="scroll" data-k="ck" style="flex:1">${ks.length ? ks.slice().reverse().map(k => `<h3 class="d3" style="margin:.8rem 0 .3rem">${esc(k.label)}</h3><ul class="res">${k.ties.map(t => `<li class="${t.home === eu || t.away === eu ? 'me' : ''}"><span class="ell">${esc(t.homeName)}</span><b>${t.agg ? t.agg[0] + TX + t.agg[1] + (t.pens ? ` (${t.pens[0]} a ${t.pens[1]} pên.)` : '') : 'x'}</b><span class="ell">${esc(t.awayName)}</span></li>`).join('')}</ul>`).join('') : '<p class="empty"><b>Ainda não começou</b>Passam os dois primeiros de cada grupo e os oito melhores terceiros.</p>'}</div>`
    : `<div class="pane-h"><h2 class="d2">Artilheiros</h2></div><div class="scroll" data-k="ca" style="flex:1"><table><tbody>${R.topScorers(C, 'CDM', 20).map((r, i) => `<tr class="${r.isUser ? 'me' : ''}"><td class="l num">${i + 1}</td><td>${kitSVG(kitOf(club(r.clubId)))}</td><td class="l nm">${esc(r.name)}</td><td class="l">${esc(r.club)}</td><td class="pt">${r.goals}</td></tr>`).join('')}</tbody></table></div>`;
  draw(`<section class="screen liso copa"><header class="mk-top"><button class="back" data-a="modos" aria-label="Voltar">${I.back}</button>${emb('CDM', 'g')}<h1 class="d2">Copa do Mundo</h1><button class="btn quiet" data-a="${f ? 'cnova' : 'cnova2'}" style="margin-left:auto">Nova Copa</button></header>
    <div class="cp2"><div class="cp-l">${K.msg ? `<p class="cp-m">${K.msg}</p>` : ''}${lado}</div><div class="cp-r">${seg('ctab', [['grupo', 'Grupos'], ['ko', 'Mata-mata'], ['gol', 'Artilharia']], K.tab)}${pane}</div></div></section>`, 'copa'); scrollHints();
}
act.cnova2 = () => { K.C = null; guardaCopa(); vCopaNova(); };
function fimCopa(f, res) {
  const C = K.C, rep = safe(() => mod.Career.applyResult(C, f, res), {}, 'copaResult'), eu = mod.Career.natId(C), ut = f.home === eu ? 0 : 1, a = res.score[ut], b = res.score[1 - ut], so = rep.shootout, w = a > b || (a === b && so && so[ut] > so[1 - ut]);
  K.msg = `<b>${esc(f.homeName)} ${res.score[0]}${TX}${res.score[1]} ${esc(f.awayName)}</b>${so ? ` (${so[0]} a ${so[1]} nos pênaltis)` : ''}<br>${rep.rating != null ? `Sua nota: ${String(rep.rating).replace('.', ',')}. ` : ''}${f.phase !== 'grupos' ? (w ? (f.phase === 'final' ? 'O título é seu!' : 'Você avançou.') : 'Você foi eliminado.') : w ? 'Vitória.' : a === b ? 'Empate.' : 'Derrota.'}`; if (f.phase !== 'grupos') K.tab = 'ko'; K.grp = null;
  guardaCopa(); vCopa();
}
act.csim = () => { const f = mod.Career.nextFixture(K.C), r = safe(() => mod.Career.simulateMatch(K.C, f, { dif: settings().difficulty }), null, 'copaSim'); if (r) fimCopa(f, r); };
act.cmom = () => act.cplay({ highlights: true });
act.cplay = async o => {
  if (playing) return; playing = true; const f = mod.Career.nextFixture(K.C); let out = null;
  try { const args = Object.assign({}, mod.Career.matchSpec(K.C, f), { settings: Object.assign({}, DEFAULTS, S.saved && S.saved.settings), highlights: !!(o && o.highlights) }); await cortina(() => { hero.drop(); app().classList.add('off'); inMatch = true; layout(); }); out = await mod.Match.start(args); } catch (e) { errors.push('copa ' + (e && e.message)); if (window.console) console.error(e); toast('A partida não abriu neste aparelho. Você pode pular para o resultado.'); }
  playing = false; inMatch = false; app().classList.remove('off'); app().dataset.view = ''; layout(); if (!out || out.aborted || !out.result) return vCopa(); fimCopa(f, out.result);
};
/* ================= modo Editar ================= */
const E = { d: 'A', t: null, j: null, ab: 'jog' };
act.editar = () => { S.C = null; E.j = null; vEditar(); };
const PAD = [['solid', 'Lisa'], ['stripes', 'Listras'], ['hoops', 'Faixas'], ['half', 'Metade'], ['sash', 'Diagonal'], ['sleeves', 'Mangas']];
const TINTAS = ['#ffffff', '#111111', '#c8102e', '#7a1230', '#ff6a13', '#ffd21f', '#0b7a3b', '#19c37d', '#8ac3ee', '#1f4fc4', '#12265c', '#6a2d91', '#e85aa0', '#8f8a84'];
function vEditar() {
  S.view = 'edit'; const R = mod.Career, L = R.timesDe(E.d).sort((a, b) => a.name.localeCompare(b.name, 'pt')); if (!L.some(t => t.id === E.t)) { E.t = L[0].id; E.j = null; }
  if (E.j) return vEditaJ(); hero.pause();
  const c = club(E.t), k = kitOf(c), J = R.elenco(E.t).slice().sort((a, b) => (b.ovr || 0) - (a.ovr || 0)), cor = (q, l) => `<div><label>${l}</label><div class="swatches">${TINTAS.map(x => `<button class="sw" data-a="ecor" data-v="${q}:${x}" aria-pressed="${String(k[q]).toLowerCase() === x}" aria-label="${l} ${x}"><i style="background:${x}"></i></button>`).join('')}</div></div>`;
  draw(`<section class="screen liso edit"><header class="mk-top"><button class="back" data-a="modos" aria-label="Voltar">${I.back}</button><h1 class="d2">Editar</h1><button class="btn quiet" data-a="logos">Logos</button><div class="ed-g" data-k="edg" style="margin-left:auto">${[['BR', 'Brasil', ['A', 'B', 'C', 'D']]].concat(LIGAS.slice(1), [['SEL', 'Seleções', ['SEL']]]).map(l => `<button class="chip" data-a="ediv" data-v="${l[2][0]}" aria-pressed="${l[2].includes(E.d)}">${l[1]}</button>`).join('')}</div><div class="ligas">${(E.d === 'SEL' ? ['SEL'] : ligaDe(E.d)[2]).map(d => `<button data-a="ediv" data-v="${d}" aria-pressed="${E.d === d}" aria-label="${DIVN[d]}">${emb(d)}</button>`).join('')}</div></header>
    <div class="cp2 ed"><div class="cp-l"><p class="tr-n"><b>${E.d === 'SEL' ? 'Seleções' : DIVN[E.d]}</b></p><div class="scroll" data-k="edt${E.d}" style="flex:1">${L.map(t => `<button class="cj" data-a="etime" data-v="${t.id}" aria-pressed="${E.t === t.id}"><i class="pk-c" style="--a:${esc(kitOf(club(t.id)).shirt || '#fff')}"></i><span class="ell">${esc(t.name)}</span></button>`).join('')}</div></div>
    <div class="cp-r"><div class="ed-h">${kitSVG(k)}<h2 class="d1 ell">${esc(c.name)}</h2></div>${seg('eab', [['jog', 'Jogadores'], ['clu', 'Nome e uniforme']], E.ab)}
      <div class="scroll" data-k="edp${E.t}${E.ab}" style="flex:1">${E.ab === 'jog' ? (J.length ? J.map(p => { const e = Editar.de(p.name) || {}; return `<button class="cj" data-a="ejog" data-v="${esc(p.name)}"><i>${POS[p.pos] || p.pos}</i><span class="ell">${esc(e.nome || p.name)}</span><b>${e.ovr || p.ovr || ''}</b></button>`; }).join('') : '<p class="empty"><b>Elenco inventado</b>Este clube não tem jogadores reais na base, então muda a cada carreira.</p>')
      : `<div class="look"><div><label for="nm">Nome</label><input class="name-in ed-n" id="nm" maxlength="22" autocomplete="off" spellcheck="false" value="${esc(c.name)}" ${STAGE.rot ? 'readonly' : ''}></div>${cor('shirt', 'Camisa')}${cor('shirt2', 'Detalhe')}<div><label>Desenho</label><div class="seg wrap">${PAD.map(p => `<button data-a="ecor" data-v="pattern:${p[0]}" aria-pressed="${k.pattern === p[0]}">${p[1]}</button>`).join('')}</div></div>${cor('num', 'Número')}${cor('shorts', 'Calção')}${cor('socks', 'Meião')}</div>${Editar.clubeDe(E.t) ? '<button class="btn quiet" data-a="ezera">Voltar ao original</button>' : ''}`}</div></div></div></section>`, 'edit'); scrollHints();
  campoNome(v => { Editar.clube(E.t, { nome: v }); const h = $('.ed-h .d1', app()); if (h) h.textContent = v; });
}
function campoNome(salva) { const i = $('#nm', app()); if (!i) return; const ok = v => { v = String(v || '').trim(); if (v.length > 1) salva(v); else i.value = i.defaultValue; }; i.addEventListener('change', () => ok(i.value)); i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); }); if (STAGE.rot) i.addEventListener('click', () => typeUpright(i, ok)); }
function vEditaJ() {
  const R = mod.Career, r = R.ficha(E.t, E.j), e = Editar.de(E.j) || {}, nota = e.ovr || r.ovr;
  E.app = r.app; const st = (k, names) => stepper('elook-' + k, names[r.app[k] | 0]), sw = (k, cols) => `<div class="swatches">${cols.map((c, i) => `<button class="sw" data-a="elook" data-v="${k}:${i}" aria-pressed="${r.app[k] === i}" aria-label="${k} ${i + 1}"><i style="background:${c}"></i></button>`).join('')}</div>`;
  draw(`<section class="screen liso edit"><header class="mk-top"><button class="back" data-a="evolta" aria-label="Voltar">${I.back}</button><h1 class="d2 ell">${esc(E.j)}</h1><p class="ell" style="margin-left:auto">${esc(club(E.t).name)}, ${esc(POSN[r.pos] || r.pos)}</p></header>
    <div class="mk" style="grid-template-columns:1fr 1.9fr"><div class="hero3d"></div><div class="lookstep box ed-f"><div class="scroll" data-k="edj" style="flex:1"><div class="look">
      <div><label for="nm">Nome</label><input class="name-in ed-n" id="nm" maxlength="24" autocomplete="off" spellcheck="false" value="${esc(r.name)}" ${STAGE.rot ? 'readonly' : ''}></div>
      <div><label>Geral</label>${stepper('enota', nota, nota <= 45, nota >= 99)}</div>
      <div><label>Pele</label>${sw('skin', SKIN)}</div><div><label>Cabelo</label>${st('hair', (mod.Players3D && mod.Players3D.HAIR_LABELS) || Array.from({ length: 16 }, (_, i) => i + 1 + ' de 16'))}</div><div><label>Cor do cabelo</label>${sw('hairColor', HAIR)}</div>
      <div><label>Barba</label>${st('beard', BEARDS)}</div><div><label>Sobrancelha</label>${st('brow', BROWS)}</div><div><label>Rosto</label>${stepper('elook-face', ((r.app.face | 0) + 1) + ' de 8')}</div><div><label>Chuteira</label>${sw('boots', BOOTS)}</div></div></div>
      <div class="mk-foot">${vazioEd(e) ? '' : '<button class="btn quiet" data-a="ezeraj">Voltar ao original</button>'}<button class="btn main" data-a="evolta">Pronto</button></div></div></div></section>`, 'edit'); hero.mount(r, kitOf(club(E.t))); scrollHints();
  campoNome(v => { Editar.jogador(E.j, { nome: v }); vEditaJ(); });
}
/* logos das competições, escolhidas nas fotos do aparelho */
function vLogos() {
  S.view = 'logos'; hero.pause(); const nome = { CUP: 'Copa do Brasil', EST: 'Estaduais', LIB: 'Libertadores', SUL: 'Sul-Americana', CDM: 'Copa do Mundo', SEL: 'Seleção' };
  draw(`<section class="screen liso edit"><header class="mk-top"><button class="back" data-a="editar" aria-label="Voltar">${I.back}</button><h1 class="d2">Logos das competições</h1></header>
    <p class="lg-t">Toque numa competição e escolha a imagem nas suas fotos. Ela aparece no jogo todo e fica guardada só para você.</p>
    <div class="scroll lg" data-k="lg">${Editar.LG.map(k => `<div class="lg-i"><label class="lg-b">${emb(k)}<b>${nome[k] || DIVN[k]}</b><span>${Editar.logo(k) ? 'Trocar imagem' : 'Escolher imagem'}</span><input type="file" accept="image/*" data-lg="${k}" aria-label="Logo: ${nome[k] || DIVN[k]}"></label>${Editar.logo(k) ? `<button class="lg-x" data-a="lgtira" data-v="${k}">Voltar ao original</button>` : ''}</div>`).join('')}</div></section>`, 'logos');
  $$('[data-lg]').forEach(i => { i.onchange = async () => { const f = i.files && i.files[0]; if (!f) return; try { await Editar.leLogo(i.dataset.lg, f); vLogos(); toast('Logo guardada.'); } catch (e) { toast('Essa imagem não abriu. Tente outra foto ou um print.'); } }; });
}
act.logos = vLogos; act.lgtira = k => { Editar.tiraLogo(k); vLogos(); };
const vazioEd = e => !e || !Object.keys(e).length, mexe = (k, v) => { Editar.jogador(E.j, { app: Object.assign({}, E.app, { [k]: v }) }); vEditaJ(); };
act.ediv = v => { E.d = v; E.t = null; vEditar(); }; act.etime = v => { E.t = v; vEditar(); }; act.eab = v => { E.ab = v; vEditar(); }; act.ejog = v => { E.j = v; vEditar(); }; act.evolta = () => { E.j = null; vEditar(); };
act.ecor = v => { const i = v.indexOf(':'); Editar.clube(E.t, { [v.slice(0, i)]: v.slice(i + 1) }); vEditar(); }; act.ezera = () => { Editar.limpaC(E.t); vEditar(); };
act.elook = v => { const [k, i] = v.split(':'); mexe(k, +i); }; for (const [k, n] of [['hair', 16], ['beard', 7], ['brow', 4], ['face', 8]]) act['elook-' + k] = v => mexe(k, ((E.app[k] | 0) + +v + n) % n);
act.enota = v => { const e = Editar.de(E.j) || {}, o = Math.max(45, Math.min(99, (e.ovr || mod.Career.ficha(E.t, E.j).ovr) + +v)); Editar.jogador(E.j, { ovr: o }); gravaNota(o); vEditaJ(); };
const gravaNota = o => { if (S.saved) { safe(() => mod.Career.editou(S.saved, E.j, o), 0, 'editou'); const sv = G('Save'); if (sv) sv.save(S.saved); } };
act.ezeraj = () => { const o = mod.Career.elenco(E.t).find(p => p.name === E.j), e = Editar.de(E.j) || {}; Editar.limpaJ(E.j); if (e.ovr && o && o.ovr) gravaNota(o.ovr); vEditaJ(); };
const gainsTxt = g => { const l = Object.entries(g || {}).filter(e => ATTRN[e[0]] && e[1]).map(([k, v]) => `${ATTRN[k]} <b>${plus(v)}</b>`); return l.length ? ' ' + l.join(', ') : ''; };

/* ---------- jogador ---------- */
function tPlayer() {
  const C = S.C, u = C.user, cur = S.sub.player || (S.sub.player = 'attrs');
  let p = '';
  if (cur === 'attrs') {
    const w = safe(() => mod.Career.pesoEvo(C), {}, 'evo'), g = C.ganhos || {}, mx = Math.max(...ATTR.map(a => w[a[0]] || 0), .01);
    p = `<div class="pane-h"><div class="ovr"><span class="num">${cnt(u.ovr, 'ovr')}</span><div><p class="d3">${esc(u.name)}</p><p class="cap">${POSN[u.pos]}, ${u.age} anos. ${esc(safe(() => mod.Career.potentialLabel(C), ''))}</p></div></div>${C.seasonOvr && u.ovr !== C.seasonOvr ? `<p class="pts"><b>${plus(u.ovr - C.seasonOvr)}</b>na temporada</p>` : ''}${u.pos !== 'GK' && C.posT !== C.season ? '<button class="btn quiet mp" data-a="mudapos">Mudar posição</button>' : ''}</div>
      <p class="ev-t">Você evolui sozinho: metade vem do que faz nas partidas, metade do foco do treino.</p>
      <div class="ev-f"><div class="seg wrap">${safe(() => mod.Career.trainingPlans(C), [], 'planos').map(x => `<button data-a="plan" data-v="${esc(x.id)}" aria-pressed="${x.id === C.plan}">${esc(x.name)}</button>`).join('')}</div></div>
      <div class="scroll" data-k="attrs">${ATTR.map(([k, l]) => { const pr = clamp((u.prog || {})[k] || 0, 0, .99), f = (w[k] || 0) / mx;
        return `<div class="attr ev"><span class="x">${cnt(Math.floor(u.attrs[k]), 'at-' + k)}</span><span class="k">${l}<small>${f > .7 ? 'foco do treino' : f > .25 ? 'treina um pouco' : 'só nas partidas'}</small></span><span class="ev-p"><i style="--p:${pr}"></i><em>${Math.round(pr * 100)}% para ${Math.min(99, Math.floor(u.attrs[k]) + 1)}</em></span>${g[k] ? `<b class="ev-g">+${g[k]}</b>` : '<b></b>'}</div>`; }).join('')}</div>`;
  }
  if (cur === 'look' && S.barb != null && window.Cabelo) p = Cabelo.tela(C);
  else if (cur === 'look') p = `<div class="scroll" data-k="look">${lookRows(u.app)}</div>`;
  if (cur === 'num') {
    const L = safe(() => mod.Career.numberList(C), [], 'numbers');
    p = `<div class="pane-h"><h2 class="d2">Camisa ${u.num}</h2><p class="cap">Tem dono? Dá para pedir</p></div><div class="scroll" data-k="num"><div class="numgrid">${L.map(x => `<button data-a="num" data-v="${x.n}" aria-pressed="${x.n === u.num}" class="${x.free || x.n === u.num ? '' : 'own'}">${x.n}${x.owner && x.n !== u.num ? `<small class="ell">${esc(short(x.owner))}</small>` : ''}</button>`).join('')}</div></div>`;
  }
  if (cur === 'fest' && window.Marcas) p = Marcas.editor(C);
  const dl = S.sub.deal || 'clube', AGN = window.Agente;
  if (cur === 'deal' && AGN && dl === 'emp') p = `<div class="scroll agl" data-k="agl">${AGN.lista(C).map(a => `<article class="${a.atual ? 'on' : ''}"><div><h3 class="d3">${a.nome}</h3><p>${a.txt}</p><p class="cap">${a.corte ? `Fica com ${Math.round(a.corte * 100)}% do que você ganha` : 'Não cobra nada'}. Propostas ${a.sal > 1 ? `${Math.round((a.sal - 1) * 100)}% maiores` : 'no valor de tabela'}.</p></div>${a.atual ? '<b>Cuida de você</b>' : `<button class="btn" data-a="agtroca" data-v="${a.k}" ${a.pode ? '' : 'disabled'}>${a.pode ? 'Contratar' : `Geral ${a.min} ou mais`}</button>`}</article>`).join('')}</div>`;
  else if (cur === 'deal' && AGN && dl === 'pat') { const o = C.ptO; p = `<div class="scroll agl" data-k="agp">${o ? `<article class="novo"><div><h3 class="d3">${esc(o.m)} quer você</h3><p>${AGN.ESP[o.k][0]}. ${money(o.v)} por jogo até dezembro de ${o.ate}.</p><p class="cap">Mais ${money(o.bon)} se você chegar a ${AGN.meta(o)}.</p></div><button class="btn quiet" data-a="patr" data-v="0">Recusar</button><button class="btn main" data-a="patr" data-v="1">Assinar</button></article>` : ''}${Object.keys(AGN.ESP).map(k => { const q = (C.pt || {})[k]; return q ? `<article class="on"><div><h3 class="d3">${esc(q.m)}</h3><p>${AGN.ESP[k][0]}. ${money(q.v)} por jogo até ${q.ate}.</p>${bar(Math.min(1, q.n / q.meta), 'pt-' + k, 'pt')}<p class="cap">${Math.min(q.n, q.meta)} de ${AGN.meta(q)} para ganhar ${money(q.bon)}</p></div></article>` : `<article class="vago"><div><h3 class="d3">${AGN.ESP[k][0]}</h3><p class="cap">Sem patrocínio. Quanto mais a torcida gostar de você, mais marcas aparecem.</p></div></article>`; }).join('')}</div>`; }
  else if (cur === 'deal') {
    const k = C.contract || {}, w = safe(() => mod.Career.windowInfo(C), null, 'window');
    const facts = [['Bônus', AGN ? AGN.txtBonus(C.bo, money) : null], [C.loan ? 'Empréstimo até' : 'Contrato até', 'dez ' + ((C.loan && C.loan.until) || k.until || '')], ['Seu passe vale', money(u.value)], ['Forma', FORM[safe(() => mod.Career.formArrow(C), 2)]], ['Energia', Math.round(u.energy) + '%'], ['Ritmo de jogo', Math.round(u.condition) + '%'], ['Situação', u.injury ? u.injury.name : u.suspended ? 'Suspenso' : 'Disponível'], [w && w.open ? 'Janela aberta até' : 'Janela abre em', w ? fmtDate(w.open ? w.to : w.from) : null]].filter(f => f[1] != null);
    p = `<div class="deal"><p><b>${money(u.salary || k.salary)}</b>por mês no ${esc(club(C.clubId).name)}</p><p><b>${money(u.money)}</b>na conta</p></div><dl class="facts">${facts.map(f => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl><div class="mk-foot"><button class="btn" data-a="transfer" ${C.wantOut || C.loan ? 'disabled' : ''}>${C.wantOut ? 'Pedido na mesa do clube' : 'Pedir para sair'}</button></div>`;
  }
  if (cur === 'deal' && AGN) p = seg('lgd', [['clube', 'Clube'], ['emp', 'Empresário'], ['pat', C.ptO ? 'Patrocínios (1)' : 'Patrocínios']], dl) + p;
  if (cur === 'shop') {
    const L = safe(() => mod.Career.shop(C), [], 'shop');
    const now = S.bought || {}; S.bought = null; const reais = v => v < 1e6 ? 'R$ ' + Math.round(v).toLocaleString('pt-BR') : money(v), Y = { fisio: 72, personal: 66, jantar: 96, projeto: 84 };
    p = `<div class="inv-h"><h2 class="d1">Onde pôr o dinheiro</h2><p class="inv-cash${now.id ? ' hit' : ''}">${reais(u.money)} <span>na conta</span></p></div><div class="scroll inv-grid" data-k="shop">${L.map((x, i) => {
      const done = (C.bought || []).includes(x.id), lack = x.price - u.money, isNew = now.id === x.id;
      return `<article class="inv${done ? ' ok' : ''}${isNew ? ' new' : ''}" style="--y:${Y[x.id] || 60}%;--i:${now.id ? 0 : i}${now.id ? ';animation:none' : ''}"><img src="img/investir/${esc(x.id)}.webp" alt="" draggable="false"><div class="inv-b"><div><h3 class="t">${esc(x.name)}</h3><p class="s">${esc(x.text)}</p></div>${done ? `<span class="done"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5 5L20 6"/></svg>Feito</span>` : `<button class="btn main" data-a="buy" data-v="${esc(x.id)}" aria-label="${esc(x.name)}, ${reais(x.price)}" ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? 'Faltam ' + reais(lack) : reais(x.price)}</button>`}</div>${isNew ? `<span class="fx">${now.fx}</span>` : ''}</article>`; }).join('')}</div>`;
  }
  return `<div class="player${cur === 'shop' ? ' shop' : ''}">${rail([['attrs', 'Evolução'], ['look', 'Aparência'], ['fest', 'Comemoração'], ['num', 'Número'], ['deal', 'Contrato'], ['shop', 'Investir']], cur)}${cur === 'shop' ? '' : '<div class="hero3d"></div>'}<div class="pane">${p}</div></div>`;
}
const FORM = ['Péssima', 'Ruim', 'Normal', 'Boa', 'Excelente'];
const BUYFX = { personal: '+1 treino' };
act.buy = v => { const e0 = S.C.user.energy, r = safe(() => mod.Career.buy(S.C, v), { msg: 'Indisponível.' }, 'buy'); save(); if (r.ok) S.bought = { id: v, fx: v === 'fisio' ? `+${Math.round(S.C.user.energy - e0)} de energia` : BUYFX[v] || relTxt(r.relDelta) }; hub(); if (!r.ok) toast([esc(r.msg || ''), relTxt(r.relDelta)].filter(Boolean).join(' ')); };
act.num = v => {
  if (+v === S.C.user.num) return;
  const x = safe(() => mod.Career.numberList(S.C), []).find(n => n.n === +v) || {};
  const go = () => { const r = safe(() => mod.Career.requestNumber(S.C, +v), { msg: 'Pedido indisponível.' }, 'requestNumber'); save(); hub(); toast(esc(r.msg)); };
  if (x.free) go(); else ask(`Pedir a ${v} a ${esc(x.owner)}?`, 'Ele pode aceitar trocar com você. Se recusar, os companheiros sentem.', 'Pedir a camisa', go);
};
act.transfer = () => ask('Pedir para sair?', 'O técnico e a torcida ficam sabendo e a relação pode piorar. As propostas aparecem em Carreira.', 'Pedir transferência', () => { const r = safe(() => mod.Career.requestTransfer(S.C), { msg: 'Pedido indisponível.' }, 'requestTransfer'); save(); hub(); toast(esc((r && r.msg) || 'Pedido enviado ao clube.')); });

/* ---------- equipe ---------- */
function slotsOf(form) { const E = mod.Engine; const F = E && E.FORMS && (E.FORMS[form] || E.FORMS['4-3-3']); return F || []; }
function tTeam() {
  const C = S.C, cur = S.sub.team || (S.sub.team = 'xi'), c = club(C.clubId);
  let p = '';
  if (cur === 'xi') {
    const nf = fx(safe(() => mod.Career.nextFixture(C), null)), sel = nf ? selection(nf) : null;
    if (!sel) p = '<p class="empty">Sem jogo marcado, sem escalação.</p>';
    else {
      const sl = slotsOf(sel.formation), xi = (sel.lineup || []).map(toRef);
      p = `<div class="lineup"><div class="field">${FIELD}${xi.map((r, i) => { const s = sl[i] || ['', .5, .5]; return `<div class="spot ${isUser(r) ? 'me' : ''}" style="left:${7 + s[1] * 108}%;top:${8 + s[2] * 82}%">${kitSVG(s[0] === 'GK' ? c.gkKit : kitOf(c), r.num)}<span class="ell nm" style="display:block">${esc(short(r.name))}</span><span class="num">${r.ovr || ''}</span></div>`; }).join('')}</div>
        <div><h2 class="d1">${esc(sel.formation)}</h2><p class="cap" style="margin:.8rem 0 1.8rem">Time provável contra ${esc(club(isMe(nf.h) ? nf.a : nf.h).name)}</p>
        <h3 class="d3" style="margin-bottom:.3rem">Quem briga pela vaga</h3><ul class="rows scroll" style="flex:1">${(sel.competition || []).map((x, i) => [x, i]).filter(([x, i]) => i < 5 || isUser(toRef(x.player))).map(([x, i]) => { const r = toRef(x.player); return `<li class="${isUser(r) ? 'gold' : ''}" style="min-height:3.2rem;${isUser(r) ? 'font-weight:850' : ''}"><span class="num">${i + 1}</span><span class="ell" style="flex:1">${esc(r.name)}</span><span class="num">${x.score != null ? Math.round(x.score) : ''}</span></li>`; }).join('')}</ul></div></div>`;
    }
  }
  if (cur === 'squad') {
    const sq = safe(() => mod.Career.squad(C, C.clubId), [], 'squad'); S.sq = sq;
    const r = sq.find(x => x.id === S.star) || sq.find(isUser) || sq[0];
    if (!r) p = '<p class="empty">Elenco indisponível.</p>';
    else {
      S.star = r.id;
      p = `<div class="squad"><div class="sq-list scroll" data-k="sq">${SECT.map(([l, ps]) => { const g = sq.filter(x => ps.includes(x.pos)).sort((a, b) => ps.indexOf(a.pos) - ps.indexOf(b.pos) || b.ovr - a.ovr);
        return g.length ? `<h3>${l}</h3>${g.map(x => `<button class="sq-row ${isUser(x) ? 'you' : ''} ${x.out ? 'out' : ''} ${x.id === r.id ? 'me' : ''}" data-a="star" data-v="${esc(x.id)}" aria-pressed="${x.id === r.id}"><span class="n num">${x.num || ''}</span><span class="nm ell">${esc(x.name)}</span><span class="p">${POS[x.pos] || ''}</span><span class="o">${x.ovr}</span></button>`).join('')}` : ''; }).join('')}</div>
        <div class="sq-star"><div class="hero3d"></div><div class="sq-info">${starInfo(r)}</div></div></div>`;
    }
  }
  if (cur === 'coach') {
    const v = C.rel.coach;
    const nf = fx(safe(() => mod.Career.nextFixture(C), null)), sel = nf && selection(nf), F = (sel && sel.factors) || {};
    const fs = [['form', 'Fase'], ['notas', 'Últimas notas'], ['tecnico', 'Confiança em você'], ['treino', 'Treino da semana'], ['energia', 'Energia'], ['ritmo', 'Ritmo de jogo']].filter(x => typeof F[x[0]] === 'number');
    p = `<h2 class="d1">${esc(c.coach || 'Técnico')}</h2>
      <div class="coach"><div><p class="fala">${v < 40 ? 'Ele ainda não confia em você. Treine a semana toda e aproveite cada minuto.' : v < 65 ? 'Ele está de olho. Boas notas em sequência costumam valer uma vaga.' : 'Ele conta com você. Uma sequência ruim ainda pode custar o lugar.'}</p><p class="conf"><b>${cnt(v, 'rel-coach')}</b>${esc(cap1(relWord(v, 'coach')))}</p></div>
      ${fs.length ? `<div><h3 class="d3" style="margin-bottom:.6rem">O que ele olha antes de escalar</h3>${fs.map(([k, l]) => { const x = F[k]; return `<div class="fac"><b class="${x > .15 ? 'good' : x < -.15 ? 'bad' : 'dim'}">${Math.abs(x) < .05 ? '0' : plus(x)}</b><span>${l}</span></div>`; }).join('')}</div>` : ''}</div>`;
  }
  return rail([['xi', 'Escalação'], ['squad', 'Elenco'], ['coach', 'Técnico']], cur) + `<div class="pane ${cur === 'coach' ? '' : 'bare'}">${p}</div>`;
}
const SECT = [['Goleiros', ['GK']], ['Defensores', ['CB', 'RB', 'LB']], ['Meio-campo', ['CDM', 'CM', 'CAM', 'RM', 'LM']], ['Atacantes', ['RW', 'LW', 'ST']]];
function starInfo(r) {
  const f = [r.age ? r.age + ' anos' : null, r.height ? (r.height / 100).toFixed(2).replace('.', ',') + ' m' : null, r.foot === 'L' ? 'Canhoto' : 'Destro', r.out ? r.out : 'Pronto para jogar'].filter(Boolean);
  return `<div class="sq-h"><div style="min-width:0"><h2 class="d2">${esc(r.name)}</h2><p class="cap">${POSN[r.pos] || ''}${r.num ? ', camisa ' + r.num : ''}</p></div><span class="big">${cnt(r.ovr, 'star')}</span></div>
    <dl class="sq-f">${f.map((x, i) => `<dd class="${i === f.length - 1 && r.out ? 'bad' : ''}">${esc(x)}</dd>`).join('')}</dl>
    <div>${ATTR.map(([k, l]) => { const v = Math.floor((r.attrs || {})[k] || 0); return `<div class="sq-a"><b>${v}</b><span>${l}</span>${bar(v / 99, 'st-' + k)}</div>`; }).join('')}</div>`;
}
function starMount() {
  const r = (S.sq || []).find(x => x.id === S.star), c = club(S.C.clubId); if (!r) return hero.pause();
  hero.mount(r, r.pos === 'GK' ? c.gkKit || kitOf(c) : kitOf(c));
  if (hero.pv) hero.pv.angle = .35;                      // cada jogador aparece de frente
}
// troca só o destaque: a lista e a rolagem ficam como estão
act.star = id => {
  const r = (S.sq || []).find(x => String(x.id) === String(id)), box = $('.sq-info', app()); if (!r || !box) return;
  S.star = r.id; app().classList.remove('still');
  $$('.sq-row', app()).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(id)));
  box.innerHTML = starInfo(r); animate(box, false); starMount();
};
const toRef = r => (r && typeof r === 'object' ? r : safe(() => mod.Career.squad(S.C, S.C.clubId).find(x => x.id === r), null) || { name: String(r) });
const isUser = r => !!r && (r.isUser || r.id === S.C.user.id);
const short = n => { const p = String(n || '').split(' '); return p.length > 1 && n.length > 11 ? p[p.length - 1] : n; };

/* ---------- competição ---------- */
function tComp() {
  const C = S.C, cur = S.sub.comp || (S.sub.comp = 'table'), myDiv = divOf(), d = S.div && C.comps && C.comps[S.div] ? S.div : myDiv;
  // escolha do campeonato: emblemas no pé do menu lateral, cada um com o seu fundo
  const ordem = ['A', 'B', 'C', 'D', 'LIB', 'SUL', 'UCL', 'UEL', 'UECL', 'ING', 'ING2', 'ESP', 'ESP2', 'ITA', 'ITA2', 'GER', 'GER2', 'FRA', 'FRA2', 'POR', 'POR2', 'NED', 'NED2', 'ARG', 'ARG2', 'CDM'].filter(k => C.comps && C.comps[k]), divs = '';
  let menu = cur === 'table' || cur === 'goals' ? embG('cdiv', ordem, d) : '';
  let p = '';
  if (cur === 'table') {
    const gs = safe(() => mod.Career.groups(C, d), [], 'groups');
    const t = gs && gs.length > 1 ? { groups: gs.map(g => ({ name: g.label, rows: g.rows })) } : safe(() => mod.Career.table(C, d), [], 'table');
    let rows = Array.isArray(t) ? t : t.rows || [], groups = t.groups || null, sel = '';
    if (!groups && rows.length && rows.some(r => r.group != null)) { groups = {}; rows.forEach(r => (groups[r.group] = groups[r.group] || []).push(r)); }
    if (groups) {
      const ks = Array.isArray(groups) ? groups.map((g, i) => g.name || i) : Object.keys(groups), get = k => { const g = Array.isArray(groups) ? groups[ks.indexOf(k)] : groups[k]; return g.rows || g; };
      const mine = ks.find(k => get(k).some(r => isMe(r.clubId || r.id))); const k = ks.map(String).includes(String(S.grp)) ? ks.find(x => String(x) === String(S.grp)) : mine != null ? mine : ks[0];
      rows = get(k); const i = ks.indexOf(k);
      sel = `<div class="step"><button data-a="grp" data-v="${esc(ks[(i + ks.length - 1) % ks.length])}" aria-label="Grupo anterior">${I.back}</button><output>${/^\s*grupo/i.test(k) ? esc(k) : 'Grupo ' + esc(k)}</output><button data-a="grp" data-v="${esc(ks[(i + 1) % ks.length])}" aria-label="Próximo grupo">${I.next}</button></div>`;
    }
    const n = rows.length, z = zones(rows);
    p = `<div class="pane-h">${emb(d)}<h2 class="d2">${DIVN[d]}</h2>${sel}</div><div class="scroll" data-k="tb${d}" style="flex:1"><table><thead><tr><th class="l" style="width:5rem"></th><th></th><th class="l">Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th><th class="l">Últimos</th></tr></thead><tbody>${rows.map((r, i) => { const id = r.clubId || r.id, c = club(id), gf = pick(r, ['gf', 'gp'], 0), ga = pick(r, ['ga', 'gc'], 0);
      return `<tr class="${isMe(id) ? 'me' : ''} "><td class="l num zone" style="--z:${z.at(r)}">${i + 1}</td><td>${kitSVG(kitOf(c))}</td><td class="l nm">${esc(c.name)}</td><td class="pt">${pick(r, ['pts', 'points', 'p'], 0)}</td><td>${pick(r, ['pl', 'played', 'j', 'games'], pick(r, ['w', 'v'], 0) + pick(r, ['d', 'e'], 0) + pick(r, ['l'], 0))}</td><td>${pick(r, ['w', 'v'], 0)}</td><td>${pick(r, ['d', 'e'], 0)}</td><td>${pick(r, ['l'], 0)}</td><td>${plus(gf - ga) || 0}</td><td class="l">${formOf(r.form)}</td></tr>`; }).join('')}</tbody></table></div><div class="legend">${z.legend}</div>`;
  }
  if (cur === 'cal') {
    const fs = safe(() => mod.Career.fixtures(C, { clubId: C.clubId }), [], 'fixtures').map(fx), ni = fs.findIndex(f => !f.played);
    p = `<div class="pane-h"><h2 class="d2">Jogos do ${esc(club(C.clubId).name)}</h2></div><div class="scroll" data-k="cal" style="flex:1"><table><tbody>${fs.map((f, i) => { const home = isMe(f.h), o = club(home ? f.a : f.h); let r = '', cl = ''; if (f.played && f.score) { const g = home ? f.score : [f.score[1], f.score[0]]; r = g[0] + TX + g[1]; cl = g[0] > g[1] ? 'V' : g[0] < g[1] ? 'D' : 'E'; }
      return `<tr class="${i === ni ? 'me' : ''}"><td class="l" style="width:7rem">${fmtDate(f.date)}</td><td class="l">${esc(f.raw.comp === divOf() ? roundName(f) : fullRound(f))}</td><td style="width:3.500rem">${kitSVG(kitOf(o))}</td><td class="l nm">${esc(o.name)}</td><td class="l">${home ? 'Casa' : 'Fora'}</td><td>${r ? `<span class="pl ${cl}">${r}</span>` : i === ni ? '<b>Próximo</b>' : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
  }
  const ga = S.sub.gol || 'gols', ass = ga === 'assist';
  if (cur === 'goals' && ga === 'rodada') { const q = safe(() => mod.Career.selecaoRodada(C, d), null, 'rodada'); p = q ? `<div class="selr">${q.linhas.slice().reverse().map(L => `<div>${L.map(o => `<span class="${o.isUser ? 'eu' : ''}">${kitSVG(kitOf(club(o.clubId)))}<b class="ell">${esc(short(o.name))}</b><em>${nota1(o.nota)}${o.goals ? ` ${o.goals}G` : ''}${o.assists ? ` ${o.assists}A` : ''}</em></span>`).join('')}</div>`).join('')}</div>` : '<div class="empty"><b>A rodada ainda não acabou</b>A seleção sai depois dos próximos jogos desta liga.</div>'; }
  else if (cur === 'goals') {
    const l = safe(() => (ass ? mod.Career.topAssists : mod.Career.topScorers)(C, d), [], 'scorers');
    p = `<div class="pane-h">${emb(d)}<h2 class="d2">${ass ? 'Assistências' : 'Artilheiros'}</h2></div><div class="scroll" data-k="gl" style="flex:1">${l.length ? `<div class="gol1"><span class="g">${ass ? l[0].assists : l[0].goals}</span><div><p class="d1 fit">${esc(l[0].name)}</p><p class="cap">${esc(club(l[0].clubId).name)}</p></div>${kitSVG(kitOf(club(l[0].clubId)))}</div><table><tbody>${l.map((r, i) => !i ? '' : `<tr class="${r.isUser || r.id === C.user.id ? 'me' : ''}"><td class="l num" style="width:4rem">${i + 1}</td><td style="width:3.500rem">${kitSVG(kitOf(club(r.clubId)))}</td><td class="l nm">${esc(r.name)}</td><td class="l">${esc(club(r.clubId).name)}</td><td class="pt">${ass ? r.assists : r.goals}</td></tr>`).join('')}</tbody></table>` : '<p class="empty"><b>Zero a zero</b>Ninguém marcou ainda.</p>'}</div>`;
  }
  if (cur === 'goals') p = seg('lgg', [['gols', 'Gols'], ['assist', 'Assistências'], ['rodada', 'Seleção da rodada']], ga) + p;
  if (cur === 'ko') {
    const kd = S.kdiv && C.comps[S.kdiv] ? S.kdiv : 'CUP', ks = safe(() => mod.Career.knockouts(C, kd), [], 'ko'), has = k => k === 'CUP' || safe(() => mod.Career.knockouts(C, k), []).length;
    menu = embG('kdiv', Object.keys(Career.COPAS).concat(Object.keys(Career.SUPERS), ['CUP', 'LIB', 'SUL', 'UCL', 'UEL', 'UECL', 'CDM', 'UF', 'B', 'C', 'D', 'ING2', 'ESP2', 'ITA2', 'GER2', 'FRA2', 'POR2', 'NED2', 'ARG2']).filter(has), kd);
    p = `<div class="pane-h">${emb(kd)}<h2 class="d2">${esc(kd === 'UF' ? (C.comps.UF || {}).name || 'Estadual' : DIVN[kd])}</h2></div><div class="scroll" data-k="ko${kd}" style="flex:1">${ks.length ? ks.slice().reverse().map(k => `<h3 class="d3" style="margin:.8rem 0 .3rem">${esc(k.label)}</h3><ul class="res">${k.ties.slice().sort((x, y) => (y.isUser ? 1 : 0) - (x.isUser ? 1 : 0)).map(t => `<li class="${t.isUser ? 'me' : ''}"><span class="ell">${esc(t.homeName)}</span><b>${t.agg ? t.agg[0] + TX + t.agg[1] + (t.pens ? ` (${t.pens[0]} a ${t.pens[1]} pên.)` : '') : 'x'}</b><span class="ell">${esc(t.awayName)}</span></li>`).join('')}</ul>`).join('') : '<p class="empty"><b>Falta o sorteio</b>As chaves ainda não saíram.</p>'}</div>`;
  }
  return rail([['table', 'Tabela'], ['cal', 'Calendário'], ['ko', 'Mata-mata'], ['goals', 'Destaques']], cur, menu) + `<div class="pane">${p}</div>`;
}
const divOf = () => S.C.division || club(S.C.clubId).division || S.C.user.division || 'A';
const ZONE = { titulo: ['var(--gold)', 'Título'], libertadores: ['#f6f8f0', 'Libertadores'], campeoes: ['#f6f8f0', 'Liga dos Campeões'], europa: ['#7fb4ff', 'Europa League'], conference: ['#5fd08a', 'Conference League'], sulamericana: ['#86c79a', 'Sul-Americana'], acesso: ['var(--gold)', 'Acesso'], playoff: ['#f6f8f0', 'Mata-mata do acesso'], classifica: ['var(--gold)', 'Classificação'], rebaixamento: ['#e2553f', 'Rebaixamento'] };
function zones(rows) {
  const used = Object.keys(ZONE).filter(k => rows.some(r => r.zone === k));
  return { at: r => (ZONE[r.zone] || ['transparent'])[0], legend: used.map(k => `<span><i style="--z:${ZONE[k][0]}"></i>${k === 'playoff' && used.includes('classifica') ? 'Melhores terceiros' : ZONE[k][1]}</span>`).join('') };
}
act.cdiv = v => { S.div = v; S.grp = null; hub(); };
act.kdiv = v => { S.kdiv = v; hub(); };
act.grp = v => { S.grp = v; hub(); };

/* ---------- carreira ---------- */
function tCareer() {
  const C = S.C, cur = S.sub.career || (S.sub.career = 'stats'), offs = safe(() => mod.Career.offers(C), [], 'offers');
  let p = '';
  const LG = window.Legado, ut = { esc, club, fmtDate, bar, kit: i => kitSVG(kitOf(club(i))) }, sn = S.sub.num || 'anos', sp = S.sub.pre || 'estante';
  if (cur === 'stats' && LG && sn !== 'anos') p = safe(() => LG.tela(C, sn, ut), '', 'legado');
  else if (cur === 'stats') {
    const st = Array.isArray(C.stats) ? C.stats : Object.entries(C.stats || {}).map(([k, v]) => Object.assign({ season: k }, v));
    const T = safe(() => mod.Career.careerTotals(C), {}, 'totals');
    p = `<div class="cn">${[['Gols', T.goals, 0], ['Assistências', T.assists, 0], ['Jogos', T.games, 0], ['Nota média', T.avg, 1], ['Dribles', st.reduce((n, s) => n + (s.dribbles || 0), 0), 0], ['Chutes no gol', st.reduce((n, s) => n + (s.sot || 0), 0), 0]].map(x => `<div><b>${x[2] && !T.games ? '–' : cnt(x[1], 'tt-' + x[0], x[2])}</b><span>${x[0]}</span></div>`).join('')}</div><div class="scroll" data-k="st"><table><thead><tr><th class="l">Temporada</th><th></th><th class="l">Clube</th><th>Jogos</th><th>Gols</th><th>Assist.</th><th>Craque</th><th>Nota</th></tr></thead><tbody>${st.slice().reverse().map(s => { const n = pick(s, ['apps', 'games', 'matches'], 0), r = pick(s, ['avg', 'rating', 'avgRating'], s.ratingSum && n ? s.ratingSum / n : null); return `<tr><td class="l">${esc(s.season)}</td><td>${s.clubId ? kitSVG(kitOf(club(s.clubId)), '') : ''}</td><td class="l nm">${esc(s.clubId ? club(s.clubId).name : s.club || '')}</td><td>${n}</td><td>${s.goals || 0}</td><td>${s.assists || 0}</td><td>${s.motm || 0}</td><td class="pt">${n ? rat(r) : '–'}</td></tr>`; }).join('')}</tbody></table></div>`;
  }
  if (cur === 'awards' && LG && sp !== 'estante') p = safe(() => LG.tela(C, sp, ut), '', 'legado');
  else if (cur === 'awards') {
    const l = safe(() => mod.Career.awards(C), [], 'awards');
    const falta = window.Trofeus ? safe(() => mod.Career.tacas(C), [], 'tacas') : [], est = window.Trofeus ? Trofeus.estante(l, falta) : '';
    p = l.length || est ? `<div class="pane-h"><h2 class="d2">Troféus e prêmios</h2></div><div class="scroll" data-k="aw">${est}<ul class="trophies">${l.map(a => `<li><span class="num">${esc(a.season || '')}</span><div><b class="d3">${esc(a.title)}</b><p class="dim">${esc(a.detail || '')}</p></div></li>`).join('')}</ul></div>` : `<div class="empty"><b>A estante está vazia</b>Seleção da rodada, artilharia e título vêm parar aqui.</div>`;
  }
  if (cur === 'conq') {
    const l = safe(() => mod.Career.achievements(C), [], 'conq'), feito = l.reduce((n, a) => n + a.tier, 0), num = v => Math.round(v).toLocaleString('pt-BR');
    p = `<div class="pane-h"><h2 class="d2">Conquistas</h2><p class="dim">${feito} de ${l.length * 4} níveis</p></div><ul class="conq scroll" data-k="cq">${l.map(a => `<li class="n${a.tier}"><span class="fx" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= a.tier ? 'on' : ''}"></i>`).join('')}</span><div><p class="d3">${esc(a.name)}${a.tier ? ` <em>${esc(a.tierName)}</em>` : ''}</p>${a.next ? `${bar(a.value / a.next, 'cq-' + a.id, 'pt')}<p class="cap">${num(a.value)} de ${num(a.next)} ${esc(a.what)}. Vale ${a.xp} XP</p>` : `<p class="cap">Completa: ${num(a.value)} ${esc(a.what)}</p>`}</div></li>`).join('')}</ul>`;
  }
  if (LG && cur === 'stats') p = seg('lgn', [['anos', 'Temporadas'], ['rec', 'Recordes'], ['h2h', 'Confrontos'], ['rank', 'Ranking mundial']], sn) + p;
  if (cur === 'gols' && window.Marcas) p = Marcas.tela(C);
  if (LG && cur === 'awards') p = seg('lgp', [['estante', 'Estante'], ['idolo', 'Ídolo'], ['gal', 'Galeria']], sp) + p;
  if (cur === 'hist') p = safe(() => pHistoria(C), '', 'historia');
  if (cur === 'des') p = safe(() => pDesafios(C), '', 'desafios'); if (cur === 'obj') p = safe(() => pObjetivos(C), '', 'objetivos');
  if (cur === 'news' && mod.Social) p = safe(() => mod.Social.html(C), '', 'social');
  if (cur === 'news' && !p) {
    const l = safe(() => mod.Career.news(C), [], 'news');
    p = l.length ? `<ul class="rows scroll" data-k="nw">${l.map(n => `<li style="padding:.7rem 0"><div style="flex:1"><p class="d3" style="font-size:1.500rem">${esc(n.title || n.text || n)}</p>${n.title && n.text ? `<p class="dim">${esc(n.text)}</p>` : ''}</div><span class="cap">${n.date ? fmtDate(n.date) : ''}</span></li>`).join('')}</ul>` : '<p class="empty"><b>Ninguém falou de você</b>Jogue bem que a imprensa aparece.</p>';
  }
  if (cur === 'offers') p = (offs.length ? `<div class="scroll offl" data-k="of">${offs.map(o => offerRow(o, 'offer', o.id)).join('')}</div>` : `<div class="empty"><b>Ninguém ligou ainda</b>Seu contrato com o ${esc(club(C.clubId).name)} vai até dezembro de ${esc((C.contract || {}).until || '')}. Nota boa em jogo grande costuma mudar isso.</div>`) + `<div class="mk-foot">${C.loan ? '' : '<button class="btn" data-a="renovar">Rever meu contrato</button>'}<button class="btn" data-a="transfer">Pedir para sair</button></div>`;
  return rail([['hist', 'História'], ['des', 'Desafios'], ['obj', 'Objetivos'], ['stats', 'Números'], ['gols', 'Meus gols'], ['offers', 'Propostas', offs.length || ''], ['news', 'Notícias'], ['conq', 'Conquistas'], ['awards', 'Prêmios']], cur) + (cur === 'news' && mod.Social ? `<div class="pane wide"><div class="scroll" data-k="sn" style="flex:1">${p}</div></div>` : `<div class="pane">${p}</div>`);
}
const nota1 = v => (+v).toFixed(1).replace('.', ',');
act.lgg = v => { S.sub.gol = v; hub(); };
act.mudapos = () => { const L = safe(() => mod.Career.posicoes(S.C), [], 'posicoes'); sheet(`<h2 class="d2">Mudar de posição</h2><p class="dim">O técnico aceita uma mudança por temporada. Você perde um pouco de ritmo de jogo até se adaptar.</p><div class="posl">${L.map(o => `<button class="btn" data-a="pospra" data-v="${o.pos}">${POSN[o.pos]} <b>${o.ovr}</b></button>`).join('')}</div><div class="acts"><button class="btn quiet" data-a="close">Ficar como está</button></div>`); };
act.pospra = p => { const r = safe(() => mod.Career.mudaPos(S.C, p), { msg: 'Não deu certo. Tente de novo.' }, 'mudapos'); closeSheet(); if (r.ok) save(); hub(); toast(r.msg); };
act.lgd = v => { S.sub.deal = v; hub(); };
act.agtroca = k => ask(`Contratar ${Agente.AG[k].nome.toLowerCase()}?`, 'Dá para trocar de empresário uma vez por temporada. O novo salário vale a partir das próximas propostas.', 'Contratar', () => { const r = Agente.troca(S.C, k); if (r.ok) save(); hub(); toast(r.msg); });
act.patr = v => { const r = Agente.fecha(S.C, +v); save(); hub(); toast(esc(r.msg)); };
/* mesa de negociação: você monta o pedido e manda; o clube aceita, responde ou se irrita */
const PAPEL = { promessa: 'Promessa', rodizio: 'Disputa posição', titular: 'Titular' }, anosT = n => n + (n > 1 ? ' temporadas' : ' temporada');
const mesa = () => {
  const Q = S.neg, o = Q && safe(() => mod.Career.offers(S.C), [], 'offers').find(x => String(x.id) === String(Q.id)); if (!o) return '';
  const N = o.neg, p = Q.p, t = Agente.soma(Agente.custo(S.C, o, p)), hu = t <= .05 ? ['Pedido tranquilo', 1] : t <= .16 ? ['Pedido puxado', 2] : t <= .34 ? ['Pedido alto', 3] : ['Pedido absurdo', 4], igual = p.s === o.salary && p.b === o.bo.v && p.a === o.years && p.l === o.luvas && p.p === o.role, emp = o.type === 'emprestimo';
  const L = [['Salário por mês', money(o.salary), stepper('neg-s', money(p.s), p.s <= N.s * .5, p.s >= N.s * 2.5)], emp ? null : ['Tempo de contrato', anosT(o.years), stepper('neg-a', anosT(p.a), p.a <= 1, p.a >= 5)], [o.bo.t === 'gol' ? 'Bônus por gol' : 'Bônus por jogo sem sofrer gol', money(o.bo.v), stepper('neg-b', money(p.b), p.b <= 0, p.b >= N.b * 5)], emp ? null : ['Luvas ao assinar', money(o.luvas), stepper('neg-l', money(p.l), p.l <= 0, p.l >= N.s * 24)], o.type === 'renovacao' ? null : ['Seu papel no time', PAPEL[o.role], stepper('neg-p', PAPEL[p.p], p.p === 'promessa', p.p === 'titular')]].filter(Boolean);
  return `<h2 class="d2">Negociar com o ${esc(o.name)}</h2><p class="quote">${N.n ? esc(o.text) : 'Mude o que quiser e mande o seu pedido. Abrir mão de uma coisa ajuda a conseguir outra.'}</p>
    <div class="neg-t"><div class="h"><span></span><span>Oferta do clube</span><span>Seu pedido</span></div>${L.map(x => `<div><span>${x[0]}</span><b>${x[1]}</b>${x[2]}</div>`).join('')}</div>
    <div class="neg-h"><div data-n="${igual ? 0 : hu[1]}"><i></i><b>${igual ? 'Igual à oferta do clube' : hu[0]}</b></div><p>${N.fim ? 'O clube não negocia mais.' : `Paciência do clube: ${N.pac > 2 ? 'boa' : N.pac > 1 ? 'acabando' : 'no fim. Um pedido alto pode acabar com a conversa'}`}</p></div>
    <div class="acts"><button class="btn quiet" data-a="offer" data-v="${esc(o.id)}">Voltar</button><button class="btn main" data-a="negmanda" ${igual || N.fim ? 'disabled' : ''}>Enviar pedido</button></div>`;
};
const negP = o => ({ s: o.salary, b: o.bo.v, a: o.years, l: o.luvas, p: o.role }), pintaMesa = () => { const e = $('.veil:not(.sai) .neg'); if (e) { const y = e.parentNode.scrollTop; e.innerHTML = mesa(); e.parentNode.scrollTop = y; } };
act.negociar = id => { const o = safe(() => mod.Career.offers(S.C), [], 'offers').find(x => String(x.id) === String(id)); if (!o || !safe(() => (mod.Career.negocia(S.C, o.id), 1), 0, 'mesa')) return; S.neg = { id: o.id, p: negP(o) }; save(); sheet(`<div class="neg">${mesa()}</div>`); };
const negMuda = f => v => { const o = safe(() => mod.Career.offers(S.C), []).find(x => S.neg && String(x.id) === String(S.neg.id)); if (!o) return; f(S.neg.p, +v, o.neg); pintaMesa(); }, arred = v => { const q = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.max(0, Math.round(v / q) * q); };
act['neg-s'] = negMuda((p, d, N) => { const n = arred(p.s + d * N.s * .05); p.s = n === p.s ? p.s + d : n; }); act['neg-b'] = negMuda((p, d, N) => { p.b = arred(Math.max(0, p.b + d * N.b * .25)); }); act['neg-a'] = negMuda((p, d) => { p.a = Math.min(5, Math.max(1, p.a + d)); });
act['neg-l'] = negMuda((p, d, N) => { p.l = arred(Math.max(0, p.l + d * N.s)); }); act['neg-p'] = negMuda((p, d) => { p.p = Agente.PAP[Math.min(2, Math.max(0, Agente.PAP.indexOf(p.p) + d))]; });
act.negmanda = () => { const Q = S.neg; if (!Q) return; const r = safe(() => mod.Career.negocia(S.C, Q.id, Q.p), { msg: 'Não deu. Tente de novo.' }, 'negocia'); save(); if (r.fora) { S.neg = null; closeSheet(); hub(); } else if (r.ok) { S.neg = null; act.offer(Q.id); } else { const o = safe(() => mod.Career.offers(S.C), []).find(x => x.id === Q.id); if (o) Q.p = negP(o); pintaMesa(); } if (!r.contra) toast(esc(r.msg)); };
act.renovar = () => { const r = safe(() => mod.Career.pedeRenovar(S.C), { msg: 'O clube não atendeu.' }, 'renovar'); save(); if (r.id) { hub(); return act.offer(r.id); } toast(esc(r.msg)); };
act.lgn = v => { S.sub.num = v; hub(); }; act.lgp = v => { S.sub.pre = v; hub(); };
act.aposenta = () => ask('Encerrar a carreira?', 'Sua história vai para a galeria. Se sentir saudade, você pode voltar aos gramados pelo mesmo lugar.', 'Pendurar as chuteiras', () => {
  const C = S.C, r = Legado.resumo(C), antes = f => window.Marcas ? Marcas.despede(C, null, 3).then(f, f) : f(); antes(() => historia(() => { C.fim = { ano: C.season }; Legado.guarda(r); save(); hub(); fimCarreira(r); }, 'aposenta', { pas: { games: r.j, goals: r.g, assists: r.a }, novo: '' }));
});
const fimCarreira = r => sheet(`<div class="leg-fim"><h2 class="d1">${esc(r.nome)}</h2><p class="dim">${r.de} a ${r.ate}. ${esc(Legado.pl(r.clubes.length, 'clube', 'clubes'))}${r.caps ? `, ${Legado.pl(r.caps, 'jogo', 'jogos')} pela seleção` : ''}.</p><div class="cn">${[['Jogos', r.j], ['Gols', r.g], ['Assistências', r.a], ['Títulos', r.tit]].map(x => `<div><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div></div>
  <div class="acts"><button class="btn quiet" data-a="close">Voltar aos gramados</button>${window.TecnicoUI && TecnicoUI.ex ? '<button class="btn main" data-a="viratec">Virar treinador</button>' : ''}</div>`);
act.viratec = () => { const r = Legado.resumo(S.C), vai = () => { closeSheet(); TecnicoUI.ex(r); act.tecnico(); }; TecnicoUI.info() ? ask('Trocar a carreira de treinador?', `A carreira de ${esc(TecnicoUI.info().nome)} no modo treinador é apagada quando você assinar com o novo clube.`, 'Continuar', vai, true) : vai(); };
act.sn = v => { const r = safe(() => mod.Social.act(S.C, v), false, 'social.act'); if (r) hub(); save(); };
act.offer = id => {
  const o = safe(() => mod.Career.offers(S.C), [], 'offers').find(x => String(x.id) === String(id)); if (!o) return;
  const c = club(o.clubId), w = pick(o, ['wage', 'salary']);
  sheet(`<div style="display:flex;gap:1.600rem;align-items:center">${kitSVG(kitOf(c))}<div><h2 class="d2">${esc(c.name)}</h2><p class="cap">${esc([DIVN[c.division || o.division], place(c)].filter(Boolean).join(', '))}</p></div></div>
    <p class="quote">${esc(o.text || o.pitch || '')}</p><dl class="facts">${[['Tipo', { emprestimo: 'Empréstimo', renovacao: 'Renovação' }[o.type] || 'Transferência'], ['Salário', w ? money(w) + ' por mês' : null], ['Bônus', window.Agente ? Agente.txtBonus(o.bo, money) : null], ['Luvas', o.luvas ? money(o.luvas) : null], ['Duração', o.years ? o.years + (o.years > 1 ? ' temporadas' : ' temporada') : null], ['Papel previsto', o.roleText || o.role], ['Taxa ao clube', o.fee ? money(o.fee) : null], ['Camisa', o.num], ['Vale até', o.expires ? fmtDate(o.expires) : null]].filter(x => x[1]).map(x => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
    <div class="acts"><button class="btn quiet" data-a="close">Decidir depois</button><button class="btn" data-a="refuse" data-v="${esc(o.id)}">Recusar</button>${window.Agente && !(o.neg && o.neg.fim) ? `<button class="btn" data-a="negociar" data-v="${esc(o.id)}">Negociar</button>` : ''}<button class="btn main" data-a="accept" data-v="${esc(o.id)}">Assinar</button></div>`);
};
// a proposta aceita vira papel, com o nome escrito na hora
act.accept = id => {
  if (S.signing) return; const o = safe(() => mod.Career.offers(S.C), []).find(x => String(x.id) === String(id)); if (!o) return;
  const c = club(o.clubId); S.signing = true;
  sheet(`<div class="contract"><div style="display:flex;gap:1.6rem;align-items:center">${kitSVG(kitOf(c), o.num)}<div><h2 class="d1">${esc(c.name)}</h2><p class="cap">${esc([{ emprestimo: 'Empréstimo', renovacao: 'Renovação' }[o.type] || 'Transferência', o.years ? o.years + (o.years > 1 ? ' temporadas' : ' temporada') : '', money(pick(o, ['wage', 'salary'])) + ' por mês'].filter(Boolean).join(', '))}</p></div></div><div style="height:3rem"></div>${signLine(S.C.user.name)}</div>`, () => {});
  $('.sheet').classList.add('paper'); setTimeout(() => writeName(() => { S.signing = false; signed(id); }), 350);
};
// passagem pelo clube atual: jogos, gols e assistências somados de todas as temporadas nele
const passagem = C => (C.stats || []).reduce((a, s) => { if (s.clubId === C.clubId) { a.games += s.games || 0; a.goals += s.goals || 0; a.assists += s.assists || 0; } return a; }, { games: 0, goals: 0, assists: 0 });
const signed = id => {
  const C = S.C, o = safe(() => mod.Career.offers(C), []).find(x => String(x.id) === String(id)), p = passagem(C);
  if (!o || o.type === 'renovacao' || !safe(() => mod.Career.windowInfo(C).open, false, 'janela')) return signed2(id);
  if (p.games >= 10) { (C.exs = C.exs || {})[C.clubId] = Object.assign({ ate: C.season, visto: 0 }, p); if (C.hist) C.hist.adeus = null; }
  if (p.games < 10 || !window.Historia || settings().scenes === 'nenhuma') return signed2(id);
  return historia(() => { if (C.hist && C.exs[C.clubId]) C.exs[C.clubId].adeus = C.hist.adeus; signed2(id); }, 'despedida', { pas: p, novo: club(o.clubId).name });
};
const signed2 = id => { const o = safe(() => mod.Career.offers(S.C), []).find(x => String(x.id) === String(id)) || { id }; const r = safe(() => mod.Career.acceptOffer(S.C, o.id), {}, 'accept'); save(); closeSheet(); S.tab = 'home'; if (r && r.seasonEnd) return vEnd(r.seasonEnd); hub(); toast(esc((r && r.msg) || 'Contrato assinado com ' + club(S.C.clubId).name + '.')); };
act.refuse = id => { const o = safe(() => mod.Career.offers(S.C), []).find(x => String(x.id) === String(id)) || { id }; const r = safe(() => mod.Career.rejectOffer(S.C, o.id), {}, 'reject'); save(); closeSheet(); hub(); toast(esc((r && r.msg) || 'Proposta recusada.')); };

/* ---------- opções ---------- */
function tOpts() {
  const s = settings(), cams = (mod.CameraRig && mod.CameraRig.MODES) || [];
  const row = (t, d, c, lg) => `<div class="opt${lg ? ' lg' : ''}"><p class="t">${t}${d ? `<small>${d}</small>` : ''}</p>${c}</div>`;
  const cloud = G('Save') && Save.cloud;
  return `<div class="optlist scroll" data-k="opts">
    ${row('Menu ADM', 'testes: ver cenas, pular tempo, mudar de clube', '<button class="btn main" data-a="adm" data-v="hub">Abrir</button>')}
    ${S.C && !S.C.el26 && !S.C.modo ? row('Elencos', 'atualizar clubes de fora do Brasil', '<button class="btn" data-a="elencos">Atualizar</button>') : ''}
    ${row('Dificuldade', '', seg('set', DIFF.map((l, i) => ['difficulty:' + i, l]), 'difficulty:' + s.difficulty))}
    ${row('Tempo de partida', 'no relógio de verdade', stepper('minutes', s.matchMinutes + ' min', s.matchMinutes <= 4, s.matchMinutes >= 20))}
    ${row('Imagem', '', seg('set', [['quality:auto', 'Automática'], ['quality:baixa', 'Baixa'], ['quality:media', 'Média'], ['quality:alta', 'Alta'], ['quality:ultra', 'Ultra']], 'quality:' + s.quality))}
    ${cams.length ? row('Câmera', '', cams.length > 4 ? stepper('cam', esc((cams.find(c => c.id === s.camera) || cams[0]).label)) : seg('set', cams.map(c => ['camera:' + c.id, esc(c.label)]), 'camera:' + (s.camera || cams[0].id))) : ''}
    ${row('Clima', 'chuva em algumas partidas', seg('set', [['clima:auto', 'Automático'], ['clima:chuva', 'Chuva'], ['clima:seco', 'Seco']], 'clima:' + (['chuva', 'seco'].includes(s.clima) ? s.clima : 'auto')))}
    ${row('Cenas', 'um toque pula', seg('set', [['scenes:todas', 'Todas'], ['scenes:gols', 'Só gols'], ['scenes:nenhuma', 'Nenhuma']], 'scenes:' + (['gols', 'nenhuma'].includes(s.scenes) ? s.scenes : 'todas')))}
    ${row('Passe e chute ficam na', '', seg('set', [['side:esquerda', 'Esquerda'], ['side:direita', 'Direita']], 'side:' + s.side))}
    ${row('Radar', '', seg('set', [['radar:true', 'Mostrar'], ['radar:false', 'Esconder']], 'radar:' + s.radar))}
    ${row('Medidor de quadros', 'mostra se o jogo roda liso', seg('set', [['fps:true', 'Mostrar'], ['fps:false', 'Esconder']], 'fps:' + !!s.fps))}
    ${row('Tamanho dos botões', '', seg('set', [['buttons:normal', 'Normal'], ['buttons:grande', 'Grande']], 'buttons:' + s.buttons))}
    ${row('Som', '', seg('set', [['sound:true', 'Ligado'], ['sound:false', 'Desligado']], 'sound:' + s.sound))}
    ${row('Replay dos gols', '', seg('set', [['replay:true', 'Ligado'], ['replay:false', 'Desligado']], 'replay:' + s.replay))}
    ${row('Carreira', cloud === 'ok' ? 'Salva neste aparelho e na sua conta' : 'Salva neste aparelho', '<div style="display:flex;gap:.8rem"><button class="btn quiet" data-a="quit">Sair para a abertura</button><button class="btn danger" data-a="erase">Apagar carreira</button></div>', 1)}</div>`;
}
const setOpt = (k, v) => { S.C.settings = Object.assign(settings(), { [k]: v }); save(); hub(); };
act.set = v => { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1); setOpt(k, k === 'difficulty' ? +x : x === 'true' ? true : x === 'false' ? false : x); };
act.minutes = v => setOpt('matchMinutes', clamp(settings().matchMinutes + 2 * v, 4, 20));
act.cam = v => { const m = mod.CameraRig.MODES, i = Math.max(0, m.findIndex(c => c.id === settings().camera)); setOpt('camera', m[(i + +v + m.length) % m.length].id); };
act.quit = () => { S.saved = S.C; S.view = 'open'; vOpen(); };
act.erase = () => ask('Apagar carreira?', `Tudo de ${esc(S.C.user.name)} será perdido: números, prêmios e contratos. Não há como desfazer.`, 'Apagar', () => { const s = G('Save'); if (s) safe(() => s.clear(), 0, 'clear'); S.C = S.saved = null; S.view = 'open'; vOpen(); }, true);

/* ================= pré-jogo ================= */
act.pre = () => {
  const f = fx(safe(() => proxJogo(S.C), null, 'nextFixture')); if (!f) return;
  S.fix = f; S.spec = safe(() => mod.Career.matchSpec(S.C, f.raw), null, 'matchSpec'); vPre();
};
function vPre() {
  S.view = 'pre'; hero.pause();
  const f = S.fix, sel = selection(f), sp = S.spec || {}, canPlay = !!mod.Match && !!S.spec && sel.status !== 'fora' && !S.spec.userOut;
  const head = (id, T) => { const c = club(id), pos = tablePos(id); return `<div><p class="adv fit">${esc(c.name)}</p><p>${[pos ? pos + 'º lugar' : '', T && T.formation].filter(Boolean).join(', ')} ${formOf(myForm(id))}</p></div>`; };
  // os dois times no mesmo campo, cada um na sua metade, no desenho em que entram
  const side = (T, id, b) => { const sl = slotsOf(T && T.formation); return ((T && T.lineup) || []).map((r, i) => { const q = sl[i] || ['', .5, .5], x = 5 + q[1] * 50, y = 8 + q[2] * 82, k = (T && T.kit) || kitOf(club(id));
    return `<div class="spot ${isUser(r) ? 'me' : ''}" style="left:${b ? 100 - x : x}%;top:${b ? 98 - y : y}%">${kitSVG(q[0] === 'GK' ? (T && T.gkKit) || club(id).gkKit || k : k, r.num)}<span class="ell nm" style="display:block">${esc(short(r.name))}</span></div>`; }).join(''); };
  const v = sp.venue || {}, hc = club(f.h);
  const why = sel.status === 'fora' ? 'Hoje é da arquibancada.' : sel.status === 'banco' ? `Você entra lá pelos ${sel.subInMinute || 60} minutos.` : 'Você joga desde o apito inicial.';
  draw(`<section class="screen"><header class="mk-top"><button class="back" data-a="home" aria-label="Voltar">${I.back}</button>${emb(f.raw.comp, 'g')}<h1 class="d3">${esc(fullRound(f))}</h1><p class="ell" style="margin-left:auto">${esc([v.stadium || hc.stadium, fmtDay(f.date)].filter(Boolean).join(', '))}</p></header>
    <div class="pre"><div class="pre-c"><div class="pre-h">${head(f.h, sp.home)}${head(f.a, sp.away)}</div><div class="field">${FIELD}${side(sp.home, f.h)}${side(sp.away, f.a, true)}</div></div>
      <div class="brief"><h2 class="d1">${STATUS[sel.status]}</h2><p class="quote">“${esc(sel.reason)}”</p><p class="cap">${why}</p>
      <div class="acts">${sel.status !== 'fora' ? `<button class="btn main" data-a="play" ${canPlay ? '' : 'disabled'}>${sel.status === 'banco' ? 'Jogar quando entrar' : 'Jogar a partida'}</button><button class="btn" data-a="moments" ${canPlay ? '' : 'disabled'}>Melhores momentos</button>` : ''}<button class="btn ${sel.status === 'fora' ? 'main' : 'quiet'}" data-a="sim">Pular para o resultado</button></div></div></div></section>`, 'pre');
}
act.home = () => { S.tab = 'home'; hub(); };
/* primeira página do Diário da Bola (js/rival.js decide quando) */
const fotos = new Map();
async function jornal(c, next) {
  const k = club(c.cl), id = c.d + c.t, el = document.createElement('div'); el.className = 'jor'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Capa do jornal'); const S0 = c.p ? `${c.p[0]} a ${c.p[1]}` : '';
  el.innerHTML = `<article><header><span>${esc(fmtDate(c.d))}</span><b>Diário da Bola</b><span>Edição da manhã</span></header><h1 class="fit">${esc(c.t)}</h1><div class="jor-g"><figure><img alt="${esc(S.C.user.name)} em campo"></figure><section><p class="jor-l">${esc(c.s)}</p><p class="jor-p">${S0 ? `Placar final: <b>${S0}</b>.` : ''}</p><div class="jor-x">${'<i></i>'.repeat(9)}</div></section></div></article><button class="btn main">Continuar</button>`;
  hero.pause(); app().appendChild(el); const im = $('img', el), fim = () => { el.remove(); onEsc = null; next(); }; $('button', el).onclick = fim; onEsc = fim;
  const h1 = $('h1', el), lg = h1.scrollWidth, px = parseFloat(getComputedStyle(h1).fontSize); h1.style.fontSize = px * Math.min(1.25, h1.clientWidth / Math.max(1, (() => { const s = h1.style.cssText; h1.style.display = 'inline-block'; const w = h1.offsetWidth; h1.style.cssText = s; return Math.max(w, lg > h1.clientWidth ? lg : 0); })())) + 'px';
  try { let u = fotos.get(id); if (!u && window.Historia && Historia.foto && window.Players3D) { u = await Historia.foto({ ref: Object.assign({}, S.C.user, { num: c.num }), kit: kitOf(k), clube: k.name, humor: c.h, low: settings().quality === 'baixa' }); fotos.set(id, u); } if (u) { im.src = u; im.classList.add('ok'); } } catch (e) { errors.push('jornal ' + e.message); }
}
act.capa = i => { const c = (S.C.capas || [])[+i]; if (!c) return; closeSheet(); jornal(c, () => { hub(); act.cel('capas'); }); };
const semGols = C => !(C.stats || []).some(s => s.goals > 0);
// o primeiro gol da carreira é jogado, não simulado: se ele sairia agora, o jogo oferece os melhores momentos
const passaGol = r => { const R = r.players || [], u = R.find(p => p.id === 'user'), q = u && R.filter(p => p.team === u.team && p !== u && p.minutes > 60).sort((a, b) => b.shots - a.shots || b.rating - a.rating)[0]; if (!q) return r; for (const e of r.events) if (e.type === 'goal' && e.id === 'user') { e.id = q.id; e.name = q.name; if (e.assist === q.name) e.assist = null; e.text = `Gol de ${q.name}`; } q.goals += u.goals; q.shots = Math.max(q.shots, q.goals); q.sot = Math.max(q.sot, q.goals); u.rating = Math.max(5, Math.round((u.rating - u.goals) * 10) / 10); u.goals = 0; if (r.user) Object.assign(r.user, u); return r; };
act.sim = () => { const f = S.fix, r = safe(() => mod.Career.simulateMatch(S.C, f.raw, { fase: [f.h, f.a].map(faseDe), dif: settings().difficulty }), null, 'simulateMatch'); if (!r) return toast('A simulação falhou. Tente de novo.');
  if (!f.raw.sel && semGols(S.C) && r.user && r.user.goals > 0) return sheet(`<h2 class="d2">O primeiro gol pode sair hoje</h2><p>Seu jogador ainda não marcou como profissional. Esse gol é seu: jogue os lances e faça você mesmo.</p><div class="row"><button class="btn quiet" data-a="sim1">Simular sem o gol</button><button class="btn main" data-a="moments">Jogar os lances</button></div>`, 1), void (S.sim1 = r);
  finish(r); };
act.sim1 = () => { const r = S.sim1; S.sim1 = null; if (r) finish(passaGol(r)); };
let playing = false;
act.moments = () => act.play({ highlights: true });          // só os lances do usuário (js/moments.js)
act.play = async extra => {
  if (playing) return; if (window.Rival && S.fix && S.fix.raw && S.C.hist && S.C.hist.rival !== S.C.season && settings().scenes !== 'nenhuma' && safe(() => Rival.enfrenta(S.C, S.fix.raw), false, 'rival')) { S.C.hist.rival = S.C.season; if (!S.C.apps) S.C.hist.estreia = 1; return historia(() => act.play(extra), 'rival'); }
  const ex = exDeHoje(); if (ex && !ex.visto && window.Historia && settings().scenes !== 'nenhuma') { ex.visto = 1; S.C.hist.lei = null; return historia(() => { ex.op = S.C.hist.lei; ex.fx = S.fix.raw.id; act.play(extra); }, 'lei', { pas: ex, exNome: club(ex.id).name, exKit: kitOf(club(ex.id)) }); }
  if (window.Historia && S.C.hist && S.C.apps && S.fix && S.fix.raw && !S.C.user.injury && /^Final\b/i.test(S.fix.raw.label || '') && !(S.C.hist.vesperas || []).includes(S.fix.raw.competition) && settings().scenes !== 'nenhuma') { (S.C.hist.vesperas = S.C.hist.vesperas || []).push(S.fix.raw.competition); return historia(() => act.play(extra), 'vespera'); }
  if (window.Historia && S.C && !S.C.apps && S.C.hist && !S.C.hist.estreia && settings().scenes !== 'nenhuma' && !(S.fix && S.fix.raw && S.fix.raw.sel)) { S.C.hist.estreia = 1; return historia(() => act.play(extra), 'estreia'); } playing = true;
  const f = S.fix, cA = club(f.h), cB = club(f.a), args = Object.assign({}, S.spec, { fase: [f.h, f.a].map(faseDe), classico: !!(cA.city && cA.city === cB.city), semFesta: !!(ex && ex.fx === f.raw.id && ex.op === 'respeito'), primeiro: semGols(S.C) && !f.raw.sel, settings: settings(), highlights: !!(extra && extra.highlights) }, window.Marcas ? Marcas.naPartida(S.C) : null);
  await cortina(() => { hero.drop(); app().classList.add('off'); inMatch = true; layout(); });
  let out = null, err = null;
  try { out = await mod.Match.start(args); } catch (e) { err = e; errors.push('match ' + (e && e.message)); if (window.console) console.error(e); }
  playing = false; inMatch = false; app().classList.remove('off'); app().dataset.view = ''; layout();
  if (err) { vPre(); return toast(`A partida não abriu. Tente de novo ou pule para o resultado. <small>Erro: ${esc(String(err.message || err).slice(0, 90))}</small>`); }
  if (!out || out.aborted || !out.result) return vPre();
  finish(out.result);
};
// adversário de hoje em que o jogador já fez história (10 jogos ou mais)
function exDeHoje() { const C = S.C, r = S.fix && S.fix.raw; if (!C || !C.hist || !C.exs || !r || r.sel || C.user.injury) return null; const id = r.home === C.clubId ? r.away : r.home, e = C.exs[id]; return e && id !== C.clubId ? Object.assign(e, { id }) : null; }
// consequência da escolha feita na cena "Lei do ex"
function leiDoEx(f, w) {
  const C = S.C, id = f.raw.home === C.clubId ? f.raw.away : f.raw.home, e = C.exs && C.exs[id]; if (!e || !e.op || e.fx !== f.raw.id) return; const n = club(id).name, u = C.user.name, g = w && w.goals || 0, som = (k, v) => { C.rel[k] = Math.max(0, Math.min(100, C.rel[k] + v)); };
  const nota = (t, x) => C.news.unshift({ date: C.date, type: 'jogador', title: t, text: x }); const op = e.op; e.op = null; if (!w || w.minutes === 0) return;
  if (g && op === 'respeito') { som('fans', 1); som('coach', 2); nota(`${u} marca e não comemora`, `Pediu calma com as mãos. A torcida do ${n} aplaudiu de pé.`); }
  else if (g) { som('fans', 6); nota(`Lei do ex: ${u} marca contra o ${n}`, 'E comemorou como se fosse final. Do outro lado, vaias até o fim.'); }
  else if (op === 'festa') { som('fans', -2); nota(`${u} prometeu, mas passou em branco`, `A torcida do ${n} cantou o nome dele no apito final. De deboche.`); }
  else nota(`${u} reencontra o ${n}`, 'Abraços no túnel, jogo duro em campo.');
}
const mineFx = x => isMe(x.h) || isMe(x.a);
function finish(result) {
  const f = S.fix, seca0 = S.C.seca || 0, fora0 = !!S.C.user.injury || S.C.user.suspended > 0, before = Object.assign({}, S.C.rel), nAw = (S.C.awards || []).length, ovr = S.C.user.ovr, div = divOf();
  const rep = safe(() => mod.Career.applyResult(S.C, f.raw, result), {}, 'applyResult');
  if (mod.Social && mod.Social.sync) safe(() => mod.Social.sync(S.C), 0, 'social.sync');
  if (window.Celular) safe(() => { const w = result.user || {}, my = isMeSide(f), g = result.score || [0, 0]; Celular.evento(S.C, 'jogo', { rating: rep.rating, gols: w.goals || 0, dif: (g[0] - g[1]) * (my ? -1 : 1), lesao: rep.injury, propostas: (rep.offers || []).length, assist: w.assists || 0, vermelho: !!w.red, casa: !my, placar: g, op: club(my ? f.h : f.a).name, fora: rep.rating == null && fora0, sel: !!f.raw.sel, seca0 }); }, 0, 'celular');
  safe(() => leiDoEx(f, result.user), 0, 'lei'); if (window.Cabelo) safe(() => Cabelo.passa(S.C), 0, 'cabelo');
  let capa = null; if (window.Rival && !f.raw.sel) safe(() => {
    const w = result.user, my = isMeSide(f), g = result.score || [0, 0], C = S.C, tot = (C.stats || []).reduce((a, s) => a + s.goals, 0), T = (C.awards || []).slice(nAw).find(a => /^Campe/i.test(a.title || '')), jogou = w && (w.minutes == null || w.minutes > 0);
    Rival.depois(C, f.raw, result); capa = Rival.capa(C, { gols: jogou ? w.goals || 0 : 0, nota: jogou ? rep.rating : null, vermelho: jogou && w.red, dif: (g[0] - g[1]) * (my ? -1 : 1), placar: g, op: club(my ? f.h : f.a).name, titulo: T ? T.detail || T.text || T.title : rep.title || '', primeiro: jogou && w.goals > 0 && tot === w.goals });
  }, 0, 'rival');
  if (window.Marcas) safe(() => Marcas.depois(S.C, f.raw, result, { titulo: !!capa && !!(S.C.awards || []).slice(nAw).find(a => /^Campe/i.test(a.title || '')), classico: !!(club(f.h).city && club(f.h).city === club(f.a).city) }), 0, 'marcas');
  S.post = { capa, f, result, rep, before, ovr, div, round: rep.seasonEnd ? [] : safe(() => mod.Career.roundGames(S.C, f.raw.comp, f.round), [], 'roundGames').map(fx).sort((x, y) => (mineFx(y) ? 1 : 0) - (mineFx(x) ? 1 : 0)) };
  save(); vPost();
}

/* ================= pós-jogo ================= */
function vPost() {
  S.view = 'post'; hero.pause();
  const { f, result: R, rep, round } = S.post, h = club(f.h), a = club(f.a), my = isMeSide(f), u = R.user || (R.players || []).find(p => p.id === S.C.user.id);
  const played = u && (u.minutes == null || u.minutes > 0), rating = played ? pick(rep, ['rating'], u.rating) : null;
  const goals = t => (R.events || []).filter(e => e.type === 'goal' && e.team === t).map(e => `${esc(short(e.name))} ${e.minute}'`).join(', ');
  const best = (R.players || []).filter(p => p.rating).sort((x, y) => y.rating - x.rating)[0];
  const verdict = rating == null ? 'Você não entrou em campo' : rating >= 8.5 ? 'Acabou com o jogo' : rating >= 7.5 ? 'Jogou muito' : rating >= 6.5 ? 'Fez o seu papel' : rating >= 5.5 ? 'Sumiu do jogo' : 'Dia para esquecer';
  const rd = rep.relDelta || {}, gains = Object.entries(rep.attrGains || {}).filter(e => ATTRN[e[0]] && Math.abs(e[1]) >= .05), objs = rep.objectives || [], news = rep.news || [];
  const notes = [...(rep.chapters || []).map(c => ['good', `Capítulo completo: ${c.name}. +${c.xp} XP${c.boots ? ' e chuteira nova em Aparência' : ''}`]), ...(rep.achievements || []).map(a => ['good', `Conquista: ${a.name}, nível ${a.tier}. +${a.xp} XP`]), rep.injury && ['bad', 'Lesão: ' + rep.injury.name + (rep.injury.until ? ', volta em ' + fmtDate(rep.injury.until) : '')], rep.suspension && ['bad', rep.suspension], rep.calledUp && ['good', typeof rep.calledUp === 'string' ? rep.calledUp : rep.calledUp.jogar === 0 ? '' : `Convocado: ${rep.calledUp.team}. O jogo já está no Início`], (rep.offers || []).length && ['good', rep.offers.length > 1 ? rep.offers.length + ' clubes fizeram proposta' : 'Proposta: ' + rep.offers[0].name]].filter(Boolean);
  const nums = played ? [['Minutos', u.minutes], ['Gols', u.goals], ['Assistências', u.assists], ['Chutes no gol', u.sot != null ? u.sot + ' de ' + u.shots : null], ['Passes certos', u.passOk != null ? u.passOk + ' de ' + u.passes : null], ['Dribles', u.dribbles], ['Desarmes', u.tackles], ['Interceptações e cortes', u.intercepts != null ? u.intercepts + (u.cuts || 0) : null], ['Passes decisivos', u.key]].filter(x => x[1] != null) : [];
  // o que pesou na nota para a posição (Rating.whyList)
  const why = played && Array.isArray(u.why) ? u.why : [];
  const whyBox = why.length ? `<h3 class="d3">Por que essa nota</h3><ul class="why">${why.slice(0, 6).map(w => `<li class="${w.delta > 0 ? 'up' : 'dn'}"><b>${plus(w.delta)}</b><span>${esc(w.text)}${w.n > 1 ? ` <em>${w.n} vezes</em>` : ''}</span></li>`).join('')}</ul>` : '';
  const gd = (R.score[0] - R.score[1]) * (my ? -1 : 1), won = gd > 0 || (!gd && rep.shootout && (rep.shootout[0] > rep.shootout[1]) !== !!my), oc = won ? 'V' : gd < 0 || rep.shootout ? 'D' : 'E';
  const motm = rep.motm || (best && best.id === S.C.user.id);
  const wins = [S.C.user.ovr !== S.post.ovr ? `<div class="win"><b>${cnt(S.C.user.ovr, 'post-ovr')}</b>geral, era ${S.post.ovr}</div>` : '', ...gains.map(([k, v]) => `<div class="win"><b>${plus(v)}</b>${ATTRN[k]}</div>`), rep.money ? `<div class="win"><b>${money(rep.money).replace(/^R\$ /, '')}</b>reais na conta</div>` : ''].filter(Boolean).map((x, i) => x.replace('class="win', `style="animation-delay:${.35 + i * .12}s" class="win`)).join('');
  draw(`<section class="screen">${won ? confetti([kitOf(club(S.C.clubId)).shirt, kitOf(club(S.C.clubId)).shirt2, '#ffd21f', '#f4f7ee']) : ''}<header class="mscore ${oc}${rep.shootout ? ' pen' : ''}"><div><p class="tm fit">${esc(h.name)}</p><p class="cap ell">${goals(0)}</p></div><span class="s">${R.score[0]}${TX}${R.score[1]}${rep.shootout ? `<small>${rep.shootout[0]} a ${rep.shootout[1]} nos pênaltis</small>` : ''}</span><div><p class="tm fit">${esc(a.name)}</p><p class="cap ell">${goals(1)}</p></div></header>
    <div class="post"><div><div class="rate-row"><p class="rate ${rating == null ? '' : rating >= 7.5 ? 'hi' : ''}">${rating == null ? '–' : cnt(rating, 'rate', 1)}</p><div><h2 class="d2">${verdict}</h2><p>${motm ? 'Você foi o craque do jogo' : best ? 'Craque do jogo: ' + esc(best.name) + ', ' + rat(best.rating) : ''}</p></div></div>
        <div class="scroll" style="flex:1">${nums.length ? `<dl class="facts">${nums.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>` : '<p class="dim">Sem minutos, sem nota. Treine forte para voltar à lista.</p>'}${whyBox}</div></div>
      <div><div class="scroll" style="flex:1">${notes.length ? `<ul style="margin-bottom:1rem">${notes.map(n => `<li class="d3 ${n[0]}" style="margin:0 0 .4rem">${esc(n[1])}</li>`).join('')}</ul>` : ''}${wins ? `<div class="wins">${wins}</div>` : ''}
        <ul>${REL.map(([k, l]) => { const d = rd[k] != null ? rd[k] : S.C.rel[k] - S.post.before[k]; return `<li class="delta"><span>${l}</span><span class="num">${cnt(S.C.rel[k], 'p-' + k)}</span><span class="ch ${d > .49 ? 'good' : d < -.49 ? 'bad' : 'dim'}">${Math.abs(d) < .5 ? '' : plus(Math.round(d))}</span></li>`; }).join('')}</ul>
        ${objs.length ? `<h3 class="d3">Cobrança do dia</h3><ul>${objs.map(o => `<li class="obj"><span>${esc(o.text)}</span><b class="${o.done ? 'good' : 'bad'}">${o.done ? 'Feito' : 'Não deu'}</b></li>`).join('')}</ul>` : ''}${news.length ? `<h3 class="d3">Saiu na imprensa</h3>${news.slice(0, 3).map(n => `<p style="margin-top:.4rem">${esc(n.title || n.text || n)}</p>`).join('')}` : ''}</div></div>
      <div><h3 class="d3 ell">${esc(fullRound(f))}</h3><ul class="res scroll" style="flex:1">${round.map(x => `<li class="${isMe(x.h) || isMe(x.a) || x.raw === f.raw ? 'me' : ''}"><span class="ell">${esc(club(x.h).name)}</span><b>${x.score ? x.score[0] + TX + x.score[1] : '–'}</b><span class="ell">${esc(club(x.a).name)}</span></li>`).join('')}</ul>
        <button class="btn main" style="flex:none;margin-top:1rem" data-a="post-next">Continuar</button></div></div></section>`, 'post');
}
// quanto falta para o atributo mais perto de subir
const maisPerto = u => clamp(Math.max(0, ...ATTR.map(a => (u.prog || {})[a[0]] || 0)), 0, 1);
const confetti = cs => `<div class="confetti" aria-hidden="true">${Array.from({ length: 46 }, () => { const r = Math.random; return `<i style="--x:${(r() * 100).toFixed(1)}%;--dx:${((r() - .5) * 16).toFixed(1)}rem;--r:${Math.round(r() * 1400 - 700)}deg;--t:${(2.2 + r() * 2).toFixed(2)}s;--d:${(.2 + r() * 1.1).toFixed(2)}s;--c:${esc(cs[Math.floor(r() * cs.length)] || '#ffd21f')}"></i>`; }).join('')}</div>`;
const isMeSide = f => (isMe(f.h) ? 0 : 1);
act['post-next'] = () => { const cp = S.post && S.post.capa; if (cp) { S.post.capa = null; return jornal(cp, act['post-next']); } const e = S.post.rep.seasonEnd; if (e) { if (pressTalks().length && window.Interview) { interview(() => vEnd(e)); return; } return vEnd(e); } S.tab = 'home'; const seg = () => historia(hub); if (pressTalks().length && window.Interview) { interview(seg); return; } seg(); };

/* ================= fim de temporada ================= */
function vEnd(e) {
  S.view = 'end'; hero.pause();
  const c = club(e.clubId || S.C.clubId), st = e.stats || {}, aw = e.awards || [], nm = id => (id ? club(id).name : ''), names = l => (l || []).map(nm).join(', ');
  const title = e.champion ? 'Campeão!' : e.promoted ? 'Acesso conquistado' : e.relegated ? 'Rebaixado' : (e.label || 'Fim de temporada').replace(/^Chegou:\s*/, x => (/quadrangular|playoff/.test(e.label) ? 'Parou no ' : /oitavas|quartas/.test(e.label) ? 'Parou nas ' : 'Parou na '));
  const text = [e.champion || e.promoted || e.relegated ? e.label && !/campe/i.test(e.label) ? e.label + ' na ' + (DIVN[e.division] || 'temporada') + '.' : '' : '', S.C.clubId !== c.id ? `Você volta ao ${club(S.C.clubId).name} e joga a ${DIVN[e.newDivision]} em ${e.season + 1}.` : e.newDivision && e.newDivision !== e.division ? `O clube joga a ${DIVN[e.newDivision]} em ${e.season + 1}.` : `Mais um ano de ${DIVN[e.division] || 'futebol'} pela frente.`].filter(Boolean).join(' ');
  const facts = [['Jogos', st.games], ['Gols', st.goals], ['Assistências', st.assists], ['Nota média', st.games ? rat(st.avg) : null], ['Geral', e.ovrFrom != null ? (e.ovrFrom === e.ovrTo ? e.ovrTo : e.ovrFrom + ' para ' + e.ovrTo) : null], ['Artilheiro', e.topScorer ? e.topScorer.name + ', ' + e.topScorer.goals : null]].filter(x => x[1] != null);
  const D = Object.keys(DIVN).filter(d => (e.up && e.up[d] && e.up[d].length) || (e.down && e.down[d] && e.down[d].length));
  draw(`<section class="screen liso end${e.champion || e.promoted ? ' ok' : ''}">${e.champion || e.promoted ? confetti([kitOf(c).shirt, kitOf(c).shirt2, '#ffd21f', '#f4f7ee']) : ''}<div class="end-in"><div><p class="d3">${esc(c.name)}, temporada ${esc(e.season)}</p><h1 class="d1 fit">${esc(title)}</h1><p class="quote" style="font-size:1.6rem">${esc(text)}</p>
      <ul class="rows scroll" style="margin-top:1rem">${aw.map(a => `<li style="border:0;min-height:3.4rem"><b>${esc(a.title || a.name || a)}</b><span class="dim">${esc(a.detail || '')}</span></li>`).join('')}${(e.objectives || []).map(o => `<li style="border:0;min-height:2.8rem"><span class="${o.done ? 'gold' : 'dim'}" style="width:6rem;font-weight:750">${o.done ? 'Cumprido' : 'Faltou'}</span><span>${esc(o.text)}</span></li>`).join('')}</ul>
      <div style="margin-top:auto;padding-top:1rem"><button class="btn main" data-a="end-ok">Começar ${e.season + 1}</button></div></div>
    <div class="scroll"><dl class="facts">${facts.map(x => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
      ${e.champions ? `<h2 class="d3" style="margin-top:1.4rem">Campeões</h2><dl class="facts">${[['A', 'Série A'], ['B', 'Série B'], ['C', 'Série C'], ['D', 'Série D'], ['CUP', 'Copa do Brasil'], ['SBR', 'Supercopa do Brasil'], ['LIB', 'Libertadores'], ['SUL', 'Sul-Americana'], ['ING', 'Premier League'], ['ESP', 'La Liga'], ['ITA', 'Serie A da Itália'], ['GER', 'Bundesliga'], ['FRA', 'Ligue 1'], ['POR', 'Liga Portugal'], ['NED', 'Eredivisie'], ['ARG', 'Liga Argentina'], ['UEL', 'Europa League'], ['UECL', 'Conference League'], ['UCL', 'Liga dos Campeões'], ['UF', 'Estadual']].concat(Object.keys(Career.COPAS).map(k => [k, Career.COPAS[k][0]])).filter(x => e.champions[x[0]]).map(x => `<div style="min-height:2.8rem"><dt>${x[1]}</dt><dd>${esc(nm(e.champions[x[0]]))}</dd></div>`).join('')}</dl>` : ''}
      ${D.map(d => `<h2 class="d3" style="margin-top:1.4rem">${DIVN[d]}</h2>${e.up[d] && e.up[d].length ? `<p><span class="dim">Sobem</span> ${esc(names(e.up[d]))}</p>` : ''}${e.down[d] && e.down[d].length ? `<p><span class="dim">Caem</span> ${esc(names(e.down[d]))}</p>` : ''}`).join('')}</div></div></section>`, 'end');
}
act['end-ok'] = () => { S.tab = 'home'; S.sub = {}; historia(hub); };

/* ================= entrada: toque, clique, teclado ================= */
function fire(el) { const fn = act[el.dataset.a]; if (fn && !el.disabled) fn(el.dataset.v, el); }
function rectOf(el) { const r = el.getBoundingClientRect(); const c = STAGE.toLocal(r.left + r.width / 2, r.top + r.height / 2); return { x: c.x, y: c.y, w: STAGE.rot ? r.height : r.width, h: STAGE.rot ? r.width : r.height }; }
function moveFocus(dx, dy) {
  const root = $('.veil') || app(), els = $$('button:not(:disabled), input', root).filter(e => e.offsetParent), cur = document.activeElement;
  if (!els.includes(cur)) { (($('.btn.main', root)) || els[0] || { focus() {} }).focus(); return; }
  const a = rectOf(cur); let best = null, bs = 1e9;
  for (const e of els) { if (e === cur) continue; const b = rectOf(e), ox = b.x - a.x, oy = b.y - a.y;
    const main = dx ? ox * dx : oy * dy, off = dx ? Math.max(0, Math.abs(oy) - (a.h + b.h) / 2) : Math.max(0, Math.abs(ox) - (a.w + b.w) / 2), mis = dx ? Math.abs(oy) : Math.abs(ox);
    if (main < 4) continue; const s = main + off * 4 + mis * .3; if (s < bs) { bs = s; best = e; } }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
function bind() {
  document.addEventListener('click', e => { if (inMatch) return; const b = e.target.closest('[data-a]'); if (b) { fire(b); return; } if (e.target.closest('.vfield')) { nearPos(e.clientX, e.clientY); return; } if (e.target.classList && e.target.classList.contains('veil') && onEsc) onEsc(); });
  document.addEventListener('pointerdown', () => { kb = false; app().classList.remove('kb'); }, true);
  document.addEventListener('keydown', e => {
    if (inMatch) return;
    const inInput = e.target.tagName === 'INPUT'; const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (D && !(inInput && D[0])) { kb = true; app().classList.add('kb'); e.preventDefault(); moveFocus(D[0], D[1]); return; }
    if (e.key === 'Tab') { kb = true; app().classList.add('kb'); }
    if (inInput) return;
    if (e.key === 'Escape') { if (onEsc && $('.veil')) onEsc(); else { const b = $('.back', app()); if (b) fire(b); } }
    if (S.view === 'hub' && !$('.veil') && (e.key === 'q' || e.key === 'e')) { const i = TABS.findIndex(t => t[0] === S.tab); act.tab(TABS[(i + (e.key === 'e' ? 1 : TABS.length - 1)) % TABS.length][0]); }
  });
  window.addEventListener('resize', () => { layout(); fitNames(); scrollHints(); });
  document.addEventListener('focusout', () => setTimeout(layout, 250));
  // erro dentro do laço da prévia 3D: troca pela camisa desenhada, sem deixar o espaço vazio
  window.addEventListener('error', e => {
    if (inMatch || !hero.pv || !/players3d/.test(e.filename || '')) return;
    errors.push('preview ' + e.message); const w = hero.want; hero.drop(); hero.state = 'fail';
    if ($('.hero3d', app())) hero.mount(w.ref, w.kit);
  });
  document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
}

async function boot() {
  layout(); pintura(); bind();
  const msg = document.getElementById('boot-msg');
  if (!mod.Career) { if (msg) msg.textContent = 'Um arquivo do jogo não carregou. Recarregue a página.'; return; }
  const sv = G('Save');
  if (sv) {
    if (msg) msg.textContent = 'Procurando sua carreira';
    try { S.saved = await sv.load(); } catch (e) { errors.push('load ' + e.message); }
    sv.onRemoteNewer = C => { C = safe(() => mod.Career.migrate(C), null, 'migrate'); if (!C) return; S.saved = C; if (S.view === 'open') vOpen(); else if (S.view === 'hub') ask('Carreira mais recente encontrada', `Sua conta tem ${esc(C.user.name)} em ${fmtDate(C.date)} de ${esc(C.season)}, mais novo do que este aparelho.`, 'Usar a mais recente', () => { S.C = upgrade(C); S.tab = 'home'; hub(); }); };
  }
  if (sv && sv.busca) { const pega = k => Promise.race([sv.busca(k), new Promise(r => setTimeout(() => r(null), 2500))]).catch(() => null), [ed, cp, tk] = await Promise.all([pega('editar'), pega('copa'), pega('tecnico'), ...(window.Editar && Editar.LG || []).map(k => pega('logo-' + k).then(d => Editar.poeLogo(k, d)))]); if (ed && window.Editar) Editar.poe(ed); const c = cp || sv.local('copa'); if (c && c.user && c.comps && c.comps.CDM) K.C = c; if (window.TecnicoUI) safe(() => { const l = sv.local('tecnico'); TecnicoUI.carrega(tk && tk.tec && (!l || !l.tec || (tk.tec.at || 0) >= (l.tec.at || 0)) ? tk : l); }, 0, 'tecnico'); }
  S.saved = S.saved && safe(() => (mod.Career.migrate ? mod.Career.migrate(S.saved) : S.saved), null, 'migrate');
  if (S.saved && !(S.saved.user && S.saved.clubId)) S.saved = null;
  if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('850 20px Anybody'), document.fonts.load('40px "Sedgwick Ave Display"'), document.fonts.load('40px "Mrs Saint Delafield"')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  vOpen();
}

const emPartida = async fn => { await cortina(() => { hero.drop(); app().classList.add('off'); inMatch = true; layout(); }); try { return await fn(); } finally { inMatch = false; app().classList.remove('off'); app().dataset.view = ''; layout(); } };      // usado pelo Menu ADM (js/adm.js)
window.__dbg = { ui: { esc, safe, club, kitOf, kitSVG, draw, sheet, ask, toast, seg, stepper, I, save, hub, hero, historia, settings, stage, proxJogo, money, scrollHints, emPartida }, S, act, hub, errors, hero, STAGE, vPre, vPost, vEnd, get C() { return S.C; }, mod };
return { boot, layout };
})();
App.boot();
