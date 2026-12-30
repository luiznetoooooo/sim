from simp import *
o=[]
for c,i,l in [('fe_ceu',8,1),('fe_ceu',8,-1),('throwin',6,1)]: print(c,dirs(pose_chave(c,i,l,'arm'),'arm').round(2))
for c in ('sprint','jog','burst','jog2','brake','shoot','back'):
    for i in range(16):
        for l in(1,-1): d=dirs(pose_chave(c,i,l,'arm'),'arm'); o.append((d[2].round(2),c,i,l,d.round(2)))
o.sort(key=lambda a:a[0]); print(*o[:8],sep='\n')
