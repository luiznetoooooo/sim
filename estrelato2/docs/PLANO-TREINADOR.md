# Pedido de 01/01, 2h25 (usuário dormindo; não perguntar nada)
Limite: sessão reinicia 6:30, semanal às 14h. Agentes autorizados só para achar e corrigir bugs.

## Modo carreira treinador (do zero, pegada Football Manager)
- Muito completo: gestão financeira, base/academia, táticas, elenco, sistema de conversa. Menu bem completo e bonito (o anterior estava feio e vago).
- Por enquanto SEM gameplay: só menu e gestão (partida acompanhada por simulação).
- Pesquisar bastante o Football Manager antes. Pode passar do limite de peso do Claude se for preciso.

## Modo carreira jogador
- Mais cenas; mais ligas; seleção sub-20 antes da principal (história).
- Não escolher o clube inicial: sai da avaliação do técnico na peneira (cena inicial).
- Melhores momentos: tempo um pouco menor na descrição, ainda sem pular sem querer, ou botão separado só para isso.
- Evolução nova, sem pontos: sobe pelo foco do treino e pelo desempenho, como no PES 2021.
- Cuidado com os braços dos jogadores.
## Geral
- Agentes só para procurar e corrigir bugs.

## Adendo das 2h50
- Gala: braço da apresentadora bugado; todo mundo de terno/roupa social. Jornalistas com roupa estilosa. Jogador na entrevista com roupa de treino/agasalho, não uniforme. Adaptar roupas a cada cena.
- Polir a gameplay: rebote aleatório, bola que rebate do nada, erros bestas. Lapidar sempre.
- Inspirações do treinador: Football Manager, PES Master League, carreira de treinador do FIFA, World Soccer Champs.
- Limite renova 6:30 e de novo por volta das 12h; semanal às 14h.

## Arquitetura do treinador (gestor)
js/gestor.js (núcleo, pessoas, dias, caixa de entrada) · gestor-tatica.js (táticas e partida) · gestor-negocios.js (mercado, contratos, finanças, diretoria) · gestor-gente.js (base, vestiário, conversas, comissão) · gestor-ui.js + gestor-telas*.js + css/gestor.css. Substitui tecnico.js. Estado em C.tec (v2).
