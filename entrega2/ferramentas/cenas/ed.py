import subprocess
R='/tmp/claude-0/s/508990973152/scratchpad/e2/jogo/'
def edita(f,trocas):
    p=R+f; t=open(p).read()
    for a,b in trocas:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(p,'w').write(t)
    if f.endswith('.js'): print(f, subprocess.run(['node','--check',p],capture_output=True,text=True).stderr[:400] or 'ok')
