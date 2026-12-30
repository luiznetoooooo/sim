import sys
f=sys.argv[1]; s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
r("< 4 && m.rng() < clamp(.3 + q * .55, .3, .85)","< 4 && m.rng() < clamp(q * .5, .15, .6)")
r("dz < .78;","dz < .68;"); r("uns 70 cm","uns 60 cm")
r("f = clamp((8 - hyp(x, z)) / 4, 0, 1);","f = clamp((10 - hyp(x, z)) / 4, 0, 1);")
r("m.rng() < .24 * Math.pow(.86 / ab, 2.4)","m.rng() < .29 * Math.pow(.86 / ab, 2.4)")
open(f,'w').write(s)
