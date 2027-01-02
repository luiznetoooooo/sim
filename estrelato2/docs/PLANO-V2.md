# Versão refeita (link separado; o jogo atual não muda)
Pedido de 31/12: refazer tudo, com fotos reais de referência e todos os acervos. Three.js (decidido: Godot no navegador do iPad usa só o modo gráfico simples).
1. Movimento e condução do zero: a passada gravada move o corpo; a bola só anda quando o pé encosta. É o que mais incomoda o usuário.
2. Chute, voleio, tipos de cabeceio e goleiro, com fotos de referência; dificuldade equilibrada.
3. Comemorações em movimento (nada de abraço parado) e troféu sem defeito no braço.
4. Corpo e rostos: terminar a cabeça em alta definição, corpo mais atlético.
5. Imersão: convocação, primeiro contrato profissional, entrevista com cenário e pessoas de verdade (sem borrão e quadrados de marca).
6. Menu com o celular, Início na horizontal (prints do usuário).
Logos e pacote do Rohr ficam fora do GitHub público.

## Liberdade criativa (pedido de 31/12, 3h30): não se limitar à lista; criar e contar depois
- Departamento médico: lesão, exame, conversa com o médico, recuperação, volta.
- Sala do técnico: titularidade, cobrança, elogio, pedido de paciência; a resposta muda a relação.
- Vestiário: preleção, bronca no intervalo, festa.
- Vida: estreia, ligação para a família, primeiro contrato, apresentação com a camisa, aeroporto e convocação.
- Modo carreira de treinador: por último, só se a base estiver boa.
Ordem mantida: condução e movimento antes de qualquer cena.

## Ideias propostas ao usuário (31/12)
Primeiro: peneira em campo de terra abrindo a carreira; rival da mesma geração; capas de jornal em álbum.
Depois: amigo da base, lei do ex, menino da camisa, jogar no sacrifício, pênalti que assombra, casa que evolui como fundo do menu, despedida com os gols reais.

## Link separado (criado 31/12)
Artifact "Rumo ao Estrelato 2": slug 90cfb9ab-b63c-4c71-aa3f-f2e2f1d9f498, https://claude.ai/artifact/Jt9pawprq7fJ5t3h1Bgcum (privado; capacidades db/ui/user iguais às do primeiro).
Não enviar: docs, testes, tests, README. Enviar também o que o .gitignore esconde (img/comp, js/assets/player-pack.js).
Feito: passada e condução refeitas, seis cenas de história, entrevistas em cenário 3D, Início novo, celular com conversas, companheiro não cola mais, calção.
Próximo: rival, goleiro (poses), rostos/cabelo HD, estádio, capa de jornal, modo técnico se couber.

## Lote 2 (31/12, madrugada)
- js/rival.js: rival fictício da mesma peneira (Caíque Montenegro, linha 'riv' no elenco de outro clube da divisão), duelo direto, mensagens, notícias; capas do Diário da Bola (C.capas).
- Cenas novas: rival (No túnel, antes do 1º duelo de cada temporada) e menino (A camisa), com retorno meses depois pelo celular.
- Celular: apps Rival e Capas. Cabelo cacheado em espirais (cachos() em players3d.js).
- Mergulhos do goleiro conferidos em seis alturas: bons.

## Lote 4 (31/12, madrugada)
- Luz de noite de jogo (campo destacado, arquibancada escura); conferida no Ultra em noite seca, chuva, dia e tarde.
- Cenas novas: `vespera` (hotel, antes de cada final, uma vez por competição, gatilho em `act.play`) e `mural` (bairro, 28+ jogos, torcida > 68, 9+ participações em gol).
- Médico e convocação corrigidos (meias, bolsa de gelo, poses). Animação das poses independe da taxa de quadros.
- Fluxo completo em 1180x730 e 844x390 sem erros (o de 1180x730 rodou antes das cenas novas).

