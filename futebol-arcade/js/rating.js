/* Rating: tabela única de nota por posição. Usada pelo motor (partida jogada e Melhores momentos) e pela simulação da carreira.
 *
 * nota = 6 + soma(valor do lance x peso da posição) x ganho + ajuste da posição (por 90 min)
 * O ajuste e o ganho (CAL) são medidos por simulação e deixam a média e a dispersão parecidas entre as posições.
 *
 * API: group(pos) ; value(pos, key) ; keyOf(texto) ; cal(modo, pos) -> {off, gain} ; soft(nota, delta) ; note(why, key, delta, n)
 *      fromStats(pos, s, ctx) -> {rating, why} ; whyList(why, max) -> [{key, text, n, delta}] ; focus(pos) -> [texto, ...] */
var Rating = (() => {
'use strict';
const G = { GK: 'GK', CB: 'CB', LB: 'FB', RB: 'FB', CDM: 'DM', CM: 'CM', CAM: 'AM', LM: 'WG', RM: 'WG', LW: 'WG', RW: 'WG', ST: 'ST' };
const COL = ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'WG', 'ST'];
// lance: [valor base, texto no singular, texto no plural, pesos GK CB FB DM CM AM WG ST]
const T = {
  goal:      [1.15, 'Gol', 'Gols',                               1.2, 1.05, 1.1, 1.1, 1.05, 1, 1, 1],
  assist:    [.75, 'Assistência', 'Assistências',                1.2, 1, 1.15, 1.1, 1.15, 1.2, 1.15, .95],
  key:       [.2, 'Passe decisivo', 'Passes decisivos',          1, .9, 1.4, 1.2, 1.5, 1.7, 1.6, 1.1],
  passFwd:   [.08, 'Passe para a frente', 'Passes para a frente', .7, 1, 1.1, 1.5, 1.5, 1.2, .9, .6],
  pass:      [.035, 'Passe certo', 'Passes certos',              .5, .65, .9, 1.25, 1.3, 1.1, .9, .7],
  passBad:   [-.07, 'Passe errado', 'Passes errados',            1, 1.15, 1, 1.2, 1.15, .9, .8, .6],
  shotOn:    [.1, 'Finalização no alvo', 'Finalizações no alvo', 1, .7, .8, .8, 1, 1.3, 1.4, 1.7],
  shotOff:   [-.05, 'Finalização para fora', 'Finalizações para fora', 1, .5, .7, .9, 1, 1, 1, 1.1],
  bigMiss:   [-.2, 'Grande chance perdida', 'Grandes chances perdidas', 1, .4, .5, .6, .8, 1, 1.1, 1.4],
  move:      [.03, 'Boa movimentação', 'Boas movimentações',     1, .5, .9, .7, .9, 1.4, 1.5, 1.7],
  lost:      [-.08, 'Bola perdida', 'Bolas perdidas',            1.5, 1.8, 1.3, 1.4, 1.1, .8, .7, .7],
  tackle:    [.16, 'Desarme', 'Desarmes',                        1, 2, 1.8, 1.9, 1.35, 1, 1, .9],
  steal:     [.06, 'Roubada de bola', 'Roubadas de bola',        1, 1.9, 1.7, 1.9, 1.4, 1.1, 1.1, 1],
  intercept: [.08, 'Interceptação', 'Interceptações',            .8, 2, 1.7, 1.9, 1.3, 1, .9, .8],
  cut:       [.1, 'Corte', 'Cortes',                             .8, 1.9, 1.5, 1.3, 1, .7, .7, .7],
  block:     [.12, 'Bloqueio', 'Bloqueios',                      .5, 2, 1.7, 1.6, 1.2, 1, 1, 1],
  save:      [.3, 'Defesa', 'Defesas',                           1, 0, 0, 0, 0, 0, 0, 0],
  clean:     [.45, 'Sem sofrer gol', 'Sem sofrer gol',           1.25, 1.35, 1, .6, .2, 0, 0, 0],
  conceded:  [-.2, 'Gol sofrido', 'Gols sofridos',               1.35, 1.15, .95, .75, .45, .3, .3, .25],
  teamGoal:  [.1, 'Gol do time', 'Gols do time',                 .4, .5, .7, .9, 1.1, 1.3, 1.2, 1.3],
  win:       [.2, 'Vitória', 'Vitória',                          1, 1, 1, 1, 1, 1, 1, 1],
  loss:      [-.15, 'Derrota', 'Derrota',                        1, 1, 1, 1, 1, 1, 1, 1],
  foul:      [-.12, 'Falta cometida', 'Faltas cometidas',        1, 1.1, 1, .8, .9, .9, .9, .8],
  fouled:    [.06, 'Falta sofrida', 'Faltas sofridas',           1, .6, .9, .8, 1, 1.4, 1.5, 1.4],
  yellow:    [-.4, 'Cartão amarelo', 'Cartões amarelos',         1, 1, 1, .9, 1, 1, 1, 1],
  red:       [-1.6, 'Expulsão', 'Expulsão',                      1, 1, 1, 1, 1, 1, 1, 1],
  own:       [-.8, 'Gol contra', 'Gols contra',                  1, 1, 1, 1, 1, 1, 1, 1],
  offside:   [-.1, 'Impedimento', 'Impedimentos',                1, 1, 1, 1, 1, 1, .9, .8],
  base:      [0, 'Nível do jogo e da posição', 'Nível do jogo e da posição', 1, 1, 1, 1, 1, 1, 1, 1]   // ajuste CAL, adversário e fase: não é lance
};
// ajuste por 90 min e ganho. live: motor; sim: "Simular resultado". Medidos com scratch de calibragem (12 mil notas).
const CAL = {
  live: { GK: [-0.01, 1.18], CB: [-0.13, 1.14], FB: [0.07, 1.18], DM: [-0.39, 1.22], CM: [-0.39, 1.14], AM: [-0.04, 0.89], WG: [0.06, 1.04], ST: [-0.06, 0.8] },
  sim: { GK: [0.07, 0.95], CB: [-0.46, 0.83], FB: [-0.62, 0.93], DM: [-1.11, 0.91], CM: [-0.84, 0.87], AM: [-0.6, 0.87], WG: [-0.3, 0.93], ST: [0, 0.87] }
};
// textos do motor -> lance da tabela (texto desconhecido vale peso 1)
const KEY = { 'GOL!': 'goal', 'Bom passe para a frente': 'passFwd', 'Perdeu a bola': 'lost', 'Domínio ruim': 'lost', 'Chance perdida': 'bigMiss', 'Sofreu falta': 'fouled', 'Expulso': 'red', 'Impedido': 'offside', 'Defesa': 'save' };
for (const k in T) KEY[T[k][1]] = k;
const FOCUS = { GK: ['Defesas', 'Jogo sem sofrer gol'], CB: ['Desarmes', 'Interceptações e cortes', 'Jogo sem sofrer gol'], FB: ['Desarmes', 'Interceptações', 'Passes decisivos'], DM: ['Desarmes', 'Interceptações', 'Passes para a frente'],
  CM: ['Passes para a frente', 'Passes decisivos', 'Desarmes'], AM: ['Passes decisivos', 'Assistências', 'Finalizações no alvo'], WG: ['Passes decisivos', 'Finalizações no alvo', 'Movimentação'], ST: ['Gols', 'Finalizações no alvo', 'Movimentação'] };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const group = pos => G[pos] || 'CM';
const col = pos => 3 + COL.indexOf(group(pos));
const weight = (pos, key) => T[key] ? T[key][col(pos)] : 1;
const value = (pos, key) => T[key] ? T[key][0] * weight(pos, key) : 0;
const keyOf = text => KEY[text] || null;
const cal = (mode, pos) => { const c = CAL[mode][group(pos)]; return { off: c[0], gain: c[1] }; };
// perto dos extremos cada lance vale menos: difícil chegar ao 10 e ao 3
function soft(r, d) {
  if (r > 7.5 && d > 0) return d * clamp((10.2 - r) / 2.7, .15, 1);
  if (r < 5 && d < 0) return d * clamp((r - 2.8) / 2.2, .15, 1);
  return d;
}
function note(why, key, d, n) { if (!key || !d) return; const w = why[key] || (why[key] = [0, 0]); w[0] += n == null ? 1 : n; w[1] += d; }
// maiores contribuições primeiro; positivas e negativas separadas por sinal de delta
function whyList(why, max) {
  return Object.keys(why || {}).filter(k => T[k] && Math.abs(why[k][1]) >= .05).map(k => ({ key: k, text: T[k][why[k][0] > 1 ? 2 : 1], n: why[k][0], delta: Math.round(why[k][1] * 10) / 10 || (why[k][1] > 0 ? .1 : -.1) }))
    .sort((a, b) => (a.key === 'base') - (b.key === 'base') || Math.abs(b.delta) - Math.abs(a.delta)).filter((w, i, L) => w.key === 'base' || i < (max || 6) - (L[L.length - 1].key === 'base' ? 1 : 0));
}
// s: contadores {goals, assists, key, passFwd, ...}; ctx: {gf, ga, min, bonus, noise}
function fromStats(pos, s, ctx) {
  const sh = clamp((ctx.min == null ? 90 : ctx.min) / 90, 0, 1), c = cal('sim', pos), why = {};
  const n = {
    goal: s.goals, assist: s.assists, key: Math.max(0, (s.key || 0) - (s.assists || 0)), passFwd: s.passFwd, pass: Math.max(0, (s.passOk || 0) - (s.key || 0) - (s.passFwd || 0)) * .6, passBad: Math.max(0, (s.passes || 0) - (s.passOk || 0)),
    shotOn: Math.max(0, (s.sot || 0) - (s.goals || 0)), shotOff: Math.max(0, (s.shots || 0) - (s.sot || 0)), tackle: s.tackles, intercept: s.intercepts, cut: s.cuts, save: s.saves, lost: s.lost, yellow: s.yellow, red: s.red,
    conceded: ctx.ga * sh, teamGoal: ctx.gf * sh, clean: !ctx.ga && sh > .33 ? 1 : 0, win: ctx.gf > ctx.ga ? 1 : 0, loss: ctx.gf < ctx.ga ? 1 : 0
  };
  let d = 0;
  for (const k in n) if (n[k]) { const v = value(pos, k) * n[k] * c.gain; d += v; note(why, k, v, Math.max(1, Math.round(n[k]))); }
  const b = c.off * sh + .42 * (1 - sh) + (ctx.bonus || 0) + (ctx.noise || 0); d += b; note(why, 'base', b, 1);
  let r = 6 + d;                                                // quem entra no segundo tempo parte de 6,4
  if (r > 7.6) r = 7.6 + (r - 7.6) * .72;
  if (r < 5) r = 5 - (5 - r) * .75;
  return { rating: Math.round(clamp(r, 3, 10) * 10) / 10, why };
}
return { TABLE: T, CAL, group, weight, value, keyOf, cal, soft, note, whyList, fromStats, focus: pos => FOCUS[group(pos)] };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Rating;
