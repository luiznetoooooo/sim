# Pedidos para a rodada de 30/12/2026

Início combinado: quarta-feira, 30/12/2026, 00:51 (Brasília). Antes disso, nada de programação.
Base: versão atual do artifact. O menu foi aprovado ("muito bom"), então refinar sem refazer.

## Menu

1. **Jogador parado.** O modelo 3D não deve ficar girando o tempo todo.
2. **Bug: seleção de posição.** No aparelho (iPad) não deu para escolher a posição no campinho. Reproduzir, corrigir e testar com toque. Continuar sem goleiro.
3. **Mais opções dentro do menu.**
4. **Investimentos com foto** de cada um, sem cara de planilha/Excel.

## Partida

5. **Nota por posição.** Os lances pesam conforme a posição: zagueiro sobe mais com desarme, por exemplo.
6. **Novo modo "Melhores momentos"**, ao lado de jogar e simular: a partida avança sozinha e o usuário assume nas chances de ataque.
7. **Bola mais perto do pé.** Ainda está longe e parece teleportar. Precisa ficar fluida. O resto da física foi aprovado.
8. **Goleiro.** Animações ruins; pula muito antes ou às vezes nem pula. Acertar o tempo do salto e a animação.
9. **Animações melhores** no geral.

## Cutscenes e acabamento

10. **Cutscenes de jogo.** Exemplo dado: no pênalti, um companheiro pega a bola e o usuário pede para bater.
11. **Cutscenes de ambiente**, como o jogador descendo do ônibus. Só entram se ficarem boas de verdade; se não, ficam de fora.
12. **Polida geral** no jogo.

## Acrescentados depois (29/12, à noite)

13. **Camisa do jogador.** Está muito bugada e grande demais no corpo. Ajustar caimento e tamanho.
14. **Mais personalização do jogador**, com mais estilos de cabelo e outros itens. Procurar na internet bancos de modelos prontos e conferir a licença de cada um antes de usar.
15. **Rede social com fundo próprio.** Hoje é só o post sobre o fundo padrão do jogo. Criar um visual só dela e dar uma melhorada geral nos posts.
16. **Cutscenes de entrevista.** Cena de verdade, com o jogador sendo entrevistado, e não só uma tela no menu. As respostas têm consequência na carreira (técnico, torcida, companheiros).
17. **Título "Objetivos" na tela inicial.** No painel da direita, a lista (nota 7,0 ou mais, 2 finalizações no alvo etc.) aparece solta embaixo dos medidores. Escrever "Objetivos" acima dela.
18. **Repaginar o formato do treino.** Não é só o visual da aba: mudar como o treino funciona e é feito pelo jogador. Ideia proposta ao usuário: desafios curtos jogáveis no campo (finalização, passe no alvo, cones, falta, desarme), em que o desempenho define o ganho, mais um treino rápido que rende menos. O visual novo acompanha, sem cara de planilha.
19. **Chute obedecendo ao analógico.** Com o analógico para a esquerda, a bola sai igual a um chute sem direção. A mira precisa mudar o chute de forma clara para esquerda, direita e meio. Conferir em relação à câmera, inclusive girada ou solta.
20. **Animação de chute virada para o lado certo.** Visto no jogo: jogador de costas chutando o vento para um lado e a bola saindo para o outro. O corpo tem que virar para a direção da bola antes do contato, ou usar um chute que combine (de virada, calcanhar).
21. **Correção de cor.** Pedido curto, sem detalhe. Entendido como tratamento de cor da imagem 3D: contraste, saturação, luz e tom de pele, gramado e uniformes mais naturais, na partida e no jogador do menu. Comparar antes e depois, de dia e à noite, e conferir o peso no iPad.

### Pistas no código para os itens 19 e 20 (só leitura, nada testado)

- `doShot` em `js/engine.js` lê o analógico no contato, não quando o botão é solto: quem larga o analógico antes perde a mira.
- Desvio pequeno (`|side| < .22`) é descartado e o jogo escolhe o canto longe do goleiro, igual a chutar sem direção.
- O chute vai sempre para o gol, mesmo com o corpo de costas (`bodyOff` só aumenta o erro). Provável origem da animação virada para o lado errado.

### Visto no print do iPad (tela inicial, 22:05)

- Camisa (item 13): ombros e mangas largos demais, barra sobrando para fora do calção, e o nome nas costas encosta na borda e corta a primeira letra.
- Painéis da esquerda e da direita com muito espaço vazio embaixo: aproveitar no item 3 (mais opções no menu).

## Combinado em 29/12, 23:55

