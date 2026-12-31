# Teste arcade (31/12)
Usuário achou a gameplay do estrelato2 ruim e aprovou um teste estilo FC Mobile em link separado, antes de levar para a partida inteira.
- `aplica.py [pasta]` gera engine/hud/match a partir de `../estrelato2` (tudo atrás de `m.arcade`) e monta o jogo completo na pasta.
- Condução: `js/conducao.src.js`. Velocidade sempre na direção do corpo; bola colocada à frente do pé bom no ritmo da passada.
- Medido: 90% da velocidade em 0,22 s; 180° em 0,18 (trote) e 0,25 s (corrida); bola atrás do corpo 0 quadros.
- Robô driblando faz gol em 80/70/53% (fácil/médio/difícil); entrando com a bola 2/22/15%.
- Se aprovado: levar condução e drible para a partida inteira, com passe, IA dos companheiros e marcadores no mesmo ritmo.