## Rodada do primeiro teste no iPad (31/12)
- Condução sempre com o pé bom; penteada, puxada e pedalada com o pé na bola; corpo só sai depois da bola. Elástico removido: dois puxões opostos viram duas penteadas.
- Braços não atravessam o tronco; barra da camisa cai sobre as coxas; corpo preto na entrevista corrigido.
- Bola parada com botões próprios (`SETS` em hud.js): pênalti só Chute; falta até 34 m com mira livre, efeito (arrastar) e faixa verde de força (`faltaAtiva`, `faltaTiro`, `faltaPath` em engine.js; `falta()` em camera.js). Corrida até a bola em falta e pênalti.
- Gol: só o autor comemora; companheiros vibram de longe.
- Melhores momentos: cartão grande e contagem sempre, sem pular.
- Modo Técnico guardado: `js/tecnico*.js` e `css/tecnico.css` ficam no repositório, sem ligação no index.
- Faltas medidas (36 cobranças por tipo): canto reto 47% no Amador, 25% no médio, 8% no máximo; por fora da barreira com efeito, 25 a 31%.

## Rodada dos vídeos do PES 21 (31/12, 16:30)
Referências do usuário: condução/passe/chute (Rumo ao Estrelato) e cobrança de falta.
- Condução: bola na linha de fora do pé bom (`LADO` .2 no engine), tronco inclinado, pés afastados, braços abertos (`S.bola` em players3d).
- Passe/chute/lançamento: braço contrário alto, tronco sai da bola, perna cruza (`Keeper3D.batida`), braços abertos na recuperação (`S.rec`).
- Falta: o treino usava bola dominada, sem cobrança real; agora `Engine.falta` faz a cobrança de verdade. Câmera 12,6 m atrás, batedor na diagonal, companheiro do outro lado, barreira de 5, área da mira livre.
- Listras: `band()` com cantos redondos (os fiapos eram a junção em ponta). Cena da camisa refeita (pose `mostra`, plano final).
- Medido: falta curva por fora 42/33/28% (dif 0/2/4), meio até 6%; 70x70 1,3 x 1,8 (antes 1,2 x 2,1).
- Tentado e descartado: empurrar mais o calção para dentro da camisa (abre furos no calção). A barra ainda serrilha com a coxa muito alta; a listra da manga ainda não é perfeita.

## Correção: partida não abria contra o clube do rival (31/12, 17:01)
`rival.js` gravava a forma do rosto como número (2) e `rosto()` espera texto ('J'): `f.indexOf is not a function` em qualquer jogo contra o clube do Caíque Montenegro. Corrigido; `match.js` agora cai no rosto padrão se uma aparência falhar, e a mensagem de erro mostra a causa. Os testes de partida completa nunca enfrentavam o rival: incluir esse caso sempre.

## Cordel no jogo principal (31/12)
Pedido: "Refaça o meu jogo atual por cordel, mas mantenha a ideia e cores do menu".
- `js/cordel.js` (materiais entalhados, corpo, figurantes) e `js/cordel-campo.js` (estádio) substituem malhas, texturas e estádio realistas. Esqueleto, animações, motor e menu (CSS) não mudaram.
- `js/assets/player-ossos.js`: só esqueletos e mãos do antigo player-geo. Versão realista: commit f58fec1.
- O three não envia `cameraPosition` a material básico: tirar a câmera de `viewMatrix`.
- Próximos, se aprovados: versos no gol, carreira em capítulos de folheto, mural de gravuras, corrida e drible exagerados.

## Rodada de 01/01: variedade, Bola de Ouro e Menu ADM
- Fotos: troféu na mão, cabelo Curto sem buraco, orelha redonda, escudo com contorno claro em camisa escura, torcida com o dobro de resolução. Bola 27% maior só no desenho.
- Comemorações acabam na bandeirinha (rotas 'canto' e 'fundo').
- Fim de jogo: 4 vitórias, 3 derrotas, 2 empates (scenes.js `fim`, memória em C.cenasMem). Melhor em campo: painel, torcida, túnel, vestiário (historia.js `craque`).
- Entrevistas: 6 lugares, 10 repórteres (REPS e REP na mesma ordem), 24 marcas (`PATROCINIOS.usa`).
- Bola de Ouro: calculada em career.js `endSeason` (C.gala), cena `gala`.
- js/adm.js: Menu ADM de teste. Cenas rodam numa cópia da carreira (S.teste). Para tirar, ver o topo do arquivo.
- ../exagero: teste separado de corrida, drible e sons exagerados (`aplica.py PASTA`). Não está no jogo principal.
- Teste exagerado aprovado no estilo em 01/01; ritmo baixado para 0.87 (RITMO em exagero/aplica.py). Falta o usuário confirmar antes de levar ao jogo principal.

