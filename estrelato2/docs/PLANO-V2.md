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
