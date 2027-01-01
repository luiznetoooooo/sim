/* Modo Editar: mudanças do usuário em jogadores e clubes reais. Valem em todos os modos e ficam fora da carreira.
 * de(nome original) -> {nome, ovr, app} | undefined ; clubes(by) aplica nome, sigla e uniforme na base ; tudo guardado por Save.extra('editar') */
const Editar = (() => {
'use strict';
const KEY = 'editar'; let D = { p: {}, c: {}, at: 0 }, base = null; const orig = {};
const vazio = o => !o || !Object.keys(o).length;
const guarda = () => { D.at = Date.now(); if (window.Save && Save.extra) Save.extra(KEY, D); };
function poe(d) { if (d && d.p && d.c && (d.at || 0) >= (D.at || 0)) { D = d; if (base) { for (const id in orig) volta(id); clubes(base); } } }
if (window.Save && Save.local) poe(Save.local(KEY));
const volta = id => { const k = base[id]; if (k && orig[id]) { const o = JSON.parse(orig[id]); k.name = o.name; k.short = o.short; k.kits = o.kits; } };
function aplica(id) {
  const k = base && base[id], e = D.c[id]; if (!k) return; if (!orig[id]) orig[id] = JSON.stringify({ name: k.name, short: k.short, kits: k.kits }); volta(id); if (vazio(e)) return;
  if (e.nome) k.name = e.nome; if (e.sigla) k.short = e.sigla; const t = k.kits[0]; for (const q of ['shirt', 'shirt2', 'pattern', 'shorts', 'socks', 'num']) if (e[q]) t[q] = e[q];
}
function clubes(by) { base = by; for (const id in D.c) aplica(id); }
const de = n => D.p[n];
function jogador(n, patch) { const o = D.p[n] = Object.assign({}, D.p[n], patch); if (patch.app) o.app = Object.assign({}, patch.app); guarda(); }
function clube(id, patch) { D.c[id] = Object.assign({}, D.c[id], patch); aplica(id); guarda(); }
const limpaJ = n => { delete D.p[n]; guarda(); }, limpaC = id => { delete D.c[id]; aplica(id); guarda(); };
/* Logos das competições: imagem escolhida na galeria, reduzida e guardada só para quem escolheu (aparelho e conta), uma por campeonato. */
const LG = ['A', 'B', 'C', 'D', 'CUP', 'EST', 'LIB', 'SUL', 'ING', 'ING2', 'ESP', 'ESP2', 'ITA', 'ITA2', 'GER', 'GER2', 'FRA', 'FRA2', 'POR', 'POR2', 'NED', 'NED2', 'ARG', 'ARG2', 'UCL', 'UEL', 'UECL', 'SEL', 'CDM', 'CIN', 'CES', 'CIT', 'CAL', 'CFR', 'CPT', 'CHO', 'CAR', 'SBR', 'REC', 'SUE', 'SIN', 'SES', 'SIT', 'SAL', 'SFR', 'SPT', 'SHO', 'SAR'], ims = {};
const poeLogo = (k, d) => { if (d && LG.includes(k) && (d.at || 0) >= ((ims[k] || {}).at || 0)) ims[k] = d; };
if (window.Save && Save.local) for (const k of LG) poeLogo(k, Save.local('logo-' + k));
const logo = k => { const d = ims[k === 'UF' ? 'EST' : k]; return d && /^data:image\/(png|webp|jpeg);base64,[\w+/=]+$/.test(d.s) ? d.s : ''; };
const gravaLogo = (k, s) => { ims[k] = { s, at: Date.now() }; if (window.Save && Save.extra) Save.extra('logo-' + k, ims[k]); };
async function leLogo(k, arq) {
  const u = URL.createObjectURL(arq), im = new Image(); try { await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('imagem')); im.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 500); }
  const w = im.naturalWidth || 256, h = im.naturalHeight || 256, q = Math.min(1, 512 / Math.max(w, h)), a = document.createElement('canvas'), W = a.width = Math.max(1, Math.round(w * q)), H = a.height = Math.max(1, Math.round(h * q)), x = a.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
  // fundo liso nos quatro cantos: apaga só o que está ligado à borda; depois corta a sobra
  const I = x.getImageData(0, 0, W, H), D = I.data, at = (i, j) => (j * W + i) * 4, c = [at(0, 0), at(W - 1, 0), at(0, H - 1), at(W - 1, H - 1)], perto = (p, q2, t) => Math.abs(D[p] - q2[0]) + Math.abs(D[p + 1] - q2[1]) + Math.abs(D[p + 2] - q2[2]) < t, c0 = [D[c[0]], D[c[0] + 1], D[c[0] + 2]];
  if (c.every(p => D[p + 3] > 240 && perto(p, c0, 36))) { const v = new Uint8Array(W * H), F = []; const poeP = (i, j) => { if (i < 0 || j < 0 || i >= W || j >= H) return; const n = j * W + i; if (!v[n] && perto(n * 4, c0, 60)) { v[n] = 1; F.push(n); } }; for (let i = 0; i < W; i++) { poeP(i, 0); poeP(i, H - 1); } for (let j = 0; j < H; j++) { poeP(0, j); poeP(W - 1, j); } while (F.length) { const n = F.pop(), i = n % W, j = (n - i) / W; D[n * 4 + 3] = 0; poeP(i - 1, j); poeP(i + 1, j); poeP(i, j - 1); poeP(i, j + 1); } }
  let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (D[at(i, j) + 3] > 12) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  if (x1 < 0) throw new Error('vazia'); x.putImageData(I, 0, 0); const w2 = x1 - x0 + 1, h2 = y1 - y0 + 1, z = Math.min(1, 176 / Math.max(w2, h2)), b = document.createElement('canvas'); b.width = Math.max(1, Math.round(w2 * z)); b.height = Math.max(1, Math.round(h2 * z)); const y = b.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(a, x0, y0, w2, h2, 0, 0, b.width, b.height);
  gravaLogo(k, b.toDataURL('image/png'));
}
return { LG, logo, leLogo, poeLogo, tiraLogo: k => gravaLogo(k, ''), de, jogador, clube, limpaJ, limpaC, clubes, poe, clubeDe: id => D.c[id], total: () => Object.keys(D.p).length + Object.keys(D.c).length };
})();
if (typeof window !== 'undefined') window.Editar = Editar;
