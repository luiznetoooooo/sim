/* Recados do celular: o que cada pessoa escreve, e quando faz sentido escrever. Global `Recados` (também roda em Node).
 * R(quem, se, texto, respostas): `se(x)` diz quando cabe; x = retrato do jogo e da fase, montado em celular.js.
 * Texto pode ser função de x. Resposta: [o que você diz, o que a pessoa devolve, efeito]. No grupo do elenco, `quem` vem como 'elenco/Capitão'. */
(function () {
  'use strict';
  const L = []; let sec = 'dia';
  const R = (q, se, x, o) => { const [k, n] = q.split('/'); L.push({ k, n, se, x, o, s: sec, id: L.length }); }, ok = () => true;

  /* ---------- o que aconteceu no jogo (sai no máximo um por partida) ---------- */
  sec = 'jogo';
  const les = x => x.lesao, hat = x => x.gols >= 3, dois = x => x.gols === 2, gol = x => x.gols === 1 && x.v >= 0, golv = x => x.gols >= 1 && x.v < 0, passe = x => x.as > 0 && !x.gols, otimo = x => x.jogou && x.R >= 8 && !x.gols, ruim = x => x.jogou && x.R < 5.8 && !x.verm, verm = x => x.verm, banco = x => !x.jogou && !x.fora;
  R('mae', les, 'Vi você caindo e desliguei a televisão. Como está a perna?', [['Vai passar logo, mãe.', 'Vou aí fazer sua sopa.', { cond: 4 }], ['Tá doendo.', 'Descansa. O futebol espera, a saúde não.', { cond: 5 }]]);
  R('pai', les, 'Não precisa bancar o forte comigo. Foi grave?', [['O médico disse que eu volto bem.', 'Então obedece o médico. Nisso você puxou a mim, teimoso.', { cond: 4 }], ['Tô com medo de perder espaço.', 'Quem trabalhou para chegar volta para o mesmo lugar.', { cond: 3, xp: 10 }]]);
  R('fisio', les, 'Gelo de duas em duas horas hoje e nada de escada. Amanhã às oito eu te espero na maca.', [['Chego às sete e meia.', 'Assim que eu gosto.', { cond: 5, coach: 1 }], ['Posso ver o treino do campo?', 'Sentado. Com a perna para cima.', { cond: 3, mates: 1 }]]);
  R('elenco/Capitão', les, 'Recupera direito. Seu lugar na roda continua guardado.', [['Volto logo, rapaziada.', 'A gente segura as pontas.', { mates: 2, cond: 2 }], ['Ganhem por mim.', 'Pode deixar.', { mates: 2 }]]);
  R('irmao', les, 'Você vai ficar de muleta? Posso usar depois?', [['Pode, mas só no quintal.', 'JÁ VOU MONTAR O OBSTÁCULO', { cond: 4 }], ['Não vai ter muleta.', 'Ah. Que bom, né.', { cond: 3 }]]);

  R('pai', hat, x => `${x.gols} gols, meu filho. O bar inteiro sabe o seu nome. Eu fiz questão.`, [['Essa foi pra você, pai.', 'Agora tô chorando no balcão.', { fans: 1, cond: 4 }], ['Amanhã tem treino.', 'Esse é o meu garoto.', { coach: 2 }]]);
  R('mae', hat, x => `Contei nos dedos: ${x.gols}! Liguei para a sua tia só para ela ouvir eu gritar.`, [['Ela atendeu?', 'Atendeu e gritou junto.', { cond: 4 }], ['Guarda um abraço pra mim.', 'Guardado desde que você saiu de casa.', { cond: 5 }]]);
  R('elenco/Goleiro', hat, x => `${x.gols} no ${x.op}? No treino você chuta tudo na minha canela.`, [['Treino é para te dar confiança.', 'Amanhã eu fecho o gol, pode anotar.', { mates: 2 }], ['A bola do jogo é de vocês também.', 'Aí sim. Assina a minha.', { mates: 3 }]]);
  R('agente', hat, x => `Depois dos ${x.gols} gols, meu telefone tocou quatro vezes em uma hora. Estou adorando o seu trabalho.`);
  R('irmao', hat, x => `${x.gols} GOLS!!! Levei a camisa na escola e a professora deixou eu contar na frente da turma.`, [['Contou direitinho?', 'Aumentei um pouco. Falei que foram sete.', { fans: 1, cond: 3 }], ['Estuda, hein.', 'Tirei oito em matemática. Você tirava quanto?', { cond: 3 }]]);

  R('pai', dois, x => `Dois no ${x.op}. O segundo eu vi de pé, porque a cadeira não aguentou o primeiro.`);
  R('mae', dois, 'Dois gols e nem acenou para a câmera. Eu estava com a mão levantada.', [['No próximo eu aceno.', 'Mão esquerda, que é meu lado bom.', { cond: 3 }], ['Você sabe que eram seus.', 'Agora pronto, borrou a maquiagem.', { cond: 4 }]]);
  R('elenco/Lateral', dois, 'Dois gols e nenhum agradecimento para quem corre noventa minutos na beirada. Anotado.', [['Jantar por minha conta.', 'Retiro o que disse. Onde?', { mates: 4, din: -900 }], ['Cruza melhor que eu faço três.', 'Olha a ousadia. Amanhã, dez cruzamentos.', { mates: 1, xp: 15 }]]);
  R('amigo', x => dois(x) && x.arcoFim, 'Dois hoje. Mostrei para a galera daqui e falei: esse aí me devia um lanche.', [['Ainda devo?', 'Com juros.', { cond: 3 }], ['Vem ver um jogo aqui.', 'Só se for atrás do gol.', { cond: 4 }]]);
  R('agente', dois, x => `Dois gols contra o ${x.op}. Guardei a ficha do jogo para a próxima conversa de contrato.`);

  R('pai', gol, x => `Que gol foi aquele contra o ${x.op}? Voltei a imagem três vezes. Seu avô teria gostado.`);
  R('mae', gol, 'Gol do meu filho no jantar. Deixei a comida queimar e não me arrependo.');
  R('irmao', gol, 'Ensaiei sua comemoração no corredor e derrubei o vaso. A mãe ainda não viu.', [['Conta pra ela logo.', 'Ela viu. Ela tá rindo.', { cond: 3 }], ['Eu compro outro.', 'Compra um feio, porque eu vou treinar mais.', { cond: 2, din: -120 }]]);
  R('elenco/Meia', gol, 'No próximo eu quero que aponte para mim. Apontou para a torcida e eu fiquei lá de braço aberto.', [['Foi mal. O próximo é seu.', 'Vou cobrar na frente de todo mundo.', { mates: 2 }], ['Você estava de braço aberto reclamando!', 'Também. Mas era carinho.', { mates: 1 }]]);
  R('amigo', x => gol(x) && x.arcoFim, 'Esse gol foi igual àquele do campinho, lembra? Só que dessa vez tinha rede.');
  R('elenco/Roupeiro', gol, 'A camisa do gol eu lavei separada. Quer guardar ou mando para alguém?', [['Manda para o meu pai.', 'Vai passada e com cheiro bom.', { cond: 3, mates: 1 }], ['Dá para um garoto da base.', 'Já sei qual. Ele vai dormir com ela.', { fans: 2, mates: 2 }]]);
  R('pai', x => x.gols && x.seca0 >= 4, x => `Saiu! ${x.seca0} jogos de espera e saiu. Eu nunca falei nada, mas eu também estava contando.`, [['Tava pesado, pai.', 'Agora pesa para o goleiro deles.', { cond: 5 }], ['Eu sabia que ia sair.', 'Eu também. Dormir é que eu não dormia.', { cond: 4 }]]);

  R('pai', golv, x => `Você fez o seu e o time perdeu. Sei que não serve de consolo, então nem vou tentar.`);
  R('elenco/Zagueiro', golv, 'Você resolveu lá na frente e a gente entregou lá atrás. Essa é nossa.', [['Ganhamos e perdemos juntos.', 'Por isso o grupo te respeita.', { mates: 4 }], ['Precisamos conversar sobre isso.', 'Amanhã, antes do treino. Justo.', { mates: -1, coach: 2 }]]);
  R('mae', golv, 'Foi bonito o gol, mas você saiu de cabeça baixa. Comeu alguma coisa?', [['Ainda não, mãe.', 'Então levanta e come. Isso é ordem.', { cond: 5 }], ['Perdi a fome.', 'Vou ficar na linha até você abrir a geladeira.', { cond: 4 }]]);

  R('elenco/Atacante', passe, 'Aquele passe veio com bilhete: "é só empurrar". Empurrei.', [['Da próxima você me devolve.', 'Combinado. Fica na segunda trave.', { mates: 2, xp: 10 }], ['Você ainda quase perdeu!', 'Detalhe que não sai no jornal.', { mates: 2 }]]);
  R('pai', passe, 'Todo mundo falou de quem fez o gol. Eu falei do passe. Foi você que viu antes.');
  R('mae', passe, 'Seu pai explicou a jogada com o saleiro e a farinheira. Entendi: você é o saleiro.');
  R('irmao', passe, 'No videogame eu também prefiro dar o passe. Mentira. Mas o seu foi massa.');

  R('mae', otimo, 'Que jogo! Gravei tudo na televisão, até os comerciais.');
  R('pai', otimo, 'O vizinho que falava mal de você veio pedir camisa. Falei que tem fila.', [['Manda uma para ele.', 'Mando, mas vou demorar duas semanas.', { fans: 1 }], ['Deixa ele sofrer mais um pouco.', 'Puxou a mim.', { cond: 2 }]]);
  R('pai', otimo, 'Você jogou como jogava na rua. Sem medo.');
  R('tecnico', otimo, 'Mostrei seu segundo tempo para a comissão. É essa intensidade que eu quero toda semana.', [['Pode cobrar, professor.', 'Vou cobrar.', { coach: 3 }], ['O time ajudou muito.', 'Ajudou. E você ajudou o time.', { coach: 1, mates: 2 }]]);
  R('fisio', otimo, x => 'Você correu demais hoje. Parabéns e banheira de gelo, nessa ordem.', [['Dez minutos?', 'Doze. Não negocia.', { cond: 6 }], ['Só os parabéns, pode ser?', 'Não.', { cond: 3 }]]);

  R('pai', ruim, 'Jogo ruim todo mundo faz. O que vem depois é que conta.', [['Vou treinar mais.', 'Então dorme agora.', { xp: 8 }], ['Não quero falar disso.', 'Tudo bem. Tô aqui.', { cond: 2 }]]);
  R('pai', ruim, 'Você escondeu a bola do time hoje ou o time escondeu de você?', [['Os dois.', 'Honesto. Já é metade do conserto.', { xp: 10 }], ['Nada deu certo, pai.', 'Tem dia que a chuteira acorda no pé trocado.', { cond: 3 }]]);
  R('mae', ruim, 'Não leia os comentários hoje. Eu li por nós dois e já respondi alguns.', [['Mãe, não responde!', 'Só os mal-educados. Foram doze.', { cond: 4 }], ['O que eles falaram?', 'Nada que um bom jogo não cale.', { cond: 2, xp: 8 }]]);
  R('tecnico', ruim, 'Separei seis lances seus de hoje. Não é bronca. Passa na minha sala antes do treino.', [['Estarei lá.', 'Traz o caderno.', { coach: 3, xp: 15 }], ['Eu sei onde errei.', 'Então você me explica e eu escuto.', { coach: 2 }]]);
  R('amigo', x => ruim(x) && x.arcoFim, 'Lembra quando você errou três pênaltis seguidos no campinho e depois ganhou o torneio? Então.', [['Foram dois pênaltis.', 'Foram três. Eu era o goleiro.', { cond: 4 }], ['Precisava ouvir isso.', 'Tô aqui para lembrar os seus vexames.', { cond: 4 }]]);
  R('elenco/Capitão', ruim, 'Dia ruim se resolve no treino. Chega mais cedo amanhã que eu fico com você.', [['Sete horas?', 'Sete. E o café é seu.', { mates: 3, xp: 12 }], ['Prefiro resolver sozinho.', 'Porta aberta, se mudar de ideia.', { mates: -1, xp: 8 }]]);

  R('mae', verm, 'Expulso? Na frente da sua avó?', [['Desculpa, vó.', 'Ela disse que o outro mereceu, mas não conta para ninguém.', { cond: 2 }], ['Perdi a cabeça.', 'Então acha antes do próximo jogo.', { coach: 1 }]]);
  R('pai', verm, 'Cartão vermelho ensina, mas cobra caro. Pede desculpa ao grupo antes que alguém peça por você.', [['Já pedi.', 'Então acabou. Cabeça no treino.', { mates: 3 }], ['Não foi para tanto.', 'Os dez que correram por você podem achar que foi.', { mates: -2 }]]);
  R('elenco/Zagueiro', verm, 'Correr com um a menos abriu meu pulmão. Você paga o açaí do time inteiro.', [['Justo. Açaí para todos.', 'Perdoado. Com granola.', { mates: 5, din: -700 }], ['Foi sem querer.', 'O meu cansaço também foi.', { mates: -1 }]]);

  R('mae', banco, 'Não entrou hoje, né? A sua hora chega. Janta direito.');
  R('mae', banco, 'Fiquei procurando você no banco. Estava bonito de agasalho.');
  R('pai', x => banco(x) && x.ban >= 2, 'Banco também é lugar de trabalhar. Observa quem está na sua posição e aprende onde ele cansa.', [['Já reparei: depois dos 70.', 'Então esteja pronto aos 65.', { xp: 15, coach: 1 }], ['Tô cansado de esperar.', 'Eu sei. Espera correndo.', { xp: 8 }]]);
  R('irmao', banco, 'O técnico não sabe usar você. No meu time você é titular e capitão.', [['Qual é a formação?', 'Dez atacantes e você de goleiro de vez em quando.', { cond: 4 }], ['Ele sabe o que faz.', 'Humm.', { coach: 1 }]]);
  R('tecnico', x => banco(x) && x.ban >= 3, 'Sei que você não gostou de ficar fora. Prefiro um jogador bravo treinando forte a um calado no canto.', [['Vou treinar até o senhor cansar.', 'Essa resposta eu queria.', { coach: 4, xp: 12 }], ['Só quero uma chance.', 'Ela vem de repente. Esteja pronto.', { coach: 2 }]]);
  R('amigo', x => banco(x) && x.arcoFim, 'Se serve de consolo, aqui na rua você ainda é o primeiro a ser escolhido.');

  /* ---------- grupo do elenco: resultado, tabela e próximo jogo ---------- */
  sec = 'grupo';
  const vit = x => x.v > 0, der = x => x.v < 0, emp = x => x.v === 0;
  R('elenco/Atacante', vit, 'Resenha hoje! Quem não vier paga a água.', [['Tô dentro!', 'Leva a caixa de som!', { mates: 3, cond: -3 }], ['Hoje vou descansar.', 'Certinho demais, hein?', { mates: -1, cond: 4 }]]);
  R('elenco/Lateral', x => vit(x) && !x.casa, x => `Três pontos na mala contra o ${x.op}. Quem escolheu essa música no ônibus?`, [['Fui eu. Algum problema?', 'Vários. Mas ganhamos, então fica.', { mates: 2 }], ['Foi o goleiro.', 'EU SABIA', { mates: 1 }]]);
  R('elenco/Roupeiro', vit, 'Vitória assim até eu danço. Agora devolvam as quatro toalhas que sumiram.');
  R('elenco/Goleiro', x => vit(x) && x.sofr === 0, 'Zero no placar de lá. Aceito elogios, presentes e massagem.', [['Parede!', 'Repete, que eu vou gravar.', { mates: 2 }], ['A bola nem chegou em você.', 'Porque ela tem medo.', { mates: 1 }]]);
  R('elenco/Goleiro', x => vit(x) && x.sofr >= 2, x => `Ganhamos tomando ${x.sofr}. Meu coração pede uma vitória chata, só para variar.`);
  R('elenco/Capitão', x => vit(x) && x.dif >= 3, x => `${x.pl} é para comemorar hoje e esquecer amanhã. O próximo adversário viu o jogo.`);
  R('elenco/Volante', x => vit(x) && x.dif === 1, 'Um golzinho de diferença e eu envelheci seis anos. Valeu, grupo.');
  R('elenco/Meia', x => x.seqV >= 3, x => `${x.seqV} vitórias seguidas. Ninguém corta o cabelo, ninguém troca de lugar no ônibus.`, [['Nem lavo a caneleira.', 'Isso a gente já tinha percebido.', { mates: 2 }], ['Superstição não ganha jogo.', 'Shhh. Apaga isso.', { mates: 1, coach: 1 }]]);
  R('elenco/Capitão', x => x.seqV >= 5, x => `${x.seqV} seguidas, e é agora que a gente relaxa e perde. Não com este grupo. Amanhã, oito em ponto.`);
  R('elenco/Capitão', der, 'Ninguém dorme bem hoje. Amanhã, oito horas, todo mundo junto.');
  R('elenco/Zagueiro', der, 'Cabeça erguida. Isso aqui é grupo.');
  R('elenco/Volante', der, x => `Revi o jogo. O ${x.op} não foi melhor, foi mais esperto. Dá para consertar.`, [['Me mostra os lances.', 'Mando agora. Olha o minuto trinta.', { xp: 12, mates: 1 }], ['Amanhã a gente vê isso.', 'Beleza. Descansa.', { cond: 3 }]]);
  R('elenco/Goleiro', x => der(x) && x.dif <= -3, 'Hoje busquei bola na rede até o braço doer. Vamos combinar de não repetir.', [['Foi culpa de todos.', 'Obrigado por falar isso.', { mates: 4 }], ['Próximo jogo a gente responde.', 'Vou cobrar essa frase.', { mates: 2, coach: 1 }]]);
  R('elenco/Capitão', x => x.seqD >= 3, x => `São ${x.seqD} derrotas. Amanhã, só jogadores, portas fechadas. Cada um fala o que precisa e sai de lá resolvido.`, [['Eu começo falando.', 'Coragem. Faz falta.', { mates: 5 }], ['Vou mais ouvir.', 'Também ajuda.', { mates: 2, coach: 1 }]]);
  R('elenco/Lateral', x => der(x) && x.casa, 'Perder em casa é jantar com a torcida olhando. Fui comprar pão e voltei sem o pão.');
  R('elenco/Meia', emp, 'Um ponto. Podia ser três. Bora corrigir.');
  R('elenco/Atacante', x => emp(x) && x.marc === 0, 'Zero a zero. Minha avó dormiu, acordou, e continuava zero a zero.');
  R('elenco/Volante', x => emp(x) && !x.casa, x => `Ponto fora de casa contra o ${x.op} não é ruim. Repitam isso até acreditar.`);
  R('elenco/Zagueiro', x => emp(x) && x.marc >= 2, x => `${x.pl}. Quem comprou ingresso saiu feliz. Quem é zagueiro, nem tanto.`);
  R('elenco/Capitão', x => x.pos === 1 && x.rod > 6, 'Estamos em primeiro. Agora todo time vai jogar contra a gente como se fosse final. Acostumem.');
  R('elenco/Meia', x => x.pos > 1 && x.pos <= 4 && x.rod > 6, x => `${x.pos}º lugar. Não estou fazendo conta. Estou fazendo conta.`, [['Faltam quantos pontos?', 'Mandei a planilha. Tem aba colorida.', { mates: 2 }], ['Um jogo de cada vez.', 'Falou igual ao capitão.', { coach: 1 }]]);
  R('elenco/Zagueiro', x => x.nT && x.pos > x.nT - 4 && x.rod > 8, x => `Olhei a tabela: ${x.pos}º. Ninguém aqui nasceu para isso. Quem está comigo?`, [['Até o último minuto.', 'Era isso que eu precisava ler.', { mates: 4, coach: 1 }], ['Vamos sair dessa.', 'Juntos.', { mates: 3 }]]);
  R('elenco/Volante', x => x.prox && !x.proxCasa, x => `Próxima parada: ${x.prox}, fora de casa. Alguém leve baralho, que o meu perdeu o rei.`, [['Levo o dominó.', 'Aí a viagem passa voando.', { mates: 2 }], ['Vou dormir o caminho todo.', 'Com a boca aberta, como sempre.', { mates: 1, cond: 3 }]]);
  R('elenco/Capitão', x => x.prox && x.proxCasa, x => `${x.prox} em casa. Estádio cheio. Quero o primeiro carrinho nosso e o primeiro grito também.`);
  R('elenco/Zagueiro', x => x.prox && x.proxForte, x => `O ${x.prox} é forte e sabe disso. Ótimo. Ninguém espera nada da gente.`);
  R('elenco/Roupeiro', x => x.prox, x => `Para o jogo contra o ${x.prox}: quem quer trava alta avisa até quinta. Depois não adianta fazer cara de cachorro.`, [['Trava alta para mim.', 'Anotado. Milagre, avisou no prazo.', { mates: 1, xp: 5 }], ['O senhor escolhe.', 'Confiança é tudo nesta vida.', { mates: 2 }]]);

  /* ---------- dia a dia: vida fora do campo ---------- */
  sec = 'dia';
  R('mae', ok, 'Achei sua mochila da escola. Dentro tinha um álbum incompleto e uma banana de outro século.', [['Joga a banana fora!', 'Já enterrei com respeito.', { cond: 3 }], ['Guarda o álbum.', 'Faltam onze. Vou procurar na feira.', { cond: 3 }]]);
  R('mae', ok, 'Você está dormindo bem? Responde com sinceridade, porque eu sei quando é mentira até por mensagem.', [['Umas oito horas.', 'Dessa vez eu acredito.', { cond: 4 }], ['Mais ou menos...', 'Celular longe da cama. Começando agora.', { cond: 5 }]]);
  R('mae', ok, 'Fiz aquele bolo de fubá. Sobrou um lugar na mesa e um pedaço com o seu nome.', [['Passo aí no domingo.', 'Vou fazer outro, porque esse não dura.', { cond: 5 }], ['Manda pelo correio!', 'Seu pai perguntou no balcão. Não pode.', { cond: 3 }]]);
  R('mae', ok, 'Uma moça no mercado perguntou se eu era sua mãe. Falei que não, que eu era sua empresária.');
  R('mae', x => x.mes >= 5 && x.mes <= 8, 'Esfriou. Blusa por baixo do uniforme não é vergonha para ninguém.', [['Uso a térmica, mãe.', 'Térmica é blusa? Então pode.', { cond: 3 }], ['Não tá tão frio.', 'Falei blusa.', { cond: 3 }]]);
  R('mae', x => x.mes >= 11 || x.mes <= 2, 'Calor demais. Bebe água antes de ter sede, e não me venha com refrigerante.');
  R('mae', x => x.mes === 12, 'Já decidi o Natal: você traz a sobremesa e a presença. Principalmente a presença.', [['Levo as duas.', 'Então eu já posso arrumar a mesa.', { cond: 5 }], ['Depende do calendário.', 'A gente muda o Natal de dia. Já fizemos isso.', { cond: 4 }]]);
  R('mae', x => x.idade >= 30, 'Vi um fio de cabelo branco seu na entrevista. Fiquei emocionada e aliviada: não sou só eu.');
  R('pai', ok, 'Consertei o rádio velho só para ouvir seus jogos. A imagem dele é melhor que a da televisão.');
  R('pai', ok, 'Passei pelo campinho hoje. Colocaram trave de ferro. No nosso tempo era chinelo e discussão.', [['E a discussão era melhor.', 'Muito melhor. Ninguém perdia.', { cond: 3 }], ['Vamos lá nas férias?', 'Levo os chinelos.', { cond: 4 }]]);
  R('pai', ok, 'Seu tio quer saber quando você aposenta para jogar no time dele. Falei que você é caro.', [['Diz que eu jogo por churrasco.', 'Ele já acendeu o carvão.', { cond: 3 }], ['Fala que eu sou zagueiro lá.', 'Ele disse que zagueiro é ele. Encrenca.', { cond: 2 }]]);
  R('pai', x => x.din > 200000, 'Dinheiro entrando é bom. Dinheiro guardado é melhor. Você está guardando?', [['Metade de tudo, pai.', 'Durmo tranquilo então.', { cond: 3, xp: 8 }], ['Comprei umas coisinhas.', 'Coisinhas têm rodas? Eu conheço você.', { cond: 2 }]]);
  R('pai', x => x.caps > 0, x => `Ainda guardo o jornal do dia em que você vestiu a camisa da seleção. Está plastificado. Dos dois lados.`);
  R('pai', x => x.apps >= 100, x => `Fiz as contas: ${x.apps} jogos como profissional. Eu perdi três. Dois por causa da sua mãe.`);
  R('pai', x => x.idade >= 32, 'O corpo vai pedir outras coisas agora. Cabeça joga mais que perna, e a sua sempre foi boa.', [['Já tô mudando o jeito de treinar.', 'Isso é envelhecer com inteligência.', { cond: 4, xp: 10 }], ['Ainda corro mais que os garotos.', 'E quem falou que não?', { cond: 3 }]]);
  R('irmao', ok, 'Me ajuda no trabalho de ciências? É sobre ossos. Você já quebrou algum?', [['Pergunta quantos ossos tem o pé.', '26!!! Eu sabia e você nem falou.', { cond: 3 }], ['Nenhum, ainda bem.', 'Então não serve. Vou ligar para o fisio.', { cond: 2 }]]);
  R('irmao', ok, 'Troquei seu autógrafo por duas figurinhas raras. Fiz mal?', [['Devia ter pedido três.', 'Eu ainda sou novo nos negócios.', { cond: 3 }], ['Mando mais autógrafos.', 'VOU FICAR RICO', { fans: 1, cond: 2 }]]);
  R('irmao', ok, 'Hoje eu fui goleiro e defendi um pênalti com a cara. Valeu.', [['Você tá bem?', 'Tô. O óculos é que não.', { cond: 3, din: -400 }], ['Defesa é defesa!', 'Foi o que eu disse para a enfermeira.', { cond: 4 }]]);
  R('irmao', ok, 'Qual é mais difícil: jogar com chuva ou jantar com a família inteira perguntando da sua vida?', [['Jantar, sem dúvida.', 'Eu também acho.', { cond: 3 }], ['Chuva. A bola foge.', 'A tia também foge, da louça.', { cond: 3 }]]);
  R('irmao', ok, 'Criei um time no videogame só com você. Onze de você. Perdemos porque ninguém quis ser goleiro.');
  R('amigo', x => x.arcoFim, 'Tô num ônibus indo jogar fora. Oito horas de estrada e o ar-condicionado só funciona em cima de mim.', [['Casaco e fone de ouvido.', 'Casaco eu dei para o roupeiro. Ele tremia.', { cond: 3 }], ['Bons tempos!', 'Você nunca pegou oito horas. Mentiroso.', { cond: 2 }]]);
  R('amigo', x => x.arcoFim, 'Meu time colocou foto minha na parede do vestiário. Do lado do extintor, mas colocou.');
  R('amigo', x => x.arcoFim, 'Me escalaram de capitão no fim de semana. Me dá uma frase boa para a roda.', [['Ninguém corre sozinho.', 'Roubada. Vou dizer que é minha.', { mates: 1, cond: 3 }], ['Fala menos e corre mais.', 'Essa serve até para a minha sogra.', { cond: 3 }]]);
  R('amigo', x => x.arcoFim, 'Lembra do Seu Anísio, que furava nossas bolas? Hoje ele me pediu para eu te pedir uma camisa.', [['Manda furada no meio.', 'HAHAHA. Vou mandar assim mesmo.', { cond: 4 }], ['Manda uma autografada.', 'Você é melhor do que eu.', { fans: 1, cond: 2 }]]);
  R('fisio', x => x.cond < 60, x => `Seu exame de hoje: ${Math.round(x.cond)}% de condição. Traduzindo: perna pedindo socorro.`, [['Faço o regenerativo agora.', 'Dez minutos de bicicleta leve e cama.', { cond: 8 }], ['Tô me sentindo bem.', 'O músculo avisa depois que já foi.', { cond: 3 }]]);
  R('fisio', x => x.cond >= 85, 'Seus números de recuperação estão ótimos. Seja lá o que você está fazendo à noite, continue dormindo.');
  R('fisio', ok, 'Achei seu elástico de alongamento embaixo do armário, com uma camada de poeira histórica.', [['Ia usar hoje mesmo!', 'Claro que ia. Três séries, eu conto.', { cond: 5 }], ['Ele se escondeu de mim.', 'E você não procurou muito.', { cond: 3 }]]);
  R('fisio', x => x.idade >= 30, 'Mudei seu aquecimento: cinco minutos a mais de quadril. Não é idade, é elegância.', [['Elegância. Gostei.', 'Eu sabia que ia colar.', { cond: 6 }], ['É idade, né?', 'É.', { cond: 5 }]]);
  R('tecnico', x => x.coach >= 60, 'Estou pensando numa mudança para o próximo jogo. Onde você se sente mais perigoso?', [['Entre o lateral e o zagueiro.', 'Vou desenhar isso no treino.', { coach: 2, xp: 10 }], ['Onde o senhor precisar.', 'Resposta boa. Mas pensa nisso.', { coach: 3 }]]);
  R('tecnico', x => x.coach < 45, 'Tenho te visto distante no treino. Se tem algum problema, prefiro saber por você.', [['Quero jogar mais, só isso.', 'Então me convence em campo. Gosto da vontade.', { coach: 3 }], ['Está tudo bem.', 'Certo. Minha porta não tranca.', { coach: 1 }]]);
  R('tecnico', ok, 'Amanhã o treino é às sete. Antes que pergunte: sim, da manhã.', [['Chego às seis e meia.', 'Traz pão para a comissão.', { coach: 3, cond: -2 }], ['Sete em ponto.', 'Seis e cinquenta é em ponto.', { coach: 1 }]]);
  R('tecnico', x => x.prox, x => `Estudei o ${x.prox}. O lado direito deles sobe e não volta. Guarda essa informação.`, [['Vou atacar esse espaço.', 'Era isso que eu queria ler.', { coach: 2, xp: 12 }], ['Aviso o lateral também.', 'Pensando como líder. Muito bem.', { coach: 2, mates: 1 }]]);
  R('tecnico', x => x.idade <= 20 && x.apps > 3, 'Você tem talento para pular etapas e juízo para não pular. Continua assim.');
  R('tecnico', x => x.idade >= 30, 'Os garotos copiam tudo o que você faz, até o jeito de amarrar a chuteira. Usa isso a nosso favor.', [['Vou puxar a fila.', 'Conto com você.', { coach: 2, mates: 2 }], ['Até as manias?', 'Essas eu proibi.', { mates: 2 }]]);
  R('agente', ok, 'Uma marca de chuteira perguntou por você. Continue jogando assim que eu cobro mais.');
  R('agente', ok, 'Seu nome apareceu em duas conversas hoje. Só isso que posso contar.', [['Conta mais!', 'Uma era sobre futebol. A outra era comercial de iogurte.', { cond: 2 }], ['Foco no campo.', 'Por isso gosto de trabalhar com você.', { coach: 1 }]]);
  R('agente', ok, 'Recusei um comercial de colchão em seu nome. Você ia dormir em rede nacional.', [['Era bem pago?', 'Agora você não vai dormir mesmo. Era.', { cond: 1 }], ['Fez bem.', 'Meu sono está em dia também.', { cond: 3 }]]);
  R('agente', ok, 'Um canal quer gravar um dia da sua rotina. Câmera na cozinha, no carro, em tudo.', [['Pode marcar.', 'Arruma a cozinha. Cachê na conta.', { din: 6000, fans: 2, cond: -3 }], ['Prefiro privacidade.', 'Respeito. Eu também não mostraria a minha geladeira.', { cond: 3 }]]);
  R('agente', x => x.ultimo, x => `Você está no último ano de contrato com o ${x.clube}. Não fala de valores com ninguém. Nem com o porteiro.`, [['Quero ficar no clube.', 'Bom saber. Vou negociar sem parecer.', { coach: 1, fans: 1 }], ['Quero ouvir propostas.', 'Meu telefone já está carregando.', { xp: 5 }]]);
  R('agente', x => x.gt >= 10, x => `${x.gt} gols na temporada. Fiz um cartaz com esse número. Ficou ao lado do meu diploma.`);
  R('agente', x => x.seca >= 5 && x.ataque, x => `${x.seca} jogos sem gol. Não estou cobrando. Estou só falando o que os outros vão perguntar.`, [['Vai sair no próximo.', 'Vou escrever isso num papel.', { xp: 10 }], ['O time importa mais.', 'Boa resposta. Usa essa na entrevista.', { mates: 1 }]]);
  R('fa', x => x.menino, 'O Theo pediu para contar que já sabe dar caneta. A vítima fui eu, na sala.', [['Diz que eu quero ver.', 'Ele já está filmando. A luminária não sobreviveu.', { fans: 2, cond: 4 }], ['Cuidado com os móveis!', 'Tarde demais.', { cond: 3 }]]);
  R('fa', x => x.menino, 'O Theo fez um desenho seu para a feira da escola. Você ficou com seis dedos, mas muito feliz.', [['Quero uma cópia!', 'Ele disse que o original é seu.', { fans: 3, cond: 4 }], ['Seis dedos ajudam no lateral.', 'Ele adorou a explicação.', { fans: 2, cond: 3 }]]);
  R('elenco/Goleiro', ok, 'Quem pegou meu xampu? Não estou acusando. Mas o lateral está com um cabelo muito bonito.', [['Foi o lateral.', 'JUSTIÇA', { mates: 2 }], ['Acabou faz uma semana.', 'Então foi você. Anotado.', { mates: 1 }]]);
  R('elenco/Atacante', ok, 'Votação: quem dança pior? Opções: o zagueiro, o volante e o zagueiro de novo.', [['Voto no zagueiro.', 'Unânime. Ele também votou nele.', { mates: 2 }], ['Voto em mim.', 'Humildade. E verdade.', { mates: 3 }]]);
  R('elenco/Volante', ok, 'Abriram uma churrascaria perto do CT. Estou avisando como amigo. O nutricionista não está neste grupo.', [['Mesa para quantos?', 'Quinze. E a sobremesa é sua.', { mates: 4, cond: -3, din: -600 }], ['Só salada para mim.', 'Bloqueiem esse homem.', { mates: 1, cond: 3 }]]);
  R('elenco/Zagueiro', ok, 'Meu filho nasceu!!! Três quilos e meio e já tem cara de quem reclama com o juiz.', [['Parabéns! Vou mandar uma camisa.', 'Tamanho mínimo, número quatro!', { mates: 4, din: -250 }], ['Ele vai jogar de quê?', 'Tomara que na frente. Atrás dói.', { mates: 3 }]]);
  R('elenco/Meia', ok, 'Alguém sabe trocar pneu? Pergunta urgente. Estou na frente do CT. Chovendo.', [['Tô indo aí!', 'Você é o único que respondeu. Nunca vou esquecer.', { mates: 4, cond: -2 }], ['Liga para o seguro.', 'O seguro perguntou se você joga domingo.', { mates: 1 }]]);
  R('elenco/Roupeiro', ok, 'Encontrei no vestiário: uma meia, três carregadores e uma dentadura de brinquedo. Não quero explicações.');
  R('elenco/Capitão', ok, 'Domingo de folga. Fiquem com a família de vocês. Segunda eu quero todo mundo de volta com saudade da bola.');
  R('elenco/Lateral', ok, 'Torneio de videogame no hotel. Quem perder carrega as malas até o fim do mês.', [['Preparem as costas.', 'Você perdeu na primeira rodada da última vez.', { mates: 2, cond: -1 }], ['Prefiro dormir cedo.', 'Medo tem nome.', { mates: -1, cond: 4 }]]);
  R('elenco/Capitão', x => x.idade <= 19 && x.apps < 15, 'Garoto, ninguém aqui vai te tratar como criança. Isso inclui recolher os cones.', [['Já recolhi, capitão.', 'Vi. Por isso estou escrevendo.', { mates: 3 }], ['Até quando?', 'Até chegar outro mais novo.', { mates: 1 }]]);
  R('elenco/Meia', x => x.idade >= 30, 'Os meninos da base perguntaram se é verdade que você jogou antes do VAR. Eu disse que sim, com lampião.', [['Era lampião e bola de couro.', 'Eles acreditaram. Não desmente.', { mates: 3 }], ['Respeitem os mais velhos!', 'Sim, senhor. Bênção.', { mates: 2 }]]);
  R('reporter', x => x.fans >= 65, x => `Aqui é do Diário da Bola. Estamos preparando uma página sobre você e o ${x.clube}. Posso publicar que a torcida te adotou?`, [['Pode. Eu é que adotei a torcida.', 'Essa vai no título.', { fans: 4 }], ['Fala do grupo, não de mim.', 'Anotado. Foto com todos, então.', { mates: 3 }]]);
  R('reporter', x => x.fans < 40, 'Diário da Bola. A torcida tem reclamado. Quer responder?', [['Respondo no campo.', 'Curto e forte. Publico assim.', { fans: 2 }], ['Eles têm razão em cobrar.', 'Não esperava essa sinceridade.', { fans: 4, xp: 5 }], ['Sem comentários.', 'Isso também vira manchete, sabia?', { fans: -2 }]]);
  R('reporter', x => x.pos && x.pos <= 3 && x.rod > 12, x => `O ${x.clube} está em ${x.pos}º. Uma palavra sobre o título?`, [['Trabalho.', 'Curta. Gosto.', { coach: 2 }], ['Vamos buscar.', 'Manchete garantida!', { fans: 4, coach: -1 }]]);

  /* ---------- histórias que andam: cada capítulo sai uma vez só ---------- */
  const ARCOS = {
    irmao: [
      { n: 3, x: 'Aqui é o seu irmão!! Ganhei um celular. Primeira mensagem da minha vida é para você.', o: [['Que honra! Usa com juízo.', 'Juízo é aplicativo?', { cond: 4 }], ['Já fez o dever?', 'Vou bloquear você.', { cond: 3 }]] },
      { n: 9, x: 'Vai ter teste na escolinha do bairro. Não conta para a mãe que eu tô com medo.', o: [['Medo é bom. Mostra que importa.', 'Então importa MUITO.', { f: 1, cond: 3 }], ['Vai sem pensar.', 'Eu só sei pensar.', { f: 0 }]] },
      { n: 15, x: (x, f) => f > 0 ? 'PASSEI NA ESCOLINHA! Pensei no que você falou e chutei de bico. Entrou.' : 'Passei na escolinha, mas fiquei na reserva da reserva. Existe isso?', o: [['Quero ver o primeiro jogo!', 'Sábado que vem. Eu guardo lugar.', { f: 1, cond: 4 }], ['Escuta o professor.', 'Ele fala muito. Mas tá bom.', { f: 0, xp: 8 }]] },
      { n: 24, x: 'Me chamaram de "irmão de". Eu tenho nome, sabia?', o: [['Você vai ser mais conhecido que eu.', 'Daí você vai ser o "irmão de". Gostei.', { f: 1, cond: 4 }], ['Também me chamavam de "filho de".', 'Sério? E passou?', { f: 1, cond: 4 }]] },
      { n: 36, x: 'Fiz meu primeiro gol de verdade. Não comemorei igual a você. Inventei a minha.', o: [['Me ensina?', 'Só pessoalmente. É segredo.', { cond: 6, fans: 1 }], ['Que orgulho, moleque.', 'Printei. Vou mostrar quando você ficar velho.', { cond: 6 }]] },
      { n: 55, x: (x, f) => f > 2 ? 'O clube daqui me chamou para a base. A mãe chorou, o pai fingiu que não. Eu quero a camisa com o meu nome, não com o seu.' : 'Decidi que quero ser médico de time. Assim eu viajo com você e ainda mando em você.', o: [['Você já chegou mais longe que eu na sua idade.', 'Repete isso em áudio. É para prova.', { cond: 8, xp: 30 }], ['Estou com você no que for.', 'Eu sei. Sempre soube.', { cond: 8 }]] }],
    mae: [
      { n: 5, x: 'Vou contar antes que seu pai conte errado: me inscrevi num curso de confeitaria. Na minha idade.', o: [['Você já é a melhor do mundo!', 'O curso é para ter o papel que diz isso.', { f: 1, cond: 3 }], ['Precisa de alguma coisa?', 'De uma batedeira que não faça barulho de avião.', { f: 2, din: -900, cond: 2 }]] },
      { n: 13, x: 'Vendi vinte bolos esta semana. Vinte! Seu pai faz as entregas e come a amostra.', o: [['Abre uma loja!', 'Menino, não me dá ideia às onze da noite.', { f: 1, cond: 3 }], ['Cuidado para não se cansar.', 'Cansada eu estava antes. Agora estou feliz.', { f: 1, cond: 4 }]] },
      { n: 22, x: 'Achei um ponto pequeno, na esquina da igreja. O aluguel assusta. Me diz a verdade: é loucura?', o: [['Eu ajudo no começo.', 'É empréstimo. Vou pagar cada centavo, em bolo.', { f: 2, din: -8000, cond: 4 }], ['Você me ensinou a tentar.', 'Ai, usou minha frase contra mim.', { f: 1, cond: 4 }], ['Espera mais um pouco.', 'Está bem. Vou pensar.', { f: -1 }]] },
      { n: 33, x: (x, f) => f > 2 ? 'INAUGUROU! Tinha fila na porta. Coloquei sua foto na parede, mas a minha é maior.' : 'Abri a loja no meio da garagem mesmo. Tem toldo, tem placa, tem eu. Está linda.', o: [['Qual é o bolo mais vendido?', 'O de fubá. Chama "Craque". Não cobro direito de imagem.', { cond: 6, fans: 1 }], ['Estou muito orgulhoso.', 'Agora você sabe como eu me sinto todo domingo.', { cond: 7 }]] },
      { n: 50, x: 'Contratei duas pessoas. Uma delas é a mãe daquele seu amigo da peneira. A vida dá cada volta bonita.' }],
    roupeiro: [
      { n: 8, k: 'elenco', s: 'Roupeiro', x: 'Hoje completo trinta anos de clube. Já lavei camisa de campeão e de rebaixado. A água é a mesma.', o: [['O senhor é o maior daqui.', 'Maior é a pilha de meias. Mas obrigado.', { mates: 3 }], ['Bolo no vestiário amanhã!', 'De chocolate, que eu não sou de ferro.', { mates: 4, din: -200 }]] },
      { n: 19, k: 'elenco', s: 'Capitão', x: 'Descobri que o roupeiro nunca viu um jogo nosso da arquibancada. Trinta anos e sempre no túnel. Precisamos resolver isso.', o: [['Eu lavo os uniformes nesse dia.', 'Isso eu quero filmar.', { f: 1, mates: 4, cond: -2 }], ['Pago o camarote dele.', 'Fechado. Leva a esposa também.', { f: 1, mates: 4, din: -1500 }]] },
      { n: 30, k: 'elenco', s: 'Roupeiro', x: 'Vi o jogo lá de cima com a minha esposa. Vocês parecem menores e muito melhores. Não tenho palavras. Tenho: devolvam as toalhas.', o: [['O senhor merece.', 'Chorei. Foi a cebola do cachorro-quente.', { mates: 4, cond: 4 }], ['As toalhas ficam!', 'Então eu volto a trabalhar. Era desculpa mesmo.', { mates: 3 }]] }]
  };
  const A = { L, ARCOS }; if (typeof window !== 'undefined') window.Recados = A; if (typeof module !== 'undefined' && module.exports) module.exports = A;
})();
