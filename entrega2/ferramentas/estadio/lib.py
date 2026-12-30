import subprocess
F='/tmp/claude-0/s/508990973152/scratchpad/e2/jogo/js/stadium.js'
class Ed:
    def __init__(s,f=F): s.f=f; s.t=open(f).read()
    def r(s,a,b):
        n=s.t.count(a); assert n==1,(n,a[:140]); s.t=s.t.replace(a,b)
    def entre(s,a,z,b):  # troca de a (incluso) até z (excluso)
        assert s.t.count(a)==1,(s.t.count(a),a[:100]); i=s.t.index(a); j=s.t.index(z,i+1); s.t=s.t[:i]+b+s.t[j:]
    def ok(s):
        open(s.f+'.novo.js','w').write(s.t); p=subprocess.run(['node','--check',s.f+'.novo.js'],capture_output=True,text=True)
        import os
        if p.returncode: print(p.stderr[:900]); raise SystemExit(1)
        os.replace(s.f+'.novo.js',s.f); print('ok')
