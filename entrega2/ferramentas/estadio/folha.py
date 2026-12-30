# folha.py saida larg img... : monta uma folha com 2 colunas
import sys
from PIL import Image,ImageDraw
o,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);L=sys.argv[4:]
I=[]
for f in L:
    a=Image.open(f).convert('RGB');a=a.resize((w,round(a.height*w/a.width)));ImageDraw.Draw(a).text((6,4),f.split('/')[-2]+'/'+f.split('/')[-1],fill=(255,255,0));I.append(a)
h=max(a.height for a in I);n=(len(I)+cols-1)//cols;b=Image.new('RGB',(cols*w,n*h))
for i,a in enumerate(I): b.paste(a,((i%cols)*w,(i//cols)*h))
b.save(o,quality=88)