- Às 00:51 começam os 21 itens, no jogo atual (Three.js). O usuário só tem iPad, sem computador.
- Animações são prioridade: procurar capturas de movimento gratuitas, conferir a licença e adaptar ao esqueleto dos jogadores.
- **Depois dos 21 itens entregues:** teste pequeno na Godot 4, em artifact separado, só com campo, um jogador, bola e chute, para o usuário comparar no iPad. Não migrar o jogo sem ele decidir.
  - Verificado: o editor 4.4.1 e os templates de exportação estão acessíveis no GitHub.
  - A testar: arquivo wasm perto ou acima do limite de 32 MiB por arquivo, execução dentro da moldura do Claude, peso no iPad. Exportar sem threads.

## Retorno depois da entrega das 01:25 (fazer DEPOIS do teste na Godot)

- **Goleiro no um contra um:** deu para entrar no gol com bola e tudo. De longe ele defende bem. Precisa sair no atacante, fechar o ângulo e disputar a bola no pé.
- **Comemorações:** melhorar.
- **Braços dos personagens:** melhorar.

### Feito depois do teste na Godot
- Goleiro no um contra um (`faceOff` em `js/engine.js`): acompanha quem abre para o lado, se joga nos pés e, quando toca, agarra ou tira a bola do pé. Antes a bola voltava para o atacante, e ele entrava com ela no gol.
- Braços refeitos em caminhada, trote e corrida; axila da camisa sem "asa" (`armpit` em `js/players3d.js`).
- Cinco comemorações (`FEST` em `js/engine.js`, `FESTAS` em `js/scenes.js`) e abraço dos companheiros.

## Rodada só de gameplay (30/12, tarde)
Pedido: jogo mais rápido, passes mais fortes, jogadores menos travados, goleiro equilibrado, domínio de peito, reconhecer ataque e defesa no rebote, braços, camisa. Sem som.
- **Ritmo:** passe rasteiro cerca de 33% mais rápido, arrancada e giro mais vivos, seu jogador anda a 80% da máxima sem Corrida, menos espera na bola parada.
- **Goleiro:** canto bem batido entra, meio fraco nem tanto; corte na hora certa vence o duelo; segundo lance no rebote. Alvos medidos em chutes simulados com mira imperfeita.
- **Rebote:** contexto "bola solta" (`m.side`, `m.loose`, `m.free`), com Chute sempre no mesmo lugar.
- **Domínio:** peito, coxa, pé alto, sola e para o lado; o corpo dá uma passada até a bola rasteira que chega longe do pé.
- **Corpo:** braços refeitos em 16 clipes, mãos relaxada, semi, punho e aberta; rosto com fala, grito, esforço, tristeza e piscar; camisa com pesos, barra e mangas novos.
- **Falta melhorar:** pontinhas na barra da camisa com a coxa erguida, dedo mínimo no punho, lançamento longo com pouco acerto, desarmes menos frequentes.

## Próxima rodada (aguardando o usuário aprovar o plano)
Pedido: gol muito difícil na dificuldade máxima; passes no ponto futuro e com força medida (o passe que abre o lance dos Melhores momentos deixa o jogador parado); braço para dentro (vai mandar print); novas cutscenes (substituição, time perdendo e jogador correndo para buscar a bola, camisa para a torcida e outras). **Pediu relatório antes de mexer em qualquer coisa.**
Medido na dificuldade máxima, chutes simulados com mira humana: 24% gol, 60% defesa, 15% fora; de 11 a 23 m só 7% de gol. Passe em curso para o usuário, ele correndo para o gol: a bola fica para trás em mais da metade e ele domina 10%.
Acrescentado depois: **brigas** dentro do jogo (ex.: depois de uma falta); **tentar de novo a cena do ônibus**; **comemorações em movimento**, porque hoje o jogador para para comemorar e fica irreal. Continua valendo: só começar depois do sim do usuário.
Acrescentado também: cena de **melhor em campo**; **mais de uma câmera** na mesma cena (a comemoração vista de um ângulo e depois de outro); **melhorar o ambiente do estádio**.
**Aprovado para começar pela Entrega 1** (passe, goleiro e chute, braços, comemorações com várias câmeras), usando um agente por parte, que podem criar ajudantes. Depois a Entrega 2.
- Entrega 1, a mais: **trocar o botão de passe pelo de chute**, para o Chute ser o maior (feito).
- Entrega 2, a mais: **o mais realista possível**, referência nos melhores jogos atuais: sombras, luzes, rostos, gramado, estádio, tudo; parecer jogo de última geração e não de celular, rodando muito bem. Aceita rodar fora do Claude se precisar.

