from PIL import Image
import sys
P=int(sys.argv[1]);b=Image.new('RGB',(16*96,512),(90,100,110))
for k in range(16):
  for q,n in enumerate('cm'):
    a=Image.open(f'r/{n}_{P:02d}_{k}.png').convert('RGBA');b.paste(a,(k*96,q*256),a)
b.save('p0.png')
