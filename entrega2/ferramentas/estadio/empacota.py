# junta r/*.png em 2 atlas 2048² (21 pessoas x 8 poses, passo 96x256) -> js/assets/stadium-crowd.js
from PIL import Image;from scipy.ndimage import uniform_filter as uf
import base64,io,sys,numpy as np
OUT=sys.argv[1]
def sangra(a):
    x=np.asarray(a).astype(float);acc=x[...,:3]*(x[...,3:]/255);w=x[...,3]/255;rgb=np.where(w[...,None]>.02,acc/np.maximum(w[...,None],.02),0);fill=w>.5;cur=np.where(fill[...,None],x[...,:3],0);wt=fill.astype(float)
    for r in(2,4,8,24,60):
        b=np.stack([uf(cur[...,c]*wt,2*r+1) for c in range(3)],2);bw=uf(wt,2*r+1);n=(wt<.5)&(bw>1e-3);cur=np.where(n[...,None],b/np.maximum(bw[...,None],1e-3),cur);wt=np.where(n,1,wt)
    rr=np.where((x[...,3]>250)[...,None],x[...,:3],cur);return Image.fromarray(np.dstack([rr.clip(0,255),x[...,3]]).astype('uint8'),'RGBA')
def enc(i,q,**k): b=io.BytesIO();i.save(b,'WEBP',quality=q,method=6,**k);return b.getvalue()
o='/* Torcida: renderização própria (Blender) — ver docs/CREDITOS-estadio.md */\nwindow.ASSETS = window.ASSETS || {};\n'
for t in(0,1):
    A=Image.new('RGBA',(2048,2048));M=Image.new('RGB',(1024,1024))
    for p in range(21):
        for k in range(8):
            a=sangra(Image.open(f'r/c_{p:02d}_{k+8*t}.png').convert('RGBA'));A.paste(a,(p*96,k*256))
            m=Image.open(f'r/m_{p:02d}_{k+8*t}.png').convert('RGBA');bg=Image.new('RGB',m.size);bg.paste(m,(0,0),m);M.paste(bg.resize((48,128),Image.LANCZOS),(p*48,k*128))
    A.save(f'atlas_{t}.png')
    for n,b in((f'gente{t}',enc(A,86,exact=True,alpha_quality=80)),(f'mask{t}',enc(M,80))):
        print(n,len(b)//1024,'KB');o+=f'ASSETS.stadium_{n} = "data:image/webp;base64,{base64.b64encode(b).decode()}";\n'
open(OUT,'w').write(o)
