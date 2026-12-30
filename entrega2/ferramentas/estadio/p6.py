from lib import *
e=Ed()
e.r("vCor*=mix(.62,1.42+.35*(aK-.5),position.y);","vCor*=mix(.86,1.62+.35*(aK-.5),position.y);")
e.r("*(1.-we*1.3)*step(q0.x,59.4)*step(q0.y,40.2);","*(1.-we*1.3)*step(q0.x,59.4)*step(q0.y,40.2)*(1.-smoothstep(1.9,3.1,cameraPosition.y));")
e.r("g.instanceCount = y < L * .62 && cam.fov ? n * n : 0;","g.instanceCount = y < 3.1 && cam.fov ? n * n : 0;")
e.r("vec3 o=mix(pele,sh,smoothstep(.15,.7,m.r));","sh/=1.+.55*dot(sh,vec3(.3,.6,.1));vec3 o=mix(pele,sh,smoothstep(.15,.7,m.r));")
e.r("window.createImageBitmap && img.width > 1024)","window.createImageBitmap && img.width >= 1024)")
e.ok()
D=F.replace('js/stadium.js','docs/')
e=Ed(D+'CONTRATO.md')
e.r("- build(scene, renderer, {home, away, quality, time:'dia|tarde|noite', capacity}) -> {update(dt, m), onEvent(e), dispose()} : gramado","- build(scene, renderer, {home, away, quality, time:'dia|tarde|noite', capacity, competition?, label?, decisive?}) -> {update(dt, m), onEvent(e), dispose(), pontos, esconde, festa, wave} : gramado")
e.r("## CameraRig (global)","""  Decisão (mosaico, papel picado, sinalizadores): `decisive:true` ou competition/label com final, semifinal, decisão ou clássico.
- `stadium.pontos`: onde encenar na beira do campo. Cada ponto é {x, z, y, fx, fz} (fx, fz = para onde olha); vale para qualquer tamanho de estádio. O banco fica do lado z positivo; o da casa em x negativo.
  `banco[]` e `bancoVisitante[]` (assentos, y = altura do piso), `tecnico`, `tecnicoVisitante`, `sub` e `subVisitante` (quem espera para entrar), `quarto` (4º árbitro com a placa; `quarto.mesa`), `tunel`, `entrevista` (`entrevista.painel` {x, z, w, h}, câmera em z menor), `torcidaCasa` e `torcidaVisitante` (na grama, junto às placas; `.arquibancada` = ponto da torcida para onde jogar a camisa), `limite.z` (até onde a câmera cabe em frente aos bancos).
- `stadium.esconde(quem, sim = true)`: tira de cena a figura parada quando a cena põe um Players3D no lugar; false devolve. quem: 'tecnico', 'tecnicoVisitante', 'banco', 'bancoVisitante', 'quarto'.
- `stadium.festa({bandeirao, mosaico, papel, sinalizador, fumaca})`: segundos de cada efeito. onEvent já cuida de gol, defesa, trave e fim de jogo; com 3 gols ou mais de desvantagem em casa, a torcida sai a partir dos 65 min.
- `js/stadium-props.js` (StadiumProps.build(cx)) monta a beira do campo; sem ele ou sem os assets, o estádio abre do mesmo jeito, sem esses itens.
## CameraRig (global)""")
import subprocess
open(e.f,'w').write(e.t)
c=open(D+'CREDITOS-estadio.md').read()
open(D+'CREDITOS-estadio.md','w').write(c.rstrip()+"""
- **js/assets/stadium-crowd.js** (2 atlas de torcedores 2048² com 21 pessoas e 16 poses, e 2 máscaras 1024²) e **js/assets/stadium-people.js** (15 pessoas 3D em 2 níveis de detalhe): renderizações e modelos próprios feitos no Blender, com a mesma base humana dos torcedores anteriores. Substituem o atlas antigo que ficava em stadium-tex.js, que agora só guarda a grama.
- **js/stadium-props.js**: bancos, túnel, painel, faixas e objetos procedurais. Frases e anunciantes fictícios.
""")
