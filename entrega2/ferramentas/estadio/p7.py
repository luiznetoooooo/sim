from lib import *
e=Ed()
e.r("h0 = 1.0, h1 = 2.6, br","h0 = .7, h1 = 1.7, br"); e.r("? .42 : .6);\n        const up = k","? .42 : .40);\n        const up = k")
e.r("br(conc, up(0), up(1), .16, 0, cT); br(conc, lo(0), lo(1), .2, 0, cT);","br(conc, up(0), up(1), .11, 0, cT); br(conc, lo(0), lo(1), .13, 0, cT);")
e.t=e.t.replace(", .1, 0, cT)",", .07, 0, cT)")
e.ok()
c=F.replace('js/stadium.js','docs/CREDITOS-estadio.md');t=open(c).read();a="(atlas de torcedores 2048², máscara de cores 1024², textura de grama 1024²)";assert t.count(a)==1
open(c,'w').write(t.replace(a,"(textura de grama 1024²)").replace("renderizações próprias feitas offline","renderização própria feita offline",1))
