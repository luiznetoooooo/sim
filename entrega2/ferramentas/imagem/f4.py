import sys
from PIL import Image
t=sys.argv[1]
S=Image.new('RGB',(1500,1280))
for i,n in enumerate(['close_noite_3','close_dia_0','close_noite_5']):
  S.paste(Image.open(f'out/{t}-{n}.png').convert('RGB').crop((340,150,840,650)),(i*500,0))
for i,n in enumerate(['g-geral-diaalta','g-geral-noitealta']): S.paste(Image.open(n+'.png').convert('RGB').resize((750,464)),(i*750,500))
for i,n in enumerate(['menu','menu_face','entrevista']): S.paste(Image.open(f'out/{t}-{n}.png').convert('RGB').resize((500,309)),(i*500,970))
S.save('out/f4.jpg',quality=90)
