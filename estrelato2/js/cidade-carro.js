/* Direção do carro na cidade: painel de toque (volante ou setas, pedais, freio de mão, buzina, câmera) e a física. Global CidadeCarro. */
window.CidadeCarro = (() => {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, P = Math.PI, hyp = Math.hypot, S = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const IC = { buz: '<path d="M4 10v4h3l6 4V6l-6 4zM16.500 9.500a4 4 0 010 5M19 7a8 8 0 010 10"/>', cam: '<path d="M3 8h4l2-2.500h6L17 8h4v11H3zM12 10a3.200 3.200 0 100 6.400 3.200 3.200 0 000-6.400z"/>', esq: '<path d="M14.500 5l-7 7 7 7"/>', dir: '<path d="M9.500 5l7 7-7 7"/>', vol: '<path d="M12 3.500a8.500 8.500 0 100 17 8.500 8.500 0 000-17zM12 10a2 2 0 100 4 2 2 0 000-4zM4 11h6M14 11h6M12 14v6"/>', seta: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>', sai: '<path d="M13 4H5v16h8M10 12h11M17 8l4 4-4 4"/>' };
  const VOLANTE = '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="86" fill="none" stroke="#11161c" stroke-width="27"/><circle cx="100" cy="100" r="86" fill="none" stroke="#3a4650" stroke-width="18"/><path d="M100 14a86 86 0 01.1 0" stroke="#ffd21f" stroke-width="18" fill="none"/><path d="M92 5h16v19H92z" fill="#ffd21f"/><path d="M18 92c26-9 42-11 57-11h50c15 0 31 2 57 11l-2 25c-22-3-40 0-52 12l-9 59h-38l-9-59c-12-12-30-15-52-12z" fill="#2a343d" stroke="#11161c" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="106" r="23" fill="#f6f7f2" stroke="#11161c" stroke-width="5"/><path d="M90 96l10 21 10-21" fill="none" stroke="#11161c" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  /* marchas: velocidade em que cada uma acaba, em fração da máxima */
  const MAR = [.16, .32, .52, .75, 1.01];

  function painel(pai, o) { // o: {D, som, loc(e), acao(nome)}
    const el = document.createElement('div'); el.className = 'cid-car'; const D = o.D;
    el.innerHTML = `<div class="cc-vol" data-p="vol">${VOLANTE}</div><div class="cc-set"><button data-p="esq" aria-label="Virar à esquerda">${S(IC.esq)}</button><button data-p="dir" aria-label="Virar à direita">${S(IC.dir)}</button></div>
      <div class="cc-ped"><button class="cc-fre" data-p="freio"><i></i><span>Freio e ré</span></button><button class="cc-gas" data-p="gas"><i></i><span>Acelerar</span></button></div><button class="cc-mao" data-p="mao"><span>Freio de mão</span></button>
      <div class="cc-vel"><b>0</b><span>km/h</span><em>N</em><i></i></div><div class="cc-bts"><button data-p="buz" aria-label="Buzina">${S(IC.buz)}</button><button data-p="cam" aria-label="Trocar câmera">${S(IC.cam)}</button><button data-p="modo" aria-label="Trocar volante ou setas"></button><button data-p="sai" class="cc-sai" aria-label="Sair do carro">${S(IC.sai)}<span>Sair do carro</span></button></div>`;
    pai.appendChild(el); const $ = s => el.querySelector(s), vol = $('.cc-vol'), vs = vol.firstElementChild, vb = $('.cc-vel b'), vm = $('.cc-vel em'), vi = $('.cc-vel i'), T = new Map(); let giro = 0, alvo = 0, on = false, av = '', am = '';
    const modo = () => { el.classList.toggle('setas', D.ctrl === 'setas'); $('[data-p=modo]').innerHTML = S(D.ctrl === 'setas' ? IC.vol : IC.seta); giro = alvo = 0; }; modo();
    const tem = k => { for (const q of T.values()) if (q.k === k) return true; return false; }, acende = () => el.querySelectorAll('.cc-set button,.cc-ped button,.cc-mao').forEach(b => b.classList.toggle('on', tem(b.dataset.p)));
    /* o ângulo do volante vem do giro do dedo em volta do centro: funciona pegando em qualquer ponto do aro */
    const centro = () => { const r = vol.getBoundingClientRect(), a = o.loc({ clientX: r.left, clientY: r.top }), b = o.loc({ clientX: r.right, clientY: r.bottom }); return [(a.x + b.x) / 2, (a.y + b.y) / 2, hyp(b.x - a.x, b.y - a.y) / 2.83]; };
    const desce = e => { const q = e.target.closest('[data-p]'); if (!q) return; e.stopPropagation(); e.preventDefault(); const k = q.dataset.p; o.som.acorda(); if (k === 'buz') return o.acao('buz'); if (k === 'cam') return o.acao('cam'); if (k === 'sai') return o.acao('sai'); if (k === 'modo') { D.ctrl = D.ctrl === 'setas' ? 'volante' : 'setas'; modo(); return o.som.toque(); }
      const t = { k }; if (k === 'vol') { const c = centro(), l = o.loc(e); t.c = c; t.a = Math.atan2(l.x - c[0], c[1] - l.y); t.r = hyp(l.x - c[0], l.y - c[1]); t.x = l.x; } T.set(e.pointerId, t); acende(); };
    const move = e => { const t = T.get(e.pointerId); if (!t) return; e.stopPropagation(); const l = o.loc(e); if (t.k === 'vol') { const c = t.c, r = hyp(l.x - c[0], l.y - c[1]), a = Math.atan2(l.x - c[0], c[1] - l.y); let d = a - t.a; if (d > P) d -= 2 * P; if (d < -P) d += 2 * P; if (r < c[2] * .38 || t.r < c[2] * .38) d = (l.x - t.x) / c[2] * .9; alvo = clamp(alvo + d, -2, 2); t.a = a; t.r = r; t.x = l.x; } else if (t.k === 'gas' || t.k === 'freio' || t.k === 'esq' || t.k === 'dir') { const q = document.elementFromPoint(e.clientX, e.clientY), b = q && q.closest && q.closest('[data-p]'), k = b && el.contains(b) && b.dataset.p, par = { gas: 'freio', freio: 'gas', esq: 'dir', dir: 'esq' }; if (k && k === par[t.k]) { t.k = k; acende(); } } };
    const sobe = e => { if (!T.has(e.pointerId)) return; e.stopPropagation(); T.delete(e.pointerId); acende(); };
    el.addEventListener('pointerdown', desce); window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', sobe, true); window.addEventListener('pointercancel', sobe, true);
    return { el, liga(v) { on = v; el.classList.toggle('on', v); T.clear(); acende(); giro = alvo = 0; av = ''; },
      /* K: teclado, para quem joga no computador */
      le(dt, K) { const tx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); if (D.ctrl === 'setas' || tx) alvo = 1.85 * ((tem('dir') ? 1 : 0) - (tem('esq') ? 1 : 0) + tx); else if (!tem('vol')) alvo *= Math.exp(-dt * 9); giro += (alvo - giro) * Math.min(1, dt * (D.ctrl === 'setas' || tx ? 6 : 22)); if (on) vs.style.transform = `rotate(${(giro * 57.3).toFixed(1)}deg)`; const g = clamp(giro / 1.85, -1, 1); return { dir: Math.sign(g) * Math.pow(Math.abs(g), 1.25), gas: tem('gas') || K.KeyW || K.ArrowUp ? 1 : 0, freio: tem('freio') || K.KeyS || K.ArrowDown ? 1 : 0, mao: tem('mao') || K.Space ? 1 : 0 }; },
      pinta(v, vmax) { const k = String(Math.round(Math.abs(v.v) * 5)), m = v.v < -.4 ? 'R' : Math.abs(v.v) < .4 ? 'N' : String(v.m + 1); if (k !== av) { vb.textContent = av = k; vi.style.setProperty('--v', clamp(Math.abs(v.v) / vmax, 0, 1).toFixed(3)); } if (m !== am) vm.textContent = am = m; },
      solta() { window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', sobe, true); window.removeEventListener('pointercancel', sobe, true); el.remove(); } };
  }

  /* Estado: v (para a frente), l (derrapagem de lado), st (ângulo das rodas), m (marcha), rx/rz (balanço da carroceria). p recebe posição de quem chama. */
  const novo = () => ({ v: 0, l: 0, st: 0, m: 0, rot: 0, rx: 0, rz: 0, tr: 0 });
  function passo(c, a, e, vmax, dt) { // devolve a nova direção a
    const v0 = c.v, av = Math.abs(c.v), x = clamp(av / vmax, 0, 1); c.tr = Math.max(0, c.tr - dt);
    const m = c.v < .4 ? 0 : MAR.findIndex(q => x < q); if (m > c.m && e.gas) c.tr = .13; c.m = m < 0 ? 4 : m;
    let f = 0; if (e.freio && c.v > .25) f = -20; else if (e.freio) f = c.v > -5.5 ? -6.5 : 0; else if (e.gas) f = c.v < -.25 ? 18 : (5.4 + vmax * .4) * (1 - x * x) * (c.tr ? .25 : 1); else f = -Math.sign(c.v) * Math.min(av / dt, 1.5 + av * .12);
    if (e.mao) f -= Math.sign(c.v) * Math.min(av / dt, 8.5); c.v += f * dt; if (!e.gas && !e.freio && Math.abs(c.v) < .06) c.v = 0;
    const lim = .62 / (1 + av * av * .011); c.st += (e.dir * lim - c.st) * Math.min(1, dt * 11); const ader = e.mao ? 13 : 11.5; let w = c.v * Math.tan(c.st) / 2.6 * (e.mao && av > 4 ? 1.7 : 1); const wl = ader / Math.max(1, av) * (e.mao ? 1.5 : 1); w = clamp(w, -wl, wl); c.rot += (w - c.rot) * Math.min(1, dt * 14); const d = c.rot * dt;
    /* a velocidade continua no rumo antigo; o pneu traz de volta aos poucos. Com o freio de mão, solta a traseira */
    const s = Math.sin(d), q = Math.cos(d), v1 = c.v * q + c.l * -s, l1 = c.v * -s * -1 + c.l * q; c.v = v1; c.l = l1 * Math.exp(-dt * (e.mao && av > 4 ? 2.4 : 11)); 
    const ac = (c.v - v0) / dt; c.rx += (clamp(-ac * .0032, -.03, .045) - c.rx) * Math.min(1, dt * 7); c.rz += (clamp(c.v * c.rot * .0052, -.055, .055) - c.rz) * Math.min(1, dt * 7); if (av < .3) { c.rx *= 1 - Math.min(1, dt * 5); }
    return a - d;
  }
  return { painel, novo, passo };
})();
