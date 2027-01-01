/* Marcas: os gols que viram memória e a comemoração montada pelo jogador.
 * Gols: js/match.js entrega uma cópia compacta de cada gol seu (opts.onGol); os melhores ficam fora da carreira, em Save.extra('gols-' + C.gid).
 * Comemoração: C.user.fest = { a: gesto de início, m: auge, z: gesto final, r: lugar, uso: 2 sempre | 1 às vezes | 0 nunca, n: vezes que fez }. */
(() => {
  'use strict'; const D = window.__dbg, H = window.Historia, { S, act, ui } = D, { esc, safe, club, kitOf, hub, save, toast, ask, seg, stepper, settings } = ui, MAX = 12, P = Math.PI;
  const SV = () => window.Save, quem = C => C.gid || (C.gid = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36)), chave = C => 'gols-' + C.gid;

  /* ---------- gols guardados ---------- */
  const M = { id: null, L: [], lendo: null }; let pend = [], usos = 0;
  async function le(C) {
    if (!C.gid) { M.id = null; M.L = []; return M.L; } if (M.id === C.gid) return M.L; if (M.lendo && M.lendo.id === C.gid) return M.lendo.p;
    const id = C.gid, p = (async () => { let o = SV() && SV().local(chave(C)); if (!o && SV()) o = await Promise.race([SV().busca(chave(C)), new Promise(r => setTimeout(() => r(null), 3500))]); M.id = id; M.L = (o && o.L) || []; M.lendo = null; return M.L; })(); M.lendo = { id, p }; return p;
  }
  const grava = C => SV() && SV().extra(chave(C), { L: M.L });
  /* quanto o gol vale e como ele se chama */
  function valor(d, x) {
    const my = d.t, lid = d.placar[my] - d.placar[1 - my], fim = d.min >= 83, L = [];
    if (x.primeiro) L.push([100, 'O primeiro gol da carreira']); if (x.titulo) L.push(lid === 1 ? [95, 'O gol do título'] : [80, 'Gol no jogo do título']); else if (/^Final\b/i.test(d.fase)) L.push([60, 'Gol na final']);
    if (d.acro) L.push([75, d.acro === 'bicicleta' ? 'Gol de bicicleta' : 'Gol de peixinho']); if (fim && lid === 1) L.push([65, 'Gol da vitória no fim']); else if (fim && !lid) L.push([55, 'Empate no fim']);
    if (x.n === 3) L.push([62, 'O terceiro da noite']); if (x.sel) L.push([50, 'Gol pela seleção']); if (x.classico) L.push([45, 'Gol no clássico']); L.sort((a, b) => b[0] - a[0]);
    return L.length ? [L[0][0] + (L.length - 1) * 3, L[0][1]] : [10 + (lid === 1 ? 4 : 0), `Gol contra o ${d.T[1 - my].name}`];
  }
  async function depois(C, raw, res, x) {
    const G = pend, f = C.user.fest; pend = []; if (usos && f) { const a = f.n || 0; f.n = a + usos; usos = 0; fama(C, a, f.n); }
    if (!G.length || !res.user || !(res.user.goals > 0)) return; quem(C); const tot = (C.stats || []).reduce((a, s) => a + (s.goals || 0), 0), era = tot - res.user.goals, data = C.date;
    await le(C); let n = 0; for (const d of G) { n++; const [v, nome] = valor(d, Object.assign({ primeiro: era <= 0 && n === 1, n, sel: !!raw.sel }, x)); M.L.unshift(Object.assign(d, { v, nome, data, id: data + '-' + n, cl: d.T[d.t].clubId })); }
    while (M.L.length > MAX) { let p = -1; M.L.forEach((g, i) => { if (!g.fixo && (p < 0 || g.v <= M.L[p].v)) p = i; }); if (p < 0) p = 0; M.L.splice(p, 1); } grava(C); save();
  }
  const naPartida = C => { pend = []; usos = 0; const f = C.user.fest; return { onGol: d => pend.push(d), minha: f && f.uso ? { f: monta(f), sempre: f.uso === 2, grupo: (f.n || 0) >= 15, usou: () => { usos++; } } : null }; };
  const ATR = { pace: 65, shoot: 65, pass: 65, dribble: 65, defend: 65, physical: 65 };
  async function toca(g, cont) {
    const lado = T => { const L = T.L.map(r => Object.assign({ attrs: ATR, ovr: 65, isUser: !!r.u, age: 24, nat: 'BRA' }, r)); while (L.length < 11) L.push(Object.assign({}, L[L.length - 1], { id: 'x' + L.length + T.clubId, name: '', isUser: false, attrs: ATR, ovr: 65 })); return { name: T.name, short: T.short, clubId: T.clubId, kit: T.kit, gkKit: T.gkKit, formation: '4-4-2', lineup: L.slice(0, 11), bench: [], coach: '' }; };
    const s = Object.assign({}, settings(), { scenes: 'nenhuma' });
    await ui.emPartida(() => window.Match.start({ home: lado(g.T[0]), away: lado(g.T[1]), userTeam: g.t, venue: g.venue, competition: g.comp, label: g.fase, settings: s, skipIntro: true, scenes: false, memoria: {}, adm: async d => {
      const r = document.querySelector('#stage .match') || document.querySelector('.match'), b = document.createElement('div'); b.className = 'm-mem'; b.innerHTML = `<p>${cont ? esc(cont) : esc(quando(g))}</p><b>${esc(g.nome)}</b><span>${g.min}', ${esc(g.T[0].name)} ${g.placar[0]} a ${g.placar[1]} ${esc(g.T[1].name)}</span>`; if (r) r.appendChild(b); await d.lance(g);
    } }));
  }
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], quando = g => `${+g.data.slice(8, 10)} ${MES[+g.data.slice(5, 7) - 1]} ${g.data.slice(0, 4)}, ${g.comp}`;
  /* antes de parar ou de trocar de clube: os melhores gols, do menor para o maior */
  async function despede(C, clube, n) { if (settings().scenes === 'nenhuma') return; await le(C); const L = M.L.filter(g => !clube || g.cl === clube).sort((a, b) => b.v - a.v).slice(0, n).reverse(); for (let i = 0; i < L.length; i++) { try { await toca(L[i], L.length > 1 ? `Seus gols, ${i + 1} de ${L.length}` : 'Um gol para lembrar'); } catch (e) { D.errors.push('memoria ' + e.message); return; } } }

  /* desenho do lance: meio campo visto de cima, a bola até a rede e a corrida de quem fez */
  function desenho(g) {
    if (g.svg) return g.svg; const b = atob(g.f), i16 = o => { const v = b.charCodeAt(o) << 8 | b.charCodeAt(o + 1); return v > 32767 ? v - 65536 : v; }, tam = 8 + g.n * 9, h = g.T[0].L.length, iu = g.t ? h + g.T[1].L.findIndex(r => r.u) : g.T[0].L.findIndex(r => r.u), B = [], U = [], s = g.lado || 1;
    const X = z => (34 + z * s) * 2.35 + 20, Y = x => clampa((52.5 - x * s) * 2.35 + 14, 2, 138); for (let o = 0, k = 0; o + tam <= b.length; o += tam, k++) { const t = (b.charCodeAt(o) << 8 | b.charCodeAt(o + 1)) / 1000; if (t > 10.1) break; B.push([X(i16(o + 6) / 400), Y(i16(o + 2) / 400)]); if (iu >= 0 && b.charCodeAt(o + 8 + iu * 9 + 7) !== 255) { const q = o + 8 + iu * 9; U.push([X(i16(q + 2) / 400), Y(i16(q) / 400)]); } }
    const pl = L => L.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), k = (g.T[g.t].kit || {}).shirt || '#fff', u = U[U.length - 1] || [100, 70], e = B[B.length - 1] || [100, 10];
    return (g.svg = `<svg viewBox="0 0 200 140" aria-hidden="true"><rect width="200" height="140" fill="#1c6a37"/><path d="M0 34.500h200v23H0zM0 80.500h200v23H0z" fill="#237a41"/><path d="M20 140V14h160v126M52.700 14v38.800h94.600V14M78.500 14v12.900h43V14" fill="none" stroke="#e9f2dd" stroke-width="1.600"/><path d="M91.400 14V6h17.200v8" fill="none" stroke="#fff" stroke-width="2.400"/>${U.length > 1 ? `<path d="M${pl(U)}" fill="none" stroke="#06331a" stroke-width="2.600" stroke-dasharray="1 5" stroke-linecap="round"/>` : ''}<path d="M${pl(B)}" fill="none" stroke="#ffd21f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${u[0].toFixed(1)}" cy="${u[1].toFixed(1)}" r="7" fill="${esc(k)}" stroke="#111" stroke-width="2"/><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="4" fill="#fff" stroke="#111" stroke-width="1.600"/></svg>`);
  }
  const clampa = (v, a, b) => Math.max(a, Math.min(b, v));
  function tela(C) {
    if (C.gid && M.id !== C.gid) { le(C).then(() => { if (S.C === C && S.tab === 'career' && S.sub.career === 'gols') hub(); }); return '<div class="empty"><b>Buscando seus gols</b></div>'; }
    const L = C.gid ? M.L : [], F = L.filter(g => g.fixo).length;
    if (!L.length) return '<div class="empty"><b>Nenhum gol guardado ainda</b>Faça um gol jogando a partida ou os melhores momentos. Ele aparece aqui para você rever quando quiser.</div>';
    return `<div class="pane-h"><h2 class="d2">Meus gols</h2><p class="cap">${L.length} de ${MAX}. Quando enche, sai o menos importante${F ? `. ${F} ${F > 1 ? 'protegidos' : 'protegido'}` : ''}</p></div><div class="scroll" data-k="gols"><div class="gols-g">${L.map((g, i) => `<article><button class="gol-v" data-a="gol-ver" data-v="${i}" aria-label="Rever: ${esc(g.nome)}">${desenho(g)}<i><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg></i></button><div><h3 class="d3">${esc(g.nome)}</h3><p>${g.min}', ${esc(g.T[0].name)} ${g.placar[0]} a ${g.placar[1]} ${esc(g.T[1].name)}</p><p class="cap">${esc(quando(g))}</p></div><button class="gol-f" data-a="gol-fixo" data-v="${i}" aria-pressed="${!!g.fixo}">${g.fixo ? 'Protegido' : 'Proteger'}</button></article>`).join('')}</div></div>`;
  }
  let vendo = false;
  act['gol-ver'] = async i => { const g = M.L[+i]; if (!g || vendo) return; vendo = true; try { await toca(g); } catch (e) { D.errors.push('memoria ' + e.message); toast('Este gol não abriu. Tente de novo.'); } vendo = false; hub(); };
  act['gol-fixo'] = i => { const g = M.L[+i]; if (!g) return; if (!g.fixo && M.L.filter(x => x.fixo).length >= MAX - 2) return toast(`Dá para proteger até ${MAX - 2} gols.`); g.fixo = g.fixo ? 0 : 1; grava(S.C); hub(); };

  /* ---------- a sua comemoração ---------- */
  const GESTO = [['fe_ceu', 'Mãos para o céu'], ['fe_aviao', 'Aviãozinho'], ['fe_orelha', 'Mão na orelha'], ['fe_dedo', 'Dedo para cima'], ['fe_escudo', 'Bate no escudo'], ['fe_berco', 'Embala o bebê'], ['fe_soco', 'Soco no ar'], ['fe_soco2', 'Soco com raiva'], ['fe_dupla', 'Dois punhos'], ['fe_chama', 'Chama a torcida'], ['fe_giro', 'Gira o braço'], ['palmas_alto', 'Palmas no alto']];
  const AUGE = [['nada', 'Só corre'], ['fe_estrela', 'Estrelinha', 1.7, 1.7], ['fe_mortal', 'Mortal', 1.08, 1.4], ['fe_voo', 'Peixinho', 1.05, 4.6], ['fe_mao', 'Ponte', 1.6, 1.7], ['fe_rodopio', 'Rodopio', .9, 1.6], ['fe_pulo', 'Pulo com giro', 1.53, 2.2], ['joelho', 'De joelhos']];
  const USO = [[2, 'Sempre'], [1, 'Às vezes'], [0, 'Não usar']], RT = [['canto', 'Bandeirinha'], ['fundo', 'Atrás do gol']], PAD = { a: 1, m: 1, z: 2, r: 'canto', uso: 2, n: 0 };
  const monta = f => { const g = [GESTO[f.a][0], GESTO[f.z][0]], q = AUGE[f.m], b = { id: 'minha', g, rota: f.r, fim: 'grupo', abre: ['lateral', 'frente', 'tele'] }; if (q[0] === 'joelho') return Object.assign(b, { esp: 'joelho', abre: ['frente', 'lateral', 'costas'] }); return q[2] ? Object.assign(b, { esp: 'acro', ac: [q[0], q[2], q[3]] }) : b; };
  const fest = C => C.user.fest || S.fest0 || (S.fest0 = Object.assign({}, PAD));
  function editor(C) {
    const f = fest(C), n = f.n || 0, tem = !!C.user.fest, et = [[3, 'a torcida começa a imitar'], [8, 'os garotos da base copiam'], [15, 'os companheiros fazem também']].find(e => n < e[0]);
    return `<div class="pane-h festa-ed"><h2 class="d2">Comemoração</h2><p class="cap">${!tem ? 'Monte a sua e salve' : et ? `Feita ${n} ${n === 1 ? 'vez' : 'vezes'}. Com ${et[0]}, ${et[1]}` : `Feita ${n} vezes. Virou marca registrada`}</p></div>
      <div class="scroll" data-k="fest"><div class="look"><div><label>Começa com</label>${stepper('fe-a', GESTO[f.a][1])}</div><div><label>No auge</label>${stepper('fe-m', AUGE[f.m][1])}</div><div><label>Termina com</label>${stepper('fe-z', GESTO[f.z][1])}</div><div><label>Corre para</label>${seg('fe-r', RT, f.r)}</div><div><label>Quando usar</label>${seg('fe-uso', USO, f.uso)}</div></div><p class="cap fe-nota">No primeiro gol da carreira, no gol do título e nos gols do fim do jogo, a emoção fala mais alto e a cena é outra.</p></div>
      <div class="mk-foot">${D.teste ? `<button class="btn ${tem ? 'main' : 'quiet'}" data-a="fe-ver">Ver no campo</button>` : ''}${tem ? '' : '<button class="btn main" data-a="fe-salva">Usar esta</button>'}</div>`;
  }
  const mexe = (k, v) => { const f = fest(S.C); f[k] = v; if (S.C.user.fest) save(); hub(); }, roda = (k, n) => v => mexe(k, (fest(S.C)[k] + +v + n) % n);
  act['fe-a'] = roda('a', GESTO.length); act['fe-z'] = roda('z', GESTO.length); act['fe-m'] = roda('m', AUGE.length); act['fe-r'] = v => mexe('r', v); act['fe-uso'] = v => mexe('uso', +v);
  act['fe-salva'] = () => { S.C.user.fest = Object.assign({}, fest(S.C)); S.fest0 = null; save(); hub(); toast('Comemoração salva. Agora falta o gol.'); };
  act['fe-ver'] = () => { const f = monta(fest(S.C)); D.teste.emTeste(C => D.teste.partida(C, d => D.teste.roda(d, 'g', f)), hub); };
  const CIC = { fe_ceu: 2, fe_aviao: 1.7, fe_orelha: 2, fe_dedo: 2, fe_escudo: 1.8, fe_berco: 1.8, fe_soco: 1.05, fe_soco2: 1.05, fe_dupla: 1.7, fe_chama: 1.2, fe_giro: .7, palmas_alto: .9 };
  function previa(C, hero, on) { const f = fest(C), pv = hero.pv, q = AUGE[f.m], g = k => [GESTO[k][0], 1.9, CIC[GESTO[k][0]] || 1.5], L = [g(f.a)].concat(q[0] === 'nada' ? [] : q[0] === 'joelho' ? [['fe_joelho', 2.6, 2.75]] : [[q[0], q[2], q[2] * 1.02]], [g(f.z)]); if (on && !pv) { setTimeout(() => { if (document.querySelector('.festa-ed') && hero.pv) previa(C, hero, true); }, 500); return; } if (pv && pv.toca) { const k = on ? JSON.stringify(L) : ''; if (pv._k !== k) { pv._k = k; pv.toca(on ? L : null); } } }

  /* fama: torcida (3), base (8, com cena), companheiros (15) */
  function fama(C, a, n) {
    const p = k => a < k && n >= k, nota = (t, x) => C.news.unshift({ date: C.date, type: 'jogador', title: t, text: x }), nm = C.user.name, g = GESTO[C.user.fest.z][1].toLowerCase();
    if (p(3)) { nota(`A torcida já imita ${nm}`, `No fim da comemoração, “${g}”. Na arquibancada, a mesma coisa, milhares de vezes.`); C.rel.fans = Math.min(100, C.rel.fans + 4); }
    if (p(8)) { C.hist = C.hist || {}; C.hist.imitaPode = 1; nota(`Comemoração de ${nm} invade a base`, 'Nos jogos do sub-13, todo gol termina do mesmo jeito.'); }
    if (p(15)) { nota(`O time inteiro comemora igual a ${nm}`, 'Combinado no vestiário: quem marcar pode usar. Com autorização do dono.'); C.rel.mates = Math.min(100, C.rel.mates + 5); }
  }
  const proxima = (C, h) => (h.imitaPode && !h.imita && C.user.fest && !C.user.injury ? 'imita' : null);
  if (H && H.pecas.SET.ct) H.CENAS.imita = { nome: 'Igual a você', set: 'ct', monta(K, o) {
    const f = o.C.user.fest || PAD; K.clipe = GESTO[f.z][0]; K.gente('me', { me: 1 }, 1.25, .9, -2.5, { pose: 'cintura', olha: [0, 8] }); K.gente('pro', { h: 176, skin: 2, hair: 2, hc: 5, barba: 2, cor: '#f2c12e', calca: '#20252b' }, 2.0, .35, -2.1, { pose: 'cruza' });
    [[-1.4, -1.6, .5], [-.3, -2.3, .3], [.7, -1.9, .1], [-2.3, -2.7, .6]].slice(0, o.low ? 3 : 4).forEach((q, i) => K.gente('k' + i, { h: 160, skin: [3, 1, 4, 2][i], hair: [12, 5, 1, 2][i], hc: i % 3, kit: o.kit, num: [7, 9, 10, 11][i], curta: 1, esc: .7 }, q[0], q[1], q[2], { pose: 'pe' })); },
    planos: { ini: [[-3.6, 1.9, 3.6], [.1, 1.0, -1.6], 42, [.9, -.3, -.5]], pro: [[.9, 1.55, -1.0], [2.0, 1.5, .4], 32, [.08, 0, .1]], me: [[.1, 1.5, -.8], [1.25, 1.5, .9], 30, [.08, 0, .1]], kids: [[.1, 1.15, 1.5], [-.4, .85, -2], 36, [0, 0, -.3]], fim: [[2.3, 1.7, 3.2], [-.1, .95, -1.6], 40, [-.4, 0, -.3]] },
    roteiro: o => [['', 'Campo da base, sábado de manhã. Ninguém avisou que você vinha.', 'ini'], ['pro:Treinador do sub-13', 'Fica aqui atrás de mim e só olha. Alguém vai fazer gol.', 'pro'], ['', 'Gol do camisa 9. E os quatro correm para o mesmo lado.', 'kids', { dur: 4.4, run: K => K.atores.forEach(a => { if (a.id[0] === 'k') { a.clip = K.clipe; a.rt = 1 / (CIC[K.clipe] || 1.5); a.ph = 0; a.humor = 'grito'; } }) }],
      { q: 'me', t: 'É a sua comemoração. Inteirinha.', plano: 'me', op: [['Entrar no campo e fazer com eles.', { fans: 6, mates: 2 }, 'Pronto. Agora ninguém mais treina hoje.'], ['Ensinar o jeito certo.', { fans: 4, xp: 20 }, 'Eles já fazem melhor que você, mas obrigado.'], ['Ir embora sem atrapalhar.', { coach: 3 }, 'Eu conto para eles na segunda. Vai ser pior.']], r: 'pro:Treinador do sub-13' }, ['', 'Um gesto seu já não é mais só seu.', 'fim']] };
  window.Marcas = { depois, naPartida, toca, despede, tela, editor, previa, proxima, le, monta, M };
})();
