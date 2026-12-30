"""troca(arquivo,[(velho,novo),...]) : relê na hora, exige 1 ocorrência, grava atômico"""
import os,sys,subprocess
B='/tmp/claude-0/s/508990973152/scratchpad/e2/jogo/'
def troca(f,L):
    p=B+f; s=open(p).read()
    for a,b in L:
        n=s.count(a)
        if n!=1: print('FALHA',f,n,a[:70]); return False
        s=s.replace(a,b)
    open(p+'.tns','w').write(s); os.replace(p+'.tns',p)
    if f.endswith('.js'): r=subprocess.run(['node','--check',p],capture_output=True,text=True); print(f,'ok' if r.returncode==0 else r.stderr[:500])
    return True
