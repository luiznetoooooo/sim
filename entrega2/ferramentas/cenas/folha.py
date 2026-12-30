import sys,glob
from PIL import Image
D,o,c,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); F=sorted(glob.glob(D+'/*.jpg')); I=[Image.open(f) for f in F]
if not I: print('vazio'); sys.exit()
h=int(I[0].height*w/I[0].width); S=Image.new('RGB',(c*w,-(-len(I)//c)*h))
for i,x in enumerate(I): S.paste(x.resize((w,h)),(i%c*w,i//c*h))
S.save(o,quality=82); print(o,len(I))
