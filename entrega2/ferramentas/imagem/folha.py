import sys
from PIL import Image,ImageDraw
# folha.py saida cols larg arquivo...
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);f=sys.argv[4:]
ims=[(n,Image.open('out/'+n+'.png').convert('RGB')) for n in f]
h=int(w*ims[0][1].height/ims[0][1].width);r=-(-len(f)//c);S=Image.new('RGB',(c*w,r*h));d=ImageDraw.Draw(S)
for i,(n,m) in enumerate(ims):
  x,y=i%c*w,i//c*h;S.paste(m.resize((w,h),Image.LANCZOS),(x,y));d.text((x+4,y+3),n,fill=(255,255,0))
S.save(o,quality=88)
