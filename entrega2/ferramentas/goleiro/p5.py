import sys
f=sys.argv[1]; s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
r("clamp(q * .5, .15, .6)","clamp(q * .34, .12, .5)")
r("clamp(lv.gk * .85 - .3, .2, .65)","clamp(lv.gk * .7 - .3, .2, .6)")
r("f = clamp((10 - hyp(x, z)) / 4, 0, 1);","f = clamp((11.5 - hyp(x, z)) / 3, 0, 1);")
r("press: .88, gk: .98,","press: .88, gk: 1.03,")
r("press: .72, gk: .90,","press: .72, gk: .97,")
r("press: .56, gk: .80,","press: .56, gk: .87,")
open(f,'w').write(s)
