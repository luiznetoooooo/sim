/* Legado: recordes, confrontos, ranking mundial, ídolos, aposentadoria e galeria. A parte de cálculo não usa DOM. Estado novo no save: C.h2h, C.rec, C.exj, C.fim. */
(() => {
'use strict';
const W = typeof window !== 'undefined' ? window : globalThis, K = () => W.Career, n1 = v => (+v).toFixed(1).replace('.', ','), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const NIV = [[0, 'Jogador do elenco'], [40, 'Querido'], [110, 'Xodó da torcida'], [220, 'Ídolo'], [380, 'Lenda do clube']];
const Legado = {
  /* depois de cada jogo de clube. d: {opp, gf, ga, x: números do jogador ou null} */
  jogo(C, d) {
    const h = C.h2h = C.h2h || {}, q = h[d.opp] = h[d.opp] || [0, 0, 0, 0, 0], R = C.rec = C.rec || {}, quem = d.opp; q[d.gf > d.ga ? 0 : d.gf < d.ga ? 2 : 1]++; q[3] += d.gf; q[4] += d.ga;
    if (d.gf > d.ga && (!R.vit || d.gf - d.ga > R.vit[0] - R.vit[1] || (d.gf - d.ga === R.vit[0] - R.vit[1] && d.gf > R.vit[0]))) R.vit = [d.gf, d.ga, quem, C.date, C.clubId];
    R.inv = d.gf >= d.ga ? (R.inv || 0) + 1 : 0; R.invM = Math.max(R.invM || 0, R.inv);
    const x = d.x; if (!x) return; if (x.goals && (!R.gols || x.goals > R.gols[0])) R.gols = [x.goals, quem, C.date]; if (!R.nota || x.rating > R.nota[0]) R.nota = [x.rating, quem, C.date];
    if (x.goals) { R.sg = (R.sg || 0) + 1; R.sgM = Math.max(R.sgM || 0, R.sg); } else R.sg = 0;
  },
  idolo(C) { // um cartão por clube em que jogou
    const m = {}; for (const s of C.stats || []) { const o = m[s.clubId] = m[s.clubId] || { id: s.clubId, j: 0, g: 0, a: 0, m: 0, t: 0, de: s.season, ate: s.season }; o.j += s.games || 0; o.g += s.goals || 0; o.a += s.assists || 0; o.m += s.motm || 0; o.de = Math.min(o.de, s.season); o.ate = Math.max(o.ate, s.season); }
    for (const p of C.past || []) if (m[p.club]) m[p.club].t += Object.values(p.champions || {}).filter(c => c === p.club).length;
    return Object.values(m).map(o => { o.pt = Math.round(o.j * .25 + o.g * .9 + o.a * .6 + o.m + o.t * 12); o.n = NIV.reduce((a, x, i) => o.pt >= x[0] ? i : a, 0); o.nome = NIV[o.n][1]; o.prox = NIV[o.n + 1] || null; return o; }).sort((a, b) => b.pt - a.pt);
  },
  clubes(C) { return Object.keys(C.clubs).filter(i => C.clubs[i].div !== 'SEL' && !i.startsWith('n-')).map(i => ({ id: i, p: Math.round(C.clubs[i].rep * 6 + C.clubs[i].lv * 9) })).sort((a, b) => b.p - a.p).map((o, i) => (o.pos = i + 1, o)); },
  jogadores(C) { const L = []; for (const id in C.sq) if (!id.startsWith('n-')) for (const r of C.sq[id]) if (r[5] >= 70) L.push({ nome: r[1], ovr: r[5], id, idade: r[4] }); if (!C.tec) L.push({ nome: C.user.name, ovr: C.user.ovr, id: C.clubId, idade: C.user.age, eu: 1 }); return L.sort((a, b) => b.ovr - a.ovr || (b.eu || 0) - (a.eu || 0) || a.idade - b.idade).map((o, i) => (o.pos = i + 1, o)); },
  recordes(C) { // os do jogador e os do futebol mundial nesta carreira
    const R = C.rec || {}, nm = i => (K().clubById(null, i) || { name: i }).name, eu = [], mu = [], T = {}; for (const s of C.stats || []) { const o = T[s.season] = T[s.season] || { g: 0, a: 0, j: 0, r: 0 }; o.g += s.goals || 0; o.a += s.assists || 0; o.j += s.games || 0; o.r += s.ratingSum || 0; }
    const top = f => Object.entries(T).map(([y, o]) => [f(o), y]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0])[0], a = top(o => o.g), b = top(o => o.a), c = top(o => o.j >= 15 ? o.r / o.j : 0);
    if (!C.tec) { if (a) eu.push(['Mais gols em uma temporada', a[0], a[1]]); if (b) eu.push(['Mais assistências em uma temporada', b[0], b[1]]); if (c) eu.push(['Melhor média em uma temporada', n1(c[0]), c[1]]); if (R.gols) eu.push(['Mais gols em um jogo', R.gols[0], `contra ${nm(R.gols[1])}, ${R.gols[2].slice(0, 4)}`]); if (R.nota) eu.push(['Maior nota', n1(R.nota[0]), `contra ${nm(R.nota[1])}, ${R.nota[2].slice(0, 4)}`]); if (R.sgM > 1) eu.push(['Jogos seguidos marcando', R.sgM, R.sg === R.sgM ? 'em andamento' : '']); }
    if (R.vit) eu.push(['Maior vitória', `${R.vit[0]} a ${R.vit[1]}`, `${nm(R.vit[4])} contra ${nm(R.vit[2])}, ${R.vit[3].slice(0, 4)}`]); if (R.invM > 1) eu.push(['Jogos sem perder', R.invM, R.inv === R.invM ? 'em andamento' : '']);
    let g = null; const tit = {}; for (const p of C.past || []) { for (const q of p.art || []) if (!g || q[2] > g[2]) g = q.concat(p.season); for (const k in p.champions || {}) if (k !== 'CDM') { const i = p.champions[k]; tit[i] = (tit[i] || 0) + 1; } }
    if (g) mu.push(['Mais gols em uma liga', g[2], `${g[0]}, ${g[1]}, ${g[3]}`]); const t = Object.entries(tit).sort((x, y) => y[1] - x[1])[0]; if (t && t[1] > 1) mu.push(['Mais títulos desde o início', t[1], nm(t[0])]);
    return { eu, mu };
  },
  /* fim de temporada: artilheiros das ligas principais, aposentadorias e ex-jogadores que viram técnicos */
  ano(C, arts) { const p = C.past[C.past.length - 1]; if (p) p.art = arts; },
  parou(C, r, id) { if (r[11] || r[5] < 72) return; (C.exj = C.exj || []).push([r[1], K().clubById(null, id).name, C.season, 0, id]); },
  tecnico(C, id) { const L = C.exj || [], i = L.findIndex(x => !x[3] && C.season - x[2] >= 1); if (i < 0) return null; L[i][3] = C.season; L[i][5] = id; return L[i][0]; },
  resumo(C) { const t = K().careerTotals(C), i = Legado.idolo(C); return { nome: C.user.name, pos: C.user.pos, app: C.user.app, h: C.user.height, de: (C.stats[0] || {}).season || C.season, ate: C.season, idade: C.user.age, j: t.games, g: t.goals, a: t.assists, media: t.avg, tit: t.titles, caps: t.caps || 0, bolas: (C.awards || []).filter(a => a.title === 'Bola de Ouro').length, clubes: i.map(o => [o.id, o.nome]), cod: C.uid0 || C.rng0 || C.user.name + ((C.stats[0] || {}).season || '') }; },
  galeria() { const g = W.Save && W.Save.local('galeria'); return (g && g.L) || []; },
  guarda(r) { const L = Legado.galeria().filter(x => x.cod !== r.cod || x.nome !== r.nome); L.unshift(r); if (W.Save) W.Save.extra('galeria', { L: L.slice(0, 20) }); },
  NIV, pl, n1
};

/* ---------- telas (html) ---------- */
Legado.tela = (C, q, u) => {
  const { esc, club, fmtDate } = u, nm = i => esc((club(i) || {}).name || i), li = (a, b, c) => `<li><div><p class="d3">${a}</p>${c ? `<p class="cap">${c}</p>` : ''}</div><b class="num">${b}</b></li>`;
  if (q === 'rec') { const r = Legado.recordes(C); return r.eu.length || r.mu.length ? `<div class="scroll leg" data-k="lrec">${r.eu.length ? `<h3 class="d3">${C.tec ? 'Do seu trabalho' : 'Seus'}</h3><ul>${r.eu.map(x => li(x[0], esc(x[1]), esc(x[2]))).join('')}</ul>` : ''}${r.mu.length ? `<h3 class="d3">Do futebol mundial</h3><ul>${r.mu.map(x => li(x[0], x[1], esc(x[2]))).join('')}</ul>` : ''}</div>` : '<div class="empty"><b>Nenhum recorde ainda</b>Eles começam a contar na próxima partida.</div>'; }
  if (q === 'h2h') { const L = Object.entries(C.h2h || {}).sort((a, b) => (b[1][0] + b[1][1] + b[1][2]) - (a[1][0] + a[1][1] + a[1][2])).slice(0, 40); return L.length ? `<div class="scroll" data-k="lh"><table><thead><tr><th class="l">Adversário</th><th>Vitórias</th><th>Empates</th><th>Derrotas</th><th>Gols pró</th><th>Gols contra</th></tr></thead><tbody>${L.map(([i, v]) => `<tr><td class="l">${nm(i)}</td>${v.map(n => `<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty"><b>Nenhum confronto ainda</b>Cada adversário que você enfrentar entra nesta lista.</div>'; }
  if (q === 'rank') { const A = Legado.clubes(C), J = Legado.jogadores(C), corta = (L, eu) => { const t = L.slice(0, 20), m = L.find(eu); if (m && m.pos > 20) t.push(m); return t; }; return `<div class="scroll leg duo" data-k="lrk"><section><h3 class="d3">Clubes</h3><ol>${corta(A, o => o.id === C.clubId).map(o => `<li class="${o.id === C.clubId ? 'eu' : ''}"><span class="num">${o.pos}</span><p>${nm(o.id)}</p><b class="num">${o.p}</b></li>`).join('')}</ol></section><section><h3 class="d3">Jogadores</h3><ol>${corta(J, o => o.eu).map(o => `<li class="${o.eu ? 'eu' : ''}"><span class="num">${o.pos}</span><p>${esc(o.nome)} <small class="cap">${nm(o.id)}</small></p><b class="num">${o.ovr}</b></li>`).join('')}</ol></section></div>`; }
  if (q === 'idolo') { const L = Legado.idolo(C), pode = C.user.age >= 30; return `<div class="scroll leg" data-k="lid"><ul class="ids">${L.map(o => `<li>${u.kit(o.id)}<div><p class="d3">${o.nome}</p><p class="cap">${nm(o.id)}, ${o.de === o.ate ? o.de : o.de + ' a ' + o.ate}. ${pl(o.j, 'jogo', 'jogos')}, ${pl(o.g, 'gol', 'gols')}, ${pl(o.t, 'título', 'títulos')}</p>${o.prox ? `${u.bar(o.pt / o.prox[0], 'id-' + o.id, 'pt')}<p class="cap">${o.pt} de ${o.prox[0]} pontos para ${o.prox[1].toLowerCase()}</p>` : ''}</div></li>`).join('')}</ul></div><div class="mk-foot">${pode ? '<button class="btn" data-a="aposenta">Encerrar a carreira</button>' : '<p class="cap">A partir dos 30 anos você pode encerrar a carreira aqui.</p>'}</div>`; }
  const G = Legado.galeria(); return G.length ? `<div class="scroll leg" data-k="lgal"><ul>${G.map(r => `<li><div><p class="d3">${esc(r.nome)}</p><p class="cap">${r.de} a ${r.ate}. ${pl(r.j, 'jogo', 'jogos')}, ${pl(r.g, 'gol', 'gols')}, ${pl(r.a, 'assistência', 'assistências')}, ${pl(r.tit, 'título', 'títulos')}${r.bolas ? `, ${pl(r.bolas, 'Bola de Ouro', 'Bolas de Ouro')}` : ''}</p><p class="cap">${r.clubes.slice(0, 4).map(c => `${nm(c[0])}: ${c[1].toLowerCase()}`).join('. ')}</p></div><b class="num">${n1(r.media)}</b></li>`).join('')}</ul></div>` : '<div class="empty"><b>A galeria está vazia</b>Quem encerra a carreira fica guardado aqui, mesmo depois que você começar outra.</div>';
};
W.Legado = Legado; if (typeof module !== 'undefined' && module.exports) module.exports = Legado;
})();
