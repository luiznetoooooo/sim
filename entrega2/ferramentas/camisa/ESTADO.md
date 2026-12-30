# Camisa (r6/camisa) — estado
Causa: skinning linear (axila/ombro esticam, manga tubo) + barra copiando a coxa + polygonOffsetFactor com dois lados (serrilhado na silhueta).
Solução em curso: forma por pose. `dump.js` (malha ajustada + poses) -> `corpo.py` (corpo colisor) -> `roda.py shirt|long arm|leg` (simula pano nas poses-chave de `chaves.py`, grava r_*.pkl; `ver.js` mostra) -> exportar deltas p/ js/assets/player-cloth.js -> shader lê textura e pesos RBF nos "ossos" extras.
Ver no jogo: `./ro.sh saida celulas.js W H [1=antes]`.
