# Rumo ao Estrelato

Jogo de futebol 11 contra 11 em 3D, feito para celular na vertical, com modo carreira.

## Estrutura

| Arquivo | Papel |
|---|---|
| `index.html` | Página de entrada (carrega os scripts e o CSS). |
| `css/style.css` | Visual das telas e dos controles da partida. |
| `js/engine.js` | Motor de partida 11x11: física da bola, passes, chutes, desarmes, goleiros, IA tática, reinícios e regras de gol. Não usa DOM, roda no navegador e no Node. |
| `js/career.js` | Carreira: clubes, elencos, calendário de 14 rodadas, tabela, notas, desenvolvimento, treino, moedas, transferências, número e aparência. Também sem DOM. |
| `js/render.js` | Renderização 3D (Three.js r128) dos 22 jogadores, campo, gols e câmera que segue o jogador. |
| `js/app.js` | Telas (início, calendário, tabela, escalação, treino, meu jogador, transferências, elenco, partida, resultado, fim de temporada), controles e persistência. |
| `js/three.min.js` | Three.js 0.128.0 (UMD), copiado do npm. |

## Como jogar

- **Início**: próxima partida, calendário, tabela, escalação, treino, seu jogador, transferências e elenco.
- **Partida**: arraste à esquerda para mover. **PASSE** passa para o companheiro mais alinhado com a direção em que você está virado. **CHUTE** mantenha pressionado para dar mais força. **DESARME** tenta roubar a bola.
- **Carreira**: cada rodada é uma semana com 2 sessões de treino. Sua nota em cada jogo (3 a 10) alimenta o desenvolvimento no fim da temporada. Moedas ganhas nos jogos compram +1 em atributos.
- **Reserva**: se você começar no banco, entra aos 60% do tempo.

## Como abrir

Publique a pasta como artifact do Claude, ou sirva a pasta por HTTP (por exemplo `python3 -m http.server`) e abra `index.html` no navegador do celular. O jogo tenta travar a orientação em vertical e mostra um aviso se o celular estiver deitado.

## Persistência

A carreira é salva no `localStorage` do navegador (`rumo-ao-estrelato-v1`), dentro de um `try/catch`. Isso significa que o progresso fica só nesse navegador e aparelho. Para salvar entre dispositivos, é preciso um armazenamento do lado do servidor.

## Limitações conhecidas

- Os jogos são em tempo real de 3 minutos por tempo (6 minutos no total). O tempo de jogo é mostrado escalado para 45 minutos.
- Não há faltas, cartões nem impedimento. Os escanteios e tiros de meta são automáticos.
- A IA é tática por posição e tem pressão, cobertura e passes, mas não é o nível de um jogo comercial. Os números da simulação (cerca de 2,9 gols por partida) estão calibrados, mas a sensação de jogo precisa de teste com jogadores reais.
- Os modelos 3D são formas simples articuladas, sem animações de captura de movimento.
- Não há vários campeonatos, contrato, salário nem idade dos jogadores.
- O motor foi testado no Node e no navegador headless, sem celular real.

## Próximos passos

- Testar a sensação do controle e do chute em celular real e ajustar as constantes de `js/engine.js` (velocidade, força do chute, precisão de passe).
- Faltas, cartões e impedimento.
- Contratos, salário e idade, com aposentadoria.
- Persistência entre dispositivos.
