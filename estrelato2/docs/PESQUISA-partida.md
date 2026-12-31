# Pesquisa — partida (câmera, placar, HUD) · PES 2021 / Rumo ao Estrelato

**Limite da pesquisa:** neste ambiente só a busca funcionou; as páginas e os vídeos/miniaturas não abriram
(rede bloqueada). O que está em "Fato" veio de resumos/trechos devolvidos pela busca, não da página inteira.
Nenhuma imagem do PES 2021 foi vista: enquadramento em metros, graus e segundos é **inferência/projeto nosso**.

## Fato (relatado pelas fontes)
- Câmera **Player**: visão em 3ª pessoa que segue o jogador escolhido. **Vertical**: de ponta a ponta, atrás dos
  jogadores. **Dynamic Wide**: lateral, corre na horizontal perseguindo a bola. **Stadium**: padrão desde o PES 2020,
  lateral e alta, com cara de TV. [1][2]
- No modo jogador, a câmera **gira o tempo todo conforme a bola muda de posição**; o guia diz que é realista e
  empolgante, mas pode dar dor de cabeça, e que com a bola quase não se vê onde estão os companheiros. L1/LB +
  analógico sem a bola gira a câmera para olhar em volta. [3]
- No PES 2019, *Select* alternaria o alvo da câmera entre bola e jogador (relato de usuário no Steam). [4]
- Goleiro no PES 2021: a **rede atrapalha** a câmera Player, e ela não teria ajuste de zoom (relato em fórum). [5]
  Outro guia lista zoom 2 / altura 3 / ângulo 6 para "Player": as fontes se contradizem. [6]
- A Vertical é apontada por um guia como a melhor para o Become a Legend. [6]
- Uma análise do PES 2021 reclama que é fácil perder o jogador e a bola de vista nesse modo. [7]
- Em bola parada, versão antiga (PES 2010) abria a câmera quase para vista aérea. [8]
- Tela de jogo (manual oficial do PES 2019): placar, tempo, acréscimos, radar com todos os jogadores e a bola, caixa
  do jogador com energia acima do nome e barra de força abaixo, cartão ao lado do nome, cursor. [9]
- Pedir a bola: comando próprio quando se está sem ela. [10]

## Inferência / decisões nossas
- Mantivemos a ideia (3ª pessoa orientada à bola) e atacamos as queixas: giro **mínimo necessário** para a bola caber
  num cone de ±24°, zona morta, velocidade de giro limitada e molas criticamente amortecidas.
- Bola atrás e perto: a câmera **recua e sobe** em vez de girar. Longe: gira devagar até caber.
- Perto do gol e para goleiro: sobe acima do travessão, nunca entra na rede nem na arquibancada.
- Bola parada: abre e sobe. Sprint: abre um pouco. Seta aponta a bola fora do quadro.
- Nota ao vivo na tela: não confirmamos se o PES 2021 mostra; é decisão nossa.
- Barra de força abaixo do jogador, energia junto ao nome e radar embaixo no centro (posição do radar: memória, não fonte).

## Fontes
1. https://www.fifplay.com/pes-2020-camera-settings/ · 2. https://www.redbull.com/gb-en/efootball-pes-2020-tips-guide
3. https://pesmastery.com/pes-become-a-legend-guide/ · 4. https://steamcommunity.com/app/770240/discussions/0/1732089092440569032/
5. https://evoweb.uk/threads/pes-21-changing-the-zoom-for-player-camer-view.94721/ · 6. https://gamersdecide.com/articles/pes-21-best-camera-settings
7. https://www.gamesradar.com/pes-2021-review/ (busca não deixou claro qual das análises listadas diz isso)
8. https://becomealegend-pes.blogspot.com/2010/01/become-legend-pes-overview.html · 9. https://dds.konami.com/games/manual/pes2019/PC/en/screen.html
10. https://www.fifplay.com/pes-2019-controls/
