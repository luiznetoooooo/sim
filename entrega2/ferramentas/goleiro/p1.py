import sys
f=sys.argv[1]; s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# mira
r("""zona morta: 32° já levam ao canto.""","""zona morta: 28° já levam ao canto, a uns 40 cm da trave.""")
r("Math.pow(Math.min(1, Math.abs(dv) / .56), .9) * T.dir;","Math.pow(Math.min(1, Math.abs(dv) / .49), .85) * T.dir;")
r("z: side * lerp(3.75, 3.2, m.assist), side };","z: side * lerp(3.28, 3.12, m.assist), side };")
r("""function shotHeight(m, pw, D) { const y = .22 + 2.55 * pw * pw * (.9 + D * .006);""","""// Até ~80% de força a bola sai baixa (forte e rasteira no canto); dali em diante sobe depressa. Falta e pênalti usam a curva antiga.
function shotHeight(m, pw, D) {
  const y = m.restart ? .22 + 2.55 * pw * pw * (.9 + D * .006) : .2 + (.95 * pw * pw + 30 * Math.max(0, pw - .8) ** 2) * (.9 + D * .006);""")
r("return lerp(y, Math.min(y, 2.15), m.assist * .5); }","return lerp(y, Math.min(y, 2.15), m.assist * .5);\n}")
# chute
r("let v = (u ? 12 + pw * 14 : 15 + pw * 10.5)","let v = (u ? 9.5 + pw * 17.5 : 15 + pw * 10.5)")
r("* (k.head ? 1.35 : 1) * (.75 + pw * .5);","* (k.head ? 1.35 : 1) * (u && !m.restart ? .5 + pw * pw * .62 : .75 + pw * .5);")
# desvio
r("  b.shot = null; touched(m, p); p.kickCd = .3; b.target = null; b.off = null;\n  return wasShot;","  b.shot = null; b.devT = m.t; touched(m, p); p.kickCd = .3; b.target = null; b.off = null;\n  return wasShot;")
# goleiro
r("""    if (sh && !pen && p.antT !== sh.t) { p.antT = sh.t;""","""    if (sh && !pen && p.antT !== sh.t) { p.antT = sh.t; p.blind = gkBlind(m, p, sh.p);""")
r("(Math.min(lv.react, .4) * .62 + (1 - p.a.defend) * .16) / lv.gk;","(.13 + Math.min(lv.react, .4) * .42 + (1 - p.a.defend) * .16) / (.5 + .5 * lv.gk) + (sh ? p.blind : 0);")
r("const t0 = sh ? sh.t : (b.kick ? b.kick.t : -9);","const t0 = sh ? sh.t : Math.max(b.kick ? b.kick.t : -9, b.devT || -9);      // desviou: tem de ler de novo")
r("const vd = (3.8 + p.a.defend * 2.3 + p.a.physical * .6) * (.9 + lv.gk * .1);","const vd = (2.9 + p.a.defend * 1.9 + p.a.physical * .5) * (.85 + lv.gk * .15);")
r("""        if (pen) p.ez *= 1.7;
      }""","""        if (pen) p.ez *= 1.7;
        p.curlE = pen ? 0 : clamp(.38 - p.a.defend * .2 + gauss(m) * .16, 0, .7) / lv.gk;      // quanto do efeito ele não percebe
      }""")
r("tz = (p.guess ? -1 : 1) * P.z[hit] + p.ez * cr,","cz = b.sy ? clamp(b.z + b.vz / (b.vx || 1) * (P.x[hit] - b.x) - P.z[hit], -2.5, 2.5) * p.curlE : 0, tz = (p.guess ? -1 : 1) * P.z[hit] + cz + p.ez * cr,")
r("function keeper(m, p, h) {","""// Gente na frente da bola: demora mais a ver o chute sair
function gkBlind(m, p, s) {
  const b = m.ball, dx = p.x - b.x, dz = p.z - b.z, D = hyp(dx, dz) || 1; let n = 0;
  for (const t of m.tm) for (const q of t.on) { if (q === p || q === s) continue; const rx = q.x - b.x, rz = q.z - b.z, al = (rx * dx + rz * dz) / D; if (al > .8 && al < D - 1 && Math.abs(rx * dz - rz * dx) / D < .55) n++; }
  return Math.min(.14, n * .07);
}
function keeper(m, p, h) {""")
open(f,'w').write(s)
