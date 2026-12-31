/* Tema visual de cada competição: cores, arte de fundo e emblema. Desenhos originais; nenhum é a marca oficial do torneio.
 * c: [topo, meio, base, barra], pn: painel escuro (r,g,b), o: destaque [claro, escuro], t: texto secundário. */
window.Temas = (() => {
  const T = {
    A: { nome: 'Brasileirão', de: 'Série A', c: ['#03291a', '#07603a', '#0d8a48', '#021c12'], pn: '2,28,17', o: ['#ffe04a', '#ffc400'], t: '#cfe8d3' },
    B: { nome: 'Brasileirão', de: 'Série B', c: ['#071c3f', '#0d3b7c', '#1c63b8', '#051430'], pn: '4,18,44', o: ['#dfeaf5', '#a9c3de'], t: '#c5d8ee' },
    C: { nome: 'Brasileirão', de: 'Série C', c: ['#35140a', '#7a3010', '#b8541a', '#260d06'], pn: '40,14,6', o: ['#ffd9a0', '#ffad4d'], t: '#f2d6c0' },
    D: { nome: 'Brasileirão', de: 'Série D', c: ['#04272b', '#0a5358', '#12827f', '#031b1e'], pn: '3,30,33', o: ['#ffd66b', '#f7b02c'], t: '#c4e4e2' },
    CUP: { nome: 'Copa do Brasil', de: '', c: ['#0d1326', '#1b2850', '#2b4a86', '#080c1a'], pn: '9,13,30', o: ['#ffe28a', '#e2ad35'], t: '#cdd5ea' },
    EST: { nome: 'Estadual', de: '', c: ['#3a0d18', '#7c1b2c', '#b83a34', '#280811'], pn: '42,9,18', o: ['#ffe9b8', '#ffc861'], t: '#f1cfd0' },
    LIB: { nome: 'Libertadores', de: '', c: ['#0b0a10', '#2a1220', '#5e1a24', '#070609'], pn: '14,9,14', o: ['#f7dc94', '#cf9f3c'], t: '#dccfca' },
    SUL: { nome: 'Sul-Americana', de: '', c: ['#04122e', '#0a3470', '#0f76a8', '#030c20'], pn: '4,16,40', o: ['#a8f0ff', '#48c6e8'], t: '#c0dcee' },
    ING: { nome: 'Premier League', de: 'Inglaterra', c: ['#1f0a30', '#431463', '#7c2094', '#160722'], pn: '27,8,42', o: ['#8dffc4', '#2fe08f'], t: '#dccbe8' },
    ESP: { nome: 'La Liga', de: 'Espanha', c: ['#2d0a12', '#7d1420', '#d2402b', '#1f060c'], pn: '40,8,14', o: ['#ffe9a3', '#ffc93d'], t: '#f5d0c8' },
    SEL: { nome: 'Seleção', de: '', c: ['#06235c', '#0b5a53', '#1a9a4a', '#041840'], pn: '4,26,58', o: ['#ffe94d', '#ffce00'], t: '#d2ead9' }
  };
  const bola = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}M${x - r * .7} ${y - r * .7}q${r * .7} ${r * .7} 0 ${r * 1.4}M${x + r * .7} ${y - r * .7}q${-r * .7} ${r * .7} 0 ${r * 1.4}"/>`;
  const estrela = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return `<path d="${d}z"/>`; };
  const taca = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-46-90h92c0 62-14 98-38 108v34h26v18h-68V52h26V18c-24-10-38-46-38-108z"/><path d="M-46-78h-26c0 40 14 62 40 66M46-78h26c0 40-14 62-40 66" fill="none" stroke="#fff" stroke-width="10"/></g>`;
  // arte: 1180 x 730, branca e bem transparente, com o peso à direita e embaixo para não atrapalhar o texto
  const ARTE = {
    A: () => `<g fill="none" stroke="#fff" stroke-width="3" opacity=".13"><path d="M820 150L1240 420 820 690 400 420z"/><path d="M820 205L1155 420 820 635 485 420z"/></g><g fill="#fff" opacity=".07"><circle cx="820" cy="420" r="128"/></g><path d="M700 395q130-60 245 45" fill="none" stroke="#fff" stroke-width="16" opacity=".1"/><path d="M0 730L0 610 420 730zM1180 0v150L880 0z" fill="#ffd21f" opacity=".12"/>`,
    B: () => `<g fill="#fff">${[0, 1, 2, 3, 4].map(i => `<path d="M${440 + i * 170} 730l210-210 210 210h-90L650 640 530 730z" transform="translate(${-i * 20} ${-i * 105})" opacity="${.04 + i * .014}"/>`).join('')}</g>`,
    C: () => { let s = ''; for (let r = 0; r < 7; r++) for (let q = 0; q < 9; q++) { const x = 560 + q * 86 + (r % 2) * 43, y = 60 + r * 112 * .67 * 1.35; if (q + r > 4) s += `<path d="M${x} ${y - 46}l40 23v46l-40 23-40-23v-46z" opacity="${((q + r) * .008).toFixed(3)}"/>`; } return `<g fill="#fff">${s}</g>`; },
    D: () => { const P = [[640, 610], [760, 470], [905, 560], [1010, 390], [860, 300], [1110, 250], [980, 170], [1120, 520], [720, 660], [1060, 660]]; let l = ''; P.forEach((a, i) => P.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 215) l += `M${a}L${b}`; })); return `<path d="${l}" stroke="#fff" stroke-width="3" stroke-dasharray="10 9" fill="none" opacity=".16"/><g fill="#fff" opacity=".2">${P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="10"/>`).join('')}</g>`; },
    CUP: () => `<g fill="none" stroke="#fff" stroke-width="4" opacity=".12"><path d="M430 120h110v90h110M430 300h110v-90M430 440h110v90h110M430 620h110v-90M650 210h110v160h70M650 530h110V370"/><path d="M1240 120h-70v90h-70M1240 300h-70v-90"/></g><g fill="#f3cf72" opacity=".1">${taca(930, 400, 2.5)}</g>`,
    EST: () => `<g fill="#fff" opacity=".06"><circle cx="880" cy="730" r="330"/><circle cx="880" cy="730" r="240"/><circle cx="880" cy="730" r="150"/></g><g stroke="#fff" stroke-width="16" opacity=".05">${Array.from({ length: 13 }, (_, i) => { const a = Math.PI + i * Math.PI / 12; return `<path d="M${880 + Math.cos(a) * 370} ${730 + Math.sin(a) * 370}L${880 + Math.cos(a) * 900} ${730 + Math.sin(a) * 900}"/>`; }).join('')}</g>`,
    LIB: () => `<g fill="#f7dc94" opacity=".3">${[[620, 90, 5], [720, 160, 8], [850, 70, 6], [960, 140, 11], [1080, 80, 6], [1130, 190, 8], [780, 250, 5], [1030, 260, 6], [560, 210, 4]].map(s => estrela(...s)).join('')}</g><path d="M300 730L520 520 600 590 760 380 850 480 960 330 1080 470 1180 390V730z" fill="#fff" opacity=".07"/><path d="M420 730L640 610 740 650 900 520 1010 600 1180 530V730z" fill="#000" opacity=".28"/><path d="M760 380l-50 66 34-10 22 22 20-26 26 14zM960 330l-58 80 38-12 24 24 26-30 32 18z" fill="#fff" opacity=".12"/>`,
    SUL: () => `<g fill="none" stroke="#fff" stroke-width="22">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M300 ${760 - i * 70}q150-150 330-60t320-90 330-90" opacity="${(.12 - i * .016).toFixed(3)}"/>`).join('')}</g><g fill="#a8f0ff" opacity=".16">${estrela(1030, 150, 46)}${estrela(930, 215, 20)}${estrela(1120, 245, 20)}</g>`,
    ING: () => `<g fill="none" stroke="#fff" stroke-width="30">${[110, 190, 270, 350, 430].map((r, i) => `<path d="M${960 - r} 730a${r} ${r} 0 0 1 ${2 * r} 0" opacity="${(.11 - i * .016).toFixed(3)}"/>`).join('')}</g><path d="M1180 0v260L920 0z" fill="#2fe08f" opacity=".2"/><path d="M1180 330v90L760 0h90z" fill="#ff3d8a" opacity=".22"/>`,
    ESP: () => `<g transform="translate(930 400)" fill="#fff">${Array.from({ length: 16 }, (_, i) => `<path d="M0-90L34-420H-34z" transform="rotate(${i * 22.5})" opacity="${i % 2 ? .035 : .075}"/>`).join('')}<circle r="70" opacity=".12"/></g>`,
    SEL: () => `<g fill="#ffe94d" opacity=".16">${[0, 1, 2, 3, 4].map(i => estrela(700 + i * 105, 170 - Math.sin(i / 4 * Math.PI) * 60, 38)).join('')}</g><path d="M500 730q170-330 680-380v130Q800 520 640 730zM760 730q110-150 420-190v190z" fill="#fff" opacity=".07"/>`
  };
  // emblema: escudo próprio com um símbolo por torneio
  const SIMB = {
    A: '<path d="M32 15L52 31 32 47 12 31z" fill="var(--e1)"/><circle cx="32" cy="31" r="9" fill="var(--e2)"/>', B: '<path d="M14 40l18-18 18 18v-9L32 13 14 31z" fill="var(--e1)"/><path d="M20 50l12-12 12 12v-8L32 30 20 42z" fill="var(--e1)"/>',
    C: '<path d="M32 13l16 9v18l-16 9-16-9V22z" fill="none" stroke="var(--e1)" stroke-width="5"/><circle cx="32" cy="31" r="5" fill="var(--e1)"/>', D: '<path d="M16 44L26 24 38 36 50 16" fill="none" stroke="var(--e1)" stroke-width="4"/><g fill="var(--e1)"><circle cx="16" cy="44" r="5"/><circle cx="26" cy="24" r="5"/><circle cx="38" cy="36" r="5"/><circle cx="50" cy="16" r="5"/></g>',
    CUP: `<g fill="var(--e1)">${taca(32, 37, .26).replace('#fff', 'var(--e1)')}</g>`, EST: '<path d="M12 44a20 20 0 0 1 40 0z" fill="var(--e1)"/><path d="M32 12v8M14 19l5 6M50 19l-5 6" stroke="var(--e1)" stroke-width="4"/>',
    LIB: `<path d="M8 47L24 25 31 34 41 20 56 47z" fill="var(--e1)"/><g fill="var(--e1)">${estrela(22, 14, 5)}</g>`, SUL: `<g fill="none" stroke="var(--e1)" stroke-width="5"><path d="M9 36q11-10 23 0t23 0M12 47q10-9 20 0t20 0"/></g><g fill="var(--e1)">${estrela(32, 19, 9)}</g>`,
    ING: `<g fill="none" stroke="var(--e1)" stroke-width="3">${bola(32, 31, 15)}</g>`, ESP: `<g fill="var(--e1)"><circle cx="32" cy="31" r="8"/>${Array.from({ length: 8 }, (_, i) => `<path d="M32 9l4 9h-8z" transform="rotate(${i * 45} 32 31)"/>`).join('')}</g>`, SEL: `<g fill="var(--e1)">${estrela(32, 30, 17)}</g>`
  };
  const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`, memo = {};
  const arte = k => memo[k] || (memo[k] = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1180 730" width="1180" height="730" preserveAspectRatio="xMidYMid slice">${ARTE[k]()}</svg>`));
  const css = k => { const t = T[k]; return { '--t1': t.c[0], '--t2': t.c[1], '--t3': t.c[2], '--barra': t.c[3], '--pn': t.pn, '--o1': t.o[0], '--o2': t.o[1], '--gold': t.o[1], '--turf': t.c[1], '--turf2': t.c[1], '--night': t.c[3], '--ink2': t.t, '--arte': arte(k) }; };
  T.UF = T.EST; ARTE.UF = ARTE.EST; SIMB.UF = SIMB.EST;
  let agora = null;
  function aplica(el, k) { if (!T[k]) k = null; if (k === agora) return; const tira = agora || 'A'; for (const p in css(tira)) el.style.removeProperty(p); agora = k; if (k) { const c = css(k); for (const p in c) el.style.setProperty(p, c[p]); } el.dataset.tema = k || ''; }
  const emblema = (k, cls) => T[k] ? `<svg class="emb ${cls || ''}" viewBox="0 0 64 64" aria-hidden="true" style="--e1:${T[k].o[1]};--e2:${T[k].c[1]}"><path d="M6 4h52v32c0 13-11 20-26 25C17 56 6 49 6 36z" fill="${T[k].c[0]}" stroke="${T[k].o[1]}" stroke-width="3"/>${SIMB[k]}</svg>` : '';
  const de = s => { s = String(s || ''); return /Série ([ABCD])/.test(s) ? RegExp.$1 : /Copa do Brasil/.test(s) ? 'CUP' : /Libertadores/.test(s) ? 'LIB' : /Sul-Americana/.test(s) ? 'SUL' : /Premier/.test(s) ? 'ING' : /La Liga/.test(s) ? 'ESP' : /Seleç|Eliminat|Amistoso da/.test(s) ? 'SEL' : s ? 'EST' : null; };
  return { T, aplica, emblema, de };
})();
