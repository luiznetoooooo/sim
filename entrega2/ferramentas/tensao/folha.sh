# folha.sh saida.png prefixo largura colunas
cd "$(dirname "$0")"; ls $2*.png >/dev/null && ../../m/ve/bin/python - "$@" <<'P'
import sys,glob
from PIL import Image
o,pre,w,c=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); L=sorted(glob.glob(pre+'*.png')); I=[Image.open(f).convert('RGB') for f in L]; h=int(I[0].height*w/I[0].width)
S=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for i,m in enumerate(I): S.paste(m.resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
S.save(o,quality=88); print(o,S.size,len(I))
P
