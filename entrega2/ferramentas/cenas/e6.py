from ed import *
edita('js/career.js',[
("function matchSpec(C, fx) {","""/* Esta partida pode dar o título? {nome, vantagem (gols da ida), empate (o empate basta)} ou null. */
function decideTitulo(C, fx) {
  const G = gameOf(C, fx.id); if (!G || G.g[2] != null) return null; const { k, r, g, j } = G, me = C.clubId, cp = C.comps[k], ut = g[0] === me ? 0 : 1, nome = k === 'CUP' ? 'Copa do Brasil' : DIV_NAME[k] || cp.name || '';
  if (r.p === 'final') { if (r.leg === 1) return null; let v = 0; if (r.leg === 2) { const f = cp.rounds.find(x => x.p === 'final' && x.leg === 1).g[j], a = f[0] === me ? 0 : 1; v = f[2 + a] - f[3 - a]; } return { nome, vantagem: v, empate: false }; }
  if (k !== 'A' && !(k === 'B' && r.p === 'liga')) return null;
  const T = standings(C, cp, divIds(C, k), r.p), eu = T.find(t => t.clubId === me), tot = (T.length - 1) * 2; if (!eu) return null; const teto = Math.max(...T.filter(t => t !== eu).map(t => t.pts + 3 * (tot - t.p)));
  return eu.pts <= teto && eu.pts + 3 > teto ? { nome, vantagem: 0, empate: eu.pts + 1 > teto } : null;
}
function matchSpec(C, fx) {"""),
("label: fx.label, fixtureId: fx.id, rel:","label: fx.label, fixtureId: fx.id, decide: ut >= 0 ? decideTitulo(C, fx) : null, rel:"),
("rep.motm = true; D.fans += 1; }","rep.motm = true; D.fans += 2; }"),
])
edita('js/app.js',[
("radar: true, replay: true };","radar: true, replay: true, scenes: 'todas' };"),
("    ${row('Som', 'Torcida","    ${row('Cenas', 'Substituição, fim de jogo, melhor em campo; um toque pula', seg('set', [['scenes:todas', 'Todas'], ['scenes:gols', 'Só gols'], ['scenes:nenhuma', 'Nenhuma']], 'scenes:' + (['gols', 'nenhuma'].includes(s.scenes) ? s.scenes : 'todas')))}\n    ${row('Som', 'Torcida"),
("['Nota média', T.avg, 1]]","['Nota média', T.avg, 1], ['Craque do jogo', T.motm || 0, 0]]"),
('p = `<div class="tiles">${[[\'Jogos\'','p = `<div class="tiles" style="grid-template-columns:repeat(5,1fr)">${[[\'Jogos\''),
("<th>Assist.</th><th>Nota</th>","<th>Assist.</th><th>Craque</th><th>Nota</th>"),
("<td>${s.assists || 0}</td><td class=\"pt\">","<td>${s.assists || 0}</td><td>${s.motm || 0}</td><td class=\"pt\">"),
])
