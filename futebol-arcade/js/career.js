/* Modo Rumo ao Estrelato: clubes, elenco, calendário, desenvolvimento, transferências.
 * Lógica pura (sem DOM). Persistência fica em save.js. */
const Career = (() => {
'use strict';
const E = (typeof Engine !== 'undefined') ? Engine : require('./engine.js');

const POS_GROUPS = [['GK', 2], ['CB', 3], ['LB', 1], ['RB', 1], ['CDM', 1], ['CM', 3], ['CAM', 1], ['LW', 1], ['RW', 1], ['ST', 3]];
const FIRST = ['Lucas','Mateus','Gabriel','Rafael','Bruno','Diego','Thiago','Felipe','Caio','Rodrigo','Vitor','Gustavo','Leandro','Renan','Igor','Marcelo','Eduardo','Samuel','Davi','Pedro','Hugo','André','Júlio','Ricardo','Daniel','Enzo','Matheus','Otávio'];
const LAST = ['Silva','Souza','Costa','Santos','Oliveira','Pereira','Rocha','Almeida','Nascimento','Lima','Araújo','Ribeiro','Carvalho','Gomes','Martins','Barbosa','Moreira','Teixeira','Mendes','Cardoso','Freitas','Dias','Pinto','Vieira'];
const CLUBS = [
  { name: 'FC Estrela do Sul', short: 'EST', kit: { main: 0xe8c200, shorts: 0x111111 }, rep: 4 },
  { name: 'Vila Operária', short: 'VOP', kit: { main: 0x2d7dff, shorts: 0xffffff }, rep: 2 },
  { name: 'Unidos do Porto Alto', short: 'UPA', kit: { main: 0xd62828, shorts: 0xffffff }, rep: 3 },
  { name: 'Atlântico FC', short: 'ATL', kit: { main: 0x0a7d3f, shorts: 0xffffff }, rep: 2 },
  { name: 'Império Verde', short: 'IMP', kit: { main: 0x1b5e20, shorts: 0xf5f5f5 }, rep: 1 },
  { name: 'Nova Aurora FC', short: 'NAU', kit: { main: 0x7b3fe4, shorts: 0xffffff }, rep: 3 },
  { name: 'Sete Colinas', short: 'SCO', kit: { main: 0xff7a00, shorts: 0x111111 }, rep: 1 },
  { name: 'Boa Esperança FC', short: 'BEA', kit: { main: 0xffffff, shorts: 0x1a1a1a }, rep: 5 }
];
const APPEARANCE = {
  skins: [0xf1c27d, 0xd9a066, 0x8d5524, 0xffdbac, 0xc68642, 0x5c3a21],
  hairs: [0x1a1a1a, 0x4a2c17, 0xd4a017, 0x7a1f1f, 0x9e9e9e],
  boots: [0x151515, 0xffffff, 0xe8c200, 0x2d7dff, 0xd62828]
};
const ATTR_LABEL = { pace: 'Velocidade', shoot: 'Finalização', pass: 'Passe', dribble: 'Drible', defend: 'Defesa', physical: 'Físico' };

let uid = 1;
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[ri(0, arr.length - 1)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function randomAttrs(pos, base) {
  const a = {};
  for (const k of E.ATTRS) {
    let v = base + ri(-8, 8);
    if (pos === 'GK') { if (k === 'defend') v += 12; if (k === 'shoot' || k === 'dribble') v -= 22; }
    a[k] = clamp(Math.round(v), 15, 99);
  }
  return a;
}

function makePlayer(pos, base, extra) {
  const id = 'p' + (uid++);
  const attrs = randomAttrs(pos, base);
  return Object.assign({
    id, name: pick(FIRST) + ' ' + pick(LAST), pos, attrs, num: 0,
    app: { skin: ri(0, 5), hair: ri(0, 4), hairStyle: ri(0, 2), boots: ri(0, 4) },
    isUser: false, form: 0
  }, extra || {}, { ovr: 0 }, {});
}

function refreshOvr(p) { p.ovr = E.overallOf(p.pos, p.attrs); return p.ovr; }

function buildSquad(club) {
  const squad = [];
  const base = 40 + club.rep * 7;
  for (const [pos, n] of POS_GROUPS) for (let i = 0; i < n; i++) squad.push(makePlayer(pos, base + ri(-4, 6)));
  // números únicos
  const used = new Set();
  for (const p of squad) { let n; do { n = ri(1, 99); } while (used.has(n)); used.add(n); p.num = n; refreshOvr(p); }
  return squad;
}

function newCareer(userName, userPos) {
  const clubIdx = 2;                                                    // começa no Unidos (rep 3)
  const clubs = CLUBS.map((c, i) => ({ ...c, id: 'c' + i, squad: [] }));
  const players = {};
  for (const c of clubs) {
    const sq = buildSquad(c);
    c.squad = sq.map(p => { players[p.id] = p; return p.id; });
  }
  const user = makePlayer(userPos || 'ST', 52, {
    name: userName || 'Você', num: 0, isUser: true, app: { skin: 2, hair: 0, hairStyle: 0, boots: 0 }
  });
  user.num = freeNumber(clubs[clubIdx], players, 9);
  refreshOvr(user);
  players[user.id] = user;
  // o usuário ocupa o lugar de um reserva, mantendo 18 no elenco
  const spare = clubs[clubIdx].squad.map(id => players[id]).sort((a, b) => a.ovr - b.ovr)[0];
  clubs[clubIdx].squad = clubs[clubIdx].squad.filter(id => id !== spare.id);
  delete players[spare.id];
  clubs[clubIdx].squad.push(user.id);
  const C = {
    v: 1, season: 1, matchday: 0, userClub: clubs[clubIdx].id,
    clubs, players, userId: user.id, coins: 40,
    start: {}, growthPool: 0, trainingLeft: 2, history: [], seasonRatings: [],
    fixtures: null, pendingSeasonEnd: false, offers: [], log: []
  };
  C.fixtures = makeFixtures(clubs);
  C.userStarter = true;
  return C;
}

function freeNumber(club, players, prefer) {
  const used = new Set(club.squad.map(id => players[id] && players[id].num));
  if (!used.has(prefer)) return prefer;
  for (let n = 1; n <= 99; n++) if (!used.has(n)) return n;
  return 99;
}

// Turno único em 14 rodadas (todos contra todos, ida e volta) com método do círculo
function makeFixtures(clubs) {
  const ids = clubs.map(c => c.id);
  const n = ids.length, rounds = [];
  const arr = ids.slice();
  for (let r = 0; r < n - 1; r++) {
    const round = [];
    for (let i = 0; i < n / 2; i++) round.push([arr[i], arr[n - 1 - i]]);
    rounds.push(round);
    arr.splice(1, 0, arr.pop());
  }
  const all = rounds.map((rd, md) => rd.map(([h, a], k) => ({ md, home: md % 2 ? a : h, away: md % 2 ? h : a, id: `${md}-${k}`, played: false })));
  const second = all.map((rd, md) => rd.map(f => ({ ...f, md: md + n - 1, home: f.away, away: f.home, id: `${md + n - 1}-${f.id.split('-')[1]}`, played: false })));
  return all.concat(second).map(rd => rd.map(f => ({ ...f }))).flat().reduce((acc, f) => {
    (acc[f.md] = acc[f.md] || []).push(f); return acc;
  }, []);
}

function clubOf(C, id) { return C.clubs.find(c => c.id === id); }
function squadOf(C, clubId) { return clubOf(C, clubId).squad.map(id => C.players[id]); }
function userClub(C) { return clubOf(C, C.userClub); }

function autoLineup(squad, formation, forcedId) {
  // escolhe 11 melhores por encaixe de posição (usa linha como fallback)
  const slots = E.FORMS[formation];
  const used = new Set();
  const lineup = [];
  for (const [pos] of slots) {
    let best = null, bs = -1e9;
    for (const p of squad) {
      if (used.has(p.id)) continue;
      const exact = p.pos === pos ? 1 : (E.LINE[p.pos] === E.LINE[pos] ? 0.82 : 0.5);
      // titular escolhido pelo usuário entra na primeira vaga da sua linha
      const forced = p.id === forcedId && E.LINE[p.pos] === E.LINE[pos] && !used.has(p.id);
      const s = forced ? 1e6 : p.ovr * exact + (p.form || 0);
      if (s > bs) { bs = s; best = p; }
    }
    if (best) { used.add(best.id); lineup.push(best); }
  }
  return lineup;
}

function clubLineup(C, clubId, formation, userStart) {
  const club = clubOf(C, clubId);
  const squad = squadOf(C, clubId);
  const isUserClub = clubId === C.userClub;
  let pool = squad.slice();
  if (isUserClub && !userStart) pool = pool.filter(p => p.id !== C.userId);
  if (isUserClub) { const u = C.players[C.userId]; u.isUser = true; }
  const lineup = autoLineup(pool, formation, isUserClub && userStart ? C.userId : null);
  const bench = squad.filter(p => !lineup.includes(p));
  return { lineup, bench, formation, club, userIndex: lineup.findIndex(p => p.id === C.userId) };
}

function matchSpec(C, clubId, formation, userStart) {
  const L = clubLineup(C, clubId, formation, userStart);
  return {
    name: L.club.name, short: L.club.short, kit: L.club.kit, formation,
    lineup: L.lineup, bench: L.bench, userIndex: L.userIndex, userBench: isUserBench(C, clubId, userStart)
  };
}
function matchSpecRefs(C, clubId, formation, userStart) {
  return matchSpec(C, clubId, formation, userStart);
}
function isUserBench(C, clubId, userStart) { return clubId === C.userClub && !userStart; }

// Simula partida: retorna placar, estatísticas e notas (se for do usuário)
function playFixture(C, f, userStart, live) {
  const homeId = f.home, awayId = f.away;
  const userIsHome = homeId === C.userClub, userIsAway = awayId === C.userClub;
  const homeSpec = matchSpec(C, homeId, userIsHome ? C.userFormation || '4-4-2' : '4-4-2', userIsHome ? userStart : true);
  const awaySpec = matchSpec(C, awayId, userIsAway ? C.userFormation || '4-4-2' : '4-4-2', userIsAway ? userStart : true);
  const userTeam = userIsHome ? 0 : userIsAway ? 1 : -1;
  const m = E.createMatch(homeSpec, awaySpec, { halfDur: C.halfDur || 180, userTeam, live: !!live });
  // reserva do usuário entra aos 60% do tempo
  if (userTeam >= 0 && (userTeam === 0 ? homeSpec.userBench : awaySpec.userBench)) E.planSub(m, userTeam);
  return { m, userTeam, homeSpec, awaySpec, userIsHome, userIsAway };
}

function finishMatch(C, f, m, userTeam) {
  f.played = true;
  f.score = m.score.slice();
  const ratings = {};
  for (const p of m.players) {
    if (!p.ref || !p.played) continue;
    ratings[p.ref.id] = { r: rate(p, m), g: p.rating.goals, a: p.rating.assists, team: p.team };
  }
  f.ratings = ratings;
  f.stats = m.stats.map(s => ({ shots: s.shots, sot: s.sot, passes: s.passes, passOk: s.passOk, poss: s.possessionT, tackles: s.tackles, corners: s.corners }));
  // notas são aplicadas à carreira
  for (const id in ratings) {
    const pl = C.players[id];
    if (!pl) continue;
    pl.lastRating = ratings[id].r;
    if (pl.isUser || ratings[id].r) { /* registro */ }
  }
  // desenvolvimento e moedas do usuário
  if (userTeam >= 0) {
    const pu = m.userPlayer;
    if (pu && pu.ref) {
      const r = ratings[pu.ref.id];
      if (r) {
        const rating = r.r;
        C.seasonRatings.push(rating);
        C.growthPool += Math.max(0, rating - 6.8) * 1.2;
        C.coins += 20 + r.g * 15 + r.a * 10 + Math.round(rating * 2);
        C.lastUserRating = rating;
      }
    }
  }
  // registro de resultado
  return f;
}

function rate(p, m) {
  const r = p.rating;
  const teamRes = (m.score[p.team] > m.score[1 - p.team]) ? 0.4 : (m.score[p.team] < m.score[1 - p.team] ? -0.4 : 0);
  let v = 6.2 + r.goals * 0.9 + r.assists * 0.5 + r.sot * 0.15 + r.tacklesWon * 0.1 + r.saves * 0.2 - r.conceded * 0.12;
  const acc = r.passes ? r.passOk / r.passes : 0.7;
  v += (acc - 0.7) * 1.0 + teamRes + (Math.random() - 0.5) * 0.4 + ((p.energy || 100) - 60) * 0.001;
  return Math.round(clamp(v, 3, 10) * 10) / 10;
}

// Mantém o dono da bola: ao fim de cada rodada, simula as partidas dos outros clubes
function simulateOthers(C, md) {
  const out = [];
  for (const f of C.fixtures[md]) {
    if (f.played) continue;
    if (f.home === C.userClub || f.away === C.userClub) continue;
    const { m } = playFixture(C, f, true, false);
    E.simulate(m);
    finishMatch(C, f, m, -1);
    out.push(f);
  }
  return out;
}

function table(C) {
  const rows = C.clubs.map(c => ({ id: c.id, name: c.name, short: c.short, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  const byId = Object.fromEntries(rows.map(r => [r.id, r]));
  for (const md of C.fixtures) for (const f of md) {
    if (!f.played) continue;
    const h = byId[f.home], a = byId[f.away];
    h.p++; a.p++; h.gf += f.score[0]; h.ga += f.score[1]; a.gf += f.score[1]; a.ga += f.score[0];
    if (f.score[0] > f.score[1]) { h.w++; h.pts += 3; a.l++; }
    else if (f.score[0] < f.score[1]) { a.w++; a.pts += 3; h.l++; }
    else { h.d++; a.d++; h.pts++; a.pts++; }
  }
  return rows.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
}

function nextUserFixture(C) {
  for (const md of C.fixtures) for (const f of md) {
    if (!f.played && (f.home === C.userClub || f.away === C.userClub)) return f;
  }
  return null;
}

// Desenvolvimento ao fim da temporada: pontos de crescimento vão para atributos de acordo com a posição
function endSeason(C) {
  const u = C.players[C.userId];
  const avg = C.seasonRatings.length ? C.seasonRatings.reduce((a, b) => a + b, 0) / C.seasonRatings.length : 6.5;
  const pts = Math.round(C.growthPool + clamp((avg - 6.5) * 4, -2, 6));
  const pref = { GK: ['defend', 'physical'], CB: ['defend', 'physical', 'pace'], LB: ['pace', 'defend'], RB: ['pace', 'defend'],
    CDM: ['defend', 'pass'], CM: ['pass', 'shoot'], CAM: ['pass', 'dribble', 'shoot'], LM: ['pace', 'dribble'],
    RM: ['pace', 'dribble'], LW: ['pace', 'dribble', 'shoot'], RW: ['pace', 'dribble', 'shoot'], ST: ['shoot', 'pace', 'physical'] }[u.pos];
  const before = { ...u.attrs }, ovrBefore = u.ovr;
  const gains = {};
  for (let i = 0; i < Math.max(0, pts); i++) {
    const k = i % 3 === 2 ? pick(E.ATTRS) : pref[i % pref.length];
    if (u.attrs[k] < 99) { u.attrs[k]++; gains[k] = (gains[k] || 0) + 1; }
  }
  refreshOvr(u);
  C.lastTable = table(C);
  C.history.push({ season: C.season, avgRating: Math.round(avg * 10) / 10, growth: gains, ovrBefore, ovrAfter: u.ovr,
    table: C.lastTable.findIndex(r => r.id === C.userClub) + 1 });
  C.season++;
  C.matchday = 0;
  C.growthPool = 0; C.seasonRatings = [];
  C.trainingLeft = 2;
  C.fixtures = makeFixtures(C.clubs);
  // CPU: envelhecimento leve de elenco (renovação simples)
  for (const c of C.clubs) for (const id of c.squad) {
    const p = C.players[id];
    if (!p || p.isUser) continue;
    if (Math.random() < 0.15) { for (const k of E.ATTRS) p.attrs[k] = clamp(p.attrs[k] + ri(-2, 3), 15, 99); refreshOvr(p); }
  }
  return { gains, pts, avg };
}

// Treino: 1 sessão custa 1 das 2 semanais; melhora atributo escolhido com chance
function train(C, attr) {
  const u = C.players[C.userId];
  if (C.trainingLeft <= 0) return { ok: false, msg: 'Sem sessões de treino nesta semana.' };
  C.trainingLeft--;
  const bonus = u.attrs[attr] < 60 ? 0.65 : u.attrs[attr] < 80 ? 0.5 : 0.35;
  if (Math.random() < bonus && u.attrs[attr] < 99) {
    u.attrs[attr]++; refreshOvr(u);
    return { ok: true, msg: `+1 ${ATTR_LABEL[attr]}!` };
  }
  return { ok: true, msg: `Sem evolução em ${ATTR_LABEL[attr]} desta vez.` };
}

// Moedas: gastar para melhorar um atributo diretamente
function upgradeCost(attrVal) { return 30 + Math.round(attrVal * 1.2); }
function upgrade(C, attr) {
  const u = C.players[C.userId];
  if (u.attrs[attr] >= 99) return { ok: false, msg: 'Atributo no máximo.' };
  const cost = upgradeCost(u.attrs[attr]);
  if (C.coins < cost) return { ok: false, msg: `Faltam ${cost - C.coins} moedas.` };
  C.coins -= cost; u.attrs[attr]++; refreshOvr(u);
  return { ok: true, msg: `${ATTR_LABEL[attr]} +1` };
}

function setNumber(C, n) {
  const club = userClub(C);
  const taken = club.squad.some(id => id !== C.userId && C.players[id].num === n);
  if (taken) return { ok: false, msg: 'Número já usado no elenco.' };
  C.players[C.userId].num = n;
  return { ok: true, msg: `Camisa ${n}` };
}

function setAppearance(C, key, val) {
  const u = C.players[C.userId];
  u.app[key] = val;
}

function setName(C, name) {
  const n = (name || '').trim().slice(0, 22);
  if (n.length < 2) return { ok: false, msg: 'Nome muito curto.' };
  C.players[C.userId].name = n;
  return { ok: true, msg: 'Nome atualizado' };
}

// Oferta de transferência: clubes com reputação compatível com o overall
function transferOffers(C) {
  const u = C.players[C.userId];
  const cur = userClub(C);
  const offers = C.clubs.filter(c => c.id !== C.userClub).filter(c => {
    const minOvr = 40 + c.rep * 5;
    return u.ovr >= minOvr && c.rep >= cur.rep - 1;
  });
  return offers.sort((a, b) => b.rep - a.rep).slice(0, 4).map(c => ({ clubId: c.id, name: c.name, rep: c.rep }));
}

function acceptTransfer(C, clubId) {
  const u = C.players[C.userId];
  const oldClub = userClub(C), newClub = clubOf(C, clubId);
  if (!newClub) return { ok: false, msg: 'Clube inválido.' };
  // sai do clube antigo: substituto gerado (mantém 17)
  oldClub.squad = oldClub.squad.filter(id => id !== C.userId);
  const sub = makePlayer(u.pos, 40 + oldClub.rep * 7 + ri(-2, 4));
  sub.num = freeNumber(oldClub, C.players, u.num);
  C.players[sub.id] = sub; refreshOvr(sub);
  oldClub.squad.push(sub.id);
  // entra no novo clube: troca um reserva da mesma linha
  const line = E.LINE[u.pos];
  const sameLine = newClub.squad.map(id => C.players[id]).filter(p => E.LINE[p.pos] === line).sort((a, b) => a.ovr - b.ovr);
  const drop = sameLine[0] || C.players[newClub.squad[0]];
  newClub.squad = newClub.squad.filter(id => id !== drop.id);
  delete C.players[drop.id];
  if (!newClub.squad.includes(u.id)) newClub.squad.push(u.id);
  u.num = freeNumber(newClub, C.players, u.num);
  C.userClub = newClub.id;
  C.coins += 60;
  return { ok: true, msg: `Transferido para ${newClub.name}!` };
}

return {
  CLUBS, APPEARANCE, ATTR_LABEL,
  newCareer, nextUserFixture, clubOf, squadOf, userClub, clubLineup, matchSpec,
  playFixture, finishMatch, simulateOthers, table, endSeason, train, upgrade, upgradeCost,
  setNumber, setAppearance, setName, transferOffers, acceptTransfer, refreshOvr, makeFixtures
};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Career;
