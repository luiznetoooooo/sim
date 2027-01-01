/* Cabelo: o trote da cabeça raspada na subida para o profissional, o cabelo que cresce com os dias da carreira e o barbeiro.
 * Estado no save: C.cab = { b: dias de cabelo no último corte, d: data desse corte, auto: 1 enquanto cresce sozinho }.
 * Carreira antiga não tem C.cab: conta como cabelo comprido, com todos os cortes liberados. */
(() => {
  'use strict'; const D = window.__dbg, H = window.Historia, { S, act, ui } = D, { esc, hub, save, toast } = ui, P = Math.PI;
  const DIAS = [0, 14, 40, 75, 75, 75, 140, 140, 220, 220, 40, 75, 75, 75, 220, 220], NOMES = () => (window.Players3D && window.Players3D.HAIR_LABELS) || [], FASE = [[220, [9, 6]], [140, [4, 6]], [75, [5, 12]], [40, [2, 2]], [14, [1, 1]], [0, [0, 0]]];
  const dn = d => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5), cab = C => C.cab || (C.cab = { b: 999, d: C.date });
  const dias = C => { const c = cab(C); return Math.max(0, c.b + dn(C.date) - dn(c.d)); };
  const tipo = C => { let h = 0; for (const x of String(C.user.name)) h = (h * 31 + x.charCodeAt(0)) >>> 0; return h % 2; };      // liso ou cacheado
  function passa(C) { const c = cab(C); if (!c.auto) return; const q = dias(C); C.user.app.hair = FASE.find(f => q >= f[0])[1][tipo(C)]; }
  function corta(C, k) { const c = cab(C); if (k < 0) { c.auto = 1; c.esp = 1; return; } C.cab = { b: Math.min(dias(C), DIAS[k]), d: C.date, auto: k === 0 ? 1 : 0 }; C.user.app.hair = k; }

  /* ---------- barbeiro, na aba Aparência ---------- */
  act.barb = () => { S.barb = S.C.user.app.hair | 0; hub(); };
  act.barbv = v => { S.barb = +v; hub(); };
  act.barbx = () => { S.barb = null; hub(); };
  act.barbok = () => { const k = S.barb; corta(S.C, k); S.barb = null; save(); hub(); toast(k ? `Corte novo: ${NOMES()[k].toLowerCase()}.` : 'Cabeça raspada. O cabelo volta a crescer a partir de hoje.'); };
  const sub0 = act.sub; act.sub = v => { S.barb = null; sub0(v); };
  const falta = n => n < 14 ? `Falta${n > 1 ? 'm' : ''} ${n} dia${n > 1 ? 's' : ''}` : n < 60 ? `Faltam ${Math.ceil(n / 7)} semanas` : `Faltam ${Math.ceil(n / 30)} meses`;
  function tela(C) {
    const q = dias(C), at = C.user.app.hair | 0, L = NOMES().map((n, k) => ({ n, k, f: DIAS[k] - q })).sort((a, b) => DIAS[a.k] - DIAS[b.k] || a.k - b.k);
    return `<div class="pane-h barb"><h2 class="d2">Barbeiro</h2><p class="cap">${q > 900 ? 'Cabelo comprido: todos os cortes estão liberados' : `${q} dias desde a máquina zero. Corte curto demora para voltar a crescer`}</p></div>
      <div class="scroll" data-k="barb"><div class="barb-g">${L.map(o => `<button data-a="barbv" data-v="${o.k}" aria-pressed="${o.k === S.barb}" ${o.f > 0 ? 'disabled' : ''}><b>${esc(o.n)}</b><small>${o.f > 0 ? falta(o.f) : o.k === at ? 'Seu corte de hoje' : 'Liberado'}</small></button>`).join('')}</div></div>
      <div class="mk-foot"><button class="btn quiet" data-a="barbx">Voltar</button><button class="btn main" data-a="barbok" ${S.barb === at ? 'disabled' : ''}>Cortar assim</button></div>`;
  }

  /* ---------- cenas ---------- */
  function proxima(C, h) {
    if (!C.cab) return null; if (C.cab.novo && !h.trote && !C.apps) return 'trote';
    if (C.cab.auto && !C.user.injury && dias(C) >= (C.cab.esp ? 140 : 75) && (h.barbeiro || 0) < (C.cab.esp ? 2 : 1)) return 'barbeiro';
    return null;
  }
  if (H) {
    const { SET, tex, letra, sorte } = H.pecas, CN = H.CENAS;
    const some = (K, a, v) => { a.root.visible = v; };
    /* máquina de cortar na mão direita de alguém: segue a mão e treme de leve */
    const maquina = (K, a) => { const g = K.grupo(0, 0, 0, 0); K.box(.045, .15, .04, '#1b1e22', 0, 0, 0, g); K.box(.05, .03, .045, '#c9ced3', 0, .085, 0, g); K.maq = g; K.frames.push(t => { if (!a.pl.joint) return; const u = a.pl.joint(13); g.position.copy(u); g.position.y += .03 + Math.sin(t * 40) * .002; g.rotation.set(.9, a.root.rotation.y, 0); }); return g; };
    const tufos = (K, x, z, c) => { const r = sorte(12), L = []; for (let i = 0; i < 26; i++) { const m = K.poe(new K.H.SphereGeometry(.03 + r() * .025, 7, 5), c, x + (r() - .5) * .8, .02, z + (r() - .5) * .7); m.scale.set(1.5, .35, .9); m.rotation.y = r() * 6; m.visible = false; L.push(m); } return L; };
    const cor = o => (window.Players3D.HAIR_COLORS || [])[o.C.user.app.hairColor | 0] || '#17110d';
    SET.barbearia = (K, o) => {
      K.sala(5.6, 5.2, 2.9, { parede: '#e8dfc9', piso: tex(512, 512, (x, w) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#22262a' : '#efe9d8'; x.fillRect(i * w / 8, j * w / 8, w / 8, w / 8); } }, [2, 2]), brilho: .5, faixa: ['#b3321f', .14, 1.02] });
      K.luz({ c: 0xfff0d6, f: 1.5, p: [3, 5.2, 3.2] }, 0xfff8ea, 0x7a6a54, .7, [[0xffe2b0, .5, 0, 2.3, -1.6]]);
      [-1.5, .1, 1.7].forEach(x => { K.box(1.16, 1.36, .05, '#5b3a24', x, 1.66, -2.56); const e = K.quadro(tex(256, 300, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#cfe3ea'); g.addColorStop(.5, '#9fbac6'); g.addColorStop(1, '#dcebf0'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(w * .15, h); c.lineTo(w * .45, 0); c.lineTo(w * .6, 0); c.lineTo(w * .3, h); c.fill(); }), 1.02, 1.22, x, 1.66, -2.52, 0, 0); });
      K.box(5, .07, .42, '#5b3a24', 0, .88, -2.34); const r = sorte(8); for (let i = 0; i < 16; i++) { const a = .03 + r() * .015, h = .1 + r() * .14; K.cil(a, a, h, ['#b3321f', '#f2c12e', '#1f5f8f', '#f4efe0', '#2f7a45'][i % 5], -2.2 + i * .29, .92 + h / 2, -2.38, null, 10); }
      K.cadeira(.1, -.5, 0, '#a5261b', 1); K.cil(.3, .34, .08, '#b9bec3', .1, .04, -.5); K.quadro(tex(128, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = -2; i < 10; i++) { c.fillStyle = i % 2 ? '#c4301f' : '#1f4f9f'; c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64 - 70); c.lineTo(w, i * 64 - 38); c.lineTo(0, i * 64 + 32); c.fill(); } }), .22, .9, 2.6, 1.7, -2.5, 0, 0);
      K.quadro(tex(900, 200, (c, w, h) => { c.fillStyle = '#17211b'; c.fillRect(0, 0, w, h); letra(c, 'BARBEARIA DO TONHO', w / 2, h / 2, 84, w * .92, '#f2c12e'); }), 2.5, .52, 0, 2.62, -2.5, 0, 0);
      [-1.9, 1.95].forEach(x => K.cadeira(x, 1.1, x < 0 ? P / 2 : -P / 2, '#2b3138'));
    };
    CN.trote = { nome: 'O trote', set: 'vestiario', monta(K, o) {
      const me = { me: 1 }, pos = [0, -1.15, .1]; K.cadeira(pos[0], pos[1] - .07, pos[2], '#20262b');
      const a = K.gente('me', me, ...pos, { senta: 1, pose: 'joelho' }), b = K.gente('me2', Object.assign({ cab: 0 }, me), ...pos, { senta: 1, pose: 'joelho' }); some(K, b, false); K.antes = a; K.depois = b;
      const cap = K.gente('cap', { h: 186, skin: 3, hair: 0, hc: 0, barba: 3, kit: o.kit, num: 3, curta: 1 }, .1, -1.72, .05, { pose: 'mostra' }); maquina(K, cap); K.tufos = tufos(K, 0, -1.1, cor(o));
      [[-1.25, -.9, 1.1, 'festa', 8], [1.3, -1.1, -1.1, 'papel', 10], [-1.9, -2.2, .7, 'cruza', 5], [2.05, -2.0, -.8, 'cintura', 6], [-1.0, -2.45, .3, 'festa', 7]].slice(0, o.low ? 3 : 5).forEach((q, i) => { const g = K.gente('c' + i, { h: 176 + i * 2, skin: [1, 4, 2, 0, 3][i], hair: [5, 7, 2, 10, 12][i], hc: i % 3, barba: i % 4, kit: o.kit, num: q[4], curta: 1 }, q[0], q[1], q[2], { pose: q[3] }); if (i === 1) g.leva = K.box(.08, .15, .012, '#111417', 0, 0, 0); }); },
      planos: { ini: [[2.6, 1.75, 2.3], [-.1, 1.15, -1.5], 42, [-.6, -.1, -.3]], cap: [[-.75, 1.5, .35], [.08, 1.5, -1.7], 32, [.12, 0, -.1]], me: [[.5, 1.3, .55], [0, 1.18, -1.15], 32, [-.1, 0, -.18]], corte: [[-.9, 1.55, -.3], [.02, 1.3, -1.3], 34, [.2, .02, -.1]], chao: [[.7, .9, .2], [0, .1, -1.0], 36, [-.1, -.1, -.1]], todos: [[-2.4, 1.6, 1.6], [.1, 1.15, -1.6], 44, [.5, 0, -.3]], fim: [[0, 1.3, 1.1], [0, 1.2, -1.15], 30, [0, 0, -.35]] },
      roteiro: o => [['', `Primeiro dia no profissional do ${o.clube}. A porta do vestiário se fecha atrás de você.`, 'ini'], ['cap:Capitão', 'Subiu da base, passa na máquina. Foi assim comigo, foi assim com todo mundo aqui.', 'cap'],
        { q: 'me', t: 'Já tem uma cadeira no meio do vestiário.', plano: 'me', op: [['Pode raspar. Eu esperei a vida toda por isso.', { mates: 8 }, 'Olha aí! Esse já é dos nossos!'], ['Deixa que eu começo.', { mates: 6, fans: 2 }, 'Ele pegou a máquina! Filma, filma!'], ['Tem certeza de que isso é obrigatório?', { mates: 3, coach: 1 }, 'Está no contrato. Você não leu a última página?']], r: 'cap:Capitão' },
        ['', 'A máquina liga. O vestiário inteiro conta junto.', 'corte', { dur: 3.4, run: K => { K.tufos.slice(0, 12).forEach(m => { m.visible = true; }); K.atores.forEach(a => { if (a.id[0] === 'c') a.humor = 'feliz'; }); } }],
        ['', 'Anos de cabelo no chão, em um minuto.', 'chao', { dur: 3, run: K => { K.tufos.forEach(m => { m.visible = true; }); some(K, K.antes, false); some(K, K.depois, true); } }],
        ['cap:Capitão', `Pronto, ${o.pnome}. Agora você é profissional.`, 'todos', { run: K => { K.atores.forEach(a => { if (/^c\d/.test(a.id) && a.id !== 'c1') a.base = 'festa'; a.humor = a.id === 'me2' ? 'feliz' : 'grito'; }); K.maq.visible = false; K.a.cap.base = 'cintura'; } }], ['', 'O cabelo cresce de novo. Este dia, só uma vez.', 'fim']] };
    CN.barbeiro = { nome: 'No barbeiro', set: 'barbearia', monta(K, o) {
      K.antes = K.gente('me', { me: 1, kit: { shirt: '#f1ede2', shirt2: '#f1ede2', pattern: 'solid', shorts: '#2c3850', socks: '#2c3850', calca: '#2c3850', num: '#f1ede2' } }, .1, -.43, 0, { senta: 1, pose: 'joelho' });
      const b = K.gente('bar', { h: 174, skin: 2, hair: 4, hc: 5, barba: 4, cor: '#f4f1e8', calca: '#20252b' }, .2, -1.02, -.05, { pose: 'mostra' }); maquina(K, b); K.gente('cli', { h: 178, skin: 4, hair: 6, hc: 0, barba: 1, cor: '#2f6a8a', calca: '#2a2e38' }, 1.88, 1.1, -P / 2, { senta: 1, pose: 'papel', longe: 1 }); K.tufos = tufos(K, .1, -.45, cor(o)); },
      planos: { ini: [[-2.2, 1.7, 2.1], [.15, 1.15, -.9], 42, [.5, -.1, -.3]], bar: [[-.7, 1.55, .9], [.18, 1.45, -1.0], 32, [.1, 0, -.12]], me: [[.65, 1.3, 1.15], [.1, 1.16, -.45], 30, [-.12, 0, -.15]], corte: [[-.95, 1.5, .35], [.1, 1.25, -.6], 34, [.2, .03, -.1]], fim: [[.1, 1.28, 1.6], [.1, 1.18, -.45], 28, [0, 0, -.3]] },
      roteiro: o => { const L = o.C.cab && o.C.cab.esp ? [[9, 'Deixa comprido.'], [8, 'Um rabo de cavalo.'], [7, 'Quero trança nagô.'], [6, 'Black power.']].filter(x => DIAS[x[0]] <= dias(o.C)).concat([[4, 'Penteado para trás.'], [2, 'Curto, sem inventar.']]).slice(0, 4) : [[2, 'Curto, sem inventar.'], [3, 'Topete.'], [10, 'Moicano.'], [12, 'Cachos em cima, degradê do lado.']];
        const diz = { 2: 'Clássico. Sua mãe vai aprovar.', 3: 'Topete segura até o gol de cabeça. Depois é com você.', 10: 'Corajoso! Se fizer gol domingo, metade do bairro vem pedir igual.', 12: 'Esse degradê eu faço de olho fechado. Mas vou fazer de olho aberto.', 9: 'Só acertar as pontas, então. Vai voar no vento.', 8: 'Fica firme até nos acréscimos.', 7: 'Senta confortável, que vai demorar.', 6: 'Esse pede respeito. Deixa comigo.', 4: 'Um pouco de pomada e pronto.' };
        return [['', o.C.cab && o.C.cab.esp ? 'O cabelo já passou da orelha.' : 'Dois meses e meio depois do trote.', 'ini'], ['bar:Seu Tonho, barbeiro', 'Seu cabelo já cresceu! Da última vez que vi uma foto sua, dava para ver o pensamento.', 'bar'], { q: 'me', t: 'Qual corte vai ser?', plano: 'me', op: L.map(x => [x[1], { cab: x[0] }, diz[x[0]]]).concat(o.C.cab && o.C.cab.esp ? [] : [['Deixa crescer mais.', { cab: -1 }, 'Então só vou arrumar o pezinho. Volta quando estiver grande.']]), r: 'bar:Seu Tonho, barbeiro' },
          ['', 'A tesoura trabalha. O assunto é sempre o mesmo: futebol.', 'corte', { dur: 3, run: K => K.tufos.forEach((m, i) => { m.visible = i % 2 === 0; }) }], ['bar:Seu Tonho, barbeiro', 'Olha no espelho. Ficou ou não ficou?', 'fim', { run: K => { const k = o.C.user.app.hair, a = K.gente('me2', { me: 1, cab: k, kit: { shirt: '#f1ede2', shirt2: '#f1ede2', pattern: 'solid', shorts: '#2c3850', socks: '#2c3850', calca: '#2c3850', num: '#f1ede2' } }, .1, -.43, 0, { senta: 1, pose: 'joelho' }); some(K, K.antes, false); a.humor = 'feliz'; K.a.bar.base = 'cintura'; K.maq.visible = false; } }]]; } };
  }
  window.Cabelo = { proxima, passa, corta, tela, dias, DIAS };
})();
