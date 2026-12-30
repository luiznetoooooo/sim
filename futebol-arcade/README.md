# Rumo ao Estrelato

Jogo de futebol 11 contra 11 em 3D, na horizontal, em que você vive a carreira de um único jogador no Campeonato Brasileiro (Séries A a D). Roda como artifact do Claude ou em qualquer navegador, sem instalar nada.

## Como abrir

Sirva a pasta por HTTP (`python3 -m http.server`) e abra `index.html`. Com o celular em pé, o jogo gira a tela sozinho.

## Estrutura

| Arquivo | Papel |
|---|---|
| `index.html`, `css/style.css`, `js/app.js`, `fonts/` | Menus e fluxo de telas. Fonte Anybody (OFL). |
| `js/career.js` | Carreira: técnico, medidores, treino, evolução, mercado, competições. Sem DOM. |
| `js/engine.js` | Motor da partida: física da bola, regras, goleiros, IA. Sem DOM. |
| `js/match.js`, `js/camera.js`, `js/hud.js`, `css/match.css` | Partida ao vivo: laço, câmeras, placar, controles, replay, som. |
| `js/players3d.js`, `js/assets/player-*.js` | Jogadores humanos articulados, uniformes e animações. |
| `js/stadium.js`, `js/assets/stadium-tex.js` | Estádio, gramado, torcida e luz. |
| `js/data/serie-*.js` | Clubes e elencos de 2026. |
| `js/save.js` | Salva no aparelho e, dentro do Claude, na conta de quem joga. |
| `docs/` | Contrato entre módulos, pesquisas e créditos dos recursos. |

## Controles

- **Toque:** analógico à esquerda. À direita, com a bola: passe, enfiada, lançar, chute (segure para dar força) e corrida. Sem a bola: pedir, de primeira, pressão, carrinho e corrida.
- **Teclado:** WASD ou setas, Shift corrida, J passe, K chute, L lançamento, I enfiada, U carrinho, espaço pede ou pressiona, Esc pausa.

## Dados

- Nomes, posições e idades: Transfermarkt, dezembro de 2026 (não é base aberta). Camisas da A e B: ESPN, em parte estimadas.
- Elenco real em 147 dos 156 clubes. Os outros 9 são da Série D: 7 com nomes não confirmados e 2 vazios. Vagas são completadas com jogadores fictícios.
- São estimativas: notas dos jogadores, força dos clubes, parte dos números, alturas e pés. Cores, estádios e capacidades vieram de memória e podem ter erro.
- Sem escudos nem marcas reais. Publicar ou vender o jogo exigiria licença dos nomes de clubes e atletas.

## Limitações conhecidas

- Não foi testado em celular real; desempenho e sensação do controle ainda precisam desse teste.
- A câmera foi feita a partir de descrições da câmera do PES 2021, não de imagens.
- Só o Brasil é jogável. Goleiro não é oferecido como posição.
- Peles, cabelos e roupas 3D vêm de um espelho antigo do MakeHuman; ver `docs/CREDITOS-modelos.md`.
