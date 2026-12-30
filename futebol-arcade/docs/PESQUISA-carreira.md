# Pesquisa: modo carreira de um jogador (para career.js e menu)

**Limite da pesquisa:** a rede da sessão bloqueou a abertura das páginas; tudo abaixo vem dos trechos devolvidos pela busca, não da leitura integral. Não achamos descrição oficial de como o técnico do PES 2021 escala o usuário.

## Fatos (com fonte)
### PES / Become a Legend (Rumo ao Estrelato)
- Você começa como promessa e **precisa conquistar vaga no time principal** ([RealSport101, PES 2021](https://realsport101.com/article/pes-2021-season-update-review-master-league-is-the-pinnacle-of-console-career-modes-kick-off-gameplay-licenses-option-file-myclub-become-a-legend)).
- **Confiança do Técnico** é o principal indicador do modo: medidor em porcentagem na tela do jogador. Não se escolhe o próprio clube, mas o pedido de transferência ajuda a chegar lá ([Red Bull, PES 2019](https://www.redbull.com/gb-en/become-a-legend-pes-2019-tips-guide)).
- Treino por **pontos de foco** distribuídos entre habilidades ([Digiato, PES 2019](https://digiato.com/article/2019/01/16/%D9%86%DA%AF%D8%A7%D9%87%DB%8C-%D8%A8%D9%87-become-a-legend-%D8%A8%D8%A7%D8%B2%DB%8C-pes-2019)).
- Forma em **setas** (ótima a péssima) e energia em barra ([manual Konami PES 2019](https://dds.konami.com/games/manual/pes2019/PC/en/plan.html)).
- Nota de atacante depende sobretudo de gols; das demais posições, de passes certos ([PES Mastery](https://pesmastery.com/?p=31)).
- O agente recebe o pedido de transferência e os clubes de interesse, sem garantia ([New Game Network, PES 2012](https://www.newgamenetwork.com/article/540/2/pes-2012-review)).
### FIFA / EA FC
- **Manager Rating** define titular, banco ou reservas; objetivos de jogo e melhor em campo a aumentam ([Sportskeeda](https://sportskeeda.com/esports/5-fifa-22-career-mode-tips-increase-manager-rating), [EA Pitch Notes FIFA 22](https://www.ea.com/news/pitch-notes-fifa-22-career-mode-deep-dive)).
- Treinos e objetivos sobem a nota do técnico; nota baixa leva a **empréstimo ou lista de transferências** ([Ajuda EA](https://help.ea.com/help/ea-sports-fc/career-mode-guide)).
- O reserva entra em campo durante a partida; XP, árvore de habilidades (Pitch Notes acima).
- FIFA 23: personalidade Maverick / Heartbeat / Virtuoso, por ações em campo e escolhas fora dele ([Pro Game Guides](https://progameguides.com/fifa/what-is-player-career-personality-in-fifa-23/)).
### Outros
- New Star Soccer: relação separada com **chefe, time, torcida**, patrocinadores; energia limita o treino ([App Store](https://apps.apple.com/app/id498973162), [FourFourTwo](https://www.fourfourtwo.com/us/features/19-tips-making-it-big-time-new-star-soccer)).
- NBA 2K: começa como sexto homem; a nota de companheiro aumenta minutos; boas atuações dão a vaga ([Gamepur](https://www.gamepur.com/guides/nba-2k22-how-to-become-a-starter-in-mycareer), [Diamond Lobby](https://diamondlobby.com/nba-2k24/how-to-get-minutes-nba-2k24-mycareer/)).
### Regulamentos do Brasileirão 2026
- **A**: 28/jan a 2/dez. Janelas: 5/jan a 3/mar e 20/jul a 11/set ([CBF](https://www.cbf.com.br/a-cbf/noticias/federacoes/a/cbf-oficializa-datas-do-calendario-do-futebol-do-brasil-profissional-masculino-de-2026), [Itatiaia](https://www.itatiaia.com.br/esportes/futebol/futebol-nacional/veja-todas-as-datas-do-novo-calendario-do-futebol-brasileiro-em-2026/)).
- **B**: 38 rodadas; 1º e 2º sobem direto; 3ºx6º e 4ºx5º em ida e volta valem as outras duas vagas ([O Povo](https://www.opovo.com.br/esportes/futebol/brasileirao-serie-b/2026/03/19/serie-b-2026-entenda-novo-regulamento-e-media-para-acesso-e-descenso.html)).
- **C**: 20 clubes, turno único (19 rodadas), 8 avançam a 2 quadrangulares, 2 de cada sobem, final; **2 rebaixados**; 24 clubes em 2027; em 2028, dois grupos de 14 e 6 rebaixados ([Band](https://www.band.com.br/esportes/times-regulamento-e-onde-ver-tudo-que-voce-precisa-saber-sobre-a-serie-c-202604032143), [O Povo](https://www.opovo.com.br/esportes/futebol/2025/10/01/serie-c-e-d-mudanca-formato.html)).
- **D**: 96 clubes, 16 grupos de 6, 4 avançam, mata-mata em ida e volta; semifinalistas sobem e os 4 eliminados nas quartas disputam mais 2 vagas ([TNH1](https://www.tnh1.com.br/noticia/nid/serie-d-confira-os-grupos-formato-datas-e-premiacao/)). 610 jogos ([Tribuna do Norte](https://tribunadonorte.com.br/?p=898079)), o que confere com turno e returno nos grupos.

## Inferências nossas (não confirmadas)
- PES não documenta a fórmula de escalação; a nossa (ovr + forma + notas + energia + técnico + treino) é um modelo próprio.
- 3 amarelos = 1 jogo de suspensão é a regra conhecida do futebol brasileiro; não foi buscada aqui.
- 2ª fase da Série C de 2028 em diante: mantivemos quadrangulares.

## O que adotamos e por quê
| Decisão | Por quê |
|---|---|
| Ninguém escolhe ser titular; `selection()` devolve titular/banco/fora com a fala do técnico | essência de PES, FIFA e 2K; correção pedida pelo usuário |
| Menu mostra a **confiança do técnico em %** com destaque, depois torcida e companheiros | é o indicador central do PES; os outros dois vêm do New Star Soccer |
| Tela inicial = próximo jogo + status da escalação + seta de forma + energia | é o que decide a semana |
| Novato começa no banco e entra no 2º tempo | PES e 2K |
| Ciclo: foco semanal + 2 exercícios, conversa, escalação, jogo, relatório | PES (foco) + FIFA (exercícios) |
| 3 objetivos do técnico por jogo, mais os da temporada | FIFA 22 |
| Técnico insatisfeito gera oferta de empréstimo; pedido de transferência custa relação | FIFA + PES |
| Pontos por nota, com custo crescente e teto de potencial | FIFA (XP), evita virar craque em um ano |
| Companheiros confiam: passam mais a bola (`userTrust`) | consequência em campo, lógica do 2K |
| Acesso e regulamento reais de A a D | pedido do usuário |