## 01/01, 2h: exagerado no jogo principal
Exagero + ritmo 0.87 entraram em match.js/players3d.js/exagero.js. `apruma` limita a inclinação da corrida (antes 33-57 graus, agora 16-19). `js/entradas.js`: 7 entradas com memória, todas no Menu ADM. Traços próprios (último item de APARENCIA) e nuca coberta em cordel.js. Gala usa Career.visual.

## Noite de 01/01: carreira de jogador
- Peneira jogável (três testes pela posição) define o clube; sem escolha de time.
- Evolução sem pontos: metade pelo que faz em campo, metade pelo foco do treino.
- Sub-20: convocação, Mundial Sub-20 em ano ímpar, depois a principal.
- Oito cenas em js/historia2.js. Guarda-roupa em cordel.js (`kit.traje`: terno, blazer, jaqueta, sueter, agasalho, vestido).
- Ligas novas em js/data/europa2.js: ITA, GER, FRA, POR (só a 1ª divisão, sem rebaixamento) e UCL (24 clubes, mesmo formato e datas da Libertadores).
- save.js compacta o salvamento (prefixo Z1); JSON antigo continua sendo lido.
- Bola: domínio errado escapa à frente do pé; desvio no corpo perde mais força.

## Pedido novo (01/01, madrugada)
- Finanças do treinador ainda mais completas e tudo com impacto: preço do ingresso, sócio-torcedor, patrocínio escolhido e aplicado no time, nome do estádio vendido (naming rights).
- Modo treinador COM cutscenes.
- Mais cutscenes na carreira de jogador.
- Mais ligas: acesso e rebaixamento nas que já existem (segundas divisões), Holanda e Argentina.
- Liga Europa, Conference League e Sul-Americana, além da Liga dos Campeões.
- Testar o jogo muitas vezes, principalmente a partida.

## Fechamento da madrugada (01/01)
- Juntado: modo treinador completo, finanças, cenas novas, 16 ligas europeias e argentinas, Europa League e Conference League.
- Cenas: `topo()` em historia.js abaixa o quadro quando o cabelo seria cortado.
- Falta ouvir do usuário: ritmo da partida, dificuldade das finanças e cenas preferidas. Nada foi testado em iPad real.
- Pendente conhecido: medalha do Sub-20 não aparece; quem não gasta no modo treinador acumula caixa.

## 01/01: balanceamento, bola parada e mapa do CT
- Melhores momentos: número e qualidade das chances dependem da força dos dois times, da fase (últimos 5 jogos), do mando e da dificuldade (`previsao` em moments.js). Simulação rápida usa fase e dificuldade e evita goleadas absurdas.
- Bola parada: nada é cobrado sozinho quando é do usuário (pênalti, falta perigosa, escanteio); `setLive` passa a cobrança ao usuário; o cobrador já nasce no lugar (`espera`); câmera fixa de pênalti atrás da bola.
- Perna ruim: usada quando a bola está do lado dela, com menos força e precisão. Cabeceio com braços. Roda, capitães e palmas refeitos.
- Modo treinador: o Início é o mapa do CT (`gestor-mapa.js`), com "Ir para" em todas as telas.