### Entrega 1, feita em 30/12 à tarde
Passe no ponto futuro, recepção correndo e força no botão; goleiro e chute mais justos; braços; comemorações em movimento com 3 ou 4 câmeras; Chute no botão grande.
Medido na dificuldade 4 (mira humana): 54% até 11 m, 26% de 11 a 17, 11% de 17 a 23. Partidas simuladas: 2,4 a 3,5 gols.
Pendências: lançamento e cruzamento imprecisos (~30% e ~20%); companheiros patinam um pouco na comemoração; mãos à frente no fim da freada; times da CPU finalizam menos que antes (~16 por jogo no total).

### Entrega 2, pausada até renovar o limite (18:21)
Imagem e estádio só têm preparação (`entrega2/` na branch futebol-arcade-wip, cada um com ESTADO.md). Depois as cenas: substituição, buscar a bola, camisa, fim de jogo, melhor em campo, brigas, ônibus. Usar `dir.cut` de scenes.js.
A cópia `e2/jogo` é anterior à Entrega 1: trazer as mudanças antes de continuar.

## Entrega 2 (30/12, noite)
Feito: imagem (HDR, sombras, pele, níveis Automática e Ultra), estádio, substituição, buscar a bola na rede, fim de jogo, melhor em campo, título, quase gol, técnico, briga com escolha, cartão, camisa para a torcida, opção "Cenas".
Corrigido na integração: nas cenas os jogadores usavam o modelo de longe (número torto e rosto simples); textura da camisa de quem joga maior.
Fora: ônibus (segunda tentativa ainda com cara de plástico).
Pendente: final decidida nos pênaltis mostra a cena de empate; lançamento longo e cruzamento erram; companheiros deslizam na comemoração; rostos do banco deformados de muito perto; desempenho em iPad real não medido.

## Entrega 3 (lista de 30/12, 20h; SÓ COMEÇAR QUANDO O USUÁRIO MANDAR)
Retorno: rodou bem liso no iPad, com uma travada que fechou o jogo. Comemoração do gol = melhor cena. Uso em 29%.
**Bugs**
1. Fechou sozinho uma vez: suspeita de memória (texturas da Entrega 2). Medir e reduzir.
2. Listras escuras horizontais no gramado (prints 19:34 e 19:43): suspeita de sombra riscando o chão (bias/normalBias em stadium.js l.712).
3. Uniformes iguais ou parecidos: sempre bem diferentes. Print FOR x FLU 19:43: os DOIS times inteiros de preto, só o 37 certo; nomes, números e punhos corretos. Suspeita: `kitBaseCache` (players3d.js) esvaziado pelo iPad por falta de memória. Além disso, matchSpec só compara a cor principal da camisa (não calção, segunda cor, goleiros, juiz) e stadium.js l.737 escolhe o uniforme visitante por outra regra.
4. Pontinhos brancos piscando em volta de fotógrafos e banco (prints).
**Cutscenes**
5. Buscar a bola: movimento travado, bola atravessa o corpo. Fluidez e bola presa na mão/braço.
6. Melhor em campo: gostou muito; troféu atravessa a mão/braço. Bolas do canto muito facetadas.
7. Comemorações: pelo menos mais 2 e sensação de repetição (hoje 8, muitas dividem os mesmos gestos).
8. Entrevista: mais ambiente; mais variedade de perguntas e respostas. (Visto: rosto da repórter, câmera inicial parada em fundo vazio.)
**Menu**
9. Continua bonito, mas tirar a "cara de IA".
**Jogabilidade**
10. Melhores momentos inspirados no EA FC de console (pesquisar): contagem 3, 2, 1 e informações da chance antes de começar.
11. Neles, os companheiros devem priorizar o passe descrito no lance, e não chutar.
12. Botões inspirados no FIFA Mobile (pesquisar): botão de drible com a bola; três chutes: normal, colocado e rasteiro (só esses).
13. Reorganizar os botões: Corrida um pouco maior, Chute acima etc.
**Já pendentes:** cena da final nos pênaltis; lançamento e cruzamento; rosto dos reservas; companheiros deslizando.

## Entrega 3 publicada (v10)
Feito: memória, listras, uniformes, pontinhos, cutscenes, comemorações, entrevistas, menu, melhores momentos, passe descrito, drible, três chutes e botões.
Pendente: lançamentos e cruzamentos, rosto dos reservas, deslize dos companheiros na comemoração, teste em iPad real.

