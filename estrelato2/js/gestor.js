/* Modo Treinador, núcleo. Estado: C.tec (T), dentro do mesmo mundo da carreira (js/career.js), com um jogador fictício parado no lugar do usuário.
 * Linha de jogador: [id, nome, num, posIdx, idade, geral, potencial, canhoto, altura, pele, país, fictício].
 * T.p[id] guarda o que muda no seu elenco (físico, ânimo, contrato, números). T.en é o fôlego lido por career.js ao escalar.
 * Nada aqui usa a tela: tudo roda em Node (scratch: r22/vida.js). Os outros gestor-*.js penduram funções em G. */
(function () {
  'use strict';
  const W = typeof window !== 'undefined' ? window : globalThis, G = W.Gestor = {}, K = () => W.Career;
  const R = Math.random, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), vai = L => L[R() * L.length | 0], ri = (a, b) => a + Math.floor(R() * (b - a + 1)), sorte = p => R() < p;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; }, h01 = s => hash(s) / 4294967296;
  const arred = v => { const a = Math.abs(v), m = a < 1e4 ? 100 : a < 1e5 ? 1e3 : a < 1e6 ? 1e4 : a < 1e7 ? 1e5 : 5e5; return Math.round(v / m) * m; };
  const dia = s => Math.floor(new Date(s + 'T00:00:00Z') / 864e5), data = n => new Date(n * 864e5).toISOString().slice(0, 10), soma = (d, n) => data(dia(d) + n), dow = s => new Date(s + 'T00:00:00Z').getUTCDay(), difd = (a, b) => dia(b) - dia(a);
  const din = v => { const s = v < 0 ? '−' : ''; v = Math.abs(v); return s + 'R$ ' + (v >= 1e9 ? (v / 1e9).toFixed(2).replace('.', ',') + ' bi' : v >= 1e6 ? (v / 1e6).toFixed(v < 1e7 ? 1 : 0).replace('.', ',') + ' mi' : v >= 1e3 ? Math.round(v / 1e3) + ' mil' : Math.round(v)); };
  const pos = r => K().POSITIONS[r[3]], LIN = { GK: 'G', CB: 'D', LB: 'D', RB: 'D', CDM: 'M', CM: 'M', CAM: 'M', LM: 'M', RM: 'M', LW: 'A', RW: 'A', ST: 'A' };
  const elenco = C => C.sq[C.clubId], linha = (C, id) => elenco(C).find(r => r[0] === id) || (C.tec.base && C.tec.base.sub.find(r => r[0] === id)) || null, clube = (C, id) => K().clubById(C, id || C.clubId);
  const curto = n => { const p = String(n).split(' '); return p.length > 1 && p[0].length + p[1].length > 13 ? p[p.length - 1] : p.slice(0, 2).join(' '); };
  /* artigo do clube: 'a' para os de nome feminino, 'o' para o resto. ao(C,id) devolve 'ao' ou 'à' */
  const FEM = /^(Ponte Preta|Chapecoense|Ferroviária|Inter de (Limeira|Milão)|Juazeirense|Aparecidense|Tombense|Portuguesa.*|Tuna Luso|União Rondonópolis|ABECAT|Juventus|Atalanta|Roma|Fiorentina|Lazio|Udinese|Cremonese|Real Sociedad.*|Cultural Leonesa|Universidad (de Chile|Católica)|LDU.*)$/, oa = (C, id) => (FEM.test(clube(C, id).name) ? 'a' : 'o'), ao = (C, id) => (oa(C, id) === 'a' ? 'à' : 'ao'), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  Object.assign(G, { oa, ao, pl, K, R, clamp, vai, ri, sorte, hash, h01, arred, dia, data, soma, dow, difd, din, pos, LIN, elenco, linha, clube, curto });

  /* ---------- atributos de 1 a 20 ---------- */
  const ATR = { fin: 'Finalização', lon: 'Chute de longe', pas: 'Passe', cru: 'Cruzamento', dri: 'Drible', dom: 'Domínio', cab: 'Cabeceio', des: 'Desarme', mar: 'Marcação', bpa: 'Bola parada', dec: 'Decisão', vis: 'Visão', poz: 'Posicionamento', mov: 'Sem a bola', fri: 'Frieza', con: 'Concentração', gar: 'Garra', lid: 'Liderança', vel: 'Velocidade', ace: 'Aceleração', agi: 'Agilidade', forca: 'Força', res: 'Resistência', imp: 'Impulsão', ref: 'Reflexo', mao: 'Mãos', sai: 'Saída do gol', aer: 'Jogo aéreo', umx: 'Um contra um', pes: 'Jogo com os pés' };
  const GRUPO = { tec: ['fin', 'lon', 'pas', 'cru', 'dri', 'dom', 'cab', 'des', 'mar', 'bpa'], gol: ['ref', 'mao', 'sai', 'aer', 'umx', 'pes', 'bpa'], men: ['dec', 'vis', 'poz', 'mov', 'fri', 'con', 'gar', 'lid'], fis: ['vel', 'ace', 'agi', 'forca', 'res', 'imp'] };
  const PERFIL = { // desvio típico de cada posição, na escala de 1 a 20
    GK: { fin: -9, lon: -8, pas: -3, cru: -9, dri: -8, dom: -4, cab: -7, des: -8, mar: -8, mov: -7, vis: -2, vel: -3, ace: -2, res: -3, ref: 2, mao: 2, sai: 1, aer: 2, umx: 1, pes: 0, poz: 2 },
    CB: { fin: -7, lon: -6, pas: -1, cru: -6, dri: -5, dom: -2, cab: 3, des: 3, mar: 3, mov: -5, vis: -3, poz: 2, vel: -1, ace: -2, agi: -3, forca: 3, imp: 3, bpa: -6 },
    LB: { fin: -6, lon: -3, pas: 0, cru: 2, dri: 0, cab: -2, des: 2, mar: 1, mov: -1, vis: -1, vel: 2, ace: 2, res: 3, forca: -1, imp: -1, bpa: -3 },
    CDM: { fin: -4, lon: 0, pas: 2, cru: -3, dri: -1, dom: 1, cab: 0, des: 2, mar: 1, poz: 2, vis: 1, dec: 2, mov: -3, vel: -2, ace: -2, res: 2, forca: 1, gar: 2, bpa: -2 },
    CM: { fin: -1, lon: 1, pas: 3, cru: -1, dri: 1, dom: 2, cab: -3, des: 0, mar: -2, vis: 2, dec: 2, mov: 0, vel: -1, res: 2, forca: -1, gar: 1, bpa: 0 },
    CAM: { fin: 1, lon: 2, pas: 3, cru: 1, dri: 3, dom: 3, cab: -4, des: -5, mar: -6, vis: 4, dec: 1, mov: 2, fri: 1, poz: -4, agi: 2, forca: -3, imp: -3, bpa: 2 },
    LM: { fin: 0, lon: 0, pas: 1, cru: 3, dri: 3, dom: 1, cab: -4, des: -2, mar: -3, vis: 1, mov: 1, poz: -2, vel: 3, ace: 3, agi: 2, res: 2, forca: -2, imp: -3, bpa: 0 },
    LW: { fin: 1, lon: 1, pas: 0, cru: 2, dri: 4, dom: 2, cab: -3, des: -6, mar: -7, vis: 0, mov: 2, poz: -5, vel: 4, ace: 4, agi: 3, res: 0, forca: -3, imp: -3, bpa: 0 },
    ST: { fin: 4, lon: 1, pas: -2, cru: -4, dri: 0, dom: 1, cab: 2, des: -7, mar: -7, vis: -2, mov: 4, fri: 3, poz: -5, vel: 1, ace: 1, forca: 2, imp: 2, bpa: -1 } };
  PERFIL.RB = PERFIL.LB; PERFIL.RM = PERFIL.LM; PERFIL.RW = PERFIL.LW; const SO_GOL = GRUPO.gol.slice(0, 6), cacheA = new Map();
  function atr(C, r) { // atributos do jogador; os treinados ficam em T.p[id].at
    const k = r[0] + '|' + r[5] + '|' + r[4]; let a = cacheA.get(k);
    if (!a) { a = {}; const p = pos(r), pf = PERFIL[p], b = 3.4 + (r[5] - 40) * .268, chaves = Object.keys(ATR); for (const q of chaves) { const n = (h01(r[0] + q) - .5) * 5.4, gk = SO_GOL.includes(q); let v = gk && p !== 'GK' ? 1 + h01(r[0] + q) * 3 : b + (pf[q] || 0) + n; if (q === 'lid') v = b - 3 + (r[4] - 24) * .35 + n * 1.4; if (['dec', 'poz', 'con'].includes(q)) v += (r[4] - 25) * .16; if (['vel', 'ace', 'agi'].includes(q)) v -= Math.max(0, r[4] - 30) * .45; if (q === 'forca' || q === 'imp') v += (r[8] - 180) * .12; if (q === 'agi') v -= (r[8] - 178) * .08; a[q] = clamp(Math.round(v), 1, 20); } if (cacheA.size > 6000) cacheA.clear(); cacheA.set(k, a); }
    const e = C && C.tec && C.tec.p[r[0]], d = e && e.at; if (!d) return a; const o = Object.assign({}, a); for (const q in d) o[q] = clamp(Math.round(o[q] + d[q]), 1, 20); return o;
  }
  /* personalidade: fixa por jogador; move reação às conversas, evolução e influência */
  const TRACO = ['profissional', 'ambicioso', 'leal', 'temperamental', 'líder', 'tímido', 'festeiro', 'determinado', 'vaidoso', 'equilibrado', 'equilibrado', 'trabalhador'];
  const PERS = { profissional: [4, 'Treina como joga. Evolui mais rápido.'], ambicioso: [1, 'Quer títulos e clubes maiores.'], leal: [1, 'Veste a camisa. Renova com facilidade.'], temperamental: [-2, 'Explode fácil, para o bem e para o mal.'], líder: [2, 'O grupo escuta quando ele fala.'], tímido: [0, 'Rende mais com apoio do que com cobrança.'], festeiro: [-4, 'Gosta da noite. Precisa de rédea.'], determinado: [3, 'Cresce na pressão.'], vaidoso: [-1, 'Precisa se sentir importante.'], equilibrado: [0, 'Não dá trabalho.'], trabalhador: [3, 'O último a sair do treino.'] };
  const traco = id => TRACO[hash('tr' + id) % TRACO.length];
  Object.assign(G, { ATR, GRUPO, atr, PERS, traco });

  /* ---------- posições ---------- */
  const POSN = { GK: 'Goleiro', CB: 'Zagueiro', LB: 'Lateral esquerdo', RB: 'Lateral direito', CDM: 'Volante', CM: 'Meia central', CAM: 'Meia ofensivo', LM: 'Meia esquerda', RM: 'Meia direita', LW: 'Ponta esquerda', RW: 'Ponta direita', ST: 'Centroavante' }, POSC = { GK: 'GOL', CB: 'ZAG', LB: 'LE', RB: 'LD', CDM: 'VOL', CM: 'MC', CAM: 'MEI', LM: 'ME', RM: 'MD', LW: 'PE', RW: 'PD', ST: 'CA' };
  const encaixe = (C, sl, r) => { const e = C.tec && C.tec.p[r[0]], x = e && e.ps && e.ps[sl]; return Math.max(x ? .8 + .2 * x / 100 : 0, K().encaixe(sl, pos(r))); };
  Object.assign(G, { POSN, POSC, encaixe });

  /* ---------- elenco: estado de cada jogador ---------- */
  const PAPEL = { craque: ['Craque do time', 1.35, .9], titular: ['Titular', 1.12, .72], rodizio: ['Rodízio', 1, .42], reserva: ['Reserva', .86, .15], promessa: ['Promessa', .8, .12], base: ['Base', .5, 0] };
  const salBase = (C, r, div) => K().salarioDe(r[5], div || C.clubs[C.clubId].div);
  function papelDe(C, r) { const L = elenco(C).slice().sort((a, b) => b[5] - a[5]), i = L.indexOf(r); return r[4] <= 20 && i > 10 ? 'promessa' : i < 2 ? 'craque' : i < 12 ? 'titular' : i < 19 ? 'rodizio' : 'reserva'; }
  /* contrato real (data/contratos.js): [fim, clube dono, nome do dono]; só vale enquanto o jogador está no clube do início da carreira */
  const real = (C, cid, r) => { const k = (((C.v27 ? (window.VIRADA27 || {}).ct : window.CONTRATOS) || {})[cid] || {})[r[1]]; return k && k[0] >= C.season ? k : null; }, chute = (C, r) => C.season + (r[4] > 33 ? 0 : Math.floor(h01('ct' + r[0] + C.clubId) * 4));
  function poeReal(C, r, e) { const k = real(C, C.clubId, r); if (!k) return; e.ate = k[0]; if (k.length > 1) { e.emp = k[1] || 'fora'; e.empN = k[2]; e.chegou = 2026; e.opc = arred(K().valor(r[5], r[4]) * 1.1); } }
  function contratosReais(C) { // carreiras antigas: corrige só quem ainda está com o contrato inventado
    const T = C.tec; if (T.ctR) return; T.ctR = 1; if (C.season !== 2026) return; for (const r of elenco(C)) { const e = T.p[r[0]]; if (e && !e.emp && !e.pago && e.ate === chute(C, r)) poeReal(C, r, e); }
  }
  Object.assign(G, { real, contratosReais });
  function ficha(C, r, o) { // cria ou devolve o estado do jogador no seu clube
    const T = C.tec, id = r[0]; let e = T.p[id]; if (e) return e; const pp = o && o.papel || papelDe(C, r), h = h01('ct' + id + C.clubId);
    e = T.p[id] = { papel: pp, sal: o && o.sal || arred(salBase(C, r) * (.8 + h * .4) * (r[4] < 21 ? .6 : 1)), ate: o && o.ate || C.season + (r[4] > 33 ? 0 : Math.floor(h * 4)), multa: 0, chegou: o && o.chegou || (C.season - Math.floor(h01('ch' + id) * 5)), conf: 50, fel: 60, forma: 0, ritmo: o && o.ritmo || 45, carga: 20, j: 0, tit: 0, min: 0, g: 0, a: 0, am: 0, vm: 0, nt: 0, mj: 0, ult: [], evo: 0 };
    if (!o) poeReal(C, r, e); e.multa = arred(K().valor(r[5], r[4]) * (r[4] < 24 ? 3.2 : 2.2)); T.en[id] = T.en[id] == null ? 100 : T.en[id]; return e;
  }
  const media = e => e.j ? e.nt / e.j : 0;
  function limpa(C) { const ids = new Set(elenco(C).map(r => r[0]).concat(C.tec.base.sub.map(r => r[0]), C.tec.empr.map(x => x.r[0]))); for (const id in C.tec.p) if (!ids.has(id)) { delete C.tec.p[id]; delete C.tec.en[id]; } for (const r of elenco(C)) ficha(C, r); }
  /* lesões: por data; C.out (lido pela escalação) é sincronizado a cada dia */
  const LES = [['Pancada no tornozelo', 4, 9], ['Desconforto na coxa', 7, 14], ['Entorse no joelho', 18, 35], ['Lesão muscular na coxa', 16, 32], ['Inflamação no púbis', 20, 45], ['Fratura no pé', 45, 80], ['Lesão no ligamento do joelho', 150, 220]];
  function machuca(C, r, grave) { const T = C.tec, e = ficha(C, r), x = R(), q = LES[grave != null ? grave : x < .38 ? 0 : x < .66 ? 1 : x < .8 ? 3 : x < .9 ? 2 : x < .955 ? 4 : x < .988 ? 5 : 6], fi = G.staff ? G.staff(C, 'fisio') : 10, d = Math.round(ri(q[1], q[2]) * (1.12 - fi * .012)); e.les = { n: q[0], ate: soma(T.hoje, d), de: T.hoje }; C.out[r[0]] = ['L', 99]; return e.les; }
  function medico(C) { const T = C.tec; for (const r of elenco(C)) { const e = T.p[r[0]]; if (!e) continue; if (e.les && e.les.ate <= T.hoje) { delete e.les; e.ritmo = Math.min(e.ritmo, 40); if (C.out[r[0]] && C.out[r[0]][0] === 'L') delete C.out[r[0]]; K().sujou(C); recado(C, { t: 'medico', de: 'Departamento médico', as: `${r[1]} está liberado`, x: `${r[1]} voltou aos treinos com o grupo. Ainda falta ritmo de jogo, então vale dosar os minutos.`, leve: 1 }); } else if (e.les) C.out[r[0]] = ['L', 99]; else if (C.out[r[0]] && C.out[r[0]][0] === 'L') delete C.out[r[0]]; } }
  Object.assign(G, { PAPEL, salBase, papelDe, ficha, media, limpa, machuca, medico });

  /* ---------- caixa de entrada ---------- */
  let conta = 0;
  function recado(C, m) { // {t tipo, de, as assunto, x texto, op:[[rótulo, ação, valor]], para: exige resposta, id: jogador}
    const T = C.tec; m.k = 'm' + (T.uid = (T.uid || 0) + 1); m.d = T.hoje; m.n = m.leve ? 0 : 1; T.cx.unshift(m); if (T.cx.length > 90) { let i = T.cx.length - 1; while (i > 40 && T.cx[i].para && !T.cx[i].ok) i--; T.cx.splice(i, 1); } conta++; return m;
  }
  const pendente = C => C.tec.cx.find(m => m.para && !m.ok && !(m.exp && m.exp < C.tec.hoje));
  function responde(C, k, i) { const m = C.tec.cx.find(x => x.k === k), o = m && m.op && m.op[i]; if (!o || m.ok) return null; const f = G.ACAO[o[1]], x = f ? f(C, m, o[2]) : null; if (x && x.abre) return x; m.ok = 1; m.n = 0; m.esc = o[0]; if (x && x.txt) m.res = x.txt; if (x && x.ef) m.ef = x.ef; return x || {}; }
  G.ACAO = { ok: () => ({}) }; Object.assign(G, { recado, pendente, responde });
  /* medidores gerais: mexe e devolve a lista do que mudou, para a tela mostrar */
  const ROT = { dir: 'Diretoria', torc: 'Torcida', clima: 'Vestiário', coes: 'Entrosamento' };
  function mexe(C, o) { const T = C.tec, L = []; for (const k in o) { if (!ROT[k] || !o[k]) continue; if (k === 'dir') { T.dirx = clamp((T.dirx || 0) + o[k], -30, 30); } else T[k] = clamp(T[k] + o[k], 0, 100); L.push([ROT[k], o[k] > 0 ? 1 : -1]); } return L; }
  const sente = (C, id, conf, fel) => { const e = C.tec.p[id]; if (!e) return; e.conf = clamp(e.conf + (conf || 0), 0, 100); e.fel = clamp(e.fel + (fel || 0), 0, 100); };
  Object.assign(G, { mexe, sente, ROT });

  /* ---------- começo ---------- */
  const ORIGEM = { craque: ['Ex-craque', 'O vestiário respeita quem já levantou taça.', { mot: 15, mid: 13, tat: 8, dis: 9, jov: 9, neg: 10 }], estudioso: ['Estudioso', 'Nunca jogou profissionalmente, mas lê o jogo como poucos.', { tat: 16, neg: 11, jov: 11, mot: 8, dis: 10, mid: 8 }], formador: ['Formador', 'Passou a vida na base, revelando garotos.', { jov: 16, mot: 11, tat: 11, dis: 10, neg: 8, mid: 8 }], sargento: ['Linha-dura', 'Disciplina primeiro. O talento vem depois.', { dis: 16, mot: 10, tat: 11, jov: 9, neg: 9, mid: 9 }], negociador: ['Negociador', 'Entende de gente, de números e de empresários.', { neg: 16, mid: 13, tat: 9, mot: 10, dis: 8, jov: 8 }] };
  const HAB = { tat: 'Tática', mot: 'Motivação', dis: 'Disciplina', jov: 'Formação de jovens', neg: 'Negociação', mid: 'Imprensa' }, LIC = ['Sem licença', 'Licença C', 'Licença B', 'Licença A', 'Licença Pro'];
  Object.assign(G, { ORIGEM, HAB, LIC });
  function nova(o) {
    const C = K().newCareer({ name: '-', pos: 'ST', country: 'BRA', division: K().clubDiv(o.clubId), clubId: o.clubId }); parado(C); C.news = []; C.offers = []; C.talks = []; C.sobj = [];
    const og = ORIGEM[o.origem] || ORIGEM.estudioso;
    C.tec = { v2: 1, ctR: 1, nome: String(o.nome || 'Professor').trim().slice(0, 24) || 'Professor', app: o.app || null, origem: o.origem || 'estudioso', hab: Object.assign({}, og[2]), lic: 1, xp: 0, rep: 20, hoje: C.date, p: {}, en: {}, cx: [], uid: 0, hist: [], tit: [], v: 0, e: 0, d: 0, ult: [], prom: [], empr: [], com: {} };
    assume(C); return C;
  }
  function parado(C) { Object.assign(C.user, { name: 'Técnico', age: 25, injury: { name: 'Técnico', until: '2999-12-31' } }); C.contract.until = 2999; C.loan = null; C.offers = []; C.talks = []; }
  function assume(C) { // chegada a um clube (início ou troca de emprego)
    const T = C.tec, c = clube(C), x = (K().sujou(C), K().tecTime(C, C.clubId)), id = C.clubId; C.out = {}; Object.assign(T, { fin: null, p: {}, en: {}, xi: x.rows.map(r => r[0]), f: C.clubs[id].f || '4-3-3', torc: 52, clima: 58, coes: 48, dirx: 0, dirh: [], desde: T.hoje, nj: 0, empr: [], prom: [], alvo: [], conh: T.conh || {}, listados: {}, prop: [], caps: null, ult: [], vj: { v: 0, e: 0, d: 0, gp: 0, gc: 0 } });
    C.clubs[id].coach = T.nome; T.rep = clamp(Math.max(T.rep, C.clubs[id].rep * .6), 5, 100); T.ct = { sal: arred(K().salarioDe(Math.max(60, x.avg), C.clubs[id].div) * .9), ate: C.season + 2 };
    T.base = { sub: [] }; for (const r of elenco(C)) ficha(C, r); G.iniTatica(C); G.iniComissao(C); G.iniFinancas(C); G.iniBase(C); G.iniDiretoria(C); G.iniTreino(C); G.iniVestiario(C); K().sujou(C);
    const m = T.meta; recado(C, { t: 'dir', de: presid(C), as: `Bem-vindo ${ao(C)} ${c.name}`, x: `A casa é sua, ${T.nome}. O conselho confia no seu trabalho, e a missão desta temporada é clara: ${m.t.toLowerCase()}. Você tem ${din(T.fin.orc.tr)} para contratar e uma folha de até ${din(T.fin.orc.fo)} por mês. Comece conhecendo o elenco e a comissão.` });
    recado(C, { t: 'staff', de: T.com.aux.n, as: 'Primeiras impressões do elenco', x: relatorio(C) }); const cap = T.tats[0].bp.cap, q = linha(C, cap); if (q) recado(C, { t: 'jog', id: q[0], de: q[1], as: 'Em nome do grupo', x: 'Professor, o pessoal pediu para eu dar as boas-vindas. Estamos à disposição. Se quiser reunir todo mundo antes do primeiro treino, é só chamar.', op: [['Marcar a reunião', 'reuniao', 'chegada'], ['Agradecer e seguir', 'ok']] });
  }
  const presid = C => 'Presidente ' + G.nomeFixo('pr' + C.clubId); G.nomeFixo = s => { const A = ['Alberto', 'Carlos', 'Marina', 'Otávio', 'Sérgio', 'Renata', 'Paulo', 'Heitor', 'Lúcia', 'Mauro', 'Edson', 'Vera', 'Rogério', 'Sônia', 'Nelson', 'Fábio'], B = ['Menezes', 'Siqueira', 'Brandão', 'Vasques', 'Lacerda', 'Torres', 'Abreu', 'Fontes', 'Queiroz', 'Dantas', 'Moura', 'Peixoto', 'Galvão', 'Rezende', 'Camargo', 'Bastos']; return A[hash(s) % 16] + ' ' + B[hash('b' + s) % 16]; }; G.presid = presid;
  function relatorio(C) { const x = K().tecTime(C, C.clubId), L = elenco(C).slice().sort((a, b) => b[5] - a[5]), d = {}; x.slots.forEach((s, i) => { const l = LIN[s], q = d[l] = d[l] || [0, 0]; q[0] += x.rows[i][5]; q[1]++; }); const N = { G: 'gol', D: 'defesa', M: 'meio-campo', A: 'ataque' }, o = Object.keys(d).map(k => [k, d[k][0] / d[k][1]]).sort((a, b) => b[1] - a[1]), jv = elenco(C).filter(r => r[4] <= 21).sort((a, b) => b[6] - a[6])[0], vel = elenco(C).filter(r => r[4] >= 32).length;
    return `O setor mais forte é o ${N[o[0][0]].replace(/^defesa$/, 'da defesa')}, e o que mais preocupa é o ${N[o[o.length - 1][0]].replace(/^defesa$/, 'da defesa')}. ${L[0][1]} é a referência técnica. ${jv ? `Entre os garotos, fique de olho em ${jv[1]}, de ${jv[4]} anos. ` : ''}${vel > 6 ? `São ${vel} jogadores com mais de 31 anos: vamos precisar rodar o time.` : 'A média de idade é boa, dá para manter um ritmo forte.'}`; }
  G.relatorio = relatorio;

  /* ---------- diretoria: meta da temporada ---------- */
  function meta(C) {
    const d = C.clubs[C.clubId].div, L = Object.keys(C.clubs).filter(id => C.clubs[id].div === d).map(id => [id, K().tecTime(C, id).avg]).sort((a, b) => b[1] - a[1]), n = L.length, i = L.findIndex(x => x[0] === C.clubId);
    if (n > 30) return i < n * .2 ? { p: 1, t: 'Vencer o grupo e brigar pelo acesso' } : i < n * .5 ? { p: 2, t: 'Terminar entre os dois primeiros do grupo' } : { p: 4, t: 'Passar de fase' };
    return i < 2 ? { p: 2, t: 'Brigar pelo título' } : i < n * .3 ? { p: Math.ceil(n * .3), t: `Terminar entre os ${Math.ceil(n * .3)} primeiros` } : i < n * .65 ? { p: Math.ceil(n * .55), t: 'Ficar na metade de cima da tabela' } : { p: n - Math.max(3, Math.round(n * .2)), t: 'Fugir do rebaixamento' }; // nessas ligas só existe a primeira divisão: ninguém cai
  }
  function tabela(C, d) { const L = K().table(C, d), i = L.findIndex(r => (r.clubId || r.id) === C.clubId), r = L[i] || {}; return { L, eu: i + 1, n: r.p || r.played || r.games || 0, r }; }
  Object.assign(G, { meta, tabela, nova, assume, parado });

  /* ---------- os dias ---------- */
  const proximo = C => K().nextFixture(C);
  function umDia(C) { // vira um dia: treino, recados, dinheiro; não joga partida
    const T = C.tec, ant = T.hoje; T.hoje = soma(T.hoje, 1); if (T.hoje.slice(0, 7) !== ant.slice(0, 7)) G.viraMes(C, ant.slice(0, 7)); medico(C); G.diaTreino(C); G.diaMercado(C); G.diaBase(C); G.diaVestiario(C); G.diaClube(C);
  }
  function continua(C) { // avança até algo pedir atenção. Devolve {t:'jogo'|'recado'|'nada'}
    const T = C.tec; if (T.demitido) return { t: 'demitido' }; const p0 = pendente(C); if (p0) return { t: 'recado', m: p0 };
    for (let g = 0; g < 40; g++) { const f = proximo(C); if (!f) return { t: 'nada' }; if (T.hoje >= f.date) return { t: 'jogo', f }; const n0 = T.uid; umDia(C); if (T.demitido) return { t: 'demitido' }; const p = pendente(C); if (p) return { t: 'recado', m: p }; if (T.uid > n0) { const nv = T.cx.filter(m => m.d === T.hoje && m.n && m.forte)[0]; if (nv) return { t: 'recado', m: nv }; } if (dow(T.hoje) === 1 && T.hoje < f.date) return { t: 'semana' }; }
    return { t: 'nada' };
  }
  Object.assign(G, { proximo, umDia, continua });

  /* ---------- temporada ---------- */
  function fimDeAno(C, e) { // e: resumo de career.js
    const T = C.tec, me = e.clubId, tit = Object.keys(e.champions).filter(k => e.champions[k] === me).map(k => K().DIV_NAME[k] || { CUP: 'Copa do Brasil', UF: 'Estadual', EST: 'Copa Estadual', LIB: 'Libertadores', SUL: 'Sul-Americana' }[k] || k), ps = e.position || 99, ok = !e.relegated && (e.champion || e.promoted || ps <= T.meta.p), B = T.base;
    T.hist.push({ ano: e.season, clube: clube(C, me).name, div: e.division, txt: e.label, ok, v: T.vj.v, e: T.vj.e, d: T.vj.d, cai: !!e.relegated, sobe: !!e.promoted }); tit.forEach(t => T.tit.push([e.season, t, clube(C, me).name])); T.rep = clamp(T.rep + (ok ? 3 : -2) + tit.length * 5 + (e.promoted ? 4 : 0) - (e.relegated ? 5 : 0), 5, 100); G.ganhaXp(C, (ok ? 120 : 40) + tit.length * 150);
    const pr = G.premia(C, e, tit), cul = G.julgaVisao(C, e); mexe(C, { dir: (ok ? 12 : -14) + tit.length * 6 + (e.promoted ? 8 : 0) - (e.relegated ? 12 : 0), torc: (ok ? 5 : -7) + tit.length * 8 });
    const art = Object.entries(T.p).filter(([id]) => linha(C, id)).sort((a, b) => b[1].g - a[1].g)[0], mel = Object.entries(T.p).filter(([id, q]) => q.j > 8 && linha(C, id)).sort((a, b) => media(b[1]) - media(a[1]))[0];
    const out = { ok, label: e.label, tit, sobe: e.promoted, cai: e.relegated, meta: T.meta.t, ano: e.season, premio: pr, visao: cul, campanha: Object.assign({}, T.vj), artilheiro: art ? [linha(C, art[0])[1], art[1].g] : null, melhor: mel ? [linha(C, mel[0])[1], media(mel[1])] : null };
    const fer = Math.max(0, difd(T.hoje, C.date)); for (const p of T.prom) { p.ate = soma(p.ate, fer); if (p.k === 'min' && T.p[p.id]) p.m0 -= T.p[p.id].min; } // as férias não contam no prazo e os minutos já dados continuam valendo
    T.hoje = C.date; for (const id in T.p) { const q = T.p[id]; q.car = q.car || [0, 0, 0]; q.car[0] += q.j; q.car[1] += q.g; q.car[2] += q.a; Object.assign(q, { j: 0, tit: 0, min: 0, g: 0, a: 0, am: 0, vm: 0, nt: 0, mj: 0, ult: [], ritmo: 35, carga: 10, ovr0: null }); delete q.les; T.en[id] = 100; } C.out = {}; T.vj = { v: 0, e: 0, d: 0, gp: 0, gc: 0 };
    G.viraAnoContratos(C); G.viraAnoBase(C); limpa(C); completaElenco(C); K().sujou(C); T.meta = meta(C); G.viraAnoFinancas(C, e); G.iniVisao(C); T.nj = 0; T.conv = null;
    if (T.ct.ate < C.season && G.confianca(C).t > 46) { T.ct.ate = C.season + 1; recado(C, { t: 'dir', de: presid(C), as: 'Seu contrato foi estendido', x: `O conselho renovou com você até ${T.ct.ate}.` }); }
    out.fora = T.ct.ate < C.season || G.confianca(C).t < 24; if (out.fora) demite(C, T.ct.ate < C.season ? 'Seu contrato acabou e não houve acordo.' : 'O conselho decidiu mudar de rumo depois da temporada.'); else if (ok && sorte(.7)) T.conv = G.vagas(C, 1);
    recado(C, { t: 'dir', de: presid(C), as: `Temporada ${C.season}: ${T.meta.t.toLowerCase()}`, x: `${ok ? 'O conselho gostou do ano que passou.' : 'O ano ficou abaixo do que o clube esperava.'} Para ${C.season}, a missão é ${T.meta.t.toLowerCase()}. Orçamento de contratações: ${din(T.fin.orc.tr)}. Folha máxima: ${din(T.fin.orc.fo)} por mês.` }); return out;
  }
  function completaElenco(C) { // ninguém fica sem gente para jogar: sobe da base ou contrata livre
    const L = elenco(C), us = () => new Set(L.map(x => x[2])), min = { GK: 2, CB: 4, LB: 1, RB: 1, CDM: 2, CM: 2, ST: 2 }, md = K().tecTime(C, C.clubId).avg, sb = []; for (const p in min) { let n = L.filter(r => pos(r) === p).length; while (n < min[p]) { const b = C.tec.base.sub.filter(r => pos(r) === p).sort((a, z) => z[5] - a[5])[0]; if (b && b[5] > md - 16) { C.tec.base.sub.splice(C.tec.base.sub.indexOf(b), 1); b[2] = K().numeroLivre(us(), p); L.push(b); delete C.tec.p[b[0]]; ficha(C, b, { papel: 'promessa' }); sb.push(b[1]); } else { const r = K().geraJog(C, 'g' + (C.uid++), p, md - ri(3, 7), ri(22, 31), K().numeroLivre(us(), p), K().paisDe(C.clubId)); L.push(r); ficha(C, r, { ate: C.season + 1 }); sb.push(r[1]); } n++; } }
    while (L.length < 20) { const p = vai(['CM', 'CAM', 'LW', 'RW', 'CB']), r = K().geraJog(C, 'g' + (C.uid++), p, md - ri(4, 8), ri(20, 30), K().numeroLivre(us(), p), K().paisDe(C.clubId)); L.push(r); ficha(C, r, { ate: C.season + 1 }); sb.push(r[1]); }
    if (sb.length) recado(C, { t: 'staff', de: C.tec.com.dir.n, as: 'Elenco completado', x: `Faltava gente para algumas posições, então fechamos com ${sb.slice(0, 6).join(', ')}${sb.length > 6 ? ' e outros' : ''}.` }); K().sujou(C);
  }
  function demite(C, x) { const T = C.tec; if (T.demitido) return; T.demitido = { x, d: T.hoje }; T.vagas = G.vagas(C, -1); T.rep = clamp(T.rep - 6, 5, 100); }
  function novoEmprego(C, id) { // quem estava emprestado volta ao dono, o clube antigo ganha outro técnico e o calendário anda até o próximo jogo do novo (se ele já terminou o ano, começa o seguinte)
    const T = C.tec, v = C.clubId, L = elenco(C), us = c => new Set(C.sq[c].map(r => r[2])), vai1 = (r, c) => { r[2] = K().numeroLivre(us(c), pos(r), r[2]); C.sq[c].push(r); }; for (const r of L.slice()) { const e = T.p[r[0]]; if (e && e.emp && C.sq[e.emp]) { L.splice(L.indexOf(r), 1); vai1(r, e.emp); } } for (const x of T.empr) vai1(x.r, v); T.empr = []; C.clubs[v].coach = null; C.clubs[id].coach = T.nome;
    K().admVai(C, id); if (C.date > T.hoje.slice(0, 4) + '-12-31') T.hoje = C.date; C.news = []; parado(C); T.demitido = null; T.vagas = null; T.conv = null; T.cx = []; assume(C); completaElenco(C); }
  function ganhaXp(C, n) { const T = C.tec; T.xp += n; const sobe = []; while (T.xp >= 100 + T.lic * 40 + Object.values(T.hab).reduce((a, b) => a + b, 0) * 2) { T.xp -= 100 + T.lic * 40 + Object.values(T.hab).reduce((a, b) => a + b, 0) * 2; T.pts = (T.pts || 0) + 1; sobe.push(1); } return sobe.length; }
  Object.assign(G, { fimDeAno, completaElenco, demite, novoEmprego, ganhaXp });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})();
