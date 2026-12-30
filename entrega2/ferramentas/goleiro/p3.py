import sys
f=sys.argv[1]; s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# efeito: atrasa a leitura
r("cz = b.sy ? clamp(b.z + b.vz / (b.vx || 1) * (P.x[hit] - b.x) - P.z[hit], -2.5, 2.5) * p.curlE : 0, tz = (p.guess ? -1 : 1) * P.z[hit] + cz + p.ez","tz = (p.guess ? -1 : 1) * P.z[hit] + p.ez")
r("        p.curlE = pen ? 0 : clamp(.5 - p.a.defend * .2 + gauss(m) * .18, 0, .8) / lv.gk;      // quanto do efeito ele não percebe\n","")
r("p.blind = gkBlind(m, p, sh.p);","p.blind = gkBlind(m, p, sh.p) + gkFooled(m, p);")
r("function keeper(m, p, h) {","""// Bola com efeito parece ir para fora (ou para o meio) e volta: quanto mais ela curva, mais ele demora a acreditar
function gkFooled(m, p) {
  const b = m.ball, P = m.pred; if (!b.sy || Math.abs(b.vx) < 3) return 0;
  const gx = Math.sign(b.vx) * FX; let i = predIdx(m, 0); while (i < PN - 1 && (P.x[i] - gx) * b.vx < 0) i++;
  const dev = Math.abs(b.z + b.vz / b.vx * (P.x[i] - b.x) - P.z[i]);
  return Math.min(.2, dev * clamp(.075 - p.a.defend * .035 + gauss(m) * .025, 0, .1) / m.tm[p.team].lv.gk);
}
function keeper(m, p, h) {""")
# bissetriz do gol
r("gz = clamp(az * .4, -2.3, 2.3), ix","gz = gkFoot(d * (ax - gx), az), ix")
r("function faceOff(m, p, o, h) {","""const gkFoot = (x, z) => { // pé da linha que o goleiro fecha: bissetriz das traves; colado no gol, puxa para o primeiro pau
  x = Math.max(.5, x); const a = hyp(x, z - GH), c = hyp(x, z + GH), f = clamp((8 - hyp(x, z)) / 4, 0, 1);
  return lerp(GH - 2 * GH * a / (a + c), clamp(z * .4, -2.3, 2.3), f);
};
function faceOff(m, p, o, h) {""")
# muralha à queima-roupa
r("  let dist, q = p.a.defend * m.tm[p.team].lv.gk, far = 0;","""  let dist, q = p.a.defend * m.tm[p.team].lv.gk, far = 0;
  // à queima-roupa ele já está de pernas e braços abertos: fecha uns 70 cm para cada lado (uma chance por chute)
  const s0 = b.shot; let wall = false;
  if (s0 && !s0.pen && s0.p.team !== p.team && !(p.dive && p.act && p.act.t > p.dive.at) && b.y < 1.25 && m.t - s0.t < .3) {
    if (p.wallT !== s0.t) { p.wallT = s0.t; p.wall = hyp(s0.p.x - p.x, s0.p.z - p.z) < 4 && m.rng() < clamp(.3 + q * .55, .3, .85); }
    const dz = Math.abs(b.z - p.z); wall = p.wall && Math.abs(b.x - p.x) < .3 && dz < .78;
    if (wall && !p.act) p.act = { name: (b.z - p.z) * p.fx > 0 ? 'dive_r' : 'dive_l', t: 0, dur: .7, k: { at: .05, y: b.y, e: Math.min(.69, dz) } };
  }""")
r("? -.08 : .22) : p.dive.two ? .2 : 0)) return false;","? -.08 : .22) : p.dive.two ? .2 : 0) && !wall) return false;")
r("if (dh > r || b.y > top) return false;","if (dh > r && !wall || b.y > top) return false;")
r("m.t - b.shot.t < .16 && dh > .32) return false;","m.t - b.shot.t < .16 && dh > .32 && !wall) return false;")
open(f,'w').write(s)
