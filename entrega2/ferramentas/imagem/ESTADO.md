# ESTADO — imagem (Entrega 2), pausado a pedido do coordenador
## Feito (atualizado)
- Etapas 1 a 5 prontas em e2/jogo: grade.js, imagem.js (novo), match.js, materiais em players3d.js, buildLights em stadium.js, app.js, interview.js, scenes.js, CONTRATO.md. Os textos abaixo são do começo.
- Falta: medir em iPad real.
## Feito (início)
- NENHUMA edição em e2/jogo. Só leitura, ferramenta de teste e prints "antes".
- `old/js` = cópia de e2/jogo/js no início (referência do antes).
- `c.js` + `cenas.js`: abrem o jogo e fotografam cenas. Prints prontos em `out/antes-*.png`: jogo dia/tarde/noite, rostos dia, close noite. Faltam os "antes" de menu, menu:face, corpo e entrevista (cenas escritas, nunca rodadas).
## Como rodar
- `cd r6/imagem && node c.js depois jogo:dia,jogo:noite,rostos:dia,close:noite:3` (cena:horário:... ; cerca de 5 s por cena) -> `out/depois-<cena>.png` + ms/draw calls/triângulos/texturas.
- `OLD=1 node c.js antes ...` usa old/js. RR= outra raiz. W= HH= tamanho.
- cenas.js já usa `Imagem.create(R,{look,quality,scene,camera})`, `.render(S,C)`, `.dof(dist,força)`, `.dispose()` se `window.Imagem` existir.
## Medido no antes (alta, 1180x730, Chromium sem GPU: só vale o relativo)
- jogo dia 761 ms, noite 656, tarde 687; 120-121 draw calls; 380.661 triângulos; 77 texturas; 24-25 programas. Rostos: 54 calls, 283.398 tri. Close: 29 calls, 141.478 tri.
## Descobertas (vistas nos prints)
- (engano: o "dia escuro" era o meu palco sem esperar as texturas)
- Close: cabelo escuro fica cinza/acinzentado; barba com borda pintada; pele sem poro nem brilho; olho sem reflexo.
- Nas minhas cenas a torcida não aparece; não sei se é do jogo ou do meu palco (um só st.update). Conferir numa partida real.
- media e baixa não têm mapa de sombra (só alta); toda sombra lá é a mancha `blob()`.
- Menu, entrevista e Scenes.mount não têm scene.environment; entrevista e Scenes.mount usam ACES em vez da Grade.
- QUAL (stadium) e Q (players3d) caem em 'media' com nome desconhecido: 'ultra' tem de virar 'alta' ao chamar.
- Pele: atlas 1024, rosto ~300 px de largura: detalhe de close tem de vir do shader. UV aproximado: rosto u<.55; olhos u .855-1, v .69-.835; lábios centro (.41,.50); chuteira no atlas do uniforme x 720-1024, y 762-1024.
## A conferir no Three r147 (de memória, não verificado)
- toneMapping não é desligado sozinho ao renderizar em render target; MSAA sem depthTexture usa profundidade de 16 bits (usar depthTexture UnsignedInt).
## Plano (nada escrito ainda)
1. `js/imagem.js` (global Imagem; entra no index.html logo após grade.js, com data-boot): alvo HalfFloat MSAA 4 com teto de pixels (media 1,6 MP, alta 2,4, ultra 3,4), bloom em 1/4, composição (curva da Grade, cor por horário, nitidez, dither), AO meia resolução só alta/ultra, profundidade de campo e desfoque de câmera só em cena/replay; sem half float ou WebGL2, desenho direto como hoje.
2. Sombras: 4 sombras analíticas à noite e 1 do sol na media, instanciadas (jogador x luz) com cápsulas de api.joint(); contato nos pés; esconder o blob; PCF com penumbra na alta.
3. players3d.js: pele (wrap, 2 lóbulos, poros, olhos, lábios), cabelo anisotrópico, pano (sheen, microtrama), chuteira. Guardar `window.Imagem &&`, porque test.html carrega players3d sozinho.
4. match.js: usar Imagem no laço, resolução dinâmica com histerese, nível automático, aquecer shaders e geometria LOD 0 na abertura, contexto perdido. app.js: opções Automática e Ultra.
5. Ambiente de estúdio no menu e na entrevista. Interface com o estádio em docs/CONTRATO.md.
## Próximo passo exato
Rodar os "antes" que faltam: `OLD=1 node c.js antes menu,menu:face,corpo:dia,entrevista`. Depois ler os ShaderChunk do r147 (lights_physical_pars_fragment, shadowmap_pars_fragment, normal_fragment_maps) e confirmar os dois itens acima; então calibrar exposição/curva em js/grade.js com jogo:dia/tarde/noite e começar js/imagem.js (item 1).
