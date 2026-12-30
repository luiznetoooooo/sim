import sys; from PIL import Image
o=sys.argv[1]; w=int(sys.argv[2]); c=int(sys.argv[3]); I=[Image.open(f).convert('RGB') for f in sys.argv[4:]]; h=I[0].height*w//I[0].width; r=-(-len(I)//c); S=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(I): S.paste(m.resize((w,h)),(i%c*w,i//c*h))
S.save(o)
