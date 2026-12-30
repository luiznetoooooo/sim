import os,subprocess
R='/home/user/sim/futebol-arcade/'
def troca(f,pares):
    p=R+f; s=open(p).read()
    for a,b in pares:
        n=s.count(a); assert n==1,(n,a[:90]); s=s.replace(a,b)
    t=p+'.festa.js'; open(t,'w').write(s)
    if f.endswith('.js'): 
        r=subprocess.run(['node','--check',t],capture_output=True,text=True)
        if r.returncode: os.remove(t); raise SystemExit(r.stderr[:800])
    os.replace(t,p); print('ok',f)