## Elencos de dezembro de 2026 (01/01/2027)
- Pedido: base desatualizada (Rodri ainda no City). Inglaterra, Espanha, Itália, Alemanha, França, Portugal, Holanda, Argentina, convidados europeus e 61 seleções foram refeitos.
- Fontes: Wikipédia em inglês (CC BY-SA 4.0), páginas de clubes, ligas e seleções como estavam em dezembro de 2026; valor, altura, pé e posição do Transfermarkt até junho de 2026 via github.com/dcaribou/transfermarkt-datasets (CC0) e github.com/salimt/football-datasets.
- Cerca de 14% dos nomes não cruzaram com a base de valores: são reais, mas nota, e às vezes idade e posição exata, são estimadas.
- 17 clubes saíram das ligas do jogo e ficam em EUROPA_ANTIGOS, só para carreiras que já os tinham (sem isso migrate() descartaria a carreira).
- Carreira antiga: Career.novosElencos(C), oferecido ao continuar e em Opções. No modo treinador o próprio elenco não muda.
- Segunda divisão argentina: 18 dos 36 clubes. Brasil não mudou (já era de dezembro de 2026).

## Gols decisivos, rebote, goleiro e troféus (01/01, 14h)
- scenes3.js: gol do título, do fim e primeiro gol; palco da taça. Primeiro gol só com o usuário jogando (aviso no Simular).
- Rebote com ímã, goleiro ataca bola na pequena área, marcador dá o bote, chute de companheiro bate no corpo, treino de faltas atrás da bola.
- trofeus.js: 29 troféus (mesma receita em 3D e SVG), palco, vestiário do treinador e estante em Carreira > Prêmios. Menu ADM: "Taça: ...".
- Lenda medido (Brentford x City, 14 jogos): 1,43 x 1,57 agora, 1,14 x 1,71 antes.

## Checklist de 14 áreas: usuário aprovou TUDO (01/01, 14h)
Ordem: contratos e empréstimos reais; legado (aposentar e virar treinador); recordes, rankings, confrontos e ídolos; copas nacionais e supercopas; seleção da rodada e líderes de assistência; mudar de posição; vários espaços; empresário, bônus e patrocínio; lesão em jogo e banco; movimento e recepção; sub-17/sub-23, trocas, mosaicos, pré-temporada.

- PEDIDO NOVO (01/01): contratos reais dos jogadores, no modo treinador (e onde aparecer): data de fim e EMPRÉSTIMO (clube dono + fim), não tudo como definitivo. Exemplo dado: Arthur no São Paulo está como definitivo, mas segundo o usuário é empréstimo que acaba no fim do ano (conferir na fonte). Europeus: usuário recomenda a base do FC 27; procurar conjunto público com licença/acesso permitido, sem furar recusas. Fim do empréstimo: jogador volta ao dono, com opção de negociar compra/renovar. Saves antigos: preencher sem quebrar.

## Contratos reais (01/01, feito)
- `js/data/contratos.js`: 1.052 empréstimos (dono e fim) e 4.087 fins de contrato. Demais jogadores continuam estimados (Série D, 2ª divisões e vários da Série C quase todos).
- Fontes: Wikipédia (empréstimos; CC BY-SA 4.0), bases públicas derivadas do Transfermarkt (fim de contrato). A base FC 27 (mattabelhom, sem licença) só foi consultada: não tem contratos, nada dela entrou no jogo.
- No fim de 2026 os emprestados voltam ao dono nos dois modos; sem espaço no dono, ficam em definitivo. Quem sobra no corte de elenco vai a outro clube do mesmo nível.
- Opção de compra é calculada pelo jogo (valor x 1,1), não é a real.

## Início em janeiro de 2027 (feito em 01/01)
- `js/data/virada27.js` (gerado por scripts do scratchpad r28): divisões de 2027 (A-D reais, Série C com 24), vagas da Libertadores e da Sul-Americana, 7 clubes vindos da lista reserva e 27 novos na Série D (elenco inventado), voltas de empréstimo, transferências já visíveis na Wikipédia e 154 jogadores livres.
- Só vale para carreiras novas (`C.v27`). Carreiras antigas continuam em 2026 com os próprios elencos.
- Estimado: Argentina e Série C sem página atualizada (parte dos contratos de 2026 foi tratada como renovada); empréstimos vindos do exterior seguem até 2027.
- Athletico-PR e Santos (fase preliminar da Libertadores) ficam fora: o jogo só tem fase de grupos.

