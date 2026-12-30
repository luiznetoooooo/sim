import sys
f=sys.argv[1]; s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
r("        if (sh) er *= 1 - .2 * clamp((hyp(sh.p.x - p.x, sh.p.z - p.z) - 7) / 9, 0, 1);      // de longe dá tempo de ler melhor\n","")
r("+ cz + p.ez * cr,","+ cz + p.ez * cr * (pen ? 1 : clamp(.25 + Math.abs(P.z[hit] - p.z) * .55, .25, 1.35)),")      
r("(.38 - p.a.defend * .2 + gauss(m) * .16, 0, .7)","(.5 - p.a.defend * .2 + gauss(m) * .18, 0, .8)")
open(f,'w').write(s)
