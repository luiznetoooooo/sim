import sys; sys.path.insert(0,'/tmp/claude-0/s/508990973152/scratchpad/r6'); from clipes import *
H=json.load(open('/tmp/claude-0/s/508990973152/scratchpad/r6/bracos/hand.json')); np.set_printoptions(precision=2,suppress=True)
h=H['H'][0][0]; Y,X,N=[np.array(h[k]) for k in 'YXN']; nz=lambda v:v/np.linalg.norm(v)
u=nz(tdir(7)); f=nz(tdir(8)); print('u',u,'f',f,'PJ0',PJ0[9], H['J'][0][9], tdir(9))
N7=NEU[7]; fl=N7@f; e=np.degrees(np.arctan2(fl[2],-fl[1])); print('f no ref do braço',fl,'flexão bind',e)
def show(n,M): print(n,'dedos',M@Y,'polegar',M@X,'palma',M@N)
show('NEU atual',NEU[9]); 
Rf=minrot(nz(fl),np.array([0,-1.,0]))@N7   # desdobra o cotovelo
show('desdobrado',Rf); T=Rf@NEU[8].T; print('torção entre os dois (graus em y)',np.degrees(np.arctan2(T[0,2],T[0,0])))
show('bind ref braço',N7)
