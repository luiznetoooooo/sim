# Camisa (r6/camisa) — PRONTO
Levar só a camisa ao jogo principal: `python3 S/r6/camisa/leva.py <pasta do jogo>` (troca trechos em js/players3d.js e index.html e copia o asset; testado a seco sobre a versão principal). O shader só liga se `ASSETS.playerCloth` existir.
## Arquivos
- NOVO `js/assets/player-cloth.js` (980 KB; 16 formas por pose, manga curta e longa, 3 LODs)
- `index.html`: 1 linha data-boot depois de player-face.js
- `docs/CREDITOS-modelos.md`: 1 linha no fim
- `js/players3d.js`:
  - novas: `CB, SL, panoC, panoTex, PANO_GL, panoGL, panoPesos, panoMola`
  - alteradas: `fitKit` (chama panoTex), `hideArm`, `hideThigh` (coxa e peito encolhem sob o pano), `computeBones` (chama panoPesos), `kitShader` (panoGL + avesso rasante), `build` (4 ossos a mais, polygonOffset de mSkin/kp, customDepthMaterial da sombra, `mola`, setLod troca a textura), `pose` (panoMola)
## Refazer as formas
dump.js -> corpo.py -> roda.py shirt|long arm|leg|legR -> exporta.py. Medidas: medir.py; tempo: tempo.js; imagens: ro.sh; partida: g.js perto|festa (OLD=1 = antes). Folha: folha.png
