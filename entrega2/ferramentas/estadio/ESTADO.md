# ESTADO: estádio, gramado e ambiente (Entrega 2) — pausado 17:30 UTC
Cópia do jogo: S/e2/jogo. **Nada foi alterado nela ainda** (js/stadium.js intacto; `node --check` ok em js/*.js). Nenhum processo meu rodando.

## Feito
- Li stadium.js inteiro, contrato, câmera, os dois prints com defeito e o gerador antigo da torcida (S/estadio/crowd.py).
- `gente.py`: versão nova do gerador (21 pessoas em vez de 16; 16 poses em vez de 8; barra da camisa reta; luz com mais modelado; célula 96x256). Só a pessoa 0 foi renderizada: `r/c_PP_K.png` (cor) e `r/m_PP_K.png` (máscara: R camisa, G listra, B faixa). Prova em `p0.png`; atlas atual em `atlas1.png`.
  Poses 0–7 = as antigas; 8 sentado mãos na cabeça, 9 em pé mãos na cabeça, 10 grito, 11 aponta/braços cruzados, 12 soco no ar, 13 braços abertos, 14 de costas indo embora, 15 bandeirinha ou celular no alto.

## Descobertas
- Faixa preta = parede `strip(conc, 0,0,0, tiers[0].y+.15 ...)` em buildStands, na cor do clube, lisa.
- Bandeirão: buildFlags kind 2, a y+1.75 das fileiras 6–15; a torcida em pé tem ~1,8 m e ainda pula, por isso atravessa.
- Gramado: MeshLambertMaterial com onBeforeCompile; terra demais vem dos termos `we` (elipse 2.6x5.2, marca do pênalti e centro).
- QUAL não tem `ultra`. match.js não passa competition/label a Stadium3D.build (falta para saber se é decisão).
- Câmeras de jogo ficam a uns 4–9 m do chão: tufo só compensa até ~9 m.
- 1 pessoa (16 poses, cor+máscara) leva ~23 s sozinha; 21 pessoas ~8 min no total. Blender: S/estadio/ve/bin/python (bpy 5.3).

## Próximo passo exato
1. Em gente.py: pose 13 sai da célula na largura (dobrar os cotovelos) e a bandeira da pose 15 corta no topo (baixar ~0,5 na escala do modelo). Refazer a pessoa 0 e olhar.
2. Renderizar 0–21 em 2 lotes e empacotar em 2 atlas 2048² (21 colunas a passo de 96 px, 8 linhas cada; sangrar a cor como S/estadio/pack.py) num asset novo `js/assets/stadium-crowd.js`.
3. Torcida em stadium.js: fileiras 0–15 (atlas por linha, textureGrad), quad dividido na cintura, estados quase gol/indo embora/celular à noite, esconder quem está sob o bandeirão.
4. Bandeirão mais alto e inteiro, com textura (nome do time e frase genérica), abrindo e recolhendo.
5. Gramado: listra conforme o ângulo (lâmina inclina em ±z), desgaste menor, tinta com transbordo, brilho úmido à noite, tufos instanciados perto da câmera com a mesma cor e o mesmo Lambert (recebe sombra).
6. Beira do campo: pessoas 3D low-poly exportadas do mesmo gente.py (person()+pose(), decimar em 2 LODs, cor e máscara por vértice), fundidas em 1 draw call; objetos em arquivo novo `js/stadium-props.js` (incluir no index.html antes de stadium.js).
7. Mureta com faixas e grade, treliças, camarotes, telão, LED; depois clima (papel picado, mosaico, feixes, sinalizador), nível ultra, medições por nível e docs/CONTRATO.md + docs/CREDITOS-estadio.md.
Luzes e exposição (buildLights, grade.js) são do outro agente: não mexer.

## Como rodar (dentro de S/r6/estadio)
- Blender: `S/estadio/ve/bin/python gente.py atlas r <de> <até> > r0.log 2>&1` (até exclusivo; em segundo plano).
- Prints do estádio: copiar S/estadio/t.html e shot.js para cá, trocar ROOT em shot.js para S/e2/jogo e criar `out/`; `node shot.js jobs.json` (exemplo S/estadio/j1.json; aceita time, cap, small, q, views {n,p,l,f,b,t,e}). Mostra draw calls, triângulos e tempo de build. O require('playwright') pode precisar do caminho /opt/node22/lib/node_modules/playwright. Ainda não rodei nesta rodada.
- Partida real: copiar S/r6/principal/g.js e um cenário; `RR=S/e2/jogo node g.js <cenario>`.
