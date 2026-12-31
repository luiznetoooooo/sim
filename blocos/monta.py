from PIL import Image
S='/tmp/claude-0/s/508990973152/scratchpad/'
a=Image.open(S+'r8/g-blo-bloco.png').convert('RGB')
from PIL import ImageEnhance
def px(n,k,cores,sat=1,br=1):
    m=Image.open(S+'r8/g-blo-%s.png'%n).convert('RGB');w,h=m.size
    m=m.resize((w//k,h//k),Image.BOX);m=ImageEnhance.Brightness(ImageEnhance.Color(m).enhance(sat)).enhance(br);return m.quantize(cores,dither=0).convert('RGB').resize((w//k*k,h//k*k),Image.NEAREST)
b=px('pix3',4,200,1.35,1.12);c=px('pix2',5,56,1.1)
for n,m in (('1-blocos',a),('2-blocos-pixelados',b),('3-pixel-2d',c)): m.save(S+'r16/%s.png'%n)
W=Image.new('RGB',(1000,1842))
for i,m in enumerate((a,b,c)): W.paste(m.resize((1000,614)),(0,i*614))
W.save(S+'r16/v.png')