## Checklist, primeira leva (01/01, feita)
- `js/legado.js`: aposentadoria (30+), virar treinador com o mesmo nome, recordes, confrontos, ranking mundial, ídolo, galeria, ex-jogadores que viram técnicos.
- Seleção da rodada, líderes de assistência, mudar de posição (uma vez por temporada).
- 8 copas nacionais e 11 supercopas (emblemas desenhados, não oficiais). Carreira antiga recebe na temporada seguinte.
- Até 3 carreiras guardadas além da atual; criar carreira nova guarda a antiga.
- `js/agente.js`: empresário, bônus de contrato, patrocínios pessoais, "Pedir mais" na proposta.
- Lesão durante o jogo (sai na parada, entra reserva; a do usuário vira desfalque) e banco que levanta no gol.
- Abertura: rodapé (Nova carreira, Menu ADM) estava escondido, corrigido.
- FALTA: movimento e recepção; sub-17/sub-23, troca de jogadores, mosaicos, pré-temporada. Fora: elástico, PBR.

## Comemorações, resultados e fim da lista (01/01)
- Cinco comemorações decisivas (família, técnico, camisa, choro, joelhos) em scenes3.js, sorteadas sem repetir as últimas três; ninguém pula parado. Ver em ADM > Cenas.
- Resultados: a diferença de elenco pesa mais (lambdas .058 -> .088; melhores momentos .05 -> .08). Chapecoense: 3 vitórias e 19,8º em média (8 temporadas), antes 6 vitórias (campeonato isolado).
- Celular: conversa longa empurrava o aparelho para fora da tela (linha da grade sem limite).
- Treinador: troca de jogadores, sub-17/sub-23, pré-temporada. Mosaico em finais e clássicos (estádio de 9 mil ou mais).
- Fora: elástico (usuário não quis) e PBR (não combina com cordel).

## Times e torcida pretos no iPad (01/01)
- Causa provável (não reproduzível aqui): teto de memória de canvas do Safari. Cada partida segurava 141 MB de canvas; agora 10 MB (Cordel.tela esvazia o canvas quando a textura sobe; refaz se a placa reiniciar; tenta menor se vier vazio).
- Comemorações decisivas novas: irmão caçula, bandeira gigante, esquadrilha, banco invade (nove no total).

## 01/01 (tarde): memória dos gols, comemoração própria, trote e barbeiro, estádios
- `js/marcas.js`: até 12 gols seus guardados com o lance inteiro (fora da carreira, em `gols-<gid>`), revistos em Carreira > Meus gols e na despedida; comemoração montada em Jogador > Comemoração (3 vezes torcida, 8 base com cena `imita`, 15 companheiros).
- `js/cabelo.js`: trote da cabeça raspada depois do contrato, cabelo cresce pelos dias da carreira, barbeiro em Aparência e cena aos 75 dias. Criação só escolhe a cor. Carreira antiga: todos os cortes liberados.
- Rede de pano (massa e mola) em `cordel-campo.js`; `rede()` no motor freia, estica e devolve a bola.
- Estádios: `estilo()` decide cobertura, cantos, grama e paisagem pelo nome do estádio e pela UF. Torcida usa o uniforme do mandante (antes saía sempre vermelha).
- Sem botão "Jogar já" nos melhores momentos. Bola parada no ar na cena dos capitães corrigida.
- Ideias que faltam: promessa antes do jogo, clássico a semana toda, volta da lesão, jogo de despedida.

