#!/usr/bin/env python3
"""Gera js/engine.js e js/hud.js do teste arcade a partir de ../estrelato2 (tudo atrás de m.arcade / ctx.arcade).
Uso: python3 aplica.py [pasta-de-montagem]   -> com a pasta, monta o jogo completo nela para testar."""
import os, shutil, sys
A = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(A, '..', 'estrelato2')
def ed(f, prs):
    s = open(os.path.join(B, f), encoding='utf-8').read()
    for a, b in prs:
        assert s.count(a) == 1, (f, s.count(a), a[:80]); s = s.replace(a, b)
    open(os.path.join(A, f), 'w', encoding='utf-8').write(s)
ARC = open(os.path.join(A, 'js', 'conducao.src.js'), encoding='utf-8').read()
ed('js/engine.js', [
  ("const JOG = .8;", ARC + "\nconst JOG = .8;"),
  ("  if (has && !busy && m.uq && m.uq.kind === 'shoot' && m.uq.dir) { // de costas", "  if (has && m.arcade) { arcade(m, p, i, h); return; }\n  if (has && !busy && m.uq && m.uq.kind === 'shoot' && m.uq.dir) { // de costas"),
  ("  accel(p, vx, vz, h, 1.3);                        // resposta", "  accel(p, vx, vz, h, m.arcade ? 2.8 : 1.3);                        // resposta"),
  ("  p.kick = Object.assign({ kind, tc: a[0] * a[1], done: false }, opt || {});\n  if (opt && opt.acro)", "  p.kick = Object.assign({ kind, tc: a[0] * a[1], done: false }, opt || {});\n  if (m.arcade && kind === 'shoot' && userOn(m) === p && !(opt && opt.acro)) p.act.t = .1;      // arcade: sai logo\n  if (opt && opt.acro)"),
  ("  if (colo) e *= COLO.erro;", "  if (m.arcade && u) e *= m.arcErro;\n  if (colo) e *= COLO.erro;"),
  ("  if (m.rng() < clamp(w, .12, .94)) wonBall(", "  if (m.arcade && userOn(m) === o) w += m.arcBote;\n  if (m.rng() < clamp(w, .12, .94)) wonBall("),
])
ed('js/hud.js', [
  ("  penalti: { b: ['shoot', 'Chute'] }, treino:", "  arcade: { b: ['shoot', 'Chute'], a: ['skill', 'Drible'], e: ['sprint', 'Corrida'] }, arcsolta: { b: ['shoot', 'Chute'], e: ['sprint', 'Corrida'] }, arcfoe: { b: ['press', 'Pressão'], a: ['slide', 'Carrinho'], e: ['sprint', 'Corrida'] },\n  penalti: { b: ['shoot', 'Chute'] }, treino:"),
  ("if (context !== 'mine') { p.x0", "if (context !== 'mine' && context !== 'arcade') { p.x0"),
  ("dataset.setas = c === 'mine' &&", "dataset.setas = (c === 'mine' || c === 'arcade') &&"),
  ("    const want = fv ?", "    const want = ctx.arcade ? (p && p.hasBall ? 'arcade' : ow && p && ow.team !== p.team ? 'arcfoe' : 'arcsolta') : fv ?"),
  ("want === 'mine' || want === 'solta'", "want === 'mine' || want === 'arcade' || want === 'arcsolta' || want === 'solta'"),
])
# match.js: só avisa o HUD
ed('js/match.js', [("treino: !!opts.drill,", "treino: !!opts.drill, arcade: !!opts.arcade,")])
if len(sys.argv) > 1:
    D = sys.argv[1]; shutil.rmtree(D, ignore_errors=True); shutil.copytree(B, D)
    for r, _, fs in os.walk(A):
        for f in fs:
            p = os.path.relpath(os.path.join(r, f), A)
            if p.startswith(('js', 'css', 'index')): shutil.copy(os.path.join(A, p), os.path.join(D, p))
