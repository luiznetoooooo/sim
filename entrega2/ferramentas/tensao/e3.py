from ed import *
troca('js/scenes.js',[("for (const lado of r.lado ? [r.lado, -r.lado] : [1, -1])","for (const lado of r.lado ? (p.fixo ? [r.lado] : [r.lado, -r.lado]) : [1, -1])")])
s=open(B+'js/scenes2.js').read()
import re
s=s.replace("['v', 'a'], { lado })","['v', 'a'], { lado }, 1)")
s=re.sub(r"dir\.cut\((\[\{ p: .*?\}\]), (\['v', 'a'\]|'v'|E\.id), \{ lado \}(?:, 1)?\)",lambda m:"corta(%s, %s)"%(m[1],m[2]),s)
s=s.replace("em = (a, s, c, o) =>","corta = (L, quem_) => dir.cut(L.map(k => ({ fixo: 1, ...k })), quem_, { lado }), em = (a, s, c, o) =>")
s=s.replace("VV.act('fall', 1.4); VV.view.act.t = 1.25;\n","VV.act('fall', 1.4); for (let i = 0; i < 6; i++) { VV.view.act.t = 1.38; VV.model.update(VV.view, { phase: 'cena', ball: { x: A.x, y: 1, z: A.z } }, 0.1, camera); }\n")
s=s.replace("ang: 86, dist: 4.4, h: 1.62, lookH: 1.52, fov: 15.5","ang: 86, dist: 4.4, h: 1.64, lookH: 1.56, fov: 14")
open(B+'js/scenes2.js','w').write(s)