## Fase 1 da evolução (v11)
Feito: gestos no Chute, Passe e Corrida; cruzamento na área; ponto de queda do lançamento; domínio de bola alta; pé de apoio preso nas comemorações; medidor de quadros em Opções.
Próximas, só com aprovação: Fase 2 (animações e goleiro), Fase 3 (menu e progressão), Fase 4 (acabamento gráfico).
Medir lançamentos: `JSR=$PWD/js/ node tests/lancamentos.js <cruza|lanca> <dificuldade 0-4> <gesto|x>`

## Fase 2, parte 1 (v13)
Feito: finalização assistida por região (`shotTarget`), defesa com uma mão, com o pé (`gkpe`), desvio com a ponta dos dedos e reposição com a mão (`gkmao`).
Falta na Fase 2: voleio e chute de primeira, disputa aérea, proteção de bola, tropeços, corridas e freadas.

### Ajuste do goleiro (v14)
Esquadro (`gkes`) para chute a até 6,5 m, armado antes da batida; espacate (`gkpe`) para rasteira aberta de perto; salto para o resto. Escolha em `keeper()` e `faceOff()`, poses em `keeper3d.js`.

## Fase 2, parte 2 (v15)
Feito: toque do pé na condução (`toque` em `keeper3d.js`, fase `p.gph`), bola que avança a cada toque, pé na bola em chute e passe, voleio, proteção de bola (`p.prot`), tropeço, marcador que sobe na bola aérea, chute rasteiro que corre no chão, goleiro com a perna nas rasteiras de qualquer distância.
Falta: arrancadas, freadas e giros novos com a bola (dependem de clipes de movimento).

## Condução com física (v16)
A mola que puxava a bola saiu. A bola rola livre com atrito e só muda quando o pé bate (`dribble` em `engine.js`: `p.tq` = toque marcado, `p.tu` = último toque); `toque` em `keeper3d.js` leva o peito do pé até ela. Exceção: ao armar chute ou passe, a bola ainda é ajeitada para o ponto da batida.
Teste: `JSR=<pasta js>/ node tests/conducao.js` (coluna "mudou sem toque" deve ser 0).

## v17
Entrevista: fundo e figurantes desfocados na placa de vídeo (`desenha` em `interview.js`), porque `ctx.filter` não existe no Safari. Comemorações: `soltaBracos` em `players3d.js` (punho, cotovelo e balanço) e fim dos gestos de abraço no ar. Condução: a perna entra e sai da passada com o joelho dobrado (`toque`).

## v18
Conquistas: 12 metas com quatro níveis (`CONQ` em `career.js`), XP ao subir, aviso no pós-jogo e aba em Carreira. Falta da Fase 3: menu no estilo FC Mobile (confirmar antes, substitui o atual) e desafios semanais.

## v19: Fase 2 concluída
Arrancada e freada (clipes `burst` e `brake`) agora também com a bola, e giro com apoio na perna de fora (`S.gw` em `players3d.js`).

## v20: correções dos prints das 22:52 e modo Pênaltis
- Camisa invisível: índice de osso indefinido em `keeper3d.js` virava NaN e apagava a roupa (corrigido, e `panoMola` se recupera).
- Falta ou pênalti sofrido por quem joga em Melhores momentos: a cobrança fica com quem sofreu.
- Fim de jogo: sem mãos na nuca nem abraço no ar; a cena de melhor em campo vale para qualquer jogador.
- Goleiro: no salto, os dois braços vão na direção da bola.
- `js/penaltis.js`: disputa de pênaltis na aba Pênaltis (amistoso, fora da temporada).

## v21: Fase 3 (menu e progressão)
- A abertura escolhe o modo: Modo Estrelato ou Pênaltis (fora da carreira, escolhe os dois times). Novos modos entram como mais um bloco.
- Início enxuto: jogador, próximo jogo e atalhos (Desafios, Objetivos, Evoluir, Propostas, Recados). Detalhes na aba Carreira.
- Barra de abas embaixo, visual novo em `css/menu.css`.
- Desafios que trocam a cada quatro rodadas, com XP, dinheiro e um ponto extra por completar os três.

## v22: relatório implementado (31/12)
Pênaltis; recepção, desmarques, vantagem; dribles (elástico, carretilha, roleta); goleiro corta cruzamento; Libertadores e Sul-Americana; História em capítulos; chuva; visual por jogador.
Pedido de última hora: carta do jogador retirada, camisa mais curta (HEMY .915), cabeça completa até a distância média (LOD).
Patrocínio na camisa foi testado e retirado: o texto entorta no peito. As marcas ficam em `js/data/patrocinios.js`.
Fora: liga europeia, estaduais jogáveis, seleção jogável, quedas novas, comemorações sem deslize. Testes em `testes/` (caminhos do ambiente de trabalho).