## Cidade aberta (01/01)
`js/cidade.js` + `css/cidade.css`, aberta por `act.cidade` (cartão Cidade no Início). `Cidade.abre(C,{salva})` devolve null, 'aba:sub' ou 'barb'. Estado em `C.cid` (m missões, f figurinhas, d feito no dia, rec recordes, hora). Testes usam `Cidade.cur` (para3() para o laço, quadro(dt) avança). Missões: volta, sino, Theo, campinho, altinha, figurinhas. Prêmios diários usam `C.date`, para não virar fábrica de XP.
Companheiros: `supportThink` em engine.js dá até 5 apoios a você (2 à IA), com folga na linha de passe; `apoia` em moments.js põe três perto no começo do lance.

## Em andamento (01/01, fim da tarde; pausa pelo limite da sessão)
- FEITO: passe do usuário mais forte e no ponto futuro (engine.js, já no link). Cidade nova moderna (cidade-mundo.js, cidade-itens.js, cidade.js, css/cidade.css; estado em C.vida): roupas, 6 carros, 5 casas com interior, móveis, café, parque, fotos, metas, casa da mãe. Testes: scratchpad r32/cid-{a,b,c,d,t,f}.js.
- FALTA 1: melhor em campo. O usuário só vê a cena do vestiário e NÃO quer essa. Tirar o vestiário do sorteio, descobrir por que os outros lugares não saem e garantir variedade (não repetir o último).
- FALTA 2: corrida com a bola: as pernas parecem "cavalgando". Refazer a passada com bola (joelho alto demais, quique do quadril, ritmo de galope); medir altura do joelho, oscilação do quadril e simetria esquerda/direita contra a corrida sem bola, e ver em quadros lado a lado.
- FALTA 3: conferir o teste de toques aleatórios da cidade (cid-f.js) e avisar o usuário com prints.

## Interiores, corrida e melhor em campo (01/01, noite)
- Lugares com interior em `js/cidade-lugares.js` (shopping, concessionária, imobiliária, móveis, barbearia, café, catedral), casas à venda visitáveis e casa da mãe. Vitrines desenhadas em `cidade-mundo.js` (`porta`, `dentroDe`).
- Corrida: `passoDe` no motor e em `players3d.js` têm de usar o mesmo fator (passada curta com a bola). Quique e abertura das pernas reduzidos em `exagero.js`.
- Melhor em campo: seis lugares no estádio, sem repetir até passar por todos; vestiário removido.
- Entrevista: `lona` com marcas grandes e escudo do clube; arquibancada desenhada com pessoas.

## Rodada 02/01/2027
- Recados do celular: banco novo (`js/recados.js`) com histórias em capítulos e memória de 90 jogos.
- Rede do gol: pano de cordas com peso, bolso e balanço; a bola perde força e cai dentro.
- Chute: o pé é o do lado em que a bola está (antes o rumo do chute mandava e o corpo dava a volta).
- Melhor em campo: três prêmios próprios (bloco de vidro, placa do clube, torre torcida), sem cara de taça.
- Contrato: mesa de negociação (salário, anos, bônus, luvas, papel) e "Rever meu contrato".
- Desafios: o prêmio extra agora é XP.
- PARADO a pedido: cidade mais cheia, controle do carro, navegador. Rascunho em `cidade-vida.js` e `cidade-mundo.js`, sem teste e fora do link.

## Cidade cheia, direção e navegador (02/01) — feito
- `cidade-vida.js`: 50 veículos (hatch, sedã, SUV, picape, ônibus, caminhão, moto) em lotes instanciados, carros parados, 112 pedestres (62 à noite) que obedecem ao sinal. `cidade-mundo.js`: feira, bancas, food trucks, pontos, letreiros.
- `cidade-carro.js`: painel de toque (volante ou setas, pedais, freio de mão, buzina, 3 câmeras, velocímetro) e física com marchas e derrapagem. `D.ctrl`, `D.camC`.
- `cidade-mapa.js`: mapa em tela cheia, busca, categorias, rota de carro (respeita mãos da avenida) ou a pé, faixa de instrução, recálculo, voz opcional (`D.voz`), setas no chão, minimapa. Destino em `D.rumo` (também `pin:x,z`).
- Corrigido: `trofeu1` (um dos 3 prêmios de melhor em campo) usava `m` fora de escopo e travava a cena.
