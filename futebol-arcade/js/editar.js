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
return { de, jogador, clube, limpaJ, limpaC, clubes, poe, clubeDe: id => D.c[id], total: () => Object.keys(D.p).length + Object.keys(D.c).length };
})();
if (typeof window !== 'undefined') window.Editar = Editar;