## v24 (31/12): Europa real, seleções, Copa, Editar, rostos e deslize
- Elencos reais de Premier League, Championship, La Liga e LaLiga 2, com acesso e rebaixamento. Fonte: retrato do Transfermarkt de setembro de 2025 (repositório público salimt/football-datasets); notas são estimativas nossas.
- 61 seleções; Copa do Mundo na carreira (2026, 2030...) e como modo próprio na abertura. Poucos jogadores inventados onde faltava gente na fonte.
- Modo Editar (js/editar.js): nome, nota e aparência dos jogadores, nome e uniforme dos clubes. Guardado em rumo-editar e na nuvem (x-editar).
- Rostos: tabela de aparência maior e formato do rosto por jogador no shader (rosto/rostoGL em players3d.js).
- Pé de apoio preso ao gramado (finca em keeper3d.js): deslize nas comemorações, com a sola no chão, de 0,50 para 0,14 m/s.
- Falta: clubes estrangeiros da Libertadores e Sul-Americana com jogadores reais, Euro e Copa América.

## Para depois (31/12, pedido com print de outro jogo)
- Início na horizontal inspirado no print enviado: faixa da semana (dias com treino e jogo), "Próximo jogo" em destaque, "Avançar" até o próximo compromisso, tabela resumida com a linha do clube marcada, notícias, evolução e barra de navegação com ícones. Adaptar ao nosso visual, sem copiar a arte do outro jogo.
- Celular do jogador (segundo print): aparelho que abre por cima do Início, com Mensagens, Rede social, Dinheiro, Notícias, Tabela e Ajustes, avisos no topo, próximo jogo e seguidores embaixo.

## v25 (31/12): pernas, bola, comemorações e transições
- Pernas: a trava do pé (v24) dava tranco correndo; agora vale parado, andando e em cena (pior salto 0,61 > 0,18). `Keeper3D.pe2` estável com joelho quase reto.
- Meia-volta com a bola: freia junto com ela, um toque, puxa e sai (`volta` em `dribble`). Bola atrás do jogador no giro de 180° correndo: 16 quadros > 0.
- Comemorações: ninguém pula parado; abraço andando com `enlaca`/`afaga` (scenes.js). Palmas e aceno com o troféu presos ao tronco (`palmas`, `aceno`).
- Menu: `passa` (aba desliza, tela em varrida) e `cortina` na entrada da partida (app.js).
- Logos: Editar > Logos (imagem da pessoa); oficiais em `img/comp`, só com o link privado.

## v26: movimentos de acervos gratuitos e logos reais
- 35 clipes novos em `player-anim.js`. Corridas em três velocidades, 3 freadas, 3 arrancadas, virada, postura de marcação, 4 quedas completas, mancar depois de falta dura, 4 chutes, 2 lançamentos, 4 cabeceios, 7 comemorações.
- Reações durante o jogo (`reacao` em `match.js`): só visuais, não entram na física.
- Logos das competições em `img/comp/`: **fora do git, porque este repositório é público**. Ficam só no artifact privado. Tirar antes de abrir o link para outras pessoas. Estaduais seguem com emblema próprio.
- Acervos para depois: pacote de futebol de Anderson Rohr (Gumroad, 21 clipes; não pode ser redistribuído solto, então os clipes também não podem ir para o git público), Cinevva (CC0), KinemIQ (CC0/CC BY), 100STYLE (CC BY).
- Pendente: Início horizontal com calendário da semana e o celular.

## v27: pacote de movimentos e condução
Bola tocada a cada passada; passadas do motor iguais às da animação; corridas endireitadas; passo de lado só devagar. Pacote Rohr em `player-pack.js` (opcional, `usaPacote()` em players3d.js). Comemorações refeitas em cima de movimentos gravados; companheiros correm com o balanço natural. Troféu com as duas mãos. Sola na bola parada, embaixadinha na abertura.
Próxima etapa pedida: melhoria gráfica completa (rostos primeiro).

## v28: condução refeita (reclamação "correndo que nem um pombo")
Causas: toque com os dois pés a cada passo, bola do lado de dentro do pé, clipes `run`/`sprint2` de calcanhar baixo e fora de fase, giro travado na meia-volta. Agora: um toque por ciclo com o pé bom, bola na linha dele e rolando (ROLL), marchas walk/jog/run2/sprint em fase, corpo gira durante a freada. Pano: normal voltada para a câmera, sem verde do gramado na gola e na barra; coxa escondida encolhida.
Gráficos em andamento: cabeça em alta definição (scratchpad r11/hd), raiz do cabelo, barba fio a fio.
