/* Um troféu para cada campeonato: desenhos próprios, com a mesma receita no palco (3D) e na estante de prêmios (SVG).
 * p: perfil [raio, altura] girado em torno do eixo; seg: lados; m: metal; alca; topo; disco: raio do prato; base: cor do pé. */
window.Trofeus = (() => {
  'use strict';
  const TI = '#241a14', METAL = { ouro: ['#f2b21b', '#fbe08a', '#b87812'], prata: ['#d5dce4', '#ffffff', '#8b98a8'], bronze: ['#cf7f3e', '#f4bd86', '#8f4d1e'], rosa: ['#eab07c', '#ffe0c0', '#a86a3c'] };
  const copa = (r, y0, y1, h) => [[0, y0], [r * .55, y0 + .03], [r * .88, y0 + (y1 - y0) * .35], [r, y0 + (y1 - y0) * .7], [r * .95, y1 - .015], [r * (h || 1.08), y1]], pe = (r, y) => [[0, .09], [r, .09], [r * .9, .11], [.03, .14], [.02, y - .03], [.036, y - .015], [.024, y]];
  const R = {
    A: { m: 'ouro', base: '#0d8a48', p: [[0, .09], [.07, .09], [.046, .16], [.036, .24], [.05, .33], [.088, .41], [.1, .43], [.1, .445], [0, .445]], topo: 'estrela' },
    B: { m: 'prata', base: '#0d3b7c', p: [[0, .09], [.075, .09], [.05, .15], [.036, .22], [.05, .3], [.086, .37], [.092, .385], [0, .385]], seg: 6, topo: 'estrela' },
    C: { m: 'bronze', base: '#7a3010', p: [...pe(.075, .24), ...copa(.095, .24, .42)], seg: 6, alca: 'fina' },
    D: { m: 'rosa', base: '#0a5358', p: [...pe(.07, .22), ...copa(.085, .22, .38)], seg: 8, topo: 'bola' },
    CUP: { m: 'ouro', base: '#1b2850', p: [...pe(.085, .22), ...copa(.112, .22, .43)], alca: 'grande', topo: 'bola' },
    EST: { m: 'ouro', base: '#7c1b2c', p: [[0, .09], [.07, .09], [.03, .13], [.024, .18], [0, .18]], disco: .15 },
    LIB: { m: 'prata', base: '#5a351d', p: [[0, .09], [.094, .09], [.094, .2], [.05, .215], [.03, .24], [.06, .27], [.1, .33], [.112, .41], [.1, .46], [.118, .475]], alca: 'media', topo: 'bola', placas: 1 },
    SUL: { m: 'prata', base: '#0a3470', p: [[0, .09], [.05, .09], [.032, .14], [.03, .2], [.05, .32], [.08, .44], [.094, .5], [.08, .49], [0, .4]], aneis: [.16, .3] },
    ING: { m: 'prata', base: '#7c2094', p: [...pe(.085, .23), [0, .23], [.06, .25], [.1, .31], [.104, .39], [.09, .42], [.05, .445], [0, .45]], alca: 'media', topo: 'coroa' },
    ESP: { m: 'prata', base: '#7d1420', p: [[0, .09], [.08, .09], [.05, .13], [.045, .17], [.085, .22], [.118, .31], [.122, .42], [.112, .46], [.13, .475]], alca: 'dupla' },
    ITA: { m: 'ouro', base: '#0a4a7a', p: [[0, .09], [.07, .09], [.05, .12], [.05, .2], [.066, .22], [.05, .24], [.05, .33], [.07, .36], [.092, .4], [.096, .43], [0, .43]], faixa: ['#1484a8', .2, .068], topo: 'bola' },
    GER: { m: 'prata', base: '#7a0d12', p: [[0, .09], [.06, .09], [.026, .12], [.022, .16], [0, .16]], disco: .175, gemas: '#2f8a44' },
    FRA: { m: 'ouro', base: '#16256b', p: [[0, .09], [.075, .09], [.07, .12], [.042, .3], [.075, .46], [.07, .47], [0, .47]], seg: 6 },
    POR: { m: 'prata', base: '#0b5038', p: [...pe(.08, .2), ...copa(.1, .2, .45, 1.2)], alca: 'grande' },
    NED: { m: 'prata', base: '#d8601c', p: [[0, .09], [.065, .09], [.03, .12], [.024, .17], [0, .17]], disco: .16, gemas: '#d8601c' },
    ARG: { m: 'prata', base: '#12507e', p: [[0, .09], [.07, .09], [.045, .12], [.04, .34], [.07, .37], [.03, .385], [0, .385]], faixa: ['#4a9ccc', .2, .05], topo: 'sol' },
    UCL: { m: 'prata', base: '#0c1a5e', p: [[0, .09], [.07, .09], [.034, .12], [.03, .15], [.07, .19], [.116, .28], [.108, .38], [.082, .44], [.09, .5], [.104, .515]], alca: 'orelha' },
    UEL: { m: 'prata', base: '#4a1c08', p: [[0, .09], [.092, .09], [.082, .13], [.06, .17], [.07, .27], [.1, .42], [.108, .5], [.098, .5], [0, .42]], seg: 8, aneis: [.16] },
    UECL: { m: 'prata', base: '#0c3a20', p: [[0, .09], [.066, .09], [.034, .15], [.03, .22], [.052, .34], [.078, .44], [.09, .52], [.08, .52], [0, .44]], seg: 5, aneis: [.2, .33] },
    CDM: { m: 'ouro', base: '#2f8a44', p: [[0, .09], [.085, .09], [.08, .13], [.045, .18], [.036, .25], [.056, .33], [.078, .38], [0, .4]], topo: 'globo', aneis: [.115] },
    SEL: { m: 'ouro', base: '#06235c', p: [...pe(.08, .22), ...copa(.1, .22, .43)], alca: 'media', topo: 'estrela' }
  };
  // segunda divisão: parente menor do troféu principal, em outro metal
  for (const [k, pai, m, base] of [['ING2', 'POR', 'prata', '#12386b'], ['ESP2', 'CUP', 'rosa', '#0f4b5c'], ['ITA2', 'B', 'rosa', '#0d4f45'], ['GER2', 'GER', 'bronze', '#4a1526'], ['FRA2', 'FRA', 'prata', '#1f4a7a'], ['POR2', 'SEL', 'bronze', '#3d5a1e'], ['NED2', 'EST', 'bronze', '#5a3210'], ['ARG2', 'ITA', 'prata', '#2c4a66']]) R[k] = { ...R[pai], m, base, gemas: null, faixa: R[pai].faixa && [base, ...R[pai].faixa.slice(1)], topo: k === 'ING2' ? 'estrela' : R[pai].topo };
  // copas nacionais e supercopas
  [['CIN', 'POR', 'prata', '#431463'], ['CES', 'UCL', 'ouro', '#7d1420'], ['CIT', 'SUL', 'ouro', '#0a4a7a'], ['CAL', 'CUP', 'ouro', '#7a0d12'], ['CFR', 'LIB', 'prata', '#16256b'], ['CPT', 'CUP', 'prata', '#0b5038'], ['CHO', 'SEL', 'prata', '#d8601c'], ['CAR', 'CUP', 'ouro', '#4a9ccc'], ['SBR', 'FRA', 'prata', '#1b7a3a'], ['SIN', 'GER', 'prata', '#431463'], ['SES', 'UEL', 'prata', '#7d1420'], ['SIT', 'FRA', 'prata', '#0a4a7a'], ['SAL', 'NED', 'prata', '#7a0d12'], ['SFR', 'UECL', 'ouro', '#16256b'], ['SPT', 'UEL', 'bronze', '#0b5038'], ['SHO', 'GER', 'ouro', '#d8601c'], ['SAR', 'UECL', 'prata', '#4a9ccc'], ['REC', 'SEL', 'ouro', '#5e1a24'], ['SUE', 'UEL', 'ouro', '#0c1a5e']].forEach(([k, pai, m, base]) => { if (R[pai]) R[k] = { ...R[pai], m, base, gemas: R[pai].gemas && base, faixa: R[pai].faixa && [base, ...R[pai].faixa.slice(1)], topo: k[0] === 'C' ? 'bola' : 'estrela' }; });
  const NOMES = [[/sub-?20/i, 'SEL'], [/mundo/i, 'CDM'], [/copa do brasil/i, 'CUP'], [/libertadores/i, 'LIB'], [/sul-?americana/i, 'SUL'], [/conference/i, 'UECL'], [/europa league/i, 'UEL'], [/campe[õo]es/i, 'UCL']];
  const chave = nome => { nome = String(nome || ''); if (R[nome]) return nome; const ex = window.Career && Object.keys(window.Career.DIV_NAME).find(k => window.Career.DIV_NAME[k] === nome && R[k]); if (ex) return ex; for (const [e, k] of NOMES) if (e.test(nome)) return k; const k = window.Temas && Temas.de ? Temas.de(nome) : null; return R[k] ? k : 'EST'; };
  const fimDe = t => t.disco ? t.p[t.p.length - 1][1] + 2 * t.disco - .012 : Math.max(...t.p.map(q => q[1]));
  const ALCA = { fina: [.055, .008], media: [.07, .01], grande: [.088, .012], dupla: [.05, .009], orelha: [.1, .013] };
  const meio = t => { const q = t.p.reduce((a, b) => b[1] > .2 && b[0] > a[0] ? b : a, [0, 0]); return [q[0], t.alca === 'orelha' ? .37 : q[1] - .03]; };

  function grupo(nome, std) { // std(cor, aspereza, metal) → material
    const H = window.THREE, t = R[chave(nome)], q = new H.Group(), M = METAL[t.m], met = std(M[0], .26, .72), claro = std(M[1], .3, .6), bs = std(t.base, .45, .1), poe = (ge, m, x, y, z) => { const o = new H.Mesh(ge, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; q.add(o); return o; };
    poe(new H.CylinderGeometry(.095, .105, .09, 32), bs, 0, .045); poe(new H.CylinderGeometry(.099, .1, .016, 32), met, 0, .07);
    const g = new H.LatheGeometry(t.p.map(a => new H.Vector2(a[0], a[1])), t.seg || 36); met.side = H.DoubleSide; if (t.seg) { met.flatShading = true; } poe(g, met);
    for (const y of t.aneis || []) { const r = raio(t, y); const a = poe(new H.TorusGeometry(r + .006, .008, 8, 28), claro, 0, y); a.rotation.x = Math.PI / 2; }
    if (t.faixa) poe(new H.CylinderGeometry(t.faixa[2], t.faixa[2], .034, 28), std(t.faixa[0], .4, .2), 0, t.faixa[1] + .02);
    if (t.placas) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, o = poe(new H.BoxGeometry(.045, .06, .006), claro, Math.sin(a) * .094, .145, Math.cos(a) * .094); o.rotation.y = a; }
    if (t.alca) { const [r, e] = ALCA[t.alca], [x, y] = meio(t); for (const s of [1, -1]) for (const dy of t.alca === 'dupla' ? [.045, -.06] : [0]) { const a = poe(new H.TorusGeometry(r, e, 10, 26, Math.PI * 1.1), claro, (x - .012) * s, y + dy); a.rotation.z = s > 0 ? -Math.PI * .55 : Math.PI * .45; if (t.alca === 'orelha') a.scale.set(1, .8, 1); } }
    const y = fimDe(t);
    if (t.disco) { const c = y - t.disco, d = poe(new H.CylinderGeometry(t.disco, t.disco, .018, 40), met, 0, c); d.rotation.x = Math.PI / 2; for (const s of [1, -1]) { const d2 = poe(new H.CylinderGeometry(t.disco * .5, t.disco * .5, .008, 32), claro, 0, c, s * .012); d2.rotation.x = Math.PI / 2; const an = poe(new H.TorusGeometry(t.disco * .78, .006, 6, 36), claro, 0, c, s * .01); if (t.gemas) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; poe(new H.SphereGeometry(.014, 10, 8), std(t.gemas, .3, .2), Math.cos(a) * t.disco * .78, c + Math.sin(a) * t.disco * .78, s * .012); } } }
    if (t.topo === 'bola') poe(new H.IcosahedronGeometry(.045, 1), claro, 0, y + .035); else if (t.topo === 'globo') { poe(new H.SphereGeometry(.078, 24, 16), met, 0, y + .055); const a = poe(new H.TorusGeometry(.08, .006, 6, 30), claro, 0, y + .055); a.rotation.x = Math.PI / 2; a.rotation.y = .4; }
    else if (t.topo === 'estrela') { const s = new H.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + Math.PI, r = i % 2 ? .034 : .078; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -Math.sin(a) * r * -1); } const e = new H.ExtrudeGeometry(s, { depth: .022, bevelEnabled: false }); e.translate(0, 0, -.011); poe(e, claro, 0, y + .06).rotation.z = Math.PI; }
    else if (t.topo === 'coroa') { const o = std('#f2b21b', .26, .7); poe(new H.CylinderGeometry(.056, .05, .03, 24, 1, true), o, 0, y + .02); o.side = H.DoubleSide; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; poe(new H.ConeGeometry(.014, .04, 6), o, Math.sin(a) * .054, y + .052, Math.cos(a) * .054); } }
    else if (t.topo === 'sol') { const o = std('#f2b21b', .26, .7); poe(new H.SphereGeometry(.04, 18, 12), o, 0, y + .07); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, c = poe(new H.ConeGeometry(.012, .04, 5), o, Math.cos(a) * .06, y + .07 + Math.sin(a) * .06); c.rotation.z = a - Math.PI / 2; } }
    return q;
  }
  function raio(t, y) { for (let i = 1; i < t.p.length; i++) { const a = t.p[i - 1], b = t.p[i]; if (y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1]) && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return .05; }

  /* ---------- desenho plano, em traço de gravura ---------- */
  function svg(nome, apagado) {
    const t = R[chave(nome)], K = 340, M = apagado ? ['#0002', '#0001', '#0002'] : METAL[t.m], st = `stroke="${apagado ? '#0005' : TI}" stroke-width="5" stroke-linejoin="round"`, X = r => (100 + r * K).toFixed(1), Y = y => (222 - y * K).toFixed(1), n = v => v.toFixed(1); let s = '';
    if (t.alca) { const [r, e] = ALCA[t.alca], [x, y] = meio(t); for (const q of [1, -1]) for (const dy of t.alca === 'dupla' ? [.045, -.06] : [0]) { const d = `<ellipse cx="${X(q * (x - .005))}" cy="${Y(y + dy)}" rx="${n(r * K * .9)}" ry="${n(r * K)}" fill="none"`; s += apagado ? `${d} stroke="#0003" stroke-width="7"/>` : `${d} stroke="${TI}" stroke-width="${n(e * K * 2 + 8)}"/>${d} stroke="${M[0]}" stroke-width="${n(e * K * 2)}"/>`; } }
    const P = t.p, lado = z => P.map(a => `${X(z * a[0])} ${Y(a[1])}`); s += `<path d="M${lado(-1).join('L')}L${lado(1).reverse().join('L')}z" fill="${M[0]}" ${st}/>`;
    if (!apagado) { const ys = []; for (let y = .12; y < Math.max(...P.map(a => a[1])) - .01; y += .019) ys.push(y); s += `<g stroke="${TI}" stroke-width="2.4" stroke-linecap="round">${ys.map(y => { const r = raio(t, y); return r < .03 ? '' : `<path d="M${X(r * .45)} ${Y(y)}L${X(r * .93)} ${Y(y + .004)}"/>`; }).join('')}</g><g stroke="${M[1]}" stroke-width="5" stroke-linecap="round">${ys.filter((_, i) => i % 3).map(y => `<path d="M${X(-raio(t, y) * .62)} ${Y(y)}v5"/>`).join('')}</g>`; }
    for (const y of t.aneis || []) s += `<rect x="${X(-raio(t, y) - .01)}" y="${Y(y + .01)}" width="${n((raio(t, y) + .01) * 2 * K)}" height="8" rx="4" fill="${M[1]}" ${st.replace('5"', '3"')}/>`;
    if (t.faixa) s += `<rect x="${X(-t.faixa[2])}" y="${Y(t.faixa[1] + .037)}" width="${n(t.faixa[2] * 2 * K)}" height="12" fill="${apagado ? '#0002' : t.faixa[0]}" ${st.replace('5"', '3"')}/>`;
    if (t.placas) s += [-.06, 0, .06].map(x => `<rect x="${X(x - .02)}" y="${Y(.175)}" width="14" height="19" fill="${M[1]}" ${st.replace('5"', '3"')}/>`).join('');
    const y = fimDe(t), c = v => apagado ? '#0002' : v;
    if (t.disco) { const cy = Y(y - t.disco), r = t.disco * K; s += `<circle cx="100" cy="${cy}" r="${n(r)}" fill="${M[0]}" ${st}/><circle cx="100" cy="${cy}" r="${n(r * .78)}" fill="none" ${st.replace('5"', '2.5"')}/><circle cx="100" cy="${cy}" r="${n(r * .46)}" fill="${M[1]}" ${st.replace('5"', '3"')}/>`; if (t.gemas) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; s += `<circle cx="${n(100 + Math.cos(a) * r * .78)}" cy="${n(+cy + Math.sin(a) * r * .78)}" r="5.500" fill="${c(t.gemas)}" ${st.replace('5"', '2"')}/>`; } }
    if (t.topo === 'bola') s += `<circle cx="100" cy="${Y(y + .035)}" r="16" fill="${M[1]}" ${st}/><path d="M100 ${n(+Y(y + .035) - 7)}l7 5-3 8h-8l-3-8z" fill="${c(TI)}"/>`; else if (t.topo === 'globo') s += `<circle cx="100" cy="${Y(y + .055)}" r="27" fill="${M[0]}" ${st}/><path d="M74 ${Y(y + .055)}q26 12 52 0M100 ${Y(y + .13)}q-16 24 0 50" fill="none" ${st.replace('5"', '3"')}/>`;
    else if (t.topo === 'estrela') { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12 : 28; d += `${i ? 'L' : 'M'}${n(100 + Math.cos(a) * r)} ${n(+Y(y + .06) + Math.sin(a) * r)}`; } s += `<path d="${d}z" fill="${M[1]}" ${st}/>`; } else if (t.topo === 'coroa') { const b = +Y(y + .005); s += `<path d="M80 ${b}l-5-26 13 11 12-17 12 17 13-11-5 26z" fill="${c('#f2b21b')}" ${st}/>`; }
    else if (t.topo === 'sol') { const b = +Y(y + .07); s += `<g ${st}>${Array.from({ length: 10 }, (_, i) => `<path d="M100 ${b}m-5-14l5-14 5 14z" fill="${c('#f2b21b')}" transform="rotate(${i * 36} 100 ${b})"/>`).join('')}</g><circle cx="100" cy="${b}" r="14" fill="${c('#f2b21b')}" ${st}/>`; }
    s += `<path d="M68 ${Y(.09)}h64l4 30H64z" fill="${c(t.base)}" ${st}/>`; return `<svg class="trf" viewBox="18 0 164 226" aria-hidden="true">${s}</svg>`;
  }
  /* Estante: um troféu por conquista; os que ainda faltam ficam apagados. L: prêmios da carreira, falta: competições que o jogador disputa. */
  function estante(L, falta) {
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), G = new Map();
    for (const a of L) { const t = a.title === 'Campeão' ? a.detail : a.title === 'Campeão do mundo' ? 'Copa do Mundo' : a.title === 'Mundial Sub-20' ? a.title : null; if (!t) continue; const g = G.get(t) || { anos: [] }; g.anos.push(a.season); G.set(t, g); }
    const tem = [...G].map(([t, g]) => `<li>${svg(t)}<b>${esc(t)}</b><span>${g.anos.length > 1 ? g.anos.length + ' vezes' : esc(g.anos[0] || '')}</span></li>`), nao = falta.filter(t => t && ![...G.keys()].some(k => chave(k) === chave(t) && (k === t || chave(k) !== 'EST'))).map(t => `<li class="no">${svg(t, 1)}<b>${esc(t)}</b><span>Falta ganhar</span></li>`);
    return `<ul class="estante">${tem.concat(nao).join('')}</ul>`;
  }
  return { R, chave, grupo, svg, estante };
})();
